import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { generateInvoice } from '../services/invoice.service';
import { sendPushNotification } from '../services/notification.service';
import { DistributorRequest } from '../middleware/distributorGuard';
import { OrderStatus, PaymentMethod, PaymentStatus, TransactionType, UserRole, AccountStatus } from '@prisma/client';
import { Prisma } from '@prisma/client';

// Product input validation schema
const productBodySchema = z.object({
  name: z.string().min(2, 'Product name must be between 2 and 200 characters').max(200),
  salt: z.string().optional().nullable(),
  company: z.string().optional().nullable(),
  packSize: z.string().min(1, 'Pack size is required (e.g. 10 Tablets)'),
  mrp: z.number().positive('MRP must be a positive number'),
  distributorPrice: z.number().positive('Distributor price must be a positive number'),
  hsnCode: z.string().regex(/^\d{4,8}$/, 'HSN code must be 4 to 8 digits').optional().nullable(),
  schedule: z.enum(['OTC', 'H', 'H1', 'X']).optional().nullable(),
  stockStatus: z.boolean().default(true),
  imageUrl: z.string().url('Image URL must be valid').optional().nullable(),
}).refine((data) => data.distributorPrice < data.mrp, {
  message: 'Distributor price must be less than MRP',
  path: ['distributorPrice'],
});

// Status change validation schema
const statusBodySchema = z.object({
  status: z.enum([OrderStatus.ACCEPTED, OrderStatus.PACKED, OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DELIVERED]),
});

// Credit update validation schema
const creditBodySchema = z.object({
  creditLimit: z.number().min(0, 'Credit limit must be positive').max(500000, 'Credit limit capped at 500,000'),
  paymentTermDays: z.number().min(7, 'Payment terms must be at least 7 days').max(90, 'Payment terms capped at 90 days'),
  isBlocked: z.boolean(),
});

// Manual payment validation schema
const manualPaymentSchema = z.object({
  orderId: z.string().uuid('Invalid order ID'),
  amount: z.number().positive('Amount must be positive'),
  method: z.enum([PaymentMethod.COD, PaymentMethod.BANK_TRANSFER]),
});

/**
 * Add product to catalog
 */
