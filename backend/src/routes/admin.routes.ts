import { Router } from 'express';
import {
  getRetailers,
  getRetailer,
  verifyRetailer,
  rejectRetailer,
  getOrders,
  getOrder,
  getDashboardKpis,
  getDistributor,
  updateDistributor,
  creditOverride,
  getRetailerLedger,
} from '../controllers/admin.controller';
import { authMiddleware } from '../middleware/auth';
import { roleGuard } from '../middleware/roleGuard';

const router = Router();

// Apply auth protection globally to all admin endpoints
router.use(authMiddleware);

// Retailer management
router.get('/retailers', roleGuard(['ADMIN', 'DISTRIBUTOR']), getRetailers);
router.get('/retailer/:id', roleGuard(['ADMIN']), getRetailer);
router.get('/retailer/:id/ledger', roleGuard(['ADMIN']), getRetailerLedger);
router.post('/retailer/:id/verify', roleGuard(['ADMIN']), verifyRetailer);
router.post('/retailer/:id/reject', roleGuard(['ADMIN']), rejectRetailer);
router.put('/retailer/:id/credit-override', roleGuard(['ADMIN']), creditOverride);

// Order auditing
router.get('/orders', roleGuard(['ADMIN']), getOrders);
router.get('/order/:id', roleGuard(['ADMIN']), getOrder);

// Dashboard stats
router.get('/dashboard', roleGuard(['ADMIN']), getDashboardKpis);

// Distributor settings
router.get('/distributor', roleGuard(['ADMIN', 'DISTRIBUTOR']), getDistributor);
router.put('/distributor', roleGuard(['ADMIN', 'DISTRIBUTOR']), updateDistributor);

export default router;
