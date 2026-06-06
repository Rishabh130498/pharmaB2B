import { Response, NextFunction } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { prisma } from '../config/database';
import { redis } from '../config/redis';
import { verifyGstin } from '../services/gst.service';
import { AuthenticatedRequest } from '../middleware/auth';
import { AccountStatus, Prisma } from '@prisma/client';
import { normalizeMobile } from '../utils/validation';
import { UploadService } from '../services/upload.service';

// Signup validation schema
const signupBodySchema = z.object({
  storeName: z.string().min(2, 'Store name must be between 2 and 100 characters').max(100),
  proprietorName: z.string().min(2, 'Proprietor name must be between 2 and 100 characters').max(100),
  address: z.string().min(10, 'Address must be between 10 and 300 characters').max(300),
  pincode: z.string().regex(/^[1-9]\d{5}$/, 'Pincode must be a valid 6-digit Indian pincode'),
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

    // Resolve mapping distributor
    const forceSingleDistributor = process.env.FORCE_SINGLE_DISTRIBUTOR !== 'false';
    const defaultDistributorId = process.env.DEFAULT_DISTRIBUTOR_ID || '1';
    let mappedDistributorId = defaultDistributorId;

    if (!forceSingleDistributor) {
      const servingDistributor = await prisma.distributor.findFirst({
        where: {
          pincodeCoverage: {
            has: data.pincode,
          },
          isActive: true,
        },
      });

      if (!servingDistributor) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'UNSERVED_PINCODE',
            message: `No distributor delivers to pincode ${data.pincode}.`,
          },
        });
      }
      mappedDistributorId = servingDistributor.id;
    }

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

      // 2. Map to distributor
      await tx.retailerDistributorMapping.create({
        data: {
          retailerId: newRetailer.id,
          distributorId: mappedDistributorId,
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

// Minimal registration form validation schema
const registerBodySchema = z.object({
  storeName: z.string().min(2, 'Store name must be between 2 and 100 characters').max(100),
  proprietorName: z.string().min(2, 'Proprietor name must be between 2 and 100 characters').max(100),
  mobile: z.string().regex(/^(?:\+91|91)?[6-9]\d{9}$/, 'Invalid Indian mobile number'),
  address: z.string().min(10, 'Address must be between 10 and 300 characters').max(300),
  pincode: z.string().regex(/^[1-9]\d{5}$/, 'Pincode must be a valid 6-digit Indian pincode'),
  drugLicenseNo: z.string().min(5, 'Drug license number is too short').max(50),
  drugLicenseFile: z.object({
    filename: z.string().min(1, 'Filename is required'),
    base64: z.string().min(1, 'Base64 data is required'),
  }),
});

/**
 * Public endpoint to request platform access via a minimal registration form
 */
export async function register(req: any, res: Response, next: NextFunction) {
  try {
    const parseResult = registerBodySchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parseResult.error.errors[0].message,
        },
      });
    }

    const { storeName, proprietorName, mobile, address, pincode, drugLicenseNo, drugLicenseFile } = parseResult.data;
    const normalizedMobile = normalizeMobile(mobile);

    // 1. Check if phone number is unique across all roles
    const existingUser = await prisma.user.findUnique({
      where: { mobile: normalizedMobile },
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MOBILE_EXISTS',
          message: 'This mobile number is already registered.',
        },
      });
    }

    // 2. Generate a temporary UUID for user creation
    const tempUserId = crypto.randomUUID();

    // 3. Save file using uploadService.saveFile()
    let relativeFilePath: string;
    try {
      relativeFilePath = await UploadService.saveFile(tempUserId, drugLicenseFile);
    } catch (uploadError: any) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'UPLOAD_FAILED',
          message: uploadError.message || 'Failed to save drug license document.',
        },
      });
    }

    // Resolve mapping distributor
    const forceSingleDistributor = process.env.FORCE_SINGLE_DISTRIBUTOR !== 'false';
    const defaultDistributorId = process.env.DEFAULT_DISTRIBUTOR_ID || '1';
    let mappedDistributorId = defaultDistributorId;

    if (!forceSingleDistributor) {
      const servingDistributor = await prisma.distributor.findFirst({
        where: {
          pincodeCoverage: {
            has: pincode,
          },
          isActive: true,
        },
      });

      if (!servingDistributor) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'UNSERVED_PINCODE',
            message: `No distributor delivers to pincode ${pincode}.`,
          },
        });
      }
      mappedDistributorId = servingDistributor.id;
    }

    // 4. Create User and Retailer in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // 4.1 Create inactive user
      const user = await tx.user.create({
        data: {
          id: tempUserId,
          mobile: normalizedMobile,
          role: 'RETAILER',
          isActive: false,
        },
      });

      // 4.2 Create Retailer
      const retailer = await tx.retailer.create({
        data: {
          userId: user.id,
          storeName,
          proprietorName,
          address,
          pincode,
          drugLicenseUrl: relativeFilePath,
          drugLicenseRejectReason: null,
          accountStatus: 'PENDING',
          profileComplete: false,
        },
      });

      // 4.3 Map to distributor
      await tx.retailerDistributorMapping.create({
        data: {
          retailerId: retailer.id,
          distributorId: mappedDistributorId,
          isDefault: true,
          isActive: true,
        },
      });

      // 4.4 Initialize credit limit to 0
      await tx.retailerCreditLimit.create({
        data: {
          retailerId: retailer.id,
          creditLimit: 0,
          paymentTermDays: 15,
          isBlocked: false,
        },
      });

      return retailer;
    });

    return res.status(201).json({
      success: true,
      data: {
        status: result.accountStatus,
        message: 'Registration submitted successfully. Pending distributor verification.',
      },
    });
  } catch (err) {
    next(err);
  }
}

// Complete Profile schema
const completeProfileSchema = z.object({
  email: z.string().email('Invalid email address format'),
  gstin: z.string().length(15, 'GSTIN must be exactly 15 characters long'),
  gstCertificateFile: z.object({
    filename: z.string().min(1, 'Filename is required'),
    base64: z.string().min(1, 'Base64 data is required'),
  }).optional(),
});

/**
 * Endpoint for a verified retailer to complete their profile (Email, GST, GST Certificate)
 */
export async function completeProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
      });
    }

    const parseResult = completeProfileSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parseResult.error.errors[0].message,
        },
      });
    }

    const { email, gstin, gstCertificateFile } = parseResult.data;

    const retailer = await prisma.retailer.findUnique({
      where: { userId: user.id },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: { code: 'PROFILE_NOT_FOUND', message: 'Retailer profile not found' },
      });
    }

    let gstCertificateUrl: string | null = null;
    if (gstCertificateFile) {
      try {
        gstCertificateUrl = await UploadService.saveFile(retailer.userId, gstCertificateFile);
      } catch (uploadError: any) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'UPLOAD_FAILED',
            message: uploadError.message || 'Failed to save GST certificate document.',
          },
        });
      }
    }

    // Update retailer profile
    await prisma.retailer.update({
      where: { id: retailer.id },
      data: {
        email,
        gstin,
        gstCertificateUrl,
        profileComplete: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Retailer profile completed successfully.',
    });
  } catch (error) {
    next(error);
  }
}
