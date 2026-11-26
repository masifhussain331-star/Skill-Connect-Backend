import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';

export const getConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .sort({ lastMessageAt: -1 })
      .populate('participants', 'fullName username profileImage isOnline lastSeen role');

    res.json({ conversations });
  } catch (error) {
    next(error);
  }
};

export const startOrGetConversation = async (req, res, next) => {
  try {
    const { recipientId } = req.body;
    if (!recipientId) {
      return res.status(400).json({ message: 'Recipient ID is required' });
    }
    if (recipientId === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot start a conversation with yourself' });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ message: 'Recipient not found' });
    }

    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, recipientId] },
    }).populate('participants', 'fullName username profileImage isOnline lastSeen role');

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, recipientId],
        unreadCounts: { [req.user._id.toString()]: 0, [recipientId]: 0 },
      });
      conversation = await conversation.populate(
        'participants',
        'fullName username profileImage isOnline lastSeen role'
      );
    }

    res.json({ conversation });
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    const isParticipant = conversation.participants.some(
      (p) => p.toString() === req.user._id.toString()
    );
    if (!isParticipant) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const messages = await Message.find({ conversation: conversationId })
      .sort({ createdAt: 1 })
      .populate('sender', 'fullName username profileImage');

    // Reset unread count for current user
    conversation.unreadCounts.set(req.user._id.toString(), 0);
    await conversation.save();

    res.json({ messages });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { content, attachments } = req.body;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    const recipientId = conversation.participants.find(
      (p) => p.toString() !== req.user._id.toString()
    );

    if (!recipientId) {
      return res.status(400).json({ message: 'Invalid conversation participants' });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      recipient: recipientId,
      content: content || '',
      attachments: Array.isArray(attachments) ? attachments : [],
      messageType: attachments?.length ? 'file' : 'text',
      readBy: [req.user._id],
    });

    const populated = await message.populate('sender', 'fullName username profileImage');

    conversation.lastMessage = content || (attachments?.length ? 'Sent an attachment' : '');
    conversation.lastMessageAt = new Date();
    const prevUnread = conversation.unreadCounts.get(recipientId.toString()) || 0;
    conversation.unreadCounts.set(recipientId.toString(), prevUnread + 1);
    await conversation.save();

    const io = req.app.get('io');
    if (io) {
      io.to(recipientId.toString()).emit('new_message', populated);
      io.to(req.user._id.toString()).emit('new_message', populated);
    }

    res.status(201).json({ message: populated });
  } catch (error) {
    next(error);
  }
};
