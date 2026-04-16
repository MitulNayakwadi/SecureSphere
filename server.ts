import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import cors from 'cors';
import dotenv from 'dotenv';

// Routes
import reportRoutes from './server/routes/report';
import lensRoutes from './server/routes/lens';
import linkRoutes from './server/routes/link';
import qrRoutes from './server/routes/qr';
import searchRoutes from './server/routes/search';
import imageSearchRoutes from './server/routes/image-search';
import chatRoutes from './server/routes/chat';
import proxyRoutes from './server/routes/proxy';
import mapsRoutes from './server/routes/maps';

dotenv.config();

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception thrown:', err);
  process.exit(1);
});

console.log('Initializing SecureSphere server...');

// Ensure uploads directory exists
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  try {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log('Created uploads directory');
  } catch (err) {
    console.error('Failed to create uploads directory:', err);
  }
}

async function startServer() {
  console.log('Starting server function...');
  try {
    const app = express();
    const PORT = 3000;

    app.use(cors());
    app.use(express.json());

    // API Routes - Move to top for priority
    console.log('Registering API routes...');
    app.use('/api/report', reportRoutes);
    app.use('/api/lens', lensRoutes);
    app.use('/api/link', linkRoutes);
    app.use('/api/qr', qrRoutes);
    app.use('/api/search', searchRoutes);
    app.use('/api/image-search', imageSearchRoutes);
    app.use('/api/chat', chatRoutes);
    app.use('/api/proxy', proxyRoutes);
    app.use('/api/maps', mapsRoutes);

    // Request logging
    app.use((req, res, next) => {
      console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
      next();
    });

    // Health check route
    app.get('/api/health', (req, res) => {
      res.json({ status: 'ok', time: new Date().toISOString() });
    });

    app.get('/api/ping', (req, res) => {
      res.json({ message: 'pong' });
    });

    // Vite middleware for development
    if (process.env.NODE_ENV !== 'production') {
      console.log('Setting up Vite middleware...');
      const vite = await createViteServer({
        root: process.cwd(),
        server: {
          middlewareMode: true,
        },
        appType: 'spa',
      });
      app.use(vite.middlewares);
      console.log('Vite middleware ready');
    } else {
      console.log('Production mode: serving static files');
      const distPath = path.join(process.cwd(), 'dist');
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`>>> SecureSphere Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('CRITICAL: Failed to start server:', error);
    process.exit(1);
  }
}

startServer().catch(err => {
  console.error('Unhandled error in startServer:', err);
});
