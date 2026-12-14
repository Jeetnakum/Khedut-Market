const User = require('../models/User');
const { findVillageGu } = require('./locationController');

// @route   GET /api/users/profile
// @access  Private
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      let changed = false;
      if (user.village && !user.villageGu) {
        const vGu = findVillageGu(user.district, user.taluka, user.village);
        if (vGu) {
          user.villageGu = vGu;
          changed = true;
        }
      }
      if (
        user.role === 'farmer' &&
        user.name === 'વલ્લભ ભીમા દલવાડી' &&
        user.nameEn &&
        user.nameEn !== user.name
      ) {
        user.landRecords = user.landRecords || {};
        if (!user.landRecords.khatedarName) user.landRecords.khatedarName = user.name;
        user.name = user.nameEn;
        changed = true;
      }
      if (changed) await user.save().catch(() => {});
    }
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    // Prevent role / verification / escrow tampering via plain profile update
    const forbidden = ['_id', 'role', 'isVerified', 'blueTick', 'isBlocked', 'escrowBalance'];
    const updates = { ...req.body };
    forbidden.forEach((f) => delete updates[f]);

    if (updates.village !== undefined || updates.district !== undefined || updates.taluka !== undefined) {
      const dist = updates.district || req.user?.district;
      const tal = updates.taluka || req.user?.taluka;
      const vil = updates.village !== undefined ? updates.village : req.user?.village;
      updates.villageGu = findVillageGu(dist, tal, vil) || '';
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   POST /api/users/profile/escrow
// @desc    Deposit funds into Trader Escrow Guarantee Balance
// @access  Trader
exports.depositEscrow = async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Valid positive amount required' });
    }
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $inc: { escrowBalance: amount } },
      { new: true }
    );
    res.json({ success: true, user, escrowBalance: user.escrowBalance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/users/addresses
// @access  Private
exports.getAddresses = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('addresses');
    res.json({ success: true, addresses: user?.addresses || [] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   POST /api/users/addresses
// @access  Private
exports.addAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const newAddr = {
      ...req.body,
      isDefault: user.addresses.length === 0 || Boolean(req.body.isDefault),
    };
    if (newAddr.isDefault) {
      user.addresses.forEach((a) => { a.isDefault = false; });
    }
    user.addresses.push(newAddr);
    await user.save();

    res.status(201).json({ success: true, addresses: user.addresses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   PUT /api/users/addresses/:addrId/default
// @access  Private
exports.setDefaultAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    let found = false;
    user.addresses.forEach((a) => {
      if (a._id.toString() === req.params.addrId) {
        a.isDefault = true;
        found = true;
      } else {
        a.isDefault = false;
      }
    });
    if (!found) return res.status(404).json({ success: false, message: 'Address not found' });

    await user.save();
    res.json({ success: true, addresses: user.addresses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   DELETE /api/users/addresses/:addrId
// @access  Private
exports.deleteAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.addresses = user.addresses.filter((a) => a._id.toString() !== req.params.addrId);
    if (user.addresses.length > 0 && !user.addresses.some((a) => a.isDefault)) {
      user.addresses[0].isDefault = true;
    }
    await user.save();
    res.json({ success: true, addresses: user.addresses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/users/traders
// @desc    List verified traders for Farmer directory (supports district, crop, rtgsOnly, search, sort)
// @access  Public / Protected
exports.getTraders = async (req, res) => {
  try {
    const { district, search, crop, rtgsOnly, sort = 'rating' } = req.query;
    const query = { role: 'trader', isBlocked: { $ne: true } };

    if (district && district !== 'all') {
      query.district = new RegExp(district.split('(')[0].trim(), 'i');
    }
    if (crop && crop !== 'all') {
      const cRegex = new RegExp(crop, 'i');
      query.$and = query.$and || [];
      query.$and.push({
        $or: [{ commodities: cRegex }, { commoditiesEn: cRegex }],
      });
    }
    if (rtgsOnly === 'true') {
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { isVerified: true },
          { apmcLicense: { $exists: true, $nin: ['', null] } },
        ],
      });
    }
    if (search && search.trim()) {
      const sRegex = new RegExp(search.trim(), 'i');
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { name: sRegex },
          { nameEn: sRegex },
          { companyName: sRegex },
          { companyNameEn: sRegex },
          { district: sRegex },
          { taluka: sRegex },
          { apmcLicense: sRegex },
        ],
      });
    }

    const sortSpec =
      sort === 'deals'
        ? { dealsCount: -1, rating: -1 }
        : sort === 'capacity'
        ? { dailyCapacityQtl: -1, rating: -1 }
        : { rating: -1, dealsCount: -1, createdAt: -1 };

    const traders = await User.find(query)
      .select('-aadhaarNumber -documents')
      .sort(sortSpec)
      .lean();

    const enrichedTraders = traders.map((t) => ({
      ...t,
      villageGu: t.villageGu || findVillageGu(t.district, t.taluka, t.village),
    }));

    res.json({ success: true, count: enrichedTraders.length, traders: enrichedTraders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/users/traders/:id
// @access  Public / Protected
exports.getTraderById = async (req, res) => {
  try {
    const trader = await User.findOne({ _id: req.params.id, role: 'trader' }).select('-aadhaarNumber -documents');
    if (!trader) return res.status(404).json({ success: false, message: 'Trader not found' });
    res.json({ success: true, trader });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/users (Admin)
exports.getAllUsers = async (req, res) => {
  try {
    const { role, isVerified, page = 1, limit = 20 } = req.query;
    let query = {};
    if (role) query.role = role;
    if (isVerified !== undefined) query.isVerified = isVerified === 'true';

    const total = await User.countDocuments(query);
    const users = await User.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit));
    res.json({ success: true, total, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   PUT /api/users/:id/verify (Admin)
exports.verifyUser = async (req, res) => {
  try {
    const { isVerified, blueTick, isBlocked, verified712 } = req.body;
    const updates = {};
    if (isVerified !== undefined) updates.isVerified = isVerified;
    if (blueTick !== undefined) updates.blueTick = blueTick;
    if (isBlocked !== undefined) updates.isBlocked = isBlocked;
    if (verified712 !== undefined) updates.verified712 = verified712;

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
