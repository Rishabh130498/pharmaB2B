import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { sendPushNotification } from '../services/notification.service';
import { AuthenticatedRequest } from '../middleware/auth';
import { AccountStatus, OrderStatus, PaymentStatus, UserRole } from '@prisma/client';
import { Prisma } from '@prisma/client';

// Reject body validation schema
const rejectBodySchema = z.object({
  reason: z.enum(['LICENSE_EXPIRED', 'GST_MISMATCH', 'BLURRY_DOCUMENT', 'OTHER']),
  customMessage: z.string().optional().nullable(),
});

// Distributor update schema
const distributorUpdateSchema = z.object({
  businessName: z.string().min(2, 'Business name is required').max(200),
  address: z.string().min(10, 'Address must be at least 10 characters'),
  pincodeCoverage: z.array(z.string().regex(/^\d{6}$/, 'Pincodes must be exactly 6 digits')),
  isActive: z.boolean(),
});

// Credit override schema
const creditOverrideSchema = z.object({
  creditLimit: z.number().min(0, 'Credit limit must be positive').max(500000, 'Limit capped at 500,000'),
  isBlocked: z.boolean(),
});

/**
 * Get list of retailers with filters, search, and outstanding balance math
 */
export async function getRetailers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { status, page = '1', limit = '10', search } = req.query;
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const whereClause: any = {};

    // Map query status filter
    if (status && status !== 'ALL') {
      whereClause.accountStatus = status as AccountStatus;
    }

    // Dynamic search filtering
    if (search) {
      whereClause.OR = [
        { storeName: { contains: search as string, mode: 'insensitive' } },
        { proprietorName: { contains: search as string, mode: 'insensitive' } },
        { gstin: { contains: search as string, mode: 'insensitive' } },
        { user: { mobile: { contains: search as string } } },
      ];
    }

    const [retailers, count] = await prisma.$transaction([
      prisma.retailer.findMany({
        where: whereClause,
        include: {
          user: { select: { mobile: true } },
          creditLimit: { select: { creditLimit: true } },
          creditLedgers: { select: { orderAmount: true, transactionType: true } },
        },
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.retailer.count({ where: whereClause }),
    ]);

    // Format results with computed outstanding balance values
    const formatted = retailers.map((r) => {
      let outstanding = new Prisma.Decimal('0.00');
      for (const entry of r.creditLedgers) {
        if (entry.transactionType === 'DEBIT') {
          outstanding = outstanding.add(entry.orderAmount);
        } else {
          outstanding = outstanding.sub(entry.orderAmount);
        }
      }
      const outstandingVal = outstanding.lessThan(0) ? 0 : outstanding.toNumber();

      return {
        id: r.id,
        storeName: r.storeName,
        proprietorName: r.proprietorName,
        mobile: r.user.mobile,
        gstin: r.gstin,
        pincode: r.pincode,
        accountStatus: r.accountStatus,
        drugLicenseStatus: r.drugLicenseStatus,
        createdAt: r.createdAt,
        creditLimit: r.creditLimit ? r.creditLimit.creditLimit.toNumber() : 0,
        outstandingAmount: outstandingVal,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        retailers: formatted,
        count,
        totalPages: Math.ceil(count / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get detailed retailer dossier dossier containing credit limits, history, and last 10 orders
 */
export async function getRetailer(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const retailer = await prisma.retailer.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, mobile: true, isActive: true } },
        creditLimit: true,
        creditLedgers: { select: { orderAmount: true, transactionType: true } },
        orders: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            totalAmount: true,
            status: true,
            paymentStatus: true,
            createdAt: true,
          },
        },
      },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: { code: 'RETAILER_NOT_FOUND', message: 'Retailer not found' },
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
        ...retailer,
        outstandingAmount: outstandingVal,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Approve retailer registration (Sets default limit 30,000)
 */
export async function verifyRetailer(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const adminUserId = req.user?.id;

    if (!adminUserId) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Admin session required' },
      });
    }

    // Verify retailer exists and status is PENDING
    const retailer = await prisma.retailer.findUnique({
      where: { id },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: { code: 'RETAILER_NOT_FOUND', message: 'Retailer not found' },
      });
    }

    if (retailer.accountStatus !== AccountStatus.PENDING) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_STATUS',
          message: `Retailer status is currently ${retailer.accountStatus}. Only PENDING accounts can be verified.`,
        },
      });
    }

    // Perform verification updates inside a SQL transaction
    await prisma.$transaction(async (tx) => {
      // 1. Update Retailer verification fields
      await tx.retailer.update({
        where: { id },
        data: {
          accountStatus: AccountStatus.VERIFIED,
          drugLicenseStatus: AccountStatus.VERIFIED,
          verifiedBy: adminUserId,
          verifiedAt: new Date(),
        },
      });

      // 2. Set default credit limits (30,000 INR, 15 payment terms)
      await tx.retailerCreditLimit.upsert({
        where: { retailerId: id },
        update: {
          creditLimit: new Prisma.Decimal('30000.00'),
          paymentTermDays: 15,
          isBlocked: false,
        },
        create: {
          retailerId: id,
          creditLimit: new Prisma.Decimal('30000.00'),
          paymentTermDays: 15,
          isBlocked: false,
        },
      });
    });

    // Send push notification to retailer
    try {
      await sendPushNotification(
        retailer.userId,
        'Account Verified! 🎉',
        'Your account is verified. Start ordering now!'
      );
    } catch (pushErr: any) {
      console.error('Failed to dispatch verification push alert:', pushErr.message);
    }

    return res.status(200).json({
      success: true,
      message: 'Retailer verified successfully, credit limits configured.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Reject retailer registration profile
 */
export async function rejectRetailer(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const parseResult = rejectBodySchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parseResult.error.errors[0].message,
        },
      });
    }

    const { reason, customMessage } = parseResult.data;

    const retailer = await prisma.retailer.findUnique({
      where: { id },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: { code: 'RETAILER_NOT_FOUND', message: 'Retailer not found' },
      });
    }

    if (retailer.accountStatus !== AccountStatus.PENDING) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_STATUS',
          message: 'Only PENDING accounts can be rejected.',
        },
      });
    }

    // Format reject description
    const rejectReasonText = reason === 'OTHER' ? customMessage || 'Rejected' : reason;

    await prisma.retailer.update({
      where: { id },
      data: {
        accountStatus: AccountStatus.REJECTED,
        drugLicenseStatus: AccountStatus.REJECTED,
        drugLicenseRejectReason: rejectReasonText,
      },
    });

    // Send push notification detailing rejection reason
    try {
      await sendPushNotification(
        retailer.userId,
        'Account Verification Rejected',
        `Verification failed: ${rejectReasonText.replace(/_/g, ' ')}`
      );
    } catch (pushErr: any) {
      console.error('Failed to dispatch rejection push alert:', pushErr.message);
    }

    return res.status(200).json({
      success: true,
      message: 'Retailer registration rejected successfully.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * List orders across B2B platform with search filters
 */
export async function getOrders(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const {
      distributorId,
      retailerId,
      status,
      paymentStatus,
      dateFrom,
      dateTo,
      page = '1',
      limit = '10',
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const whereClause: any = {};

    if (distributorId) whereClause.distributorId = distributorId as string;
    if (retailerId) whereClause.retailerId = retailerId as string;
    if (status) whereClause.status = status as OrderStatus;
    if (paymentStatus) whereClause.paymentStatus = paymentStatus as PaymentStatus;

    if (dateFrom || dateTo) {
      whereClause.createdAt = {};
      if (dateFrom) whereClause.createdAt.gte = new Date(dateFrom as string);
      if (dateTo) whereClause.createdAt.lte = new Date(dateTo as string);
    }

    const [orders, count] = await prisma.$transaction([
      prisma.order.findMany({
        where: whereClause,
        include: {
          retailer: { select: { storeName: true } },
          distributor: { select: { businessName: true } },
          items: { select: { id: true } },
        },
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.order.count({ where: whereClause }),
    ]);

    const formatted = orders.map((o) => ({
      orderId: o.id,
      retailerName: o.retailer.storeName,
      distributorName: o.distributor.businessName,
      totalAmount: o.totalAmount.toNumber(),
      status: o.status,
      paymentStatus: o.paymentStatus,
      paymentMethod: o.paymentMethod,
      createdAt: o.createdAt,
      itemCount: o.items.length,
    }));

    return res.status(200).json({
      success: true,
      data: {
        orders: formatted,
        count,
        totalPages: Math.ceil(count / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get comprehensive order file audit details
 */
export async function getOrder(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        retailer: true,
        distributor: true,
        items: {
          include: {
            product: true,
          },
        },
        payments: true,
        creditLedgers: true,
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        error: { code: 'ORDER_NOT_FOUND', message: 'Order not found' },
      });
    }

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get Admin dashboard metrics KPIs
 */
export async function getDashboardKpis(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    // 1. Total retailers count
    const totalRetailers = await prisma.retailer.count();

    // 2. Pending verification queue size
    const pendingVerifications = await prisma.retailer.count({
      where: { accountStatus: AccountStatus.PENDING },
    });

    // 3. Today's orders count
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayOrders = await prisma.order.count({
      where: {
        createdAt: { gte: startOfToday },
      },
    });

    // 4. Active orders in progress
    const activeOrders = await prisma.order.count({
      where: {
        NOT: [{ status: OrderStatus.DELIVERED }, { status: OrderStatus.CANCELLED }],
      },
    });

    // 5. Total revenue (Delivered amount this month)
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const revenueSum = await prisma.order.aggregate({
      where: {
        status: OrderStatus.DELIVERED,
        createdAt: { gte: startOfMonth },
      },
      _sum: { totalAmount: true },
    });
    const totalRevenue = revenueSum._sum.totalAmount?.toNumber() || 0;

    // 6. Overdue amount summation
    const unpaidOrders = await prisma.order.findMany({
      where: {
        paymentStatus: { not: PaymentStatus.PAID },
        status: { not: OrderStatus.CANCELLED },
      },
      include: {
        retailer: {
          include: {
            creditLimit: { select: { paymentTermDays: true } },
          },
        },
      },
    });

    let overdueAmount = new Prisma.Decimal('0.00');
    const now = new Date();

    for (const order of unpaidOrders) {
      const termDays = order.retailer.creditLimit?.paymentTermDays || 15;
      const dueDate = new Date(order.createdAt);
      dueDate.setDate(dueDate.getDate() + termDays);

      if (now > dueDate) {
        overdueAmount = overdueAmount.add(order.totalAmount);
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        totalRetailers,
        pendingVerifications,
        todayOrders,
        activeOrders,
        totalRevenue,
        overdueAmount: overdueAmount.toNumber(),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get distributor metrics (single distributor workspace)
 */
export async function getDistributor(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const distributor = await prisma.distributor.findFirst();
    if (!distributor) {
      return res.status(404).json({
        success: false,
        error: { code: 'DISTRIBUTOR_NOT_FOUND', message: 'No distributor registered' },
      });
    }

    const productCount = await prisma.product.count({
      where: { distributorId: distributor.id, isActive: true },
    });

    const totalOrders = await prisma.order.count({
      where: { distributorId: distributor.id },
    });

    const revenueAgg = await prisma.order.aggregate({
      where: { distributorId: distributor.id, status: OrderStatus.DELIVERED },
      _sum: { totalAmount: true },
    });
    const totalRevenue = revenueAgg._sum.totalAmount?.toNumber() || 0;

    return res.status(200).json({
      success: true,
      data: {
        id: distributor.id,
        businessName: distributor.businessName,
        gstin: distributor.gstin,
        drugLicenseNo: distributor.drugLicenseNo,
        address: distributor.address,
        pincodeCoverage: distributor.pincodeCoverage,
        productCount,
        totalOrders,
        totalRevenue,
        isActive: distributor.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Modify distributor coverage properties
 */
export async function updateDistributor(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const parseResult = distributorUpdateSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parseResult.error.errors[0].message,
        },
      });
    }

    const { businessName, address, pincodeCoverage, isActive } = parseResult.data;

    const distributor = await prisma.distributor.findFirst();
    if (!distributor) {
      return res.status(404).json({
        success: false,
        error: { code: 'DISTRIBUTOR_NOT_FOUND', message: 'No distributor found to update' },
      });
    }

    await prisma.distributor.update({
      where: { id: distributor.id },
      data: {
        businessName,
        address,
        pincodeCoverage,
        isActive,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Distributor settings updated successfully.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Override credit limit parameters (Admin overrides distributor values)
 */
export async function creditOverride(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const retailerId = req.params.id;

    const parseResult = creditOverrideSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parseResult.error.errors[0].message,
        },
      });
    }

    const { creditLimit, isBlocked } = parseResult.data;

    // Verify retailer profile exists
    const retailer = await prisma.retailer.findUnique({
      where: { id: retailerId },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: { code: 'RETAILER_NOT_FOUND', message: 'Retailer not found' },
      });
    }

    // Set credit parameters
    const limit = await prisma.retailerCreditLimit.upsert({
      where: { retailerId },
      update: {
        creditLimit: new Prisma.Decimal(creditLimit),
        isBlocked,
      },
      create: {
        retailerId,
        creditLimit: new Prisma.Decimal(creditLimit),
        paymentTermDays: 15, // default
        isBlocked,
      },
    });

    // Audit log the admin override action
    console.log(
      `[ADMIN CREDIT OVERRIDE] Retailer: ${retailer.storeName} (${retailerId}) | New Limit: ${creditLimit} | Block status: ${isBlocked} | Admin ID: ${req.user?.id}`
    );

    return res.status(200).json({
      success: true,
      message: 'Retailer credit limit overridden successfully by admin.',
      data: limit,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get retailer credit ledger and outstanding calculations (Admin)
 */
export async function getRetailerLedger(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const retailerId = req.params.id;

    // Verify retailer exists
    const retailer = await prisma.retailer.findUnique({
      where: { id: retailerId },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: { code: 'RETAILER_NOT_FOUND', message: 'Retailer not found' },
      });
    }

    // Fetch ledgers
    const ledgers = await prisma.creditLedger.findMany({
      where: { retailerId },
      orderBy: { createdAt: 'desc' },
    });

    // Calculate outstanding (DEBITS minus CREDITS)
    let outstanding = new Prisma.Decimal('0.00');
    for (const entry of ledgers) {
      if (entry.transactionType === 'DEBIT') {
        outstanding = outstanding.add(entry.orderAmount);
      } else {
        outstanding = outstanding.sub(entry.orderAmount);
      }
    }

    // Fetch credit limit parameters
    const limitRecord = await prisma.retailerCreditLimit.findUnique({
      where: { retailerId },
    });

    const creditLimit = limitRecord ? limitRecord.creditLimit : new Prisma.Decimal('0.00');
    const availableCredit = creditLimit.sub(outstanding);

    return res.status(200).json({
      success: true,
      data: {
        ledger: ledgers,
        outstanding: outstanding.toNumber(),
        creditLimit: creditLimit.toNumber(),
        availableCredit: availableCredit.toNumber(),
      },
    });
  } catch (error) {
    next(error);
  }
}
