import { Router } from 'express';
import { sendOtp, verifyOtp, refresh } from '../controllers/auth.controller';
import { rateLimitMiddleware } from '../middleware/rateLimit';

const router = Router();

// Route for sending OTP with rate limiting middleware
router.post('/otp/send', rateLimitMiddleware, sendOtp);

// Route for verifying OTP
router.post('/otp/verify', verifyOtp);

// Route for refreshing the JWT access token
router.post('/refresh', refresh);

export default router;
