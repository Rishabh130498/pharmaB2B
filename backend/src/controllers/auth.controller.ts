import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import axios from 'axios';
import { prisma } from '../config/database';
import { supabase } from '../config/supabase';
import { redis } from '../config/redis';
import { sendOtpSchema, verifyOtpSchema, refreshTokenSchema, normalizeMobile } from '../utils/validation';
import { UserRole } from '@prisma/client';

// Generate deterministic password for Supabase Auth
const getDeterministicPassword = (mobile: string): string => {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for security hashing');
  }
  return crypto.createHmac('sha256', secret).update(mobile).digest('hex');
};

/**
 * Send OTP via MSG91
 */
export async function sendOtp(req: Request, res: Response, next: NextFunction) {
  try {
    // Validate request body
    const parseResult = sendOtpSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parseResult.error.errors[0].message,
        },
      });
    }

    const { mobile } = parseResult.data;
    const normalizedMobile = normalizeMobile(mobile);

    // Check if user exists locally
    const existingUser = await prisma.user.findUnique({
      where: { mobile: normalizedMobile },
      include: { retailer: true },
    });

    if (existingUser) {
      if (existingUser.role === UserRole.RETAILER && existingUser.retailer) {
        if (existingUser.retailer.accountStatus === 'PENDING') {
          return res.status(403).json({
            success: false,
            error: {
              code: 'ACCOUNT_PENDING',
              message: 'Your account is pending approval.',
            },
          });
        }
        if (existingUser.retailer.accountStatus === 'REJECTED') {
          return res.status(403).json({
            success: false,
            error: {
              code: 'ACCOUNT_REJECTED',
              message: 'Your registration was rejected. Contact your distributor.',
            },
          });
        }
      }
    } else {
      // Check if it is a mock role request ending in 9 (admin) or 8 (distributor)
      const isMockRole = mobile.endsWith('9') || mobile.endsWith('8');
      if (!isMockRole) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'NOT_REGISTERED',
            message: 'Account not found. Please register first.',
          },
        });
      }
    }

    // Generate random 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // In development mode, print to console for testing
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV ONLY] Mobile: ${normalizedMobile} | OTP: ${otp}`);
    }

    // Encrypt and store OTP hash in Redis (10 minutes expiry)
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(otp, salt);
    await redis.set(`otp:hash:${normalizedMobile}`, hash, { ex: 600 });

    // Send SMS via MSG91 Flow API
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_TEMPLATE_ID;
    const senderId = process.env.MSG91_SENDER_ID;

    let messageId = `mock_msg_${crypto.randomUUID()}`;

    // If configuration credentials exist, call MSG91 API
    if (authKey && templateId && authKey !== 'your-msg91-auth-key') {
      try {
        const response = await axios.post(
          'https://control.msg91.com/api/v5/flow',
          {
            template_id: templateId,
            sender: senderId,
            recipients: [
              {
                mobiles: normalizedMobile.replace('+', ''), // MSG91 format without leading '+'
                otp: otp,
              },
            ],
          },
          {
            headers: {
              authkey: authKey,
              'Content-Type': 'application/json',
              accept: 'application/json',
            },
          }
        );
        if (response.data && response.data.type === 'success') {
          messageId = response.data.message || messageId;
        }
      } catch (smsError: any) {
        console.error('MSG91 API execution failed:', smsError.message);
        // Do not crash the login flow in development, let user verify using mock / log values
        if (process.env.NODE_ENV === 'production') {
          return res.status(502).json({
            success: false,
            error: {
              code: 'SMS_GATEWAY_ERROR',
              message: 'Failed to send OTP SMS. Please try again later.',
            },
          });
        }
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        messageId,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Verify OTP & authenticate with Supabase Auth
 */
export async function verifyOtp(req: Request, res: Response, next: NextFunction) {
  try {
    // Validate request body
    const parseResult = verifyOtpSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parseResult.error.errors[0].message,
        },
      });
    }

    const { mobile, otp } = parseResult.data;
    const normalizedMobile = normalizeMobile(mobile);

    // Retrieve cached OTP hash from Redis
    const redisKey = `otp:hash:${normalizedMobile}`;
    const cachedHash = await redis.get<string>(redisKey);

    if (!cachedHash) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_OTP',
          message: 'OTP has expired or does not exist. Please request a new OTP.',
        },
      });
    }

    // Verify OTP value against hashed cache
    const isMatch = await bcrypt.compare(otp, cachedHash);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_OTP',
          message: 'Incorrect OTP. Please try again.',
        },
      });
    }

    // Clear verification cache on success
    await redis.del(redisKey);

    // Reset rate-limit window upon successful verification
    await redis.del(`otp:${normalizedMobile}`);

    // Check if user exists locally
    let localUser = await prisma.user.findUnique({
      where: { mobile: normalizedMobile },
      include: { retailer: true },
    });

    const sbPhone = normalizedMobile;
    const password = getDeterministicPassword(normalizedMobile);

    let supabaseUserId = localUser?.id;

    if (!localUser) {
      // Syncing with Supabase Auth (User does not exist in local database)
      try {
        // Attempt to create user in Supabase Auth
        const { data: createData, error: createError } = await supabase.auth.admin.createUser({
          phone: sbPhone,
          password: password,
          phone_confirm: true,
        });

        if (createError) {
          // If the user already exists on Supabase Auth but not locally (out of sync)
          if (createError.message.includes('already exists')) {
            const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
            if (listError) throw listError;

            const existingSbUser = users.find(
              (u) => u.phone === sbPhone || u.phone === normalizedMobile
            );

            if (existingSbUser) {
              supabaseUserId = existingSbUser.id;
              // Reset credentials deterministically
              await supabase.auth.admin.updateUserById(existingSbUser.id, { password });
            } else {
              throw new Error('Supabase Auth state conflict: User reported as existing but not found');
            }
          } else {
            throw createError;
          }
        } else if (createData.user) {
          supabaseUserId = createData.user.id;
        }
      } catch (authError: any) {
        console.error('Supabase Auth user sync failed:', authError.message);
        return res.status(500).json({
          success: false,
          error: {
            code: 'AUTH_SYNC_FAILED',
            message: 'Failed to synchronize authentication profile. Please try again.',
          },
        });
      }

      if (!supabaseUserId) {
        return res.status(500).json({
          success: false,
          error: {
            code: 'AUTH_SYNC_FAILED',
            message: 'Auth server did not return a valid user ID',
          },
        });
      }

      // Determine default role based on suffix
      const role = normalizedMobile.endsWith('9') ? UserRole.ADMIN : normalizedMobile.endsWith('8') ? UserRole.DISTRIBUTOR : UserRole.RETAILER;

      // Create local user profile
      localUser = await prisma.user.create({
        data: {
          id: supabaseUserId,
          mobile: normalizedMobile,
          role: role,
          isActive: true,
        },
        include: { retailer: true },
      });
    }

    // Authenticate with Supabase using password credentials
    const { data: sessionData, error: sessionError } = await supabase.auth.signInWithPassword({
      phone: sbPhone,
      password: password,
    });

    if (sessionError || !sessionData.session) {
      console.error('Supabase signInWithPassword failed:', sessionError?.message);
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTHENTICATION_FAILED',
          message: sessionError?.message || 'Failed to authenticate session credentials',
        },
      });
    }

    // Determine registration status and profile completion for retailers
    let status: string | null = null;
    let profileComplete = false;
    if (localUser.role === UserRole.RETAILER) {
      const retailer = await prisma.retailer.findUnique({
        where: { userId: localUser.id },
      });
      status = retailer ? retailer.accountStatus : 'NOT_SIGNED_UP';
      profileComplete = retailer ? retailer.profileComplete : false;
    } else {
      // Non-retailer users (ADMIN, DISTRIBUTOR) are verified by default
      status = 'VERIFIED';
      profileComplete = true;
    }

    return res.status(200).json({
      success: true,
      data: {
        token: sessionData.session.access_token,
        refreshToken: sessionData.session.refresh_token,
        role: localUser.role,
        status,
        profileComplete,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Refresh JWT access token
 */
export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    // Validate request body
    const parseResult = refreshTokenSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parseResult.error.errors[0].message,
        },
      });
    }

    const { token } = parseResult.data;

    // Refresh Supabase Session
    const { data, error } = await supabase.auth.refreshSession({
      refresh_token: token,
    });

    if (error || !data.session) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: error?.message || 'Invalid or expired refresh token. Please log in again.',
        },
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        token: data.session.access_token,
        refreshToken: data.session.refresh_token,
      },
    });
  } catch (error) {
    next(error);
  }
}
