import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes';
import retailerRoutes from './routes/retailer.routes';
import distributorRoutes from './routes/distributor.routes';

import adminRoutes from './routes/admin.routes';
import orderRoutes from './routes/order.routes';
import webhookRoutes from './routes/webhook.routes';
import userRoutes from './routes/user.routes';
import uploadRoutes from './routes/upload.routes';

import path from 'path';

dotenv.config();

const app = express();

// Serve static uploads folder
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Security and standard Express middleware
app.use(helmet());
app.use(cors({
  origin: '*', // Allow all origins during development
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({
  verify: (req: any, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true }));

// Routing mounts
app.use('/auth', authRoutes);
app.use('/retailer', retailerRoutes);
app.use('/retailer', orderRoutes);
app.use('/distributor', distributorRoutes);
app.use('/admin', adminRoutes);
app.use('/webhooks', webhookRoutes);
app.use('/user', userRoutes);
app.use('/upload', uploadRoutes);

import packageJson from '../package.json';

// Base health check route
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ success: true, message: 'Server is running healthily.' });
});

// Version route
app.get('/version', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    version: packageJson.version,
    name: packageJson.name,
  });
});

// 404 Route handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Resource not found: ${req.method} ${req.url}`
    }
  });
});

// Global error handler middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled Server Error:', err);

  const statusCode = err.status || err.statusCode || 500;
  
  res.status(statusCode).json({
    success: false,
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message: err.message || 'An unexpected error occurred. Please try again later.'
    }
  });
});

export default app;
