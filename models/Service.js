import mongoose from 'mongoose';

const packageTierSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 5 },
    deliveryTime: { type: Number, required: true, min: 1 },
    revisions: { type: Number, default: 2 },
    features: { type: [String], default: [] },
  },
  { _id: false }
);

const serviceSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sellerProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SellerProfile',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Service title is required'],
      trim: true,
      maxlength: 140,
    },
    slug: {
      type: String,
      unique: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Service description is required'],
      maxlength: 4000,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      index: true,
    },
    images: {
      type: [String],
      default: [],
    },
    startingPrice: {
      type: Number,
      required: true,
      min: 5,
      index: true,
    },
    deliveryTime: {
      type: Number,
      required: true,
      min: 1,
      index: true,
    },
    revisionPolicy: {
      type: String,
      default: 'Includes revisions as specified in your selected package.',
    },
    packages: {
      basic: { type: packageTierSchema, required: true },
      standard: { type: packageTierSchema, required: true },
      premium: { type: packageTierSchema, required: true },
    },
    requirements: {
      type: [String],
      default: ['Project brief and goals', 'Reference links or brand assets'],
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    rating: {
      type: Number,
      default: 5.0,
      min: 0,
      max: 5,
      index: true,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    orderCount: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isSampleData: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

serviceSchema.index({
  title: 'text',
  description: 'text',
  category: 'text',
  tags: 'text',
});

const Service = mongoose.model('Service', serviceSchema);
export default Service;
