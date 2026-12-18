import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pool from './db';
import redisClient from './redis';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT) || 5000;

async function ensureStagingTables() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS staging_users (
            id SERIAL PRIMARY KEY,
            email VARCHAR(255) UNIQUE NOT NULL,
            name VARCHAR(120) NOT NULL,
            role VARCHAR(50) NOT NULL DEFAULT 'member',
            created_at TIMESTAMP DEFAULT NOW()
        );
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS stock_items (
            id SERIAL PRIMARY KEY,
            sku VARCHAR(60) UNIQUE NOT NULL,
            name VARCHAR(160) NOT NULL,
            quantity INTEGER NOT NULL DEFAULT 0,
            location VARCHAR(120) NOT NULL DEFAULT 'Main Store',
            updated_at TIMESTAMP DEFAULT NOW()
        );
    `);

    await pool.query(`
        INSERT INTO staging_users (email, name, role)
        VALUES
            ('team@stockroom.local', 'StockRoom Staging Team', 'admin'),
            ('solomon@stockroom.local', 'Solomon Johnson Oluwaseun', 'lead')
        ON CONFLICT (email) DO NOTHING;
    `);

    await pool.query(`
        INSERT INTO stock_items (sku, name, quantity, location)
        VALUES
            ('SR-101', 'Thermal Receipt Rolls (Pack)', 45, 'Store A'),
            ('SR-102', 'Barcode Scanner Gun', 12, 'Main StockRoom'),
            ('SR-103', 'Inventory Counting Bins', 80, 'Store B')
        ON CONFLICT (sku) DO NOTHING;
    `);
}

async function performStagingLogin(rawEmail?: unknown) {
    await ensureStagingTables();
    const email = String(rawEmail || 'team@stockroom.local').trim().toLowerCase();

    const userResult = await pool.query(
        'SELECT id, email, name, role, created_at FROM staging_users WHERE email = $1',
        [email]
    );

    let user = userResult.rows[0];
    if (!user) {
        const derivedName = email.split('@')[0] || 'Team Member';
        const inserted = await pool.query(
            `INSERT INTO staging_users (email, name, role)
             VALUES ($1, $2, 'member')
             ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
             RETURNING id, email, name, role, created_at`,
            [email, derivedName]
        );
        user = inserted.rows[0];
    }

    const itemsResult = await pool.query(
        'SELECT id, sku, name, quantity, location, updated_at FROM stock_items ORDER BY id ASC'
    );

    return {
        message: 'Logged in to StockRoom staging',
        authenticated: true,
        user,
        dataCount: itemsResult.rows.length,
        records: itemsResult.rows,
    };
}

app.get('/health', (_req, res) => {
    res.json({
        message: 'StockRoom Backend is running!',
        status: 'Success',
    });
});

app.get('/db-test', async (_req, res) => {
    try {
        const result = await pool.query('SELECT current_database()');

        res.json({
            message: 'PostgreSQL connected successfully!',
            database: result.rows[0].current_database,
        });
    } catch (error) {
        console.error('Database connection failed:', error);

        res.status(500).json({
            message: 'Database connection failed',
        });
    }
});

app.get('/api/auth/login', async (req, res) => {
    try {
        const payload = await performStagingLogin(req.query?.email);
        res.json(payload);
    } catch (error) {
        console.error('Staging login failed:', error);
        res.status(500).json({
            message: 'Staging login failed',
        });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const payload = await performStagingLogin(req.body?.email);
        res.json(payload);
    } catch (error) {
        console.error('Staging login failed:', error);
        res.status(500).json({
            message: 'Staging login failed',
        });
    }
});

app.get('/api/data', async (_req, res) => {
    try {
        await ensureStagingTables();
        const usersResult = await pool.query(
            'SELECT id, email, name, role, created_at FROM staging_users ORDER BY id ASC'
        );
        const itemsResult = await pool.query(
            'SELECT id, sku, name, quantity, location, updated_at FROM stock_items ORDER BY id ASC'
        );

        res.json({
            message: 'Database records retrieved successfully',
            users: usersResult.rows,
            stockItems: itemsResult.rows,
        });
    } catch (error) {
        console.error('Failed to fetch database records:', error);
        res.status(500).json({
            message: 'Failed to fetch database records',
        });
    }
});

app.get('/redis-test', async (_req, res) => {
    try {
        await redisClient.set('stockroom_test', 'Redis is working!');
        const value = await redisClient.get('stockroom_test');

        res.json({
            message: 'Redis connected successfully!',
            data: value,
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Redis connection failed',
        });
    }
});

const startServer = async () => {
    try {
        await redisClient.connect();
        console.log('Redis connected successfully!');
    } catch (error) {
        console.warn('Redis connection failed on startup (continuing without Redis):', error);
    }

    try {
        await ensureStagingTables();
        console.log('Staging PostgreSQL tables ready.');
    } catch (error) {
        console.warn('Could not initialize staging tables on startup (will retry on request):', error);
    }

    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
};

startServer();
