import { Router } from 'express';
import { login, verifySession } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { createRateLimiter } from '../middlewares/rateLimit.middleware.js';

const router = Router();
const loginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 15,
    message: 'Demasiados intentos de inicio de sesión. Intenta nuevamente en unos minutos.'
});

router.post('/login', loginLimiter, login);
router.get('/session', requireAuth, verifySession);

export default router;
