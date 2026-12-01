import { Router } from 'express';
import { submitLead, getLeads, updateLeadStatus, emptyTrash } from '../controllers/leads.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { createRateLimiter } from '../middlewares/rateLimit.middleware.js';

const router = Router();
const submitLeadLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: 'Has enviado demasiados mensajes recientemente. Intenta nuevamente más tarde.'
});

// Public route to submit a lead from the portfolio
router.post('/', submitLeadLimiter, submitLead);

// Protected routes for the CRM
router.get('/', requireAuth, getLeads);
router.patch('/:id', requireAuth, updateLeadStatus);
router.delete('/trash', requireAuth, emptyTrash);

export default router;
