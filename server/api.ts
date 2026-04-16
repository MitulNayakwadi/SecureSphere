import express, { Router } from 'express';
import cors from 'cors';
import reportRoutes from './routes/report';
import linkRoutes from './routes/link';
import qrRoutes from './routes/qr';
import lensRoutes from './routes/lens';
import searchRoutes from './routes/search';

const api = Router();

api.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

api.use('/report', reportRoutes);
api.use('/link', linkRoutes);
api.use('/qr', qrRoutes);
api.use('/lens', lensRoutes);
api.use('/search', searchRoutes);

// Global error handler
api.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('API Error:', err);
  res.status(500).json({ 
    error: 'Internal Server Error', 
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

export default api;
