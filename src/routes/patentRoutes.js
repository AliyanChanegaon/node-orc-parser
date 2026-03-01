import express from 'express';
import { processPages } from '../services/patentService.js';
import { validateExtractRequest } from '../middleware/validator.js';
import logger from '../utils/logger.js';

const router = express.Router();

/**
 * POST /api/patents/extract
 * Extract patents from pages
 */
router.post('/extract', validateExtractRequest, async (req, res, next) => {
  try {
    const results = await processPages(req.body);
    
    res.json({
      success: true,
      results
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/patents/health
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

export default router;
