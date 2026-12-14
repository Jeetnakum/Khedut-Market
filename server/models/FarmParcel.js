const mongoose = require('mongoose');

const farmParcelSchema = new mongoose.Schema(
  {
    district: { type: String, required: true, trim: true },
    taluka: { type: String, required: true, trim: true },
    village: { type: String, required: true, trim: true },

    // Normalized lowercase keys for fast exact matching
    districtKey: { type: String, required: true, index: true },
    talukaKey: { type: String, required: true, index: true },
    villageKey: { type: String, required: true, index: true },
    surveyNoKey: { type: String, required: true, index: true },

    // Display values
    surveyNoRaw: { type: String, required: true, trim: true },
    landmark: { type: String, default: '', trim: true },

    // Confirmed WGS84 Farm Coordinates
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },

    source: {
      type: String,
      enum: ['pin_confirmed', 'gps_verified', 'crop_listing', 'geocoded'],
      default: 'pin_confirmed',
    },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

farmParcelSchema.index(
  { districtKey: 1, talukaKey: 1, villageKey: 1, surveyNoKey: 1 },
  { unique: true }
);

module.exports = mongoose.model('FarmParcel', farmParcelSchema);
