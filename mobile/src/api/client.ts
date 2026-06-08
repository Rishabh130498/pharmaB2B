import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import { Platform } from 'react-native';
import { storageService } from '../utils/storage';
import { useAuthStore } from '../store/authStore';
import appConfig from '../../app.json';

import { logger } from '../utils/logger';

// Toggle mock mode here (for backend/api's)
export let USE_MOCK = storageService.getMockMode();

export function setMockModeState(enabled: boolean) {
  USE_MOCK = enabled;
}

const PRODUCTION_URL = 'https://capsulit.onrender.com'; // Replace with your actual Render URL
const LOCAL_URL = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';

const savedEnv = storageService.getEnvironment();
const defaultEnv = savedEnv || (__DEV__ ? 'local' : 'production');
const baseURL = defaultEnv === 'local' ? LOCAL_URL : PRODUCTION_URL;

export function setClientBaseURL(env: 'local' | 'production') {
  client.defaults.baseURL = env === 'local' ? LOCAL_URL : PRODUCTION_URL;
}

const client = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT and Telemetry Headers
client.interceptors.request.use(
  (config) => {
    // Record start time for latency measurements
    (config as any).metadata = { startTime: Date.now() };

    const token = storageService.getToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Versioning & Telemetry Headers
    if (config.headers) {
      config.headers['X-App-Version'] = appConfig.version;
      config.headers['X-App-Build'] = String(appConfig.build);
      config.headers['X-Platform'] = Platform.OS;
    }

    logger.debug(`[HTTP Request] ${config.method?.toUpperCase()} ${config.url}`, {
      params: config.params,
    });

    return config;
  },
  (error) => {
    logger.error('[HTTP Request Error]', error);
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle errors
client.interceptors.response.use(
  (response) => {
    const config = response.config as any;
    const duration = config.metadata ? Date.now() - config.metadata.startTime : null;
    logger.info(`[HTTP Response] ${response.config.method?.toUpperCase()} ${response.config.url} | Status: ${response.status} | Time: ${duration}ms`);
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const config = error.config as any;
    const duration = config?.metadata ? Date.now() - config.metadata.startTime : null;

    logger.error(`[HTTP Response Error] ${originalRequest?.method?.toUpperCase()} ${originalRequest?.url} | Status: ${error.response?.status} | Time: ${duration}ms`, error);

    // Auto-logout on 401
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshFunc = useAuthStore.getState().refreshToken;
        const newToken = await refreshFunc();
        if (newToken && originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return client(originalRequest);
        }
      } catch (refreshErr) {
        logger.warn('Auto refresh failed, logging out...');
        useAuthStore.getState().logout();
      }
    }

    // Show console alert for rate limits or access denied in dev
    if (error.response?.status === 429) {
      logger.warn('⚠️ Rate limit exceeded! Please wait.');
    } else if (error.response?.status === 403) {
      logger.warn('🚫 Access denied/forbidden.');
    }

    return Promise.reject(error);
  }
);

// --- MOCK DATABASE AND HANDLERS FOR MOCK MODE ---
const mockProducts = [
  { id: '1', name: 'Paracetamol 650mg', salt: 'Paracetamol', company: appConfig.companyName, packSize: '10 Tablets', mrp: 30, distributorPrice: 22, stockStatus: true, schedule: 'OTC', imageUrl: 'https://placeholder.com/product' },
  { id: '2', name: 'Amoxicillin 500mg', salt: 'Amoxicillin', company: appConfig.companyName, packSize: '10 Capsules', mrp: 120, distributorPrice: 90, stockStatus: true, schedule: 'H', imageUrl: 'https://placeholder.com/product' },
  { id: '3', name: 'Atorvastatin 10mg', salt: 'Atorvastatin', company: appConfig.companyName, packSize: '15 Tablets', mrp: 150, distributorPrice: 110, stockStatus: true, schedule: 'H', imageUrl: 'https://placeholder.com/product' },
  { id: '4', name: 'Cetirizine 10mg', salt: 'Cetirizine', company: appConfig.companyName, packSize: '10 Tablets', mrp: 40, distributorPrice: 28, stockStatus: true, schedule: 'OTC', imageUrl: 'https://placeholder.com/product' },
  { id: '5', name: 'Pantoprazole 40mg', salt: 'Pantoprazole', company: appConfig.companyName, packSize: '15 Tablets', mrp: 110, distributorPrice: 82, stockStatus: true, schedule: 'H', imageUrl: 'https://placeholder.com/product' }
];

