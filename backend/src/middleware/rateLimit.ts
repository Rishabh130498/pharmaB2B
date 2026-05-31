import { Request, Response, NextFunction } from 'express';
import { redis } from '../config/redis';

export async function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const { mobile } = req.body;
    if (!mobile) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Mobile number is required'
        }
      });
    }

    const key = `otp:${mobile}`;
    const attempts = await redis.get<number>(key);

    if (attempts !== null && attempts >= 3) {
      return res.status(429).json({
        success: false,
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: 'Too many OTP attempts. Maximum 3 requests allowed per 10 minutes.'
        }
      });
    }

    // Increment count
    const current = await redis.incr(key);
    if (current === 1) {
      await redis.expire(key, 600); // 10 minutes
    }

    next();
  } catch (error) {
    next(error);
  }
}
