import { Router, Response } from 'express';
import { getPresignedUrl } from '../utils/upload';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth';

const router = Router();

// Apply auth middleware
router.use(authMiddleware);

/**
 * Generate a presigned R2 upload URL
 * POST /upload/presigned-url
 */
router.post('/presigned-url', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { filename, contentType } = req.body;
    if (!filename || !contentType) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Both filename and contentType are required parameters',
        },
      });
    }

    // Call utility to generate uploadUrl and publicUrl
    const result = await getPresignedUrl(filename, contentType);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err: any) {
    console.error('Error generating presigned upload URL:', err.message);
    return res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: err.message || 'Could not generate upload signature',
      },
    });
  }
});

export default router;
