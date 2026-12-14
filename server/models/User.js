const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
  {
    tagGu: { type: String, default: 'ઘર (કુટુંબ)' },
    tagEn: { type: String, default: 'Home (Family)' },
    recipientName: { type: String, required: true },
    recipientNameEn: { type: String },
    phone: { type: String, required: true },
    addressLine: { type: String, required: true },
    addressLineEn: { type: String },
    city: { type: String, required: true },
    cityEn: { type: String },
    pincode: { type: String, required: true },
    state: { type: String, default: 'Gujarat' },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    nameEn: { type: String, trim: true },
    mobile: { type: String, required: true, unique: true, trim: true },
    role: {
      type: String,
      enum: ['farmer', 'trader', 'publicBuyer', 'admin'],
      default: 'farmer',
    },
    isVerified: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
    blueTick: { type: Boolean, default: false },
    profilePhoto: { type: String, default: '' },
    memberSince: { type: String, default: '2026' },

    // Location
    state: { type: String, default: 'Gujarat' },
    district: { type: String, default: 'Rajkot' },
    taluka: { type: String, default: '' },
    village: { type: String, default: '' },
    villageGu: { type: String, default: '' },
    city: { type: String, default: '' },
    pincode: { type: String, default: '' },
    address: { type: String, default: '' },
    addressEn: { type: String, default: '' },

    // Farmer specific
    farmerId: { type: String },
    verified712: { type: Boolean, default: false },
    surveyNo: { type: String, default: '' },
    landVigha: { type: Number, default: 0 },
    primaryApmc: { type: String, default: '' },
    primaryCrops: [{ type: String }],
    landRecords: {
      totalLand: { type: String, default: '' },
      cropSeason: { type: String, default: 'Kharif / Rabi' },
      aadharStatus: { type: String, default: 'Pending Verification' },
      khatedarName: { type: String, default: '' },
    },

    // Trader specific
    companyName: { type: String, default: '' },
    companyNameEn: { type: String, default: '' },
    proprietor: { type: String, default: '' },
    proprietorEn: { type: String, default: '' },
    gstNumber: { type: String, default: '' },
    panNumber: { type: String, default: '' },
    apmcLicense: { type: String, default: '' },
    apmcValidity: { type: String, default: '31 March 2027' },
    licensedMandis: { type: String, default: 'Rajkot & Gondal APMC Yards' },
    businessType: { type: String, default: 'Private Limited (Pvt. Ltd.)' },
    commodities: [{ type: String }],
    commoditiesEn: [{ type: String }],
    dailyCapacityQtl: { type: Number, default: 1500 },
    escrowBalance: { type: Number, default: 0 },
    apmcLicenseDocUrl: { type: String, default: '' },
    gstDocUrl: { type: String, default: '' },
    rating: { type: Number, default: 4.8 },
    dealsCount: { type: Number, default: 0 },
    infrastructure: {
      weighbridge50T: { type: Boolean, default: false },
      moistureLab: { type: Boolean, default: false },
      restLounge: { type: Boolean, default: false },
    },

    // Public Buyer specific
    buyerType: {
      type: String,
      enum: ['family', 'retailer', 'hotel'],
      default: 'family',
    },
    addresses: [addressSchema],

    // Bank & Payout details
    payoutMode: {
      type: String,
      enum: ['bank', 'upi', 'cash'],
      default: 'bank',
    },
    bankAccount: {
      accountNumber: { type: String, default: '' },
      ifsc: { type: String, default: '' },
      bankName: { type: String, default: '' },
      branch: { type: String, default: '' },
      accountType: { type: String, default: 'Savings / Current' },
      upiId: { type: String, default: '' },
    },

    // Preferences & Alerts
    language: { type: String, enum: ['gu', 'en', 'gujarati', 'english'], default: 'gu' },
    alertChannels: {
      sms: { type: Boolean, default: true },
      whatsapp: { type: Boolean, default: true },
      voiceCall: { type: Boolean, default: true },
    },

    // KYC Documents
    aadhaarNumber: { type: String },
    aadhaarVerified: { type: Boolean, default: false },
    documents: [
      {
        type: { type: String },
        url: String,
        verified: { type: Boolean, default: false },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
