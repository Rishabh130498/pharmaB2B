import request from 'supertest';
import app from '../src/app';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Retailer Onboarding Integration Test Suite', () => {
  const testMobile = '9000000001';
  const testMobileJaipur = '9000000002';
  const testMobileUnserved = '9000000003';
  let retailerId: string;

  beforeAll(async () => {
    // Clean up test users if they exist
    await prisma.user.deleteMany({
      where: {
        mobile: {
          in: [testMobile, testMobileJaipur, testMobileUnserved],
        },
      },
    });
  });

  afterAll(async () => {
    // Final clean up
    await prisma.user.deleteMany({
      where: {
        mobile: {
          in: [testMobile, testMobileJaipur, testMobileUnserved],
        },
      },
    });
    await prisma.$disconnect();
  });

  describe('POST /retailer/register', () => {
    it('should successfully register a new retailer with minimum fields', async () => {
      const res = await request(app)
        .post('/retailer/register')
        .send({
          storeName: 'Test Integration Pharmacy',
          proprietorName: 'Integration Tester',
          mobile: testMobile,
          address: '45, Industrial Area Phase 1, Udaipur',
          pincode: '313001',
          drugLicenseNo: 'DL-INT-99999',
          drugLicenseFile: {
            filename: 'license.pdf',
            base64: 'data:application/pdf;base64,JVBERi0xLjQKJdPr6eEKMSAwIG9iagogIDw8IC9UeXBlIC9DYXRhbG9nIC9QYWdlcyAyIDAgUiA+PgplbmRvYmo=',
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
      expect(res.body.data.status).toBe('PENDING');
    });

    it('should successfully register a retailer from another city under default single distributor mode', async () => {
      // FORCE_SINGLE_DISTRIBUTOR is true by default
      const res = await request(app)
        .post('/retailer/register')
        .send({
          storeName: 'Jaipur Pharmacy',
          proprietorName: 'Jaipur Owner',
          mobile: testMobileJaipur,
          address: '12, Malviya Nagar, Jaipur, Rajasthan',
          pincode: '302001',
          drugLicenseNo: 'DL-JAI-12345',
          drugLicenseFile: {
            filename: 'license.pdf',
            base64: 'data:application/pdf;base64,JVBERi0xLjQKJdPr6eEKMSAwIG9iagogIDw8IC9UeXBlIC9DYXRhbG9nIC9QYWdlcyAyIDAgUiA+PgplbmRvYmo=',
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    it('should reject registration if phone number already exists', async () => {
      const res = await request(app)
        .post('/retailer/register')
        .send({
          storeName: 'Another Pharmacy',
          proprietorName: 'Another Owner',
          mobile: testMobile,
          address: '45, Industrial Area Phase 1, Udaipur',
          pincode: '313001',
          drugLicenseNo: 'DL-INT-99999',
          drugLicenseFile: {
            filename: 'license.pdf',
            base64: 'data:application/pdf;base64,JVBERi0xLjQKJdPr6eEKMSAwIG9iagogIDw8IC9UeXBlIC9DYXRhbG9nIC9QYWdlcyAyIDAgUiA+PgplbmRvYmo=',
          },
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('already registered');
    });

    it('should reject registration if pincode is unserved when FORCE_SINGLE_DISTRIBUTOR is false', async () => {
      const originalFlag = process.env.FORCE_SINGLE_DISTRIBUTOR;
      process.env.FORCE_SINGLE_DISTRIBUTOR = 'false';

      try {
        const res = await request(app)
          .post('/retailer/register')
          .send({
            storeName: 'Unserved Pharmacy',
            proprietorName: 'Unserved Owner',
            mobile: testMobileUnserved,
            address: '100, Outer Ring Road, Bangalore',
            pincode: '560001',
            drugLicenseNo: 'DL-BLR-88888',
            drugLicenseFile: {
              filename: 'license.pdf',
              base64: 'data:application/pdf;base64,JVBERi0xLjQKJdPr6eEKMSAwIG9iagogIDw8IC9UeXBlIC9DYXRhbG9nIC9QYWdlcyAyIDAgUiA+PgplbmRvYmo=',
            },
          });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.error.code).toBe('UNSERVED_PINCODE');
      } finally {
        process.env.FORCE_SINGLE_DISTRIBUTOR = originalFlag;
      }
    });
  });

  describe('POST /auth/otp/send and verify blocking', () => {
    it('should block sending OTP for pending accounts', async () => {
      const res = await request(app)
        .post('/auth/otp/send')
        .send({
          mobile: `+91${testMobile}`,
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('restricted');
    });
  });
});
