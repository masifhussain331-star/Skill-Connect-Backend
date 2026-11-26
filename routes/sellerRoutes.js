import express from 'express';
import {
  getSellers,
  getSellerByUsername,
  getMySellerProfile,
  upsertSellerProfile,
} from '../controllers/sellerController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getSellers);
router.get('/me/profile', protect, getMySellerProfile);
router.put('/me/profile', protect, upsertSellerProfile);
router.get('/:identifier', getSellerByUsername);

export default router;
