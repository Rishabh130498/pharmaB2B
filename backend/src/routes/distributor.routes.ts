import { Router } from 'express';
import {
  createProduct,
  updateProduct,
  deleteProduct,
  getProducts,
  getOrders,
  updateOrderStatus,
  setRetailerCredit,
  getRetailerLedger,
  recordManualPayment,
  approveRetailer,
  rejectRetailer,
} from '../controllers/distributor.controller';
import { authMiddleware } from '../middleware/auth';
import { distributorGuard } from '../middleware/distributorGuard';

const router = Router();

// Apply auth and distributor checks globally to all routes
router.use(authMiddleware);
router.use(distributorGuard);

// Catalog Product routes
router.post('/product', createProduct);
router.put('/product/:id', updateProduct);
router.delete('/product/:id', deleteProduct);
router.get('/products', getProducts);

// Order routes
router.get('/orders', getOrders);
router.put('/order/:id/status', updateOrderStatus);

// Retailer credit and ledger routes
router.put('/retailer/:id/credit', setRetailerCredit);
router.get('/retailer/:id/ledger', getRetailerLedger);
router.post('/retailer/:id/approve', approveRetailer);
router.post('/retailer/:id/reject', rejectRetailer);

// Manual payment log route
router.post('/payment/manual', recordManualPayment);

export default router;
