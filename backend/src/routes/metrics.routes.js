import express from 'express';
import { trackVisit, getMetrics } from '../controllers/metrics.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { createRateLimiter } from '../middlewares/rateLimit.middleware.js';

const router = express.Router();
const visitLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 60 });

router.post('/visit', visitLimiter, trackVisit);
router.get('/', requireAuth, getMetrics);

export default router;
