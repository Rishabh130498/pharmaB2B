import { PrismaClient, UserRole } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const getDeterministicPassword = (mobile: string): string => {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || secret === 'your-service-role-key') {
    return 'fallback_seed_password_123456';
  }
  return crypto.createHmac('sha256', secret).update(mobile).digest('hex');
};

async function main() {
  console.log('Starting seed process...');

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const hasCredentials =
    supabaseUrl &&
    supabaseServiceKey &&
    supabaseUrl !== 'https://your-project-id.supabase.co' &&
    supabaseServiceKey !== 'your-service-role-key';

  if (!hasCredentials) {
    console.warn(
      '⚠️ WARNING: Supabase credentials are missing or set to defaults. Seed script will run locally but logins for admin/distributor will not work until synced with Supabase.'
    );
  }

  const adminMobile = '9999999999';
  const distMobile = '8888888888';

  let adminId = crypto.randomUUID();
  let distId = crypto.randomUUID();

  // Create users in Supabase Auth first, if credentials are valid
  if (hasCredentials) {
    const supabase = createClient(supabaseUrl!, supabaseServiceKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Seed Admin in Supabase Auth
    try {
      const adminPhone = `+91${adminMobile}`;
      const adminPassword = getDeterministicPassword(adminMobile);
      const { data: createData, error: createError } = await supabase.auth.admin.createUser({
        phone: adminPhone,
        password: adminPassword,
        phone_confirm: true,
      });
      if (createError) {
        if (createError.message.includes('already exists')) {
          const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
          if (!listError) {
            const found = users.find((u) => u.phone === adminPhone);
            if (found) {
              adminId = found.id;
              await supabase.auth.admin.updateUserById(found.id, { password: adminPassword });
              console.log('Admin user already exists in Supabase. Updated password.');
            }
          }
        } else {
          console.error('Error creating admin in Supabase Auth:', createError.message);
        }
      } else if (createData.user) {
        adminId = createData.user.id;
        console.log(`Created Admin user in Supabase Auth with ID: ${adminId}`);
      }
    } catch (e: any) {
      console.error('Admin Supabase creation failed:', e.message);
    }

    // Seed Distributor in Supabase Auth
    try {
      const distPhone = `+91${distMobile}`;
      const distPassword = getDeterministicPassword(distMobile);
      const { data: createData, error: createError } = await supabase.auth.admin.createUser({
        phone: distPhone,
        password: distPassword,
        phone_confirm: true,
      });
      if (createError) {
        if (createError.message.includes('already exists')) {
          const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
          if (!listError) {
            const found = users.find((u) => u.phone === distPhone);
            if (found) {
              distId = found.id;
              await supabase.auth.admin.updateUserById(found.id, { password: distPassword });
              console.log('Distributor user already exists in Supabase. Updated password.');
            }
          }
        } else {
          console.error('Error creating distributor in Supabase Auth:', createError.message);
        }
      } else if (createData.user) {
        distId = createData.user.id;
        console.log(`Created Distributor user in Supabase Auth with ID: ${distId}`);
      }
    } catch (e: any) {
      console.error('Distributor Supabase creation failed:', e.message);
    }
  }

  // Seed locally in Postgres
  // 1. Admin local record
  await prisma.user.upsert({
    where: { mobile: adminMobile },
    update: {
      role: UserRole.ADMIN,
      isActive: true,
      name: 'System Admin',
    },
    create: {
      id: adminId,
      mobile: adminMobile,
      role: UserRole.ADMIN,
      isActive: true,
      name: 'System Admin',
    },
  });
  console.log('Seeded Admin locally.');

  // 2. Distributor local User record
  const distUser = await prisma.user.upsert({
    where: { mobile: distMobile },
    update: {
      role: UserRole.DISTRIBUTOR,
      isActive: true,
      name: 'Primary Distributor',
    },
    create: {
      id: distId,
      mobile: distMobile,
      role: UserRole.DISTRIBUTOR,
      isActive: true,
      name: 'Primary Distributor',
    },
  });
  console.log('Seeded Distributor User locally.');

  // 3. Distributor local profile record
  await prisma.distributor.upsert({
    where: { userId: distUser.id },
    update: {
      businessName: 'Udaipur Pharma Wholesalers',
      gstin: '08ABCDE1234F1Z5',
      drugLicenseNo: 'UD/2026/DL-12345',
      address: '12-A, Shastri Circle, Udaipur, Rajasthan - 313001',
      pincodeCoverage: ['313001', '313002', '313003', '313004'],
      isActive: true,
    },
    create: {
      userId: distUser.id,
      businessName: 'Udaipur Pharma Wholesalers',
      gstin: '08ABCDE1234F1Z5',
      drugLicenseNo: 'UD/2026/DL-12345',
      address: '12-A, Shastri Circle, Udaipur, Rajasthan - 313001',
      pincodeCoverage: ['313001', '313002', '313003', '313004'],
      isActive: true,
    },
  });
  console.log('Seeded Distributor Record locally.');

  console.log('Seed database task completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed process failed with error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
