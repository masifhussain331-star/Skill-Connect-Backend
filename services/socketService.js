import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const initSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('_id fullName username');
      if (!user) return next(new Error('User not found'));
      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user._id.toString();
    socket.join(userId);

    await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() });
    io.emit('user_status', { userId, isOnline: true });

    socket.on('typing', ({ recipientId, conversationId, isTyping }) => {
      if (recipientId) {
        io.to(recipientId).emit('typing', {
          senderId: userId,
          conversationId,
          isTyping,
        });
      }
    });

    // WebRTC Signaling for Voice & Video calls
    socket.on('call_user', ({ recipientId, offer, callType }) => {
      io.to(recipientId).emit('incoming_call', {
        callerId: userId,
        callerName: socket.user.fullName,
        offer,
        callType, // 'audio' | 'video'
      });
    });

    socket.on('answer_call', ({ callerId, answer }) => {
      io.to(callerId).emit('call_answered', {
        responderId: userId,
        answer,
      });
    });

    socket.on('ice_candidate', ({ targetId, candidate }) => {
      io.to(targetId).emit('ice_candidate', {
        senderId: userId,
        candidate,
      });
    });

    socket.on('end_call', ({ targetId }) => {
      io.to(targetId).emit('call_ended', { senderId: userId });
    });

    socket.on('disconnect', async () => {
      await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen: new Date() });
      io.emit('user_status', { userId, isOnline: false });
    });
  });
};
