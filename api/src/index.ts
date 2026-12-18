
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pool from './db';
import redisClient from './redis';
dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use('/movements', movementRoutes);
const PORT = Number(process.env.PORT) || 5000;

const PORT = 5000;

app.get('/health', (req, res) => {
    res.json({
        message: 'StockRoom Backend is running!',
        status: 'Success',
    });
});
app.get('/db-test', async (req, res) => {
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
app.get('/redis-test', async (req, res) => {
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
    } catch (error) {
        console.error('Server startup failed:', error);
        process.exit(1);
    }
};

startServer();
