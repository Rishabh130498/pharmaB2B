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
} from '../controllers/admin.controller';
import { authMiddleware } from '../middleware/auth';
import { roleGuard } from '../middleware/roleGuard';

const router = Router();

// Apply auth and role protection to all admin endpoints
router.use(authMiddleware);
router.use(roleGuard(['ADMIN']));

// Retailer management
router.get('/retailers', getRetailers);
router.get('/retailer/:id', getRetailer);
router.post('/retailer/:id/verify', verifyRetailer);
router.post('/retailer/:id/reject', rejectRetailer);
router.put('/retailer/:id/credit-override', creditOverride);

// Order auditing
router.get('/orders', getOrders);
router.get('/order/:id', getOrder);

// Dashboard stats
router.get('/dashboard', getDashboardKpis);

// Distributor settings
router.get('/distributor', getDistributor);
router.put('/distributor', updateDistributor);

export default router;