let mockOrders = [
  {
    id: 'ord_123456',
    orderId: 'ord_123456',
    retailerId: 'ret_1',
    retailerName: 'Aggarwal Chemist & Drug House',
    distributorId: 'dist_1',
    distributorName: appConfig.wholesalerName,
    totalAmount: 1840,
    status: 'PLACED',
    paymentMethod: 'CREDIT',
    paymentStatus: 'PENDING',
    createdAt: new Date(Date.now() - 3600000 * 24 * 3).toISOString(), // 3 days ago
    itemCount: 2,
    items: [
      { id: 'it_1', productId: '1', quantity: 20, mrp: 30, unitPrice: 22, total: 440, name: 'Paracetamol 650mg' },
      { id: 'it_2', productId: '3', quantity: 10, mrp: 150, unitPrice: 110, total: 1100, name: 'Atorvastatin 10mg' }
    ]
  },
  {
    id: 'ord_789012',
    orderId: 'ord_789012',
    retailerId: 'ret_1',
    retailerName: 'Aggarwal Chemist & Drug House',
    distributorId: 'dist_1',
    distributorName: appConfig.wholesalerName,
    totalAmount: 900,
    status: 'DELIVERED',
    paymentMethod: 'COD',
    paymentStatus: 'PAID',
    createdAt: new Date(Date.now() - 3600000 * 24 * 10).toISOString(), // 10 days ago
    itemCount: 1,
    items: [
      { id: 'it_3', productId: '2', quantity: 10, mrp: 120, unitPrice: 90, total: 900, name: 'Amoxicillin 500mg' }
    ],
    invoiceUrl: 'https://mock-invoice-pdf-link.com/inv.pdf'
  }
];

let mockRetailers = [
  {
    id: 'ret_1',
    storeName: 'Aggarwal Chemist & Drug House',
    proprietorName: 'Rishabh Agarwal',
    mobile: '9876543210',
    gstin: '08AAAAA1111A1Z1',
    pincode: '313001',
    address: '123, Main Road, Udaipur',
    drugLicenseNo: 'DL-12345-RET',
    drugLicenseUrl: '/uploads/retailers/ret_1/license.pdf',
    accountStatus: 'VERIFIED',
    drugLicenseStatus: 'VERIFIED',
    createdAt: new Date(Date.now() - 3600000 * 24 * 30).toISOString(),
    creditLimit: 30000,
    outstandingAmount: 1840,
    paymentTermDays: 15,
    isBlocked: false,
    profileComplete: true
  },
  {
    id: 'ret_2',
    storeName: 'Udaipur Pharma Hub',
    proprietorName: 'Amit Sharma',
    mobile: '9829012345',
    gstin: '',
    pincode: '313002',
    address: '456, Sector 4, Udaipur',
    drugLicenseNo: 'DL-67890-RET',
    drugLicenseUrl: '/uploads/retailers/ret_2/license.pdf',
    accountStatus: 'PENDING',
    drugLicenseStatus: 'PENDING',
    createdAt: new Date().toISOString(),
    creditLimit: 0,
    outstandingAmount: 0,
    paymentTermDays: 15,
    isBlocked: false,
    profileComplete: false
  }
];

