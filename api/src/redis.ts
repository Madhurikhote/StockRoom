import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const redisUrl = process.env.REDIS_URL;

const redisClient = createClient(
    redisUrl
        ? {
              url: redisUrl,
              socket: {
                  reconnectStrategy: false,
              },
          }
        : {
              url: 'redis://localhost:6379',
              socket: {
                  reconnectStrategy: false,
              },
          }
);

redisClient.on('error', (err) => {
    if (redisUrl) {
        console.error('Redis Error:', err);
    }
});

export default redisClient;
