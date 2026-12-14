const mongoose = require('mongoose');

// APMC Daily Price
const apmcPriceSchema = new mongoose.Schema(
  {
    commodity: { type: String, required: true },
    variety: { type: String },
    apmc: { type: String, required: true },
    district: { type: String },
    date: { type: Date, required: true },
    minPrice: { type: Number },
    maxPrice: { type: Number },
    modalPrice: { type: Number, required: true },
    arrivals: { type: Number }, // in tonnes
    unit: { type: String, default: 'per quintal' },
    trend: { type: String, enum: ['up', 'down', 'stable'] },
    trendPercent: { type: Number },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Demand Post (Trader posts what they want to buy)
const demandSchema = new mongoose.Schema(
  {
    trader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    cropId: { type: String, default: '' },
    cropType: { type: String, required: true },
    cropTypeGu: { type: String, default: '' },
    variety: { type: String, default: '' },
    varietyGu: { type: String, default: '' },
    quantity: { type: Number, required: true },
    quantityUnit: { type: String, default: 'quintal' },
    allowSmallLots: { type: Boolean, default: true },
    targetPricePer20kg: { type: Number },
    targetPricePerQuintal: { type: Number },
    targetLocations: [String],
    logisticsType: {
      type: String,
      enum: ['mill_delivery', 'farm_pickup', 'farm_gate', 'mandi_yard'],
      default: 'mill_delivery',
    },
    paymentType: { type: String, default: 'Immediate RTGS (24 Hours)' },
    additionalNotes: { type: String, default: '' },
    validityDays: { type: Number, default: 5 },
    isActive: { type: Boolean, default: true },
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

// Saved/Bookmarked Crops (by trader)
const savedCropSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop', required: true, index: true },
    priceAtSave: { type: Number },
    alertOnPriceChange: { type: Boolean, default: true },
  },
  { timestamps: true }
);

savedCropSchema.index({ user: 1, crop: 1 }, { unique: true });

const ApmcPrice = mongoose.model('ApmcPrice', apmcPriceSchema);
const Demand = mongoose.model('Demand', demandSchema);
const SavedCrop = mongoose.model('SavedCrop', savedCropSchema);

module.exports = { ApmcPrice, Demand, SavedCrop };
