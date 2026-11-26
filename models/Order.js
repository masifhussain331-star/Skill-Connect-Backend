import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    packageType: {
      type: String,
      enum: ['basic', 'standard', 'premium'],
      required: true,
    },
    packageDetails: {
      name: String,
      description: String,
      deliveryTime: Number,
      revisions: Number,
      features: [String],
    },
    price: {
      type: Number,
      required: true,
      min: 5,
    },
    platformCommission: {
      type: Number,
      required: true,
    },
    sellerEarnings: {
      type: Number,
      required: true,
    },
    requirements: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: [
        'Pending',
        'Accepted',
        'In Progress',
        'Delivered',
        'Revision Requested',
        'Completed',
        'Cancelled',
      ],
      default: 'Pending',
      index: true,
    },
    deliveryFiles: [
      {
        filename: String,
        url: String,
      },
    ],
    deliveryMessage: {
      type: String,
      default: '',
    },
    revisionNote: {
      type: String,
      default: '',
    },
    revisionCount: {
      type: Number,
      default: 0,
    },
    maxRevisions: {
      type: Number,
      default: 2,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded'],
      default: 'pending',
    },
    paymentProvider: {
      type: String,
      enum: ['stripe', 'paypal', 'pakistan_local', 'manual'],
      default: 'manual',
    },
    dueDate: Date,
    deliveredAt: Date,
    completedAt: Date,
    isReviewed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Order = mongoose.model('Order', orderSchema);
export default Order;
