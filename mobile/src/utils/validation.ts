import { z } from 'zod';

export const mobileSchema = z.object({
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Mobile number must be a valid 10-digit Indian number starting with 6-9'),
});

export const otpSchema = z.object({
  otp: z.string().length(6, 'OTP must be exactly 6 digits'),
});

export const signupSchema = z.object({
  storeName: z.string().min(2, 'Store name must be at least 2 characters').max(100),
  proprietorName: z.string().min(2, 'Proprietor name must be at least 2 characters').max(100),
  address: z.string().min(10, 'Address must be at least 10 characters').max(300),
  pincode: z.string().regex(/^313\d{3}$/, 'Pincode must be a valid Udaipur series code (starts with 313)'),
  gstin: z.string().length(15, 'GSTIN must be exactly 15 characters long'),
  bankAccount: z.string().regex(/^\d{9,18}$/, 'Bank account must be between 9 and 18 digits').optional().or(z.literal('')),
  upiId: z.string().regex(/^[\w.-]+@[\w.-]+$/, 'Invalid UPI ID format').optional().or(z.literal('')),
});
