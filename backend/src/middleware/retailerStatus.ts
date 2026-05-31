import { Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AuthenticatedRequest } from './auth';

/**
 * Middleware to check retailer accountStatus and restrict access accordingly
 */
export async function retailerStatusMiddleware(
  req: AuthenticatedRequest,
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

    // This middleware only acts on RETAILER roles. Admins and Distributors bypass status checks.
    if (user.role !== 'RETAILER') {
      return next();
    }

    const retailer = await prisma.retailer.findUnique({
      where: { userId: user.id },
    });

    const isSignupRoute = req.path === '/signup' && req.method === 'POST';
    const isProfileRoute = req.path === '/profile' && req.method === 'GET';

    if (!retailer) {
      // User role is RETAILER but has no Retailer record -> Status is NOT_SIGNED_UP
      if (isSignupRoute) {
        return next();
      }
      return res.status(403).json({
        success: false,
        error: {
          code: 'REGISTRATION_REQUIRED',
          message: 'Retailer registration profile is required to access this resource.',
        },
      });
    }

    // Block rejected accounts except for their own profile lookup
    if (retailer.accountStatus === 'REJECTED') {
      if (isProfileRoute) {
        return next();
      }
      return res.status(403).json({
        success: false,
        error: {
          code: 'ACCOUNT_REJECTED',
          message: `Your retailer account has been rejected. Reason: ${
            retailer.drugLicenseRejectReason || 'Verification failed.'
          }`,
        },
      });
    }

    // Pending accounts can browse profiles and catalogs, but cannot create checkouts/orders
    if (retailer.accountStatus === 'PENDING') {
      // Block POST requests to place order (e.g. /retailer/order)
      const isOrderPost = req.path === '/order' && req.method === 'POST';
      if (isOrderPost) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'ACCOUNT_PENDING',
            message: 'Your account is under KYC review. Order checkout is disabled.',
          },
        });
      }
      return next();
    }

    // Verified accounts are allowed to proceed
    if (retailer.accountStatus === 'VERIFIED') {
      return next();
    }

    return res.status(403).json({
      success: false,
      error: {
        code: 'ACCESS_DENIED',
        message: 'Invalid account status',
      },
    });
  } catch (error) {
    next(error);
  }
}
