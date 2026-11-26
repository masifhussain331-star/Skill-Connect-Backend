import Review from '../models/Review.js';
import Order from '../models/Order.js';
import Service from '../models/Service.js';
import SellerProfile from '../models/SellerProfile.js';

export const createReview = async (req, res, next) => {
  try {
    const { orderId, rating, comment } = req.body;
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (order.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the buyer can review this order' });
    }
    if (order.status !== 'Completed') {
      return res.status(400).json({ message: 'You can only review completed orders' });
    }
    if (order.isReviewed) {
      return res.status(409).json({ message: 'This order has already been reviewed' });
    }

    const sellerProfile = await SellerProfile.findOne({ user: order.seller });

    const review = await Review.create({
      order: order._id,
      service: order.service,
      seller: order.seller,
      sellerProfile: sellerProfile._id,
      buyer: req.user._id,
      rating: Number(rating),
      comment,
    });

    order.isReviewed = true;
    await order.save();

    // Recalculate service and seller average rating
    const serviceReviews = await Review.find({ service: order.service });
    const avgServiceRating =
      serviceReviews.reduce((acc, r) => acc + r.rating, 0) / serviceReviews.length;

    await Service.findByIdAndUpdate(order.service, {
      rating: Number(avgServiceRating.toFixed(2)),
      reviewCount: serviceReviews.length,
    });

    const sellerReviews = await Review.find({ seller: order.seller });
    const avgSellerRating =
      sellerReviews.reduce((acc, r) => acc + r.rating, 0) / sellerReviews.length;

    await SellerProfile.findByIdAndUpdate(sellerProfile._id, {
      rating: Number(avgSellerRating.toFixed(2)),
      reviewCount: sellerReviews.length,
    });

    res.status(201).json({ message: 'Review submitted', review });
  } catch (error) {
    next(error);
  }
};

export const getMyReviews = async (req, res, next) => {
  try {
    const filter =
      req.query.as === 'seller' ? { seller: req.user._id } : { buyer: req.user._id };

    const reviews = await Review.find(filter)
      .sort({ createdAt: -1 })
      .populate('service', 'title')
      .populate('buyer', 'fullName username profileImage')
      .populate('seller', 'fullName username profileImage');

    res.json({ reviews });
  } catch (error) {
    next(error);
  }
};
