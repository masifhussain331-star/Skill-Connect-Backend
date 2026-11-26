import express from 'express';
import {
  getConversations,
  startOrGetConversation,
  getMessages,
  sendMessage,
} from '../controllers/messageController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/conversations', getConversations);
router.post('/conversations', startOrGetConversation);
router.get('/:conversationId', getMessages);
router.post('/:conversationId', sendMessage);

export default router;
