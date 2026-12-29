
import { Router, Request, Response } from 'express';
import prisma from '../prisma';

const router = Router();

// POST: Create a new stock movement and emit real-time update
router.post('/', async (req: Request, res: Response) => {
    try {
        const { itemId, siteId, quantity, actor } = req.body;

        if (
            !itemId ||
            !siteId ||
            !actor ||
            !Number.isInteger(quantity) ||
            quantity === 0
        ) {
            return res.status(400).json({
                message: 'itemId, siteId, non-zero integer quantity and actor are required'
            });
        }

        const movement = await prisma.movement.create({
            data: {
                itemId,
                siteId,
                quantity,
                actor
            }
        });

        // Calculate updated stock
        const result = await prisma.movement.aggregate({
            where: {
                itemId,
                siteId
            },
            _sum: {
                quantity: true
            }
        });

        const stockOnHand = result._sum.quantity ?? 0;

        // Emit real-time stock update using Socket.io
        const io = req.app.get('io');

        if (io) {
            io.emit('stock-update', {
                itemId,
                siteId,
                stockOnHand,
                movement
            });
        }

        return res.status(201).json({
            message: 'Stock movement created successfully',
            movement,
            stockOnHand
        });

    } catch (error) {
        console.error('Movement creation error:', error);
        return res.status(500).json({
            message: 'Internal server error'
        });
    }
});

// GET: Calculate stock on hand
router.get('/stock/:itemId/:siteId', async (req: Request, res: Response) => {
    try {
        const itemId = String(req.params.itemId ?? '');
        const siteId = String(req.params.siteId ?? '');

        if (!itemId || !siteId) {
            return res.status(400).json({
                message: 'itemId and siteId are required'
            });
        }

        const result = await prisma.movement.aggregate({
            where: {
                itemId,
                siteId
            },
            _sum: {
                quantity: true
            }
        });

        return res.status(200).json({
            itemId,
            siteId,
            stockOnHand: result._sum?.quantity ?? 0
        });

    } catch (error) {
        console.error('Stock calculation error:', error);
        return res.status(500).json({
            message: 'Internal server error'
        });
    }
});

// Reject attempts to modify or delete movements
router.all('/:id', (req: Request, res: Response) => {
    if (['PUT', 'PATCH', 'DELETE'].includes(req.method)) {
        return res.status(405).json({
            message: 'Stock movements are immutable. Create a new movement instead.'
        });
    }

    return res.status(404).json({
        message: 'Route not found'
    });
});

export default router;
