import { prisma } from '../config/database';
import { Prisma, TransactionType } from '@prisma/client';

export interface CreditLimitCheckResult {
  allowed: boolean;
  outstanding: number;
  available: number;
  message?: string;
}

/**
 * Calculates current outstanding amount for a retailer: sum of DEBITs minus sum of CREDITs
 */
export async function getOutstandingAmount(
  retailerId: string,
  txClient?: Prisma.TransactionClient
): Promise<Prisma.Decimal> {
  const client = txClient || prisma;

  // Retrieve ledger entries
  const ledgers = await client.creditLedger.findMany({
    where: { retailerId },
  });

  let outstanding = new Prisma.Decimal('0.00');
  for (const entry of ledgers) {
    if (entry.transactionType === TransactionType.DEBIT) {
      outstanding = outstanding.add(entry.orderAmount);
    } else {
      outstanding = outstanding.sub(entry.orderAmount);
    }
  }

  // Ensure outstanding does not go below zero
  return outstanding.lessThan(0) ? new Prisma.Decimal('0.00') : outstanding;
}

/**
 * Validates whether the new order amount exceeds the available credit limit
 */
export async function checkCreditLimit(
  retailerId: string,
  newOrderAmount: number | Prisma.Decimal,
  txClient?: Prisma.TransactionClient
): Promise<CreditLimitCheckResult> {
  const client = txClient || prisma;
  const newOrderAmtDec = new Prisma.Decimal(newOrderAmount);

  // Retrieve credit limit rules
  const creditRecord = await client.retailerCreditLimit.findUnique({
    where: { retailerId },
  });

  const creditLimit = creditRecord ? creditRecord.creditLimit : new Prisma.Decimal('0.00');
  const isBlocked = creditRecord ? creditRecord.isBlocked : false;

  if (isBlocked) {
    return {
      allowed: false,
      outstanding: 0,
      available: 0,
      message: 'Your account is blocked. Contact distributor.',
    };
  }

  // Calculate current outstanding debt
  const outstanding = await getOutstandingAmount(retailerId, client);
  const available = creditLimit.sub(outstanding);

  if (outstanding.add(newOrderAmtDec).greaterThan(creditLimit)) {
    return {
      allowed: false,
      outstanding: outstanding.toNumber(),
      available: available.toNumber(),
      message: `Credit limit exceeded. Outstanding: ₹${outstanding.toFixed(
        2
      )}. Available: ₹${available.toFixed(2)}. Clear dues to continue.`,
    };
  }

  return {
    allowed: true,
    outstanding: outstanding.toNumber(),
    available: available.sub(newOrderAmtDec).toNumber(),
  };
}

/**
 * Creates a DEBIT entry in the CreditLedger
 */
export async function createDebitEntry(
  retailerId: string,
  orderId: string,
  amount: number | Prisma.Decimal,
  txClient?: Prisma.TransactionClient
) {
  const client = txClient || prisma;
  const amountDec = new Prisma.Decimal(amount);

  // Calculate current outstanding
  const outstanding = await getOutstandingAmount(retailerId, client);
  const runningBalance = outstanding.add(amountDec);

  const shortOrderId = orderId.slice(-6).toUpperCase();

  return await client.creditLedger.create({
    data: {
      retailerId,
      orderId,
      orderAmount: amountDec,
      transactionType: TransactionType.DEBIT,
      runningBalance,
      description: `Debit entry posted for Order #${shortOrderId}`,
    },
  });
}

/**
 * Creates a CREDIT entry in the CreditLedger
 */
export async function createCreditEntry(
  retailerId: string,
  orderId: string | null,
  amount: number | Prisma.Decimal,
  description: string,
  txClient?: Prisma.TransactionClient
) {
  const client = txClient || prisma;
  const amountDec = new Prisma.Decimal(amount);

  // Calculate current outstanding
  const outstanding = await getOutstandingAmount(retailerId, client);
  const runningBalance = outstanding.sub(amountDec);

  return await client.creditLedger.create({
    data: {
      retailerId,
      orderId,
      orderAmount: amountDec,
      transactionType: TransactionType.CREDIT,
      runningBalance,
      description,
    },
  });
}
