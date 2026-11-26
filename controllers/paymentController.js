import Order from '../models/Order.js';
import Transaction from '../models/Transaction.js';
import PlatformSetting from '../models/PlatformSetting.js';

export const getPaymentConfig = async (req, res, next) => {
  try {
    const settings = await PlatformSetting.findOne({ key: 'global' });
    res.json({
      commissionPercent: settings?.commissionPercent ?? 10,
      providers: {
        stripe: {
          configured: Boolean(process.env.STRIPE_SECRET_KEY),
          mode: process.env.STRIPE_SECRET_KEY?.startsWith('sk_live_') ? 'live' : 'test_or_unconfigured',
        },
        paypal: {
          configured: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
          mode: process.env.PAYPAL_MODE || 'sandbox',
        },
        pakistanLocal: {
          configured: true,
          provider: process.env.PAKISTAN_LOCAL_PROVIDER || 'JazzCash / EasyPaisa / Bank Transfer',
        },
        manual: {
          configured: true,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const checkoutOrder = async (req, res, next) => {
  try {
    const { orderId, provider = 'manual', providerTransactionId = '' } = req.body;
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (order.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the buyer can complete checkout' });
    }

    if (provider === 'stripe' && !process.env.STRIPE_SECRET_KEY) {
      return res.status(400).json({
        message: 'Stripe is not configured on the server. Set STRIPE_SECRET_KEY in backend/.env.',
      });
    }
    if (provider === 'paypal' && !process.env.PAYPAL_CLIENT_ID) {
      return res.status(400).json({
        message: 'PayPal is not configured on the server. Set PAYPAL_CLIENT_ID in backend/.env.',
      });
    }

    order.paymentProvider = provider;
    order.paymentStatus = provider === 'manual' || provider === 'pakistan_local' ? 'pending' : 'paid';
    await order.save();

    const tx = await Transaction.findOneAndUpdate(
      { order: order._id },
      {
        provider,
        providerTransactionId: providerTransactionId || `TX-${Date.now()}`,
        status: order.paymentStatus === 'paid' ? 'completed' : 'pending',
        notes: `Checkout submitted via ${provider}`,
      },
      { new: true }
    );

    res.json({
      message:
        order.paymentStatus === 'paid'
          ? 'Payment recorded'
          : 'Manual/Local payment reference recorded. Awaiting verification.',
      order,
      transaction: tx,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({
      $or: [{ buyer: req.user._id }, { seller: req.user._id }],
    })
      .sort({ createdAt: -1 })
      .populate('order', 'orderNumber status');

    res.json({ transactions });
  } catch (error) {
    next(error);
  }
};
