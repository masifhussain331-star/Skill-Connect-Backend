import mongoose from 'mongoose';

const portfolioItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    projectUrl: { type: String, default: '' },
  },
  { _id: true }
);

const sellerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    sellerId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    professionalTitle: {
      type: String,
      required: true,
      trim: true,
    },
    skillCategory: {
      type: String,
      required: true,
      index: true,
    },
    skills: {
      type: [String],
      default: [],
      index: true,
    },
    bio: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    country: {
      type: String,
      required: true,
      trim: true,
    },
    languages: {
      type: [String],
      default: ['English'],
    },
    experienceLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Expert', 'Top Rated'],
      default: 'Expert',
    },
    hourlyRate: {
      type: Number,
      required: true,
      min: 5,
    },
    rating: {
      type: Number,
      default: 5.0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    completedProjects: {
      type: Number,
      default: 0,
    },
    portfolioItems: {
      type: [portfolioItemSchema],
      default: [],
    },
    availabilityStatus: {
      type: String,
      enum: ['Available', 'Busy', 'On Vacation'],
      default: 'Available',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isSampleData: {
      type: Boolean,
      default: false,
    },
    totalEarnings: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

sellerProfileSchema.index({
  fullName: 'text',
  username: 'text',
  professionalTitle: 'text',
  skillCategory: 'text',
  skills: 'text',
  bio: 'text',
  country: 'text',
});

const SellerProfile = mongoose.model('SellerProfile', sellerProfileSchema);
export default SellerProfile;
