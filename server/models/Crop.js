const mongoose = require('mongoose');

const cropSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    // Unique human-friendly Lot ID (e.g. #GJ-COT-8842)
    lotId: { type: String, index: true },

    // Basic Info (Bilingual support)
    title: { type: String, required: true, trim: true },
    titleGu: { type: String, trim: true },
    variety: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, index: true }, // specific crop name (e.g. Cotton, Rice (Paddy))
    cropGroup: { type: String, default: '', index: true }, // cereals | pulses | oilseeds | vegetables | fruits | spices | cash | medicinal | flowers | fodder
    description: { type: String, default: '' },
    descriptionGu: { type: String, default: '' },

    // Quality & Pricing (Both 20kg Maund & 100kg Quintal)
    grade: { type: String, default: 'Grade A' },
    isOrganic: { type: Boolean, default: false },
    quantity: { type: Number, required: true, min: 0.01 },
    remainingQuantity: { type: Number },
    quantityUnit: {
      type: String,
      enum: ['quintal', 'maund', 'kg', 'ton', 'bags', 'katta', 'crate', 'khandi', 'gram'],
      default: 'quintal',
    },
    minOrderQuantity: { type: Number, default: 1 },
    packagingType: { type: String, default: '20kg_bale' },

    pricePer20kg: { type: Number }, // 1 Maund = 20kg
    pricePerQuintal: { type: Number, required: true }, // 1 Quintal = 5 Maund
    apmcSuggestedPrice: { type: Number },

    // Quality Details
    moisture: { type: String, default: '' },
    stapleLength: { type: String, default: '' },
    ginningPercentage: { type: String, default: '' },
    oilContent: { type: String, default: '' },

    // Photos (Uploaded URLs or crop photo objects)
    photos: [{ type: String }],

    // Location & Stock Readiness
    stockLocation: { type: String, default: '' },
    surveyNo: { type: String, default: '', trim: true },
    farmLandmark: { type: String, default: '', trim: true },
    stockReadiness: { type: String, default: 'Ready at Farm Warehouse' },
    district: { type: String, default: 'Rajkot', index: true },
    taluka: { type: String, default: '' },
    village: { type: String, default: '' },
    villageGu: { type: String, default: '' },
    coordinates: {
      lat: Number,
      lng: Number,
    },

    // Delivery
    loadingAvailable: { type: Boolean, default: true },
    deliveryAvailable: { type: Boolean, default: false },
    truckAccess: { type: Boolean, default: true },
    deliveryTerms: { type: String, default: '' },

    // Status
    status: {
      type: String,
      enum: ['Active', 'Paused', 'In Negotiation', 'Sold', 'Draft'],
      default: 'Active',
      index: true,
    },

    // Analytics & Sale Completion
    views: { type: Number, default: 0 },
    offersCount: { type: Number, default: 0 },
    soldToTrader: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    soldPricePer20kg: { type: Number },
    soldAt: { type: Date },
    receiptId: { type: String },

    // Lab Report
    hasLabReport: { type: Boolean, default: false },
    labReportUrl: { type: String },
  },
  { timestamps: true }
);

// Auto-generate lotId and keep Maund/Quintal/remainingQuantity synced
cropSchema.pre('validate', function () {
  if (!this.lotId) {
    const code = String(this.category || 'CRP').slice(0, 3).toUpperCase();
    const num = Math.floor(1000 + Math.random() * 9000);
    this.lotId = `#GJ-${code}-${num}`;
  }
  if (!this.titleGu) this.titleGu = this.title;
  if (this.remainingQuantity === undefined || this.remainingQuantity === null) {
    this.remainingQuantity = this.quantity;
  }
  if (this.pricePer20kg && !this.pricePerQuintal) {
    this.pricePerQuintal = Number(this.pricePer20kg) * 5;
  } else if (this.pricePerQuintal && !this.pricePer20kg) {
    this.pricePer20kg = Math.round(Number(this.pricePerQuintal) / 5);
  }
});

module.exports = mongoose.model('Crop', cropSchema);
