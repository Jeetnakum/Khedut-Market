const { SavedCrop } = require('../models/Market');
const Crop = require('../models/Crop');
const { findVillageGu } = require('./locationController');

// @route   GET /api/saved-crops
// @desc    Get all saved/bookmarked crops for logged-in user
// @access  Private
exports.getSavedCrops = async (req, res) => {
  try {
    const items = await SavedCrop.find({ user: req.user._id })
      .populate({
        path: 'crop',
        populate: {
          path: 'farmer',
          select: 'name nameEn district taluka village villageGu mobile isVerified verified712 blueTick profilePhoto surveyNo rating',
        },
      })
      .sort({ createdAt: -1 })
      .lean();

    const valid = items
      .filter((item) => item.crop)
      .map((item) => {
        const c = item.crop;
        const villageGu = c.villageGu || findVillageGu(c.district, c.taluka, c.village);
        const currentPer20 = c.pricePer20kg || Math.round((c.pricePerQuintal || 0) / 5);
        const savedPer20 = item.priceAtSave || currentPer20;
        const priceDiff20 = currentPer20 - savedPer20;
        return {
          ...item,
          crop: {
            ...c,
            villageGu,
            pricePer20kg: currentPer20,
            farmer: c.farmer
              ? { ...c.farmer, villageGu: c.farmer.villageGu || villageGu }
              : null,
          },
          currentPer20,
          savedPer20,
          priceDiff20,
        };
      });

    res.json({ success: true, count: valid.length, savedCrops: valid });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   POST /api/saved-crops/toggle
// @desc    Save or remove a crop from trader watchlist
// @access  Private
exports.toggleSavedCrop = async (req, res) => {
  try {
    const { cropId } = req.body;
    if (!cropId) {
      return res.status(400).json({ success: false, message: 'cropId is required' });
    }

    const existing = await SavedCrop.findOne({ user: req.user._id, crop: cropId });
    if (existing) {
      await SavedCrop.deleteOne({ _id: existing._id });
      return res.json({ success: true, saved: false, cropId });
    }

    const crop = await Crop.findById(cropId).select('pricePer20kg pricePerQuintal');
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop not found' });
    }

    const priceAtSave = crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5);
    const created = await SavedCrop.create({
      user: req.user._id,
      crop: cropId,
      priceAtSave,
      alertOnPriceChange: true,
    });

    res.status(201).json({ success: true, saved: true, cropId, item: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   PATCH /api/saved-crops/:id/alert
// @desc    Toggle price drop alert for a saved crop
// @access  Private
exports.toggleSavedAlert = async (req, res) => {
  try {
    const item = await SavedCrop.findOne({
      user: req.user._id,
      $or: [{ _id: req.params.id }, { crop: req.params.id }],
    });
    if (!item) {
      return res.status(404).json({ success: false, message: 'Saved crop not found' });
    }

    item.alertOnPriceChange =
      req.body.alertOnPriceChange !== undefined
        ? Boolean(req.body.alertOnPriceChange)
        : !item.alertOnPriceChange;
    await item.save();

    res.json({ success: true, item });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   DELETE /api/saved-crops/:id
// @desc    Remove a saved crop by savedId or cropId
// @access  Private
exports.removeSavedCrop = async (req, res) => {
  try {
    const deleted = await SavedCrop.findOneAndDelete({
      user: req.user._id,
      $or: [{ _id: req.params.id }, { crop: req.params.id }],
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Saved crop not found' });
    }
    res.json({ success: true, message: 'Removed from watchlist' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