let mockCreditLedger = [
  { id: 'l_1', orderId: 'ord_123456', orderAmount: 1840, transactionType: 'DEBIT', runningBalance: 1840, description: 'Debit entry posted for Order #ORD_123456', createdAt: new Date(Date.now() - 3600000 * 24 * 3).toISOString() },
  { id: 'l_2', orderId: 'ord_789012', orderAmount: 900, transactionType: 'DEBIT', runningBalance: 2740, description: 'Debit entry posted for Order #ORD_789012', createdAt: new Date(Date.now() - 3600000 * 24 * 10).toISOString() },
  { id: 'l_3', orderId: 'ord_789012', orderAmount: 900, transactionType: 'CREDIT', runningBalance: 1840, description: 'Manual payment of ₹900.00 verified by distributor via COD', createdAt: new Date(Date.now() - 3600000 * 24 * 9).toISOString() }
];

let mockDistributorProfile = {
  id: 'dist_1',
  businessName: appConfig.wholesalerName,
  gstin: '08CCCCC3333C3Z3',
  drugLicenseNo: 'DL-12345-UDAIPUR',
  address: '120, Bapu Bazaar, Udaipur, Rajasthan, 313001',
  pincodeCoverage: ['313001', '313002', '313003', '313004'],
  productCount: mockProducts.length,
  totalOrders: mockOrders.length,
  totalRevenue: 900,
  isActive: true
};

