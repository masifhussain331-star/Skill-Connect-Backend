import mongoose from 'mongoose';

const platformSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    commissionPercent: {
      type: Number,
      default: 10,
      min: 0,
      max: 50,
    },
    siteName: {
      type: String,
      default: 'Skill Connect',
    },
    tagline: {
      type: String,
      default: 'Connect Skills. Create Opportunities.',
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    enabledPaymentProviders: {
      stripe: { type: Boolean, default: false },
      paypal: { type: Boolean, default: false },
      pakistanLocal: { type: Boolean, default: true },
      manual: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

const PlatformSetting = mongoose.model('PlatformSetting', platformSettingSchema);
export default PlatformSetting;
