import express from 'express';
import { createReview, getMyReviews } from '../controllers/reviewController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.post('/', createReview);
router.get('/', getMyReviews);

export default router;
