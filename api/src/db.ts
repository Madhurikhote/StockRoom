import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL;
const useSsl =
    process.env.DATABASE_SSL === 'true' ||
    (connectionString ? !connectionString.includes('localhost') && !connectionString.includes('127.0.0.1') : false);

const pool = connectionString
    ? new Pool({
          connectionString,
          ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      })
    : new Pool({
          user: process.env.PGUSER || 'stockroom',
          host: process.env.PGHOST || 'localhost',
          database: process.env.PGDATABASE || 'stockroom_db',
          password: process.env.PGPASSWORD || 'stockroom123',
          port: Number(process.env.PGPORT) || 5432,
          ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      });

pool.on('connect', () => {
    console.log('PostgreSQL connected successfully!');
});

pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL error:', err);
});

export default pool;
