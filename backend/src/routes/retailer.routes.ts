import { Router } from 'express';
import { signup, getProfile, getCatalog, getLedger, register, completeProfile } from '../controllers/retailer.controller';
import { authMiddleware } from '../middleware/auth';
import { roleGuard } from '../middleware/roleGuard';
import { retailerStatusMiddleware } from '../middleware/retailerStatus';

const router = Router();

// Public Retailer Registration Route (before authMiddleware)
router.post('/register', register);

// Apply authentication, role guards, and account status middlewares to all retailer endpoints
router.use(authMiddleware);
router.use(roleGuard(['RETAILER']));
router.use(retailerStatusMiddleware);

// Retailer Sign-up Route
router.post('/signup', signup);

// Retailer Profile Route
router.get('/profile', getProfile);

// Retailer Ledger Route
router.get('/ledger', getLedger);

// Retailer Catalog Route
router.get('/catalog', getCatalog);

// Complete Profile Route
router.put('/profile/complete', completeProfile);

export default router;
