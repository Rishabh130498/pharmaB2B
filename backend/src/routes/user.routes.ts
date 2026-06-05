import { Router, Response } from 'express';
import { prisma } from '../config/database';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth';

const router = Router();

// Apply auth middleware to all routes
router.use(authMiddleware);

/**
 * Register FCM Token
 * POST /user/fcm-token
 */
router.post('/fcm-token', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'FCM token is required',
        },
      });
    }

    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'User identity could not be verified',
        },
      });
    }

    // Save FCM Token to user model in PostgreSQL
    await prisma.user.update({
      where: { id: userId },
      data: { fcmToken: token },
    });

    console.log(`[BACKEND] FCM Token registered for User: ${userId}`);

    return res.status(200).json({
      success: true,
      message: 'FCM token registered successfully',
    });
  } catch (err: any) {
    console.error('Error saving FCM Token:', err.message);
    return res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Could not register notification token',
      },
    });
  }
});

/**
 * Clear FCM Token on logout
 * POST /user/fcm-token/delete
 */
router.post('/fcm-token/delete', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'User identity could not be verified',
        },
      });
    }

    // Clear FCM token in database
    await prisma.user.update({
      where: { id: userId },
      data: { fcmToken: null },
    });

    console.log(`[BACKEND] FCM Token deleted for User: ${userId}`);

    return res.status(200).json({
      success: true,
      message: 'FCM token cleared successfully',
    });
  } catch (err: any) {
    console.error('Error deleting FCM Token:', err.message);
    return res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Could not delete notification token',
      },
    });
  }
});

export default router;
