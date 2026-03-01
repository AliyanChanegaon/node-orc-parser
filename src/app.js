import express from 'express';
import patentRoutes from './routes/patentRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import logger from './utils/logger.js';
import cors from "cors";

const app = express();

app.use(cors());
// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/patents', patentRoutes);

// Error handlers
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
