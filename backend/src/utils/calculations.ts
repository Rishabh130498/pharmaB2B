import { Prisma } from '@prisma/client';

export interface GstCalculationResult {
  cgst: Prisma.Decimal;
  sgst: Prisma.Decimal;
  total: Prisma.Decimal;
}

/**
 * Calculates GST based on HSN code and amount.
 * All monetary calculations use Prisma.Decimal (decimal.js) to avoid floating point errors.
 * - HSN starting with "3004" (medicines) is taxed at 12% (6% CGST + 6% SGST)
 * - All other items are taxed at 18% (9% CGST + 9% SGST)
 */
export function calculateGst(
  amount: Prisma.Decimal | number | string,
  hsnCode: string | null | undefined
): GstCalculationResult {
  const amountDec = new Prisma.Decimal(amount);
  const code = hsnCode || '';
  
  // Rate: 12% for medicines (3004), 18% otherwise
  const isMedicine = code.startsWith('3004');
  const rate = isMedicine ? new Prisma.Decimal('0.12') : new Prisma.Decimal('0.18');
  
  // Calculate total GST amount
  const gstAmount = amountDec.mul(rate);
  
  // Split into equal halves for CGST and SGST, rounding to 2 decimal places
  const cgst = gstAmount.div(2).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
  const sgst = gstAmount.div(2).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
  
  // Calculate total: base amount + CGST + SGST
  const total = amountDec.add(cgst).add(sgst).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
  
  return {
    cgst,
    sgst,
    total,
  };
}
