import Order from '../models/Order.js';
import Service from '../models/Service.js';
import SellerProfile from '../models/SellerProfile.js';
import Transaction from '../models/Transaction.js';
import PlatformSetting from '../models/PlatformSetting.js';

export const createOrder = async (req, res, next) => {
  try {
    const { serviceId, packageType = 'basic', requirements = '', paymentProvider = 'manual' } =
      req.body;

    const service = await Service.findById(serviceId);
    if (!service || !service.isActive) {
      return res.status(404).json({ message: 'Service not found or inactive' });
    }

    if (service.seller.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot order your own service' });
    }

    const pkg = service.packages[packageType];
    if (!pkg) {
      return res.status(400).json({ message: 'Invalid package tier selected' });
    }

    const settings = await PlatformSetting.findOne({ key: 'global' });
    const commissionPercent = settings?.commissionPercent ?? 10;

    const price = Number(pkg.price);
    const platformCommission = Number(((price * commissionPercent) / 100).toFixed(2));
    const sellerEarnings = Number((price - platformCommission).toFixed(2));
    const orderNumber = `ORD-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + (pkg.deliveryTime || 3));

    const order = await Order.create({
      orderNumber,
      buyer: req.user._id,
      seller: service.seller,
      service: service._id,
      packageType,
      packageDetails: {
        name: pkg.name,
        description: pkg.description,
        deliveryTime: pkg.deliveryTime,
        revisions: pkg.revisions,
        features: pkg.features,
      },
      price,
      platformCommission,
      sellerEarnings,
      requirements,
      maxRevisions: pkg.revisions || 2,
      paymentProvider,
      paymentStatus: 'pending',
      dueDate,
    });

    await Transaction.create({
      order: order._id,
      buyer: req.user._id,
      seller: service.seller,
      amount: price,
      commission: platformCommission,
      netAmount: sellerEarnings,
      provider: paymentProvider,
      status: 'pending',
      notes: `Order ${orderNumber} initialized`,
    });

    res.status(201).json({ message: 'Order placed successfully', order });
  } catch (error) {
    next(error);
  }
};

export const getMyOrders = async (req, res, next) => {
  try {
    const role = req.query.as === 'seller' ? 'seller' : 'buyer';
    const filter = role === 'seller' ? { seller: req.user._id } : { buyer: req.user._id };

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .populate('service', 'title category startingPrice')
      .populate('buyer', 'fullName username profileImage country')
      .populate('seller', 'fullName username profileImage country');

    res.json({ orders });
  } catch (error) {
    next(error);
  }
};

export const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('service', 'title category packages')
      .populate('buyer', 'fullName username email profileImage country')
      .populate('seller', 'fullName username email profileImage country');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const isParticipant =
      order.buyer._id.toString() === req.user._id.toString() ||
      order.seller._id.toString() === req.user._id.toString() ||
      req.user.role === 'admin';

    if (!isParticipant) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    res.json({ order });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, deliveryMessage, deliveryFiles, revisionNote } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const userId = req.user._id.toString();
    const isBuyer = order.buyer.toString() === userId;
    const isSeller = order.seller.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isBuyer && !isSeller && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Seller transitions
    if (['Accepted', 'In Progress', 'Delivered'].includes(status)) {
      if (!isSeller && !isAdmin) {
        return res.status(403).json({ message: 'Only the seller can perform this action' });
      }
      order.status = status;
      if (status === 'Delivered') {
        order.deliveredAt = new Date();
        if (deliveryMessage) order.deliveryMessage = deliveryMessage;
        if (Array.isArray(deliveryFiles)) order.deliveryFiles = deliveryFiles;
      }
    } else if (status === 'Revision Requested') {
      if (!isBuyer && !isAdmin) {
        return res.status(403).json({ message: 'Only the buyer can request revisions' });
      }
      if (order.revisionCount >= order.maxRevisions) {
        return res.status(400).json({ message: 'Maximum package revisions reached' });
      }
      order.status = 'Revision Requested';
      order.revisionCount += 1;
      order.revisionNote = revisionNote || 'Revision requested by buyer';
    } else if (status === 'Completed') {
      if (!isBuyer && !isAdmin) {
        return res.status(403).json({ message: 'Only the buyer can approve and complete the order' });
      }
      order.status = 'Completed';
      order.completedAt = new Date();
      order.paymentStatus = 'paid';

      await Service.findByIdAndUpdate(order.service, { $inc: { orderCount: 1 } });
      await SellerProfile.findOneAndUpdate(
        { user: order.seller },
        { $inc: { completedProjects: 1, totalEarnings: order.sellerEarnings } }
      );
      await Transaction.findOneAndUpdate(
        { order: order._id },
        { status: 'completed' }
      );
    } else if (status === 'Cancelled') {
      if (order.status === 'Completed') {
        return res.status(400).json({ message: 'Completed orders cannot be cancelled' });
      }
      order.status = 'Cancelled';
      if (order.paymentStatus === 'paid') {
        order.paymentStatus = 'refunded';
        await Transaction.findOneAndUpdate({ order: order._id }, { status: 'refunded' });
      }
    } else {
      return res.status(400).json({ message: 'Invalid status transition' });
    }

    await order.save();
    res.json({ message: `Order updated to ${order.status}`, order });
  } catch (error) {
    next(error);
  }
};
