const mongoose = require('mongoose');

const LocationSchema = new mongoose.Schema({
  district: { type: String, required: true, unique: true, index: true },
  districtGu: { type: String, required: true },
  apmcEn: { type: String, default: '' },
  apmcGu: { type: String, default: '' },
  talukas: [
    {
      taluka: { type: String, required: true },
      talukaGu: { type: String, required: true },
      villages: [{ type: String }],
      villagesGu: [{ type: String }],
      parentCensusSubDistrict: { type: String },
    },
  ],
}, { timestamps: true });

module.exports = mongoose.model('Location', LocationSchema);
