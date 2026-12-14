const mongoose = require('mongoose');

const offerSchema = new mongoose.Schema(
  {
    crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop', index: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    trader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation' },

    initiatedBy: { type: String, enum: ['farmer', 'trader'], default: 'trader' },

    // Offer / Bid Details
    cropName: { type: String, required: true },
    cropNameGu: { type: String },
    quantity: { type: Number, required: true },
    quantityUnit: { type: String, default: 'quintal' },

    bidPer20kg: { type: Number, required: true },
    bidPerQuintal: { type: Number },
    farmerTargetPer20kg: { type: Number },
    totalAmount: { type: Number }, // in INR

    deliveryTerms: { type: String, default: 'Farm Gate Pickup' },
    paymentTerms: { type: String, default: '24-Hour RTGS / NEFT' },
    weighmentLocation: { type: String, default: 'APMC Weighbridge' },
    message: { type: String, default: '' },

    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Countered', 'Rejected', 'Cancelled', 'Completed'],
      default: 'Pending',
      index: true,
    },
    counterPricePer20kg: { type: Number },
    respondedAt: { type: Date },

    // Fulfillment: Weighbridge & RTGS Settlement
    weighbridgeSlip: {
      slipNumber: { type: String, default: '' },
      actualWeightQtl: { type: Number },
      imageUrl: { type: String, default: '' },
      uploadedAt: { type: Date },
    },
    rtgsPayment: {
      utrNumber: { type: String, default: '' },
      paidAmount: { type: Number },
      bankRef: { type: String, default: '' },
      paidAt: { type: Date },
      status: { type: String, enum: ['Pending', 'Settled'], default: 'Pending' },
    },
  },
  { timestamps: true }
);

const UNIT_TO_MAUND = {
  quintal: 5,
  maund: 1,
  kg: 0.05,
  ton: 50,
  bags: 2.5,
  katta: 1.5,
  crate: 1,
  khandi: 20,
  gram: 0.00005,
};

offerSchema.pre('validate', function () {
  if (this.bidPer20kg && !this.bidPerQuintal) {
    this.bidPerQuintal = Number(this.bidPer20kg) * 5;
  }
  if (!this.totalAmount && this.quantity && this.bidPer20kg) {
    const maundFactor = UNIT_TO_MAUND[this.quantityUnit || 'quintal'] ?? 5;
    this.totalAmount = Math.round(Number(this.quantity) * maundFactor * Number(this.bidPer20kg));
  }
  if (!this.cropNameGu) this.cropNameGu = this.cropName;
});

module.exports = mongoose.model('Offer', offerSchema);
