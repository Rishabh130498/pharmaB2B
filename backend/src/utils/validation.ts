import { z } from 'zod';

export const mobileSchema = z.string().regex(/^(?:\+91|91)?[6-9]\d{9}$/, "Mobile number must be a valid Indian number (e.g., +919876543210 or 9876543210)");

export const normalizeMobile = (mobile: string): string => {
  if (mobile.startsWith('+91')) return mobile;
  if (mobile.startsWith('91') && mobile.length === 12) return `+${mobile}`;
  return `+91${mobile}`;
};

export const otpSchema = z.string().regex(/^\d{6}$/, "OTP must be exactly 6 digits");

export const sendOtpSchema = z.object({
  mobile: mobileSchema,
});

export const verifyOtpSchema = z.object({
  mobile: mobileSchema,
  otp: otpSchema,
});

export const signupSchema = z.object({
  storeName: z.string().min(1, "Store name is required"),
  proprietorName: z.string().min(1, "Proprietor name is required"),
  address: z.string().min(1, "Address is required"),
  pincode: z.string().regex(/^3130\d{2}$/, "Pincode must start with 3130").refine((val) => {
    const lastTwo = parseInt(val.substring(4), 10);
    return lastTwo >= 1 && lastTwo <= 99;
  }, "Pincode must be in the Udaipur range (313001-313099)"),
  gstin: z.string().length(15, "GSTIN must be exactly 15 characters long"),
  bankAccount: z.string().optional(),
  upiId: z.string().optional(),
});

export const refreshTokenSchema = z.object({
  token: z.string().min(1, "Token is required"),
});
