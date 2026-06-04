import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { redis } from '../config/redis';
import { verifyGstin } from '../services/gst.service';
import { AuthenticatedRequest } from '../middleware/auth';
import { AccountStatus, Prisma } from '@prisma/client';

// Signup validation schema
const signupBodySchema = z.object({
  storeName: z.string().min(2, 'Store name must be between 2 and 100 characters').max(100),
  proprietorName: z.string().min(2, 'Proprietor name must be between 2 and 100 characters').max(100),
  address: z.string().min(10, 'Address must be between 10 and 300 characters').max(300),
  pincode: z.string().regex(/^313\d{3}$/, 'Pincode must be a valid Udaipur series code (starts with 313)'),
  gstin: z.string().length(15, 'GSTIN must be exactly 15 characters long'),
  drugLicenseUrl: z.string().url('Drug license must be a valid URL link'),
  bankAccount: z.string().regex(/^\d{9,18}$/, 'Bank account must be between 9 and 18 digits').optional().or(z.literal('')),
  upiId: z.string().regex(/^[\w.-]+@[\w.-]+$/, 'Invalid UPI ID format').optional().or(z.literal('')),
});

/**
 * Register a new retailer profile
 */
export async function signup(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
      });
    }

    // Verify retailer profile doesn't already exist
    const existingRetailer = await prisma.retailer.findUnique({
      where: { userId: user.id },
    });

    if (existingRetailer) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'PROFILE_EXISTS',
          message: 'Retailer profile registration has already been submitted for this account.',
        },
      });
    }

    // Validate body
    const parseResult = signupBodySchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parseResult.error.errors[0].message,
        },
      });
    }

    const data = parseResult.data;

    // Verify GSTIN status and scheme
    let verifiedGst;
    try {
      verifiedGst = await verifyGstin(data.gstin);
    } catch (gstError: any) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'GST_VERIFICATION_FAILED',
          message: gstError.message || 'GSTIN verification failed. Please check the GSTIN number.',
        },
      });
    }

    // Overwrite input address with GST official registered address for audit compliance
    const finalAddress = verifiedGst.address || data.address;

    // Execute Postgres registrations inside a transaction
    const retailer = await prisma.$transaction(async (tx) => {
      // 1. Create Retailer
      const newRetailer = await tx.retailer.create({
        data: {
          userId: user.id,
          storeName: data.storeName,
          proprietorName: data.proprietorName,
          legalName: verifiedGst.legalName,
          address: finalAddress,
          pincode: data.pincode,
          gstin: data.gstin,
          drugLicenseUrl: data.drugLicenseUrl,
          bankAccount: data.bankAccount || null,
          upiId: data.upiId || null,
          accountStatus: AccountStatus.PENDING,
        },
      });

      // 2. Map to distributor with ID "1"
      await tx.retailerDistributorMapping.create({
        data: {
          retailerId: newRetailer.id,
          distributorId: '1',
          isDefault: true,
          isActive: true,
        },
      });

      // 3. Initialize credit limit to 0
      await tx.retailerCreditLimit.create({
        data: {
          retailerId: newRetailer.id,
          creditLimit: 0,
          paymentTermDays: 15,
          isBlocked: false,
        },
      });

      return newRetailer;
    });

    // Clean up cached verification records from Redis
    await redis.del(`otp:${user.mobile}`);
    await redis.del(`otp:hash:${user.mobile}`);

    return res.status(201).json({
      success: true,
      data: {
        status: retailer.accountStatus,
        message: 'Account under review. Browse products while you wait.',
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get own retailer profile details
 */
export async function getProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
      });
    }

    const retailer = await prisma.retailer.findUnique({
      where: { userId: user.id },
      include: {
        creditLimit: {
          select: {
            creditLimit: true,
            paymentTermDays: true,
            isBlocked: true,
          },
        },
        creditLedgers: {
          select: {
            orderAmount: true,
            transactionType: true,
          },
        },
      },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'PROFILE_NOT_FOUND',
          message: 'Retailer profile has not been registered yet.',
        },
      });
    }

    let outstanding = new Prisma.Decimal('0.00');
    if (retailer.creditLedgers) {
      for (const entry of retailer.creditLedgers) {
        if (entry.transactionType === 'DEBIT') {
          outstanding = outstanding.add(entry.orderAmount);
        } else {
          outstanding = outstanding.sub(entry.orderAmount);
        }
      }
    }
    const outstandingVal = outstanding.lessThan(0) ? 0 : outstanding.toNumber();

    return res.status(200).json({
      success: true,
      data: {
        id: retailer.id,
        storeName: retailer.storeName,
        proprietorName: retailer.proprietorName,
        legalName: retailer.legalName,
        address: retailer.address,
        pincode: retailer.pincode,
        gstin: retailer.gstin,
        drugLicenseUrl: retailer.drugLicenseUrl,
        accountStatus: retailer.accountStatus,
        creditLimit: retailer.creditLimit,
        outstandingAmount: outstandingVal,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get default distributor's product catalog
 */
export async function getCatalog(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
      });
    }

    const retailer = await prisma.retailer.findUnique({
      where: { userId: user.id },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: { code: 'PROFILE_NOT_FOUND', message: 'Retailer profile not found' },
      });
    }

    if (
      retailer.accountStatus !== AccountStatus.VERIFIED &&
      retailer.accountStatus !== AccountStatus.PENDING
    ) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'ACCESS_DENIED',
          message: 'Retailer account is not verified',
        },
      });
    }

    // Get default mapped distributor
    const mapping = await prisma.retailerDistributorMapping.findFirst({
      where: {
        retailerId: retailer.id,
        isDefault: true,
        isActive: true,
      },
    });

    if (!mapping) {
      return res.status(200).json({
        success: true,
        data: [],
      });
    }

    // Query parameters
    const { search, page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const whereClause: any = {
      distributorId: mapping.distributorId,
      stockStatus: true,
      isActive: true,
    };

    if (search) {
      whereClause.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { salt: { contains: search as string, mode: 'insensitive' } },
        { company: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const products = await prisma.product.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        salt: true,
        company: true,
        packSize: true,
        mrp: true,
        distributorPrice: true,
        schedule: true,
        stockStatus: true,
        imageUrl: true,
      },
      skip,
      take: limitNum,
      orderBy: { name: 'asc' },
    });

    return res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get own retailer credit ledger logs
 */
export async function getLedger(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
      });
    }

    const retailer = await prisma.retailer.findUnique({
      where: { userId: user.id },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: { code: 'PROFILE_NOT_FOUND', message: 'Retailer profile not found' },
      });
    }

    const ledgers = await prisma.creditLedger.findMany({
      where: { retailerId: retailer.id },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: ledgers,
    });
  } catch (error) {
    next(error);
  }
}
