import express from 'express';
import {
  getAdminOverview,
  getAllUsers,
  toggleUserSuspension,
  verifySeller,
  getAdminSellers,
  getAdminServices,
  toggleServiceActive,
  getAdminOrders,
  getAdminTransactions,
  getAdminReviews,
  deleteReview,
  getReports,
  getPlatformSettings,
  updatePlatformSettings,
} from '../controllers/adminController.js';
import { protect, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, requireAdmin);
router.get('/overview', getAdminOverview);
router.get('/users', getAllUsers);
router.patch('/users/:id/suspend', toggleUserSuspension);
router.get('/sellers', getAdminSellers);
router.patch('/sellers/:id/verify', verifySeller);
router.get('/services', getAdminServices);
router.patch('/services/:id/toggle', toggleServiceActive);
router.get('/orders', getAdminOrders);
router.get('/transactions', getAdminTransactions);
router.get('/reviews', getAdminReviews);
router.delete('/reviews/:id', deleteReview);
router.get('/reports', getReports);
router.get('/settings', getPlatformSettings);
router.put('/settings', updatePlatformSettings);

export default router;