export async function createProduct(req: DistributorRequest, res: Response, next: NextFunction) {
  try {
    const distributorId = req.distributorId;
    if (!distributorId) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Distributor ID missing' },
      });
    }

    const parseResult = productBodySchema.safeParse(req.body);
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

    const product = await prisma.product.create({
      data: {
        distributorId,
        name: data.name,
        salt: data.salt,
        company: data.company,
        packSize: data.packSize,
        mrp: new Prisma.Decimal(data.mrp),
        distributorPrice: new Prisma.Decimal(data.distributorPrice),
        hsnCode: data.hsnCode,
        schedule: data.schedule,
        stockStatus: data.stockStatus,
        imageUrl: data.imageUrl,
        isActive: true,
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        productId: product.id,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Edit existing product
 */
export async function updateProduct(req: DistributorRequest, res: Response, next: NextFunction) {
  try {
    const distributorId = req.distributorId;
    const { id } = req.params;

    if (!distributorId) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Distributor ID missing' },
      });
    }

    // Verify product belongs to distributor
    const product = await prisma.product.findFirst({
      where: { id, distributorId, isActive: true },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        error: { code: 'PRODUCT_NOT_FOUND', message: 'Product not found or access denied' },
      });
    }

    const parseResult = productBodySchema.safeParse(req.body);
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

    await prisma.product.update({
      where: { id },
      data: {
        name: data.name,
        salt: data.salt,
        company: data.company,
        packSize: data.packSize,
        mrp: new Prisma.Decimal(data.mrp),
        distributorPrice: new Prisma.Decimal(data.distributorPrice),
        hsnCode: data.hsnCode,
        schedule: data.schedule,
        stockStatus: data.stockStatus,
        imageUrl: data.imageUrl,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Soft delete product
 */
export async function deleteProduct(req: DistributorRequest, res: Response, next: NextFunction) {
  try {
    const distributorId = req.distributorId;
    const { id } = req.params;

    if (!distributorId) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Distributor ID missing' },
      });
    }

    // Verify product ownership
    const product = await prisma.product.findFirst({
      where: { id, distributorId, isActive: true },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        error: { code: 'PRODUCT_NOT_FOUND', message: 'Product not found or access denied' },
      });
    }

    // Soft delete product by disabling isActive flag
    await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get distributor's catalog products
 */
export async function getProducts(req: DistributorRequest, res: Response, next: NextFunction) {
  try {
    const distributorId = req.distributorId;
    if (!distributorId) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Distributor ID missing' },
      });
    }

    const { search, stockStatus, page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const whereClause: any = {
      distributorId,
      isActive: true,
    };

    if (search) {
      whereClause.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { salt: { contains: search as string, mode: 'insensitive' } },
        { company: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    if (stockStatus !== undefined) {
      whereClause.stockStatus = stockStatus === 'true';
    }

    const [products, count] = await prisma.$transaction([
      prisma.product.findMany({
        where: whereClause,
        skip,
        take: limitNum,
        orderBy: { name: 'asc' },
      }),
      prisma.product.count({ where: whereClause }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        products,
        count,
        totalPages: Math.ceil(count / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get orders received by distributor
 */
export async function getOrders(req: DistributorRequest, res: Response, next: NextFunction) {
  try {
    const distributorId = req.distributorId;
    if (!distributorId) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Distributor ID missing' },
      });
    }

    const { status, page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const whereClause: any = { distributorId };
    if (status) {
      whereClause.status = status as OrderStatus;
    }

    const [orders, count] = await prisma.$transaction([
      prisma.order.findMany({
        where: whereClause,
        include: {
          retailer: {
            select: {
              storeName: true,
              proprietorName: true,
            },
          },
        },
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.order.count({ where: whereClause }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        orders,
        count,
        totalPages: Math.ceil(count / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update order status (cannot go backwards in timeline)
 */
export async function updateOrderStatus(req: DistributorRequest, res: Response, next: NextFunction) {
  try {
    const distributorId = req.distributorId;
    const { id } = req.params;

    if (!distributorId) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Distributor ID missing' },
      });
    }

    // Validate payload
    const parseResult = statusBodySchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parseResult.error.errors[0].message,
        },
      });
    }

    const newStatus = parseResult.data.status;

    // Verify order exists and belongs to distributor
    const order = await prisma.order.findFirst({
      where: { id, distributorId },
      include: {
        retailer: {
          select: {
            userId: true,
            storeName: true,
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        error: { code: 'ORDER_NOT_FOUND', message: 'Order not found or access denied' },
      });
    }

    // Enforce non-reversible status order logic
    const statusSequence: OrderStatus[] = [
      OrderStatus.PLACED,
      OrderStatus.ACCEPTED,
      OrderStatus.PACKED,
      OrderStatus.OUT_FOR_DELIVERY,
      OrderStatus.DELIVERED,
    ];

    const currentIdx = statusSequence.indexOf(order.status);
    const newIdx = statusSequence.indexOf(newStatus);

    if (newIdx <= currentIdx) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_STATUS_TRANSITION',
          message: `Cannot transition status backwards or keep same status. Current: ${order.status}, Requested: ${newStatus}`,
        },
      });
    }

    // Update order status
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { status: newStatus },
    });

    // If order changes to DELIVERED, generate invoice and upload PDF to Cloudflare R2
    if (newStatus === OrderStatus.DELIVERED) {
      try {
        await generateInvoice(order.id);
      } catch (invError: any) {
        console.error('Invoice generation failed during status update:', invError.message);
        // Do not block status update response, as the order is physically delivered.
      }
    }

    // Send push notification to the retailer
    try {
      const orderShortId = order.id.slice(-6).toUpperCase();
      await sendPushNotification(
        order.retailer.userId,
        'Order Status Update',
        `Your order #${orderShortId} status is updated to ${newStatus}.`,
        {
          orderId: order.id,
          status: newStatus,
        }
      );
    } catch (pushError: any) {
      console.error('FCM status notification dispatch failed:', pushError.message);
    }

    return res.status(200).json({
      success: true,
      data: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Set retailer credit limits
 */
export async function setRetailerCredit(req: DistributorRequest, res: Response, next: NextFunction) {
  try {
    const distributorId = req.distributorId;
    const retailerId = req.params.id;

    if (!distributorId) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Distributor ID missing' },
      });
    }

    // Validate body
    const parseResult = creditBodySchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parseResult.error.errors[0].message,
        },
      });
    }

    const { creditLimit, paymentTermDays, isBlocked } = parseResult.data;

    // Verify mapping exists between retailer and distributor
    const mapping = await prisma.retailerDistributorMapping.findFirst({
      where: { retailerId, distributorId, isActive: true },
    });

    if (!mapping) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'ACCESS_DENIED',
          message: 'Retailer is not mapped to your distribution coverage.',
        },
      });
    }

    // Upsert credit limit record
    const limit = await prisma.retailerCreditLimit.upsert({
      where: { retailerId },
      update: {
        creditLimit: new Prisma.Decimal(creditLimit),
        paymentTermDays,
        isBlocked,
      },
      create: {
        retailerId,
        creditLimit: new Prisma.Decimal(creditLimit),
        paymentTermDays,
        isBlocked,
      },
    });

    return res.status(200).json({
      success: true,
      data: limit,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get retailer credit ledger and outstanding calculations
 */
export async function getRetailerLedger(req: DistributorRequest, res: Response, next: NextFunction) {
  try {
    const distributorId = req.distributorId;
    const retailerId = req.params.id;

    if (!distributorId) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Distributor ID missing' },
      });
    }

    // Verify mapping mapping
    const mapping = await prisma.retailerDistributorMapping.findFirst({
      where: { retailerId, distributorId, isActive: true },
    });

    if (!mapping) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'ACCESS_DENIED',
          message: 'Retailer is not mapped to your distribution coverage.',
        },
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
      if (entry.transactionType === TransactionType.DEBIT) {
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

/**
 * Log COD / Bank Transfer manual payments received
 */
export async function recordManualPayment(req: DistributorRequest, res: Response, next: NextFunction) {
  try {
    const distributorId = req.distributorId;
    const userId = req.user?.id;

    if (!distributorId || !userId) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Distributor user authentication required' },
      });
    }

    const parseResult = manualPaymentSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parseResult.error.errors[0].message,
        },
      });
    }

    const { orderId, amount, method } = parseResult.data;

    // Verify order exists, belongs to distributor, and is pending payment
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        distributorId,
      },
      include: {
        retailer: true,
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        error: { code: 'ORDER_NOT_FOUND', message: 'Order not found or access denied' },
      });
    }

    if (order.paymentStatus === PaymentStatus.PAID) {
      return res.status(400).json({
        success: false,
        error: { code: 'ALREADY_PAID', message: 'This order has already been marked as PAID.' },
      });
    }

    const paymentAmount = new Prisma.Decimal(amount);

    // Record transaction database updates inside a SQL transaction
    await prisma.$transaction(async (tx) => {
      // 1. Create Payment record
      await tx.payment.create({
        data: {
          retailerId: order.retailerId,
          orderId: order.id,
          amount: paymentAmount,
          method,
          receivedBy: userId,
          receivedAt: new Date(),
        },
      });

      // 2. Set order paymentStatus as PAID
      await tx.order.update({
        where: { id: order.id },
        data: { paymentStatus: PaymentStatus.PAID },
      });

      // 3. Retrieve ledger records to calculate outstanding and set running balance
      const ledgers = await tx.creditLedger.findMany({
        where: { retailerId: order.retailerId },
      });

      let outstanding = new Prisma.Decimal('0.00');
      for (const entry of ledgers) {
        if (entry.transactionType === TransactionType.DEBIT) {
          outstanding = outstanding.add(entry.orderAmount);
        } else {
          outstanding = outstanding.sub(entry.orderAmount);
        }
      }

      // Add new CREDIT decreasing outstanding
      const runningBalance = outstanding.sub(paymentAmount);

      // 4. Create CreditLedger entry
      await tx.creditLedger.create({
        data: {
          retailerId: order.retailerId,
          orderId: order.id,
          orderAmount: paymentAmount,
          transactionType: TransactionType.CREDIT,
          runningBalance,
          description: `Manual payment of ₹${paymentAmount.toFixed(
            2
          )} verified by distributor via ${method}`,
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: 'Payment recorded successfully, order marked as paid.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Approve pending retailer registration
 */
export async function approveRetailer(req: DistributorRequest, res: Response, next: NextFunction) {
  try {
    const distributorId = req.distributorId;
    const retailerId = req.params.id;

    if (!distributorId) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Distributor user required' },
      });
    }

    // Verify mapping exists
    const mapping = await prisma.retailerDistributorMapping.findFirst({
      where: { retailerId, distributorId },
    });

    if (!mapping) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Retailer mapping not found' },
      });
    }

    const retailer = await prisma.retailer.findUnique({
      where: { id: retailerId },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Retailer not found' },
      });
    }

    // Update retailer to verified and set user as active
    await prisma.$transaction(async (tx) => {
      await tx.retailer.update({
        where: { id: retailerId },
        data: {
          accountStatus: AccountStatus.VERIFIED,
          drugLicenseStatus: AccountStatus.VERIFIED,
        },
      });

      await tx.user.update({
        where: { id: retailer.userId },
        data: { isActive: true },
      });

      // Give default credit limit of 30,000 on approval
      await tx.retailerCreditLimit.upsert({
        where: { retailerId },
        update: { creditLimit: new Prisma.Decimal(30000) },
        create: {
          retailerId,
          creditLimit: new Prisma.Decimal(30000),
          paymentTermDays: 15,
          isBlocked: false,
        },
      });
    });

    // Send mock SMS log & notification
    console.log(`[SMS MOCK] Sent approval message to +91${retailer.userId}: "Your account has been approved by the distributor. You can now log in!"`);
    try {
      await sendPushNotification(
        retailer.userId,
        'Account Approved 🎉',
        'Your registration request has been approved by the distributor. Welcome to the platform!',
        { status: 'VERIFIED' }
      );
    } catch (pushErr: any) {
      console.warn('Push notification dispatch failed:', pushErr.message);
    }

    return res.status(200).json({
      success: true,
      message: 'Retailer registration approved successfully.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Reject pending retailer registration
 */
export async function rejectRetailer(req: DistributorRequest, res: Response, next: NextFunction) {
  try {
    const distributorId = req.distributorId;
    const retailerId = req.params.id;
    const { reason } = req.body;

    if (!distributorId) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Distributor user required' },
      });
    }

    // Verify mapping exists
    const mapping = await prisma.retailerDistributorMapping.findFirst({
      where: { retailerId, distributorId },
    });

    if (!mapping) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Retailer mapping not found' },
      });
    }

    const retailer = await prisma.retailer.findUnique({
      where: { id: retailerId },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Retailer not found' },
      });
    }

    // Update status to rejected
    await prisma.$transaction(async (tx) => {
      await tx.retailer.update({
        where: { id: retailerId },
        data: {
          accountStatus: AccountStatus.REJECTED,
          drugLicenseStatus: AccountStatus.REJECTED,
          drugLicenseRejectReason: reason || 'Documents did not meet compliance requirements.',
        },
      });

      await tx.user.update({
        where: { id: retailer.userId },
        data: { isActive: false },
      });
    });

    console.log(`[SMS MOCK] Sent rejection message to Retailer ${retailerId}. Reason: ${reason}`);

    return res.status(200).json({
      success: true,
      message: 'Retailer registration rejected successfully.',
    });
  } catch (error) {
    next(error);
  }
}
