
import { Router, Request, Response } from 'express';
import prisma from '../prisma';
import { Prisma } from '@prisma/client';

const router = Router();

// Retry transactions when concurrent database changes conflict.
async function runSerializable<T>(
    operation: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            return await prisma.$transaction(operation, {
                isolationLevel: Prisma.TransactionIsolationLevel.Serializable
            });
        } catch (error) {
            const isConflict =
                typeof error === 'object' &&
                error !== null &&
                'code' in error &&
                error.code === 'P2034';

            if (!isConflict || attempt === 2) {
                throw error;
            }
        }
    }

    throw new Error('Transaction failed after retries');
}

// 1. Create transfer (DRAFT)
router.post('/', async (req: Request, res: Response) => {
    try {
        const { itemId, fromSiteId, toSiteId, quantity, actor } = req.body;

        if (
            typeof itemId !== 'string' || !itemId.trim() ||
            typeof fromSiteId !== 'string' || !fromSiteId.trim() ||
            typeof toSiteId !== 'string' || !toSiteId.trim() ||
            typeof actor !== 'string' || !actor.trim() ||
            !Number.isInteger(quantity) || quantity <= 0 ||
            fromSiteId === toSiteId
        ) {
            return res.status(400).json({
                message: 'Valid itemId, different source and destination sites, positive quantity and actor are required'
            });
        }

        const transfer = await prisma.transfer.create({
            data: {
                itemId,
                fromSiteId,
                toSiteId,
                quantity,
                actor
            }
        });

        return res.status(201).json({
            message: 'Transfer created successfully',
            transfer
        });
    } catch (error) {
        console.error('Create transfer error:', error);
        return res.status(500).json({
            message: 'Internal server error'
        });
    }
});

// 2. Dispatch transfer
router.patch('/:id/dispatch', async (req: Request, res: Response) => {
    try {
        const { actor } = req.body;
        const id = String(req.params.id);

        if (typeof actor !== 'string' || !actor.trim()) {
            return res.status(400).json({
                message: 'Actor is required'
            });
        }

        const transfer = await runSerializable(async (tx) => {
            const current = await tx.transfer.findUnique({
                where: { id }
            });

            if (!current) {
                throw new Error('TRANSFER_NOT_FOUND');
            }

            if (current.status !== 'DRAFT') {
                throw new Error('INVALID_TRANSFER_STATUS');
            }

            const stock = await tx.movement.aggregate({
                where: {
                    itemId: current.itemId,
                    siteId: current.fromSiteId
                },
                _sum: { quantity: true }
            });

            const availableStock = stock._sum.quantity ?? 0;

            if (availableStock < current.quantity) {
                throw new Error('INSUFFICIENT_STOCK');
            }

            const updated = await tx.transfer.updateMany({
                where: {
                    id,
                    status: 'DRAFT'
                },
                data: {
                    status: 'DISPATCHED',
                    actor
                }
            });

            if (updated.count !== 1) {
                throw new Error('INVALID_TRANSFER_STATUS');
            }

            await tx.movement.create({
                data: {
                    itemId: current.itemId,
                    siteId: current.fromSiteId,
                    quantity: -current.quantity,
                    actor
                }
            });

            return tx.transfer.findUniqueOrThrow({
                where: { id }
            });
        });

        return res.status(200).json({
            message: 'Transfer dispatched successfully',
            transfer,
            stockInTransit: transfer.quantity
        });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === 'TRANSFER_NOT_FOUND') {
                return res.status(404).json({
                    message: 'Transfer not found'
                });
            }

            if (error.message === 'INVALID_TRANSFER_STATUS') {
                return res.status(409).json({
                    message: 'Only a draft transfer can be dispatched'
                });
            }

            if (error.message === 'INSUFFICIENT_STOCK') {
                return res.status(400).json({
                    message: 'Insufficient source stock'
                });
            }
        }

        console.error('Dispatch transfer error:', error);
        return res.status(500).json({
            message: 'Internal server error'
        });
    }
});

// 3. Receive transfer
router.patch('/:id/receive', async (req: Request, res: Response) => {
    try {
        const { actor } = req.body;
        const id = String(req.params.id);

        if (typeof actor !== 'string' || !actor.trim()) {
            return res.status(400).json({
                message: 'Actor is required'
            });
        }

        const transfer = await runSerializable(async (tx) => {
            const current = await tx.transfer.findUnique({
                where: { id }
            });

            if (!current) {
                throw new Error('TRANSFER_NOT_FOUND');
            }

            if (current.status !== 'DISPATCHED') {
                throw new Error('INVALID_TRANSFER_STATUS');
            }

            const updated = await tx.transfer.updateMany({
                where: {
                    id,
                    status: 'DISPATCHED'
                },
                data: {
                    status: 'RECEIVED',
                    actor
                }
            });

            if (updated.count !== 1) {
                throw new Error('INVALID_TRANSFER_STATUS');
            }

            await tx.movement.create({
                data: {
                    itemId: current.itemId,
                    siteId: current.toSiteId,
                    quantity: current.quantity,
                    actor
                }
            });

            return tx.transfer.findUniqueOrThrow({
                where: { id }
            });
        });

        return res.status(200).json({
            message: 'Transfer received successfully',
            transfer,
            stockInTransit: 0
        });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === 'TRANSFER_NOT_FOUND') {
                return res.status(404).json({
                    message: 'Transfer not found'
                });
            }

            if (error.message === 'INVALID_TRANSFER_STATUS') {
                return res.status(409).json({
                    message: 'Only a dispatched transfer can be received'
                });
            }
        }

        console.error('Receive transfer error:', error);
        return res.status(500).json({
            message: 'Internal server error'
        });
    }
});

// 4. Get stock in transit, grouped by item
router.get('/in-transit', async (_req: Request, res: Response) => {
    try {
        const transfers = await prisma.transfer.findMany({
            where: { status: 'DISPATCHED' }
        });

        const totals = new Map<string, number>();

        for (const transfer of transfers) {
            totals.set(
                transfer.itemId,
                (totals.get(transfer.itemId) ?? 0) + transfer.quantity
            );
        }

        const stockInTransitByItem = Array.from(
            totals,
            ([itemId, quantity]) => ({ itemId, quantity })
        );

        return res.status(200).json({
            stockInTransitByItem,
            transfers
        });
    } catch (error) {
        console.error('Stock in transit error:', error);
        return res.status(500).json({
            message: 'Internal server error'
        });
    }
});

export default router;
