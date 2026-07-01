import dotenv from 'dotenv';
// Load environment variables first
dotenv.config();

import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import fs from 'fs';

import rootRouter from './routes';
import { initSocket } from './sockets/socketManager';
import { cookieParserMiddleware } from './middleware/cookieParser';
import { errorMiddleware } from './middleware/errorMiddleware';
import { apiRateLimiter } from './middleware/rateLimiter';

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 5000;

// Ensure upload folders exist
const ensureUploadsDirs = () => {
  const folders = ['uploads', 'uploads/photos', 'uploads/documents'];
  folders.forEach((folder) => {
    const dirPath = path.join(__dirname, '../', folder);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  });
};
ensureUploadsDirs();

// Security Middlewares
app.use(helmet({
  crossOriginResourcePolicy: false, // Allow client to fetch static files (like uploaded photos)
}));

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

// Body Parsers & Cookie Parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParserMiddleware);

// Serve static uploaded assets
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Global API rate limit
app.use('/api', apiRateLimiter, rootRouter);

// Base route health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date() });
});

// Central Error Interceptor
app.use(errorMiddleware);

// Initialize Socket.IO
initSocket(server);

// Start server
server.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(`🚀 EMS API Server running on port ${PORT}`);
  console.log(`🔧 Environment: ${process.env.NODE_ENV}`);
  console.log(`=========================================`);
});
