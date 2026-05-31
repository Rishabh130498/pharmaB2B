import { Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AuthenticatedRequest } from './auth';

export interface DistributorRequest extends AuthenticatedRequest {
  distributorId?: string;
}

/**
 * Middleware to verify user is an active distributor and append distributorId to the request
 */
export async function distributorGuard(
  req: DistributorRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'User authentication required',
        },
      });
    }

    // Verify user role
    if (user.role !== 'DISTRIBUTOR') {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Access denied. Distributor role permissions required.',
        },
      });
    }

    // Verify distributor record exists and is active in database
    const distributor = await prisma.distributor.findUnique({
      where: { userId: user.id },
    });

    if (!distributor) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'REGISTRATION_REQUIRED',
          message: 'Distributor profile has not been registered yet.',
        },
      });
    }

    if (!distributor.isActive) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'ACCOUNT_INACTIVE',
          message: 'This distributor profile is currently suspended.',
        },
      });
    }

    // Attach distributor record ID (not user UUID) to the request object
    req.distributorId = distributor.id;

    next();
  } catch (error) {
    next(error);
  }
}
