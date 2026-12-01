import express from 'express';
import { subscribe, unsubscribe, getVapidPublicKey } from '../controllers/push.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

const router = express.Router();

router.get('/vapidPublicKey', requireAuth, getVapidPublicKey);
router.post('/subscribe', requireAuth, subscribe);
router.post('/unsubscribe', requireAuth, unsubscribe);

export default router;
