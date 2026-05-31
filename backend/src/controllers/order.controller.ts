import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { checkCreditLimit, createDebitEntry } from '../services/credit.service';
import { createOrder as createRazorpayOrder } from '../services/razorpay.service';
import { sendPushNotification } from '../services/notification.service';
import { AuthenticatedRequest } from '../middleware/auth';
import { PaymentMethod, PaymentStatus, OrderStatus } from '@prisma/client';
import { Prisma } from '@prisma/client';

// Order creation input validation schema
const orderItemSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
  quantity: z.number().int().positive('Quantity must be a positive integer'),
});

const placeOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1, 'At least one product item is required'),
  paymentMethod: z.enum([
    PaymentMethod.CREDIT,
    PaymentMethod.COD,
    PaymentMethod.UPI,
    PaymentMethod.CARD,
    PaymentMethod.NETBANKING,
    PaymentMethod.BANK_TRANSFER,
  ]),
});

/**
 * Place a new order for the authenticated retailer
 */
export async function placeOrder(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User authentication required' },
      });
    }

    // Validate body
    const parseResult = placeOrderSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parseResult.error.errors[0].message,
        },
      });
    }

    const { items, paymentMethod } = parseResult.data;

    // Fetch retailer profile
    const retailer = await prisma.retailer.findUnique({
      where: { userId: user.id },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: { code: 'RETAILER_NOT_FOUND', message: 'Retailer profile not found' },
      });
    }

    // Fetch retailer's active default mapped distributor
    const mapping = await prisma.retailerDistributorMapping.findFirst({
      where: {
        retailerId: retailer.id,
        isDefault: true,
        isActive: true,
      },
    });

    if (!mapping) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'DISTRIBUTOR_MAPPING_MISSING',
          message: 'Retailer is not mapped to any default distributor.',
        },
      });
    }

    // Fetch products
    const productIds = items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        isActive: true,
      },
    });

    if (products.length !== items.length) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_PRODUCTS', message: 'One or more products are inactive or invalid.' },
      });
    }

    // Check stock status and distributor ownership
    for (const prod of products) {
      if (!prod.stockStatus) {
        return res.status(400).json({
          success: false,
          error: { code: 'OUT_OF_STOCK', message: `Product "${prod.name}" is currently out of stock.` },
        });
      }
      if (prod.distributorId !== mapping.distributorId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_DISTRIBUTOR',
            message: `Product "${prod.name}" does not belong to your default distributor.`,
          },
        });
      }
    }

    // Calculate total order amount
    let totalAmount = new Prisma.Decimal('0.00');
    const orderItemsData = items.map((item) => {
      const product = products.find((p) => p.id === item.productId)!;
      const qtyDec = new Prisma.Decimal(item.quantity);
      const itemTotal = product.distributorPrice.mul(qtyDec);
      totalAmount = totalAmount.add(itemTotal);

      return {
        productId: product.id,
        quantity: item.quantity,
        mrp: product.mrp,
        unitPrice: product.distributorPrice,
        total: itemTotal,
      };
    });

    // Evaluate credit check restrictions
    const creditCheck = await checkCreditLimit(retailer.id, totalAmount);
    if (!creditCheck.allowed) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'CREDIT_LIMIT_EXCEEDED',
          message: creditCheck.message || 'Credit limit check failed.',
        },
      });
    }

    let razorpayOrderId: string | null = null;

    // Handle online payments order creation via Razorpay
    const onlinePaymentMethods: PaymentMethod[] = [
      PaymentMethod.CARD,
      PaymentMethod.UPI,
      PaymentMethod.NETBANKING,
      PaymentMethod.BANK_TRANSFER,
    ];

    if (onlinePaymentMethods.includes(paymentMethod)) {
      try {
        const receipt = `rect_${Date.now().toString().slice(-8)}_${retailer.id.slice(-4)}`;
        const rpOrder = await createRazorpayOrder(totalAmount.toNumber(), receipt);
        razorpayOrderId = rpOrder.razorpayOrderId;
      } catch (rpErr: any) {
        return res.status(500).json({
          success: false,
          error: {
            code: 'PAYMENT_GATEWAY_ERROR',
            message: rpErr.message || 'Failed to create payment gateway order.',
          },
        });
      }
    }

    // Place order and write debit ledger inside a transaction
    const order = await prisma.$transaction(async (tx) => {
      // 1. Create order
      const newOrder = await tx.order.create({
        data: {
          retailerId: retailer.id,
          distributorId: mapping.distributorId,
          totalAmount,
          status: OrderStatus.PLACED,
          paymentMethod,
          paymentStatus: PaymentStatus.PENDING,
          razorpayOrderId,
          items: {
            create: orderItemsData,
          },
        },
      });

      // 2. Record ledger debit (increases outstanding)
      await createDebitEntry(retailer.id, newOrder.id, totalAmount, tx);

      return newOrder;
    });

    // Notify retailer and distributor in background
    const orderShortId = order.id.slice(-6).toUpperCase();
    try {
      await sendPushNotification(
        retailer.userId,
        'Order Placed! 🎉',
        `Your order #${orderShortId} of ₹${totalAmount.toFixed(2)} is placed.`,
        { orderId: order.id }
      );
    } catch (err: any) {
      console.warn('FCM notify failed for retailer:', err.message);
    }

    try {
      const distributor = await prisma.distributor.findUnique({
        where: { id: mapping.distributorId },
      });
      if (distributor) {
        await sendPushNotification(
          distributor.userId,
          'New Order Received! 📦',
          `Order #${orderShortId} of ₹${totalAmount.toFixed(2)} received from ${retailer.storeName}.`,
          { orderId: order.id }
        );
      }
    } catch (err: any) {
      console.warn('FCM notify failed for distributor:', err.message);
    }

    return res.status(201).json({
      success: true,
      orderId: order.id,
      razorpayOrderId: order.razorpayOrderId,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get order history for the authenticated retailer
 */
export async function getRetailerOrders(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User authentication required' },
      });
    }

    const retailer = await prisma.retailer.findUnique({
      where: { userId: user.id },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: { code: 'RETAILER_NOT_FOUND', message: 'Retailer profile not found' },
      });
    }

    const { page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const [orders, count] = await prisma.$transaction([
      prisma.order.findMany({
        where: { retailerId: retailer.id },
        include: {
          distributor: {
            select: {
              businessName: true,
            },
          },
          items: {
            select: {
              id: true,
            },
          },
        },
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.order.count({
        where: { retailerId: retailer.id },
      }),
    ]);

    const formatted = orders.map((o) => ({
      orderId: o.id,
      distributorName: o.distributor.businessName,
      totalAmount: o.totalAmount.toNumber(),
      status: o.status,
      paymentStatus: o.paymentStatus,
      paymentMethod: o.paymentMethod,
      createdAt: o.createdAt,
      itemCount: o.items.length,
      invoiceUrl: o.invoiceUrl,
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
 * Get details of a specific order for the authenticated retailer
 */
export async function getRetailerOrder(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User authentication required' },
      });
    }

    const retailer = await prisma.retailer.findUnique({
      where: { userId: user.id },
    });

    if (!retailer) {
      return res.status(404).json({
        success: false,
        error: { code: 'RETAILER_NOT_FOUND', message: 'Retailer profile not found' },
      });
    }

    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        distributor: {
          select: {
            businessName: true,
            address: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                name: true,
                packSize: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        error: { code: 'ORDER_NOT_FOUND', message: 'Order not found' },
      });
    }

    if (order.retailerId !== retailer.id) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied' },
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
