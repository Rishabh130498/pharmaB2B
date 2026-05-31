import Razorpay from 'razorpay';
import crypto from 'crypto';

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

// Dev mock validation check
const isMock =
  !keyId ||
  !keySecret ||
  keyId === 'your-razorpay-key-id' ||
  keySecret === 'your-razorpay-key-secret';

let razorpayClient: Razorpay | null = null;

if (!isMock) {
  razorpayClient = new Razorpay({
    key_id: keyId!,
    key_secret: keySecret!,
  });
}

export interface RazorpayOrderResult {
  razorpayOrderId: string;
  amount: number;
  currency: string;
}

/**
 * Creates a checkout order with Razorpay
 */
export async function createOrder(amount: number, receipt: string): Promise<RazorpayOrderResult> {
  const amountInPaise = Math.round(amount * 100);

  if (isMock) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(
        `[RAZORPAY MOCK ONLY] Simulating checkout order for amount: ${amount} (Receipt: ${receipt})`
      );
      return {
        razorpayOrderId: `order_mock_${crypto.randomUUID().slice(-12).replace(/-/g, '')}`,
        amount: amountInPaise,
        currency: 'INR',
      };
    }
  }

  if (!razorpayClient) {
    throw new Error('Razorpay SDK has not been configured in the environment.');
  }

  try {
    const orderObj = await razorpayClient.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt,
    });

    return {
      razorpayOrderId: orderObj.id,
      amount: Number(orderObj.amount),
      currency: orderObj.currency,
    };
  } catch (error: any) {
    console.error('Razorpay SDK Order Creation Failed:', error.message);
    throw new Error('Failed to create online payment order.');
  }
}

/**
 * Verifies Razorpay checkout signatures
 */
export function verifyPayment(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string
): boolean {
  if (isMock) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(
        `[RAZORPAY MOCK ONLY] Simulating verification for signature: ${razorpaySignature}`
      );
      return true;
    }
  }

  try {
    const body = `${razorpayOrderId}|${razorpayPaymentId}`;
    const expectedSignature = crypto
      .createHmac('sha256', keySecret!)
      .update(body)
      .digest('hex');

    return expectedSignature === razorpaySignature;
  } catch (error: any) {
    console.error('Razorpay signature validation failed:', error.message);
    return false;
  }
}
