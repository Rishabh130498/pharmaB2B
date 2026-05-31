import { PrismaClient, UserRole, AccountStatus } from '@prisma/client';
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
      '⚠️ WARNING: Supabase credentials are missing or set to defaults. Seed script will run locally but logins will not work until synced with Supabase.'
    );
  }

  // Clear existing records to prevent conflicts on repeated seeding
  console.log('Cleaning up existing database records...');
  await prisma.retailerCreditLimit.deleteMany({});
  await prisma.retailerDistributorMapping.deleteMany({});
  await prisma.retailer.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.distributor.deleteMany({});
  await prisma.user.deleteMany({});

  const adminMobile = '9999999999';
  const distMobile = '8888888888';
  const retailerMobile = '7777777777';

  let adminId = crypto.randomUUID();
  let distId = crypto.randomUUID();
  let retailerId = crypto.randomUUID();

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

    // Seed Retailer in Supabase Auth
    try {
      const retailerPhone = `+91${retailerMobile}`;
      const retailerPassword = getDeterministicPassword(retailerMobile);
      const { data: createData, error: createError } = await supabase.auth.admin.createUser({
        phone: retailerPhone,
        password: retailerPassword,
        phone_confirm: true,
      });
      if (createError) {
        if (createError.message.includes('already exists')) {
          const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
          if (!listError) {
            const found = users.find((u) => u.phone === retailerPhone);
            if (found) {
              retailerId = found.id;
              await supabase.auth.admin.updateUserById(found.id, { password: retailerPassword });
              console.log('Retailer user already exists in Supabase. Updated password.');
            }
          }
        } else {
          console.error('Error creating retailer in Supabase Auth:', createError.message);
        }
      } else if (createData.user) {
        retailerId = createData.user.id;
        console.log(`Created Retailer user in Supabase Auth with ID: ${retailerId}`);
      }
    } catch (e: any) {
      console.error('Retailer Supabase creation failed:', e.message);
    }
  }

  // Seed locally in Postgres
  // 1. Admin local record
  await prisma.user.create({
    data: {
      id: adminId,
      mobile: adminMobile,
      role: UserRole.ADMIN,
      isActive: true,
      name: 'System Admin',
    },
  });
  console.log('Seeded Admin locally.');

  // 2. Distributor local User record
  const distUser = await prisma.user.create({
    data: {
      id: distId,
      mobile: distMobile,
      role: UserRole.DISTRIBUTOR,
      isActive: true,
      name: 'Primary Distributor',
    },
  });
  console.log('Seeded Distributor User locally.');

  // 3. Distributor local profile record (Explicitly ID: "1")
  const distributor = await prisma.distributor.create({
    data: {
      id: '1',
      userId: distUser.id,
      businessName: 'Udaipur Pharma Wholesalers',
      gstin: '08ABCDE1234F1Z5',
      drugLicenseNo: 'UD/2026/DL-12345',
      address: '12-A, Shastri Circle, Udaipur, Rajasthan - 313001',
      pincodeCoverage: ['313001', '313002', '313003', '313004'],
      isActive: true,
    },
  });
  console.log('Seeded Distributor Record with ID "1" locally.');

  // 4. Sample Retailer User record
  const retUser = await prisma.user.create({
    data: {
      id: retailerId,
      mobile: retailerMobile,
      role: UserRole.RETAILER,
      isActive: true,
      name: 'Sample Retailer',
    },
  });
  console.log('Seeded Sample Retailer User locally.');

  // 5. Retailer profile record
  const retailer = await prisma.retailer.create({
    data: {
      userId: retUser.id,
      storeName: 'Sample Medical',
      proprietorName: 'Test Owner',
      legalName: 'Sample Medical Pvt Ltd',
      address: '123 Test Street, Udaipur, Rajasthan - 313001',
      pincode: '313001',
      gstin: '08ABCDE1234F1Z5',
      accountStatus: AccountStatus.VERIFIED,
    },
  });
  console.log('Seeded Retailer Record locally.');

  // 6. Mapping linking sample retailer to distributor "1"
  await prisma.retailerDistributorMapping.create({
    data: {
      retailerId: retailer.id,
      distributorId: distributor.id,
      isDefault: true,
      isActive: true,
    },
  });
  console.log('Seeded Retailer Distributor Mapping locally.');

  // 7. Credit Limit for sample retailer
  await prisma.retailerCreditLimit.create({
    data: {
      retailerId: retailer.id,
      creditLimit: 50000,
      paymentTermDays: 15,
      isBlocked: false,
    },
  });
  console.log('Seeded Retailer Credit Limit locally.');

  // 8. Seed some sample products under distributor "1" for catalog browsing
  console.log('Seeding sample products catalog...');
  await prisma.product.createMany({
    data: [
      {
        distributorId: distributor.id,
        name: 'Paracetamol 650mg',
        salt: 'Paracetamol',
        company: 'Crocin Labs',
        packSize: '15 Tablets',
        mrp: 30.0,
        distributorPrice: 22.5,
        hsnCode: '30049011',
        schedule: 'OTC',
        stockStatus: true,
      },
      {
        distributorId: distributor.id,
        name: 'Amoxicillin 500mg',
        salt: 'Amoxicillin',
        company: 'Abbott Healthcare',
        packSize: '10 Capsules',
        mrp: 120.0,
        distributorPrice: 85.0,
        hsnCode: '30041010',
        schedule: 'H',
        stockStatus: true,
      },
      {
        distributorId: distributor.id,
        name: 'Pan-D Capsule',
        salt: 'Pantoprazole + Domperidone',
        company: 'Alkem Laboratories',
        packSize: '15 Capsules',
        mrp: 199.0,
        distributorPrice: 145.0,
        hsnCode: '30049099',
        schedule: 'H',
        stockStatus: true,
      },
    ],
  });
  console.log('Seeded sample products.');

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
