import { Router } from 'express';
import { placeOrder, getRetailerOrders, getRetailerOrder } from '../controllers/order.controller';
import { authMiddleware } from '../middleware/auth';
import { roleGuard } from '../middleware/roleGuard';
import { retailerStatusMiddleware } from '../middleware/retailerStatus';

const router = Router();

// Apply auth, role, and retailer status checks to all order endpoints
router.use(authMiddleware);
router.use(roleGuard(['RETAILER']));
router.use(retailerStatusMiddleware);

// Order actions
router.post('/order', placeOrder);
router.get('/orders', getRetailerOrders);
router.get('/order/:id', getRetailerOrder);

export default router;
