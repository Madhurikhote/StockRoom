import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pool from './db';
import redisClient from './redis';
dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 5000;

app.get('/health', (req, res) => {
    res.json({
        message: 'StockRoom Backend is running!',
        status: 'Success'
    });
});
app.get('/db-test', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT current_database()'
        );

        res.json({
            message: 'PostgreSQL connected successfully!',
            database: result.rows[0].current_database
        });
    } catch (error) {
        console.error('Database connection failed:', error);

        res.status(500).json({
            message: 'Database connection failed'
        });
    }
});
app.get('/redis-test', async (req, res) => {
    try {
        await redisClient.set('stockroom_test', 'Redis is working!');

        const value = await redisClient.get('stockroom_test');

        res.json({
            message: 'Redis connected successfully!',
            data: value
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Redis connection failed'
        });
    }
});
const startServer = async () => {
    try {
        await redisClient.connect();

        console.log('Redis connected successfully!');

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Server startup failed:', error);
        process.exit(1);
    }
};

startServer();

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});