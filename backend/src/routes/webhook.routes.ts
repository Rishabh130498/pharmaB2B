import { Router } from 'express';
import { handleRazorpayWebhook } from '../controllers/webhook.controller';

const router = Router();

// Public webhook receiver for Razorpay payments
router.post('/razorpay', handleRazorpayWebhook);

export default router;
