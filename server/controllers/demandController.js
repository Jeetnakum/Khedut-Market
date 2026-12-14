const { Demand } = require('../models/Market');
const Crop = require('../models/Crop');

// @route   GET /api/demands
// @desc    Get active trader purchase demands (for farmers & marketplace)
// @access  Public
exports.getDemands = async (req, res) => {
  try {
    const { crop, district } = req.query;
    const query = { isActive: true };
    if (crop) {
      const r = new RegExp(crop, 'i');
      query.$or = [{ cropType: r }, { cropTypeGu: r }, { variety: r }];
    }
    if (district) {
      query.targetLocations = new RegExp(district.split('(')[0].trim(), 'i');
    }

    const demands = await Demand.find(query)
      .populate('trader', 'name nameEn companyName companyNameEn district taluka mobile apmcLicense isVerified blueTick rating')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, demands });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/demands/my
// @desc    Get logged-in trader's own posted demands (Active & Paused) with matching live farmer crop counts
// @access  Trader only
exports.getMyDemands = async (req, res) => {
  try {
    const demands = await Demand.find({ trader: req.user._id }).sort({ createdAt: -1 }).lean();

    const activeCrops = await Crop.find({ status: 'Active' })
      .select('category title titleGu district')
      .lean();

    const enriched = demands.map((d) => {
      const targetCrop = String(d.cropType || '').toLowerCase();
      const targetLocs = (d.targetLocations || []).map((l) => String(l).toLowerCase());
      const matchingOffers = activeCrops.filter((c) => {
        const cropHit =
          !targetCrop ||
          (c.category || '').toLowerCase().includes(targetCrop) ||
          (c.title || '').toLowerCase().includes(targetCrop) ||
          (c.titleGu || '').toLowerCase().includes(String(d.cropTypeGu || targetCrop).toLowerCase());
        const locHit =
          targetLocs.length === 0 ||
          targetLocs.some((loc) => (c.district || '').toLowerCase().includes(loc));
        return cropHit && locHit;
      }).length;

      return { ...d, matchingCropsCount: matchingOffers };
    });

    res.json({ success: true, count: enriched.length, demands: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   POST /api/demands
// @access  Trader only
exports.createDemand = async (req, res) => {
  try {
    const payload = { ...req.body, trader: req.user._id };
    if (payload.quantity === undefined || payload.quantity === null || payload.quantity === '') {
      if (payload.quantityRequired !== undefined) {
        payload.quantity = Number(payload.quantityRequired);
      }
    } else {
      payload.quantity = Number(payload.quantity);
    }
    if (!Array.isArray(payload.targetLocations) && Array.isArray(payload.preferredDistricts)) {
      payload.targetLocations = payload.preferredDistricts;
    }
    if (payload.logisticsType === 'farm_gate') {
      payload.logisticsType = 'farm_pickup';
    }
    if (payload.targetPricePer20kg && !payload.targetPricePerQuintal) {
      payload.targetPricePerQuintal = Number(payload.targetPricePer20kg) * 5;
    } else if (payload.targetPricePerQuintal && !payload.targetPricePer20kg) {
      payload.targetPricePer20kg = Math.round(Number(payload.targetPricePerQuintal) / 5);
    }
    if (payload.validityDays && !payload.expiresAt) {
      const days = Number(payload.validityDays) || 5;
      payload.expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    }

    const demand = await Demand.create(payload);
    res.status(201).json({ success: true, demand });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// @route   PUT /api/demands/:id
// @access  Trader owner only
exports.updateDemand = async (req, res) => {
  try {
    const existing = await Demand.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Demand not found' });
    if (String(existing.trader) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this demand' });
    }

    const updates = { ...req.body };
    delete updates.trader;
    if (updates.targetPricePer20kg && !updates.targetPricePerQuintal) {
      updates.targetPricePerQuintal = Number(updates.targetPricePer20kg) * 5;
    }

    const demand = await Demand.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true });
    res.json({ success: true, demand });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   DELETE /api/demands/:id
// @access  Trader owner only
exports.deleteDemand = async (req, res) => {
  try {
    const existing = await Demand.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Demand not found' });
    if (String(existing.trader) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this demand' });
    }

    await Demand.deleteOne({ _id: existing._id });
    res.json({ success: true, message: 'Demand deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
