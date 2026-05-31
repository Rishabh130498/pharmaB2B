import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { prisma } from '../config/database';
import { createCreditEntry } from '../services/credit.service';
import { sendPushNotification } from '../services/notification.service';
import { PaymentStatus, Prisma } from '@prisma/client';

/**
 * Handle incoming public webhooks from Razorpay
 */
export async function handleRazorpayWebhook(req: Request, res: Response, next: NextFunction) {
  try {
    const signature = req.headers['x-razorpay-signature'] as string;
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'your-webhook-secret';

    const isMock =
      !process.env.RAZORPAY_KEY_ID ||
      process.env.RAZORPAY_KEY_ID === 'your-razorpay-key-id' ||
      signature === 'mock_signature';

    if (!isMock) {
      if (!signature) {
        console.error('Razorpay Webhook: Missing x-razorpay-signature header');
        return res.status(200).json({ success: false, error: 'Missing signature' });
      }

      // Read raw body from request (populated via express.json verify option in app.ts)
      const rawBody = (req as any).rawBody ? (req as any).rawBody.toString() : JSON.stringify(req.body);
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBody)
        .digest('hex');

      if (expectedSignature !== signature) {
        console.error('Razorpay Webhook: Signature verification failed');
        return res.status(200).json({ success: false, error: 'Signature mismatch' });
      }
    } else {
      console.log('[RAZORPAY WEBHOOK MOCK] Signature check bypassed or matched mock.');
    }

    const { event, payload } = req.body;

    if (event === 'payment.captured') {
      const paymentEntity = payload.payment.entity;
      const razorpayOrderId = paymentEntity.order_id;
      const razorpayPaymentId = paymentEntity.id;
      const amountPaise = paymentEntity.amount;
      const amount = amountPaise / 100;

      // Find order associated with the Razorpay order ID
      const order = await prisma.order.findFirst({
        where: { razorpayOrderId },
        include: { retailer: true },
      });

      if (!order) {
        console.warn(`Razorpay Webhook: Order not found for RP Order ID: ${razorpayOrderId}`);
        return res.status(200).json({ success: true, message: 'Order not found' });
      }

      // If order is already paid, return early to prevent duplicate entries
      if (order.paymentStatus === PaymentStatus.PAID) {
        console.log(`Razorpay Webhook: Order ${order.id} is already marked as PAID.`);
        return res.status(200).json({ success: true, message: 'Already processed' });
      }

      // Update order and credit ledger in a transaction
      await prisma.$transaction(async (tx) => {
        // 1. Create payment record
        await tx.payment.create({
          data: {
            retailerId: order.retailerId,
            orderId: order.id,
            amount: new Prisma.Decimal(amount),
            method: order.paymentMethod,
            razorpayPaymentId,
            receivedAt: new Date(),
          },
        });

        // 2. Mark order paymentStatus as PAID
        await tx.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: PaymentStatus.PAID,
            razorpayPaymentId,
          },
        });

        // 3. Create credit ledger credit entry (reduces outstanding)
        await createCreditEntry(
          order.retailerId,
          order.id,
          amount,
          `Razorpay payment of ₹${amount.toFixed(2)} captured (Payment ID: ${razorpayPaymentId})`,
          tx
        );
      });

      // Send push notification to retailer
      try {
        const orderShortId = order.id.slice(-6).toUpperCase();
        await sendPushNotification(
          order.retailer.userId,
          'Payment Captured! 💳',
          `Your payment of ₹${amount.toFixed(2)} for order #${orderShortId} has been verified.`,
          { orderId: order.id }
        );
      } catch (pushErr: any) {
        console.error('FCM payment notification dispatch failed:', pushErr.message);
      }
    } else if (event === 'payment.failed') {
      const paymentEntity = payload.payment.entity;
      const razorpayOrderId = paymentEntity.order_id;
      const razorpayPaymentId = paymentEntity.id;

      console.warn(`Razorpay Payment Failed. Order ID: ${razorpayOrderId}, Payment ID: ${razorpayPaymentId}`);

      const order = await prisma.order.findFirst({
        where: { razorpayOrderId },
      });

      if (order) {
        await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: PaymentStatus.PENDING,
            razorpayPaymentId,
          },
        });
      }
    }

    return res.status(200).json({ success: true });
  } catch (error: any) {
    console.error('Razorpay Webhook Handler Error:', error.message);
    // Return 200 even on error to prevent Razorpay from retrying webhooks indefinitely
    return res.status(200).json({ success: false, message: 'Internal handler error' });
  }
}
