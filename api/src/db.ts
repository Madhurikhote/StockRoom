import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
    user: 'stockroom',
    host: 'localhost',
    database: 'stockroom_db',
    password: 'stockroom123',
    port: 5432,
});

pool.on('connect', () => {
    console.log('PostgreSQL connected successfully!');
});

pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL error:', err);
});

export default pool;