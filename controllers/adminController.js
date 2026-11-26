import User from '../models/User.js';
import SellerProfile from '../models/SellerProfile.js';
import Service from '../models/Service.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import Transaction from '../models/Transaction.js';
import PlatformSetting from '../models/PlatformSetting.js';
import Report from '../models/Report.js';

export const getAdminOverview = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalSellers,
      totalServices,
      totalOrders,
      completedOrders,
      totalReviews,
      openReports,
      revenueAgg,
    ] = await Promise.all([
      User.countDocuments(),
      SellerProfile.countDocuments(),
      Service.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ status: 'Completed' }),
      Review.countDocuments(),
      Report.countDocuments({ status: 'open' }),
      Transaction.aggregate([
        { $match: { status: 'completed' } },
        {
          $group: {
            _id: null,
            grossVolume: { $sum: '$amount' },
            platformCommission: { $sum: '$commission' },
          },
        },
      ]),
    ]);

    res.json({
      stats: {
        totalUsers,
        totalSellers,
        totalServices,
        totalOrders,
        completedOrders,
        totalReviews,
        openReports,
        grossVolume: revenueAgg[0]?.grossVolume || 0,
        platformCommission: revenueAgg[0]?.platformCommission || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).limit(100);
    res.json({ users });
  } catch (error) {
    next(error);
  }
};

export const toggleUserSuspension = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Cannot suspend an admin account' });
    }
    user.isSuspended = !user.isSuspended;
    await user.save({ validateBeforeSave: false });
    res.json({ message: `User ${user.isSuspended ? 'suspended' : 'reactivated'}`, user });
  } catch (error) {
    next(error);
  }
};

export const verifySeller = async (req, res, next) => {
  try {
    const seller = await SellerProfile.findById(req.params.id);
    if (!seller) return res.status(404).json({ message: 'Seller not found' });
    seller.isVerified = !seller.isVerified;
    await seller.save();
    res.json({ message: 'Seller verification updated', seller });
  } catch (error) {
    next(error);
  }
};

export const getAdminOrders = async (req, res, next) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('buyer', 'fullName username')
      .populate('seller', 'fullName username')
      .populate('service', 'title');
    res.json({ orders });
  } catch (error) {
    next(error);
  }
};

export const getAdminSellers = async (req, res, next) => {
  try {
    const sellers = await SellerProfile.find().sort({ createdAt: -1 }).limit(120);
    res.json({ sellers });
  } catch (error) {
    next(error);
  }
};

export const getAdminServices = async (req, res, next) => {
  try {
    const services = await Service.find()
      .sort({ createdAt: -1 })
      .limit(120)
      .populate('sellerProfile', 'fullName username');
    res.json({ services });
  } catch (error) {
    next(error);
  }
};

export const toggleServiceActive = async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ message: 'Service not found' });
    service.isActive = !service.isActive;
    await service.save();
    res.json({ message: `Service ${service.isActive ? 'activated' : 'deactivated'}`, service });
  } catch (error) {
    next(error);
  }
};

export const getAdminTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('buyer', 'fullName username')
      .populate('seller', 'fullName username')
      .populate('order', 'orderNumber status');
    res.json({ transactions });
  } catch (error) {
    next(error);
  }
};

export const getAdminReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('buyer', 'fullName username')
      .populate('seller', 'fullName username')
      .populate('service', 'title');
    res.json({ reviews });
  } catch (error) {
    next(error);
  }
};

export const deleteReview = async (req, res, next) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    res.json({ message: 'Review removed' });
  } catch (error) {
    next(error);
  }
};

export const getReports = async (req, res, next) => {
  try {
    const reports = await Report.find()
      .sort({ createdAt: -1 })
      .populate('reporter', 'fullName username');
    res.json({ reports });
  } catch (error) {
    next(error);
  }
};

export const getPlatformSettings = async (req, res, next) => {
  try {
    const settings = await PlatformSetting.findOne({ key: 'global' });
    res.json({ settings });
  } catch (error) {
    next(error);
  }
};

export const updatePlatformSettings = async (req, res, next) => {
  try {
    const { commissionPercent, maintenanceMode, enabledPaymentProviders } = req.body;
    const settings = await PlatformSetting.findOneAndUpdate(
      { key: 'global' },
      {
        ...(commissionPercent !== undefined && { commissionPercent: Number(commissionPercent) }),
        ...(maintenanceMode !== undefined && { maintenanceMode: Boolean(maintenanceMode) }),
        ...(enabledPaymentProviders && { enabledPaymentProviders }),
      },
      { new: true, upsert: true }
    );
    res.json({ message: 'Platform settings updated', settings });
  } catch (error) {
    next(error);
  }
};
