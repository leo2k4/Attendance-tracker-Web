import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { router } from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

export const app = express();

app.use(helmet());
app.use(cors({
  origin: env.clientUrl.split(',').map((origin) => origin.trim().replace(/\/+$/, '')).filter(Boolean),
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.post('/api/classes/:id/import/confirm', express.json({ limit: '4mb' }));
app.use(express.json());
app.use('/api', router);
app.use((_req, _res, next) => {
  next(Object.assign(new Error('Không tìm thấy đường dẫn'), { status: 404 }));
});
app.use(errorHandler);
