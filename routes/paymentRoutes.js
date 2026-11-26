import express from 'express';
import {
  getPaymentConfig,
  checkoutOrder,
  getMyTransactions,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/config', getPaymentConfig);
router.post('/checkout', protect, checkoutOrder);
router.get('/transactions', protect, getMyTransactions);

export default router;