// Simulation delays helper
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const apiService = {
  get: async <T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    if (USE_MOCK) {
      await delay(400);
      logger.debug(`[MOCK GET] ${url}`, config);

      let data: any = null;

      // Routing logic
      if (url === '/retailer/catalog') {
        data = { success: true, data: mockProducts };
      } else if (url === '/retailer/orders') {
        data = { success: true, data: { orders: mockOrders, count: mockOrders.length, totalPages: 1 } };
      } else if (url.startsWith('/retailer/order/')) {
        const orderId = url.split('/').pop();
        const o = mockOrders.find((x) => x.id === orderId);
        data = { success: true, data: o };
      } else if (url === '/retailer/profile') {
        const activeUser = useAuthStore.getState().user;
        const retailer = mockRetailers.find((x) => x.mobile === activeUser?.mobile) || mockRetailers[0];
        const filteredLedger = mockCreditLedger.filter(x => {
          if (!x.orderId) return false;
          const ord = mockOrders.find(o => o.id === x.orderId);
          return ord?.retailerId === retailer.id;
        });
        const outstanding = filteredLedger.reduce((sum, item) => sum + (item.transactionType === 'DEBIT' ? item.orderAmount : -item.orderAmount), 0);
        data = { success: true, data: { ...retailer, outstandingAmount: outstanding } };
      } else if (url === '/retailer/ledger') {
        const activeUser = useAuthStore.getState().user;
        const retailer = mockRetailers.find((x) => x.mobile === activeUser?.mobile) || mockRetailers[0];
        const retailerId = retailer.id;
        const filteredLedger = mockCreditLedger.filter(x => {
          if (!x.orderId) return false;
          const ord = mockOrders.find(o => o.id === x.orderId);
          return ord?.retailerId === retailerId;
        });
        const outstanding = filteredLedger.reduce((sum, item) => sum + (item.transactionType === 'DEBIT' ? item.orderAmount : -item.orderAmount), 0);
        data = {
          success: true,
          data: {
            ledger: filteredLedger,
            outstanding,
            creditLimit: retailer.creditLimit,
            availableCredit: retailer.creditLimit - outstanding
          }
        };
      } else if (url === '/distributor/products') {
        data = { success: true, data: { products: mockProducts, count: mockProducts.length, totalPages: 1 } };
      } else if (url === '/distributor/orders') {
        data = { success: true, data: { orders: mockOrders, count: mockOrders.length, totalPages: 1 } };
      } else if (url.startsWith('/distributor/retailer/') && url.endsWith('/ledger')) {
        const parts = url.split('/');
        const retailerId = parts[3];
        const retailer = mockRetailers.find(r => r.id === retailerId);
        const creditLimit = retailer ? retailer.creditLimit : 30000;
        const filteredLedger = mockCreditLedger.filter(x => {
          if (!x.orderId) return false;
          const ord = mockOrders.find(o => o.id === x.orderId);
          return ord?.retailerId === retailerId;
        });
        const outstanding = filteredLedger.reduce((sum, item) => sum + (item.transactionType === 'DEBIT' ? item.orderAmount : -item.orderAmount), 0);
        data = {
          success: true,
          data: {
            ledger: filteredLedger,
            outstanding,
            creditLimit,
            availableCredit: creditLimit - outstanding
          }
        };
      } else if (url === '/admin/retailers') {
        const mappedRetailers = mockRetailers.map(r => {
          const filteredLedger = mockCreditLedger.filter(x => {
            if (!x.orderId) return false;
            const ord = mockOrders.find(o => o.id === x.orderId);
            return ord?.retailerId === r.id;
          });
          const outstanding = filteredLedger.reduce((sum, item) => sum + (item.transactionType === 'DEBIT' ? item.orderAmount : -item.orderAmount), 0);
          return {
            ...r,
            outstandingAmount: outstanding
          };
        });
        data = { success: true, data: { retailers: mappedRetailers, count: mappedRetailers.length, totalPages: 1 } };
      } else if (url.startsWith('/admin/retailer/')) {
        const id = url.split('/').pop();
        const r = mockRetailers.find((x) => x.id === id);
        if (r) {
          const filteredLedger = mockCreditLedger.filter(x => {
            if (!x.orderId) return false;
            const ord = mockOrders.find(o => o.id === x.orderId);
            return ord?.retailerId === r.id;
          });
          const outstanding = filteredLedger.reduce((sum, item) => sum + (item.transactionType === 'DEBIT' ? item.orderAmount : -item.orderAmount), 0);
          data = { success: true, data: { ...r, outstandingAmount: outstanding } };
        } else {
          data = { success: false, error: 'Retailer not found' };
        }
      } else if (url === '/admin/orders') {
        data = { success: true, data: { orders: mockOrders, count: mockOrders.length, totalPages: 1 } };
      } else if (url.startsWith('/admin/order/')) {
        const orderId = url.split('/').pop();
        const o = mockOrders.find((x) => x.id === orderId || x.orderId === orderId);
        data = { success: true, data: o };
      } else if (url === '/admin/dashboard') {
        data = {
          success: true,
          data: {
            totalRetailers: mockRetailers.length,
            pendingVerifications: mockRetailers.filter(x => x.accountStatus === 'PENDING').length,
            todayOrders: 1,
            activeOrders: mockOrders.filter(x => x.status !== 'DELIVERED' && x.status !== 'CANCELLED').length,
            totalRevenue: 2740,
            overdueAmount: 1840
          }
        };
      } else if (url === '/admin/distributor') {
        data = { success: true, data: mockDistributorProfile };
      } else {
        data = { success: true, data: {} };
      }

      return { data, status: 200, statusText: 'OK', headers: {}, config: config || {} } as AxiosResponse<T>;
    }
    return client.get(url, config);
  },

  post: async <T = any>(url: string, body?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    if (USE_MOCK) {
      await delay(500);
      logger.debug(`[MOCK POST] ${url}`, body);

      let data: any = { success: true };

      if (url === '/auth/otp/send') {
        const normPhone = body.mobile.replace(/^\+91/, '').replace(/^91/, '').trim();
        const ret = mockRetailers.find(x => x.mobile === normPhone);
        if (ret && (ret.accountStatus === 'PENDING' || ret.accountStatus === 'REJECTED')) {
          data = { success: false, error: { message: `Your account is ${ret.accountStatus}. Access is restricted.` } };
          return { data, status: 403, statusText: 'Forbidden', headers: {}, config: config || {} } as AxiosResponse<T>;
        }
        logger.info(`[CONSOLE SMS OTP MOCK] Verification Code: 123456 sent to ${body.mobile}`);
        data = { success: true, message: 'OTP sent to mobile successfully.' };
      } else if (url === '/auth/otp/verify') {
        const mobile = body.mobile || '9999999999';
        const normPhone = mobile.replace(/^\+91/, '').replace(/^91/, '').trim();
        // Determine role mock mappings
        let role = 'RETAILER';
        let accountStatus = 'VERIFIED';
        let profileComplete = true;

        const ret = mockRetailers.find(x => x.mobile === normPhone);
        if (ret) {
          role = 'RETAILER';
          accountStatus = ret.accountStatus;
          profileComplete = ret.profileComplete ?? true;
        } else if (normPhone.endsWith('9')) {
          role = 'ADMIN';
        } else if (normPhone.endsWith('8')) {
          role = 'DISTRIBUTOR';
        } else if (normPhone.endsWith('7')) {
          role = 'RETAILER';
          accountStatus = 'PENDING';
          profileComplete = false;
        } else if (normPhone.endsWith('6')) {
          role = 'RETAILER';
          accountStatus = 'VERIFIED';
          profileComplete = false;
        }

        if (accountStatus === 'REJECTED') {
          data = { success: false, error: { message: `Your account status is ${accountStatus}. Access is restricted.` } };
          return { data, status: 403, statusText: 'Forbidden', headers: {}, config: config || {} } as AxiosResponse<T>;
        }

        data = {
          success: true,
          data: {
            token: 'jwt_mock_token_key_' + Date.now(),
            refreshToken: 'refresh_mock_token_key_' + Date.now(),
            user: {
              id: ret ? ret.id : 'usr_mock_' + normPhone.slice(-4),
              mobile: normPhone,
              role,
              accountStatus,
              profileComplete,
              name: role === 'ADMIN' ? 'System Administrator' : role === 'DISTRIBUTOR' ? appConfig.wholesalerName : (ret ? ret.proprietorName : 'Aggarwal Chemist')
            }
          }
        };
      } else if (url === '/retailer/register') {
        const normPhone = body.mobile.replace(/^\+91/, '').replace(/^91/, '').trim();
        const exists = mockRetailers.some(x => x.mobile === normPhone) || normPhone.endsWith('9') || normPhone.endsWith('8');
        if (exists) {
          data = { success: false, error: { message: 'Phone number already registered' } };
          return { data, status: 400, statusText: 'Bad Request', headers: {}, config: config || {} } as AxiosResponse<T>;
        }

        const newRetailer = {
          id: 'ret_' + Date.now(),
          storeName: body.storeName,
          proprietorName: body.ownerName,
          mobile: normPhone,
          gstin: '',
          pincode: body.pincode,
          address: body.address,
          drugLicenseNo: body.drugLicenseNo,
          drugLicenseUrl: body.drugLicenseUrl || '/uploads/retailers/temp/license.jpg',
          accountStatus: 'PENDING',
          drugLicenseStatus: 'PENDING',
          createdAt: new Date().toISOString(),
          creditLimit: 0,
          outstandingAmount: 0,
          paymentTermDays: 15,
          isBlocked: false,
          profileComplete: false
        };
        mockRetailers.push(newRetailer);
        data = {
          success: true,
          data: newRetailer,
          message: 'Registration successful! Awaiting distributor approval.'
        };
      } else if (url === '/retailer/signup') {
        data = {
          success: true,
          data: {
            status: 'PENDING',
            message: 'Account registered. Pending KYC document reviews.'
          }
        };
      } else if (url === '/retailer/order') {
        const newOrderId = 'ord_' + Math.random().toString(36).substr(2, 9).toUpperCase();
        const rpOrderId = body.paymentMethod !== 'CREDIT' && body.paymentMethod !== 'COD' ? 'rp_ord_' + Date.now() : null;

        const newOrderObj = {
          id: newOrderId,
          retailerId: 'ret_1',
          retailerName: 'Aggarwal Chemist & Drug House',
          distributorId: 'dist_1',
          distributorName: appConfig.wholesalerName,
          totalAmount: body.items.reduce((sum: number, x: any) => sum + (x.quantity * 22), 0), // flat ₹22 mock price
          status: 'PLACED',
          paymentMethod: body.paymentMethod,
          paymentStatus: 'PENDING',
          createdAt: new Date().toISOString(),
          itemCount: body.items.length,
          items: body.items.map((x: any) => ({
            id: 'it_' + Math.random().toString(36).substr(2, 4),
            productId: x.productId,
            quantity: x.quantity,
            mrp: 30,
            unitPrice: 22,
            total: x.quantity * 22,
            name: mockProducts.find(p => p.id === x.productId)?.name || 'Generic Medicine'
          })),
          razorpayOrderId: rpOrderId
        };

        mockOrders.push(newOrderObj as any);

        // Record debit ledger entry
        mockCreditLedger.push({
          id: 'l_' + Date.now(),
          orderId: newOrderId,
          orderAmount: newOrderObj.totalAmount,
          transactionType: 'DEBIT',
          runningBalance: mockCreditLedger.reduce((sum, item) => sum + (item.transactionType === 'DEBIT' ? item.orderAmount : -item.orderAmount), 0) + newOrderObj.totalAmount,
          description: `Debit entry posted for Order #${newOrderId.slice(-6).toUpperCase()}`,
          createdAt: new Date().toISOString()
        });

        data = {
          success: true,
          orderId: newOrderId,
          razorpayOrderId: rpOrderId
        };
      } else if (url === '/distributor/product') {
        const newProd = {
          id: 'p_' + Date.now(),
          distributorId: 'dist_1',
          name: body.name,
          salt: body.salt,
          company: body.company,
          packSize: body.packSize,
          mrp: body.mrp,
          distributorPrice: body.distributorPrice,
          stockStatus: body.stockStatus,
          schedule: body.schedule || 'OTC',
          imageUrl: body.imageUrl || 'https://placeholder.com/product'
        };
        mockProducts.push(newProd);
        data = { success: true, data: { productId: newProd.id } };
      } else if (url.startsWith('/distributor/order/') && url.endsWith('/status')) {
        const orderId = url.split('/')[3];
        const ord = mockOrders.find(x => x.id === orderId);
        if (ord) {
          ord.status = body.status;
          if (body.status === 'DELIVERED') {
            ord.invoiceUrl = 'https://mock-invoice-pdf-link.com/inv.pdf';
          }
        }
        data = { success: true, data: ord };
      } else if (url === '/distributor/payment') {
        const ord = mockOrders.find(x => x.id === body.orderId);
        if (ord) {
          ord.paymentStatus = 'PAID';
        }
        // credit ledger entry
        mockCreditLedger.push({
          id: 'l_' + Date.now(),
          orderId: body.orderId,
          orderAmount: body.amount,
          transactionType: 'CREDIT',
          runningBalance: mockCreditLedger.reduce((sum, item) => sum + (item.transactionType === 'DEBIT' ? item.orderAmount : -item.orderAmount), 0) - body.amount,
          description: `Manual payment of ₹${body.amount} verified by distributor via ${body.method}`,
          createdAt: new Date().toISOString()
        });
      } else if (url.startsWith('/distributor/retailer/') && url.endsWith('/credit')) {
        const parts = url.split('/');
        const id = parts[3];
        const ret = mockRetailers.find(x => x.id === id);
        if (ret) {
          ret.creditLimit = body.creditLimit;
          ret.isBlocked = body.isBlocked;
        }
        data = { success: true, message: 'Credit limits configured successfully' };
      } else if (url.startsWith('/admin/retailer/') && url.endsWith('/verify')) {
        const id = url.split('/')[3];
        const ret = mockRetailers.find(x => x.id === id);
        if (ret) {
          ret.accountStatus = 'VERIFIED';
          ret.drugLicenseStatus = 'VERIFIED';
          ret.creditLimit = 30000;
        }
        logger.info(`[PUSH NOTIFICATION] User Account Verified push sent to Retailer ${id}`);
        data = { success: true, message: 'Retailer KYC verified' };
      } else if (url.startsWith('/admin/retailer/') && url.endsWith('/reject')) {
        const id = url.split('/')[3];
        const ret = mockRetailers.find(x => x.id === id);
        if (ret) {
          ret.accountStatus = 'REJECTED';
          ret.drugLicenseStatus = 'REJECTED';
        }
        console.log(`[PUSH NOTIFICATION] KYC Rejected: ${body.reason}`);
        data = { success: true, message: 'Retailer KYC rejected' };
      } else if (url.startsWith('/distributor/retailer/') && url.endsWith('/approve')) {
        const parts = url.split('/');
        const id = parts[3];
        const ret = mockRetailers.find(x => x.id === id);
        if (ret) {
          ret.accountStatus = 'VERIFIED';
          ret.drugLicenseStatus = 'VERIFIED';
          ret.creditLimit = 30000;
        }
        data = { success: true, message: 'Retailer approved successfully' };
      } else if (url.startsWith('/distributor/retailer/') && url.endsWith('/reject')) {
        const parts = url.split('/');
        const id = parts[3];
        const ret = mockRetailers.find(x => x.id === id);
        if (ret) {
          ret.accountStatus = 'REJECTED';
          ret.drugLicenseStatus = 'REJECTED';
        }
        data = { success: true, message: 'Retailer rejected successfully' };
      } else if (url === '/user/fcm-token') {
        data = { success: true, message: 'FCM Token registered successfully' };
      } else if (url === '/user/fcm-token/delete') {
        data = { success: true, message: 'FCM Token deleted successfully' };
      } else if (url === '/upload/presigned-url') {
        const fileKey = `licenses/${Date.now()}-${body.filename || 'mock_file.jpg'}`;
        data = {
          success: true,
          data: {
            uploadUrl: `https://mock-r2-upload.cloudflarestorage.com/pharma-b2b/${fileKey}?signature=mock_sig_12345`,
            publicUrl: `https://pub-mock-domain.r2.dev/${fileKey}`,
          },
        };
      }

      return { data, status: 200, statusText: 'OK', headers: {}, config: config || {} } as AxiosResponse<T>;
    }
    return client.post(url, body, config);
  },

  put: async <T = any>(url: string, body?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    if (USE_MOCK) {
      await delay(400);
      logger.debug(`[MOCK PUT] ${url}`, body);

      let data: any = { success: true };

      if (url.startsWith('/distributor/product/')) {
        const id = url.split('/').pop();
        const idx = mockProducts.findIndex(x => x.id === id);
        if (idx !== -1) {
          mockProducts[idx] = { ...mockProducts[idx], ...body };
        }
      } else if (url === '/retailer/profile/complete') {
        const activeUser = useAuthStore.getState().user;
        if (activeUser) {
          activeUser.profileComplete = true;
        }
        const ret = mockRetailers.find(x => x.mobile === activeUser?.mobile);
        if (ret) {
          ret.profileComplete = true;
          ret.gstin = body.gstin;
          ret.email = body.email;
        }
        data = { success: true, message: 'Profile completed successfully' };
      } else if (url.startsWith('/admin/retailer/') && url.endsWith('/credit-override')) {
        const parts = url.split('/');
        const id = parts[3];
        const ret = mockRetailers.find(x => x.id === id);
        if (ret) {
          ret.creditLimit = body.creditLimit;
          ret.isBlocked = body.isBlocked;
        }
        logger.info(`[ADMIN CREDIT OVERRIDE] Retailer: ${id} | New Limit: ${body.creditLimit}`);
      } else if (url === '/admin/distributor') {
        mockDistributorProfile = { ...mockDistributorProfile, ...body };
      }

      return { data, status: 200, statusText: 'OK', headers: {}, config: config || {} } as AxiosResponse<T>;
    }
    return client.put(url, body, config);
  },

  delete: async <T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    if (USE_MOCK) {
      await delay(400);
      logger.debug(`[MOCK DELETE] ${url}`);

      if (url.startsWith('/distributor/product/')) {
        const id = url.split('/').pop();
        const idx = mockProducts.findIndex(x => x.id === id);
        if (idx !== -1) {
          mockProducts.splice(idx, 1);
        }
      }

      return { data: { success: true } as any, status: 200, statusText: 'OK', headers: {}, config: config || {} } as AxiosResponse<T>;
    }
    return client.delete(url, config);
  },
};
export default client;
