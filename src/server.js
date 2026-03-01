import app from './app.js';
import client from './client/xApiClient.js';
import config from './config/env.js';
import logger from './utils/logger.js';

const server = app.listen(config.port, () => {
  logger.info(`Patent extractor server running on port ${config.port}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info(`API endpoint: http://localhost:${config.port}/api/patents/extract`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});


process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

export default server;
