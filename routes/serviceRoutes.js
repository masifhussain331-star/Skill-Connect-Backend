import express from 'express';
import {
  getCategoriesWithCounts,
  getServices,
  getSearchSuggestions,
  getServiceById,
  getMyServices,
  createService,
  updateService,
  deleteService,
} from '../controllers/serviceController.js';
import { protect, requireSeller } from '../middleware/auth.js';

const router = express.Router();

router.get('/categories', getCategoriesWithCounts);
router.get('/suggestions', getSearchSuggestions);
router.get('/me/listings', protect, requireSeller, getMyServices);
router.get('/', getServices);
router.get('/:id', getServiceById);
router.post('/', protect, requireSeller, createService);
router.put('/:id', protect, requireSeller, updateService);
router.delete('/:id', protect, requireSeller, deleteService);

export default router;
