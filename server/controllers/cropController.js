const Crop = require('../models/Crop');
const Offer = require('../models/Offer');
const User = require('../models/User');
const FarmParcel = require('../models/FarmParcel');
const { ApmcPrice } = require('../models/Market');
const { normalizeSurveyKey, findVillageGu } = require('./locationController');

// Helper: clean status normalization
const STATUS_MAP = {
  active: 'Active',
  negotiating: 'In Negotiation',
  'in negotiation': 'In Negotiation',
  paused: 'Paused',
  sold: 'Sold',
  draft: 'Draft',
};

// Conversion factor from any Gujarat agricultural weight unit to Quintals (100 kg)
const UNIT_TO_QUINTAL = {
  quintal: 1,
  maund: 0.2,
  kg: 0.01,
  ton: 10,
  bags: 0.5,
  katta: 0.3,
  crate: 0.2,
  khandi: 4,
  gram: 0.00001,
};

function toQuintals(qty, unit = 'quintal') {
  const num = Number(qty || 0);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const factor = UNIT_TO_QUINTAL[unit] ?? 1;
  return num * factor;
}

function normalizePricePair(body) {
  const out = { ...body };
  if (out.pricePer20kg !== undefined && out.pricePer20kg !== null && out.pricePer20kg !== '') {
    out.pricePer20kg = Number(out.pricePer20kg);
    if (!out.pricePerQuintal) {
      out.pricePerQuintal = out.pricePer20kg * 5;
    }
  } else if (out.pricePerQuintal !== undefined && out.pricePerQuintal !== null && out.pricePerQuintal !== '') {
    out.pricePerQuintal = Number(out.pricePerQuintal);
    out.pricePer20kg = Math.round(out.pricePerQuintal / 5);
  }
  return out;
}

// @route   GET /api/crops/public-stats
// @desc    Live real-world MongoDB statistics, counts by district/category, and featured active crops
// @access  Public
exports.getPublicPlatformStats = async (req, res) => {
  try {
    const [
      farmersCount,
      verifiedFarmersCount,
      tradersCount,
      publicBuyersCount,
      activeCropsCount,
      apmcRatesCount,
      completedDealsAgg,
      allActiveMeta,
      featuredRaw,
    ] = await Promise.all([
      User.countDocuments({ role: 'farmer' }),
      User.countDocuments({ role: 'farmer', $or: [{ verified712: true }, { isVerified: true }] }),
      User.countDocuments({ role: 'trader' }),
      User.countDocuments({ role: 'publicBuyer' }),
      Crop.countDocuments({ status: 'Active' }),
      ApmcPrice.countDocuments(),
      Offer.aggregate([
        { $match: { status: { $in: ['Accepted', 'Completed'] } } },
        {
          $group: {
            _id: null,
            dealsCount: { $sum: 1 },
            totalVolumeRs: { $sum: { $ifNull: ['$totalAmount', 0] } },
          },
        },
      ]),
      Crop.find({ status: 'Active' }).select('district category').lean(),
      Crop.find({ status: 'Active' })
        .populate(
          'farmer',
          'name nameEn district taluka village villageGu mobile isVerified verified712 blueTick profilePhoto rating dealsCount'
        )
        .sort({ createdAt: -1 })
        .limit(4)
        .lean(),
    ]);

    const districtCounts = {};
    const categoryCounts = {};
    for (const row of allActiveMeta) {
      const dist = String(row.district || '').split('(')[0].trim();
      const cat = String(row.category || '').trim();
      if (dist) districtCounts[dist] = (districtCounts[dist] || 0) + 1;
      if (cat) categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    }

    const featuredCrops = featuredRaw.map((c) => {
      const vGu = c.villageGu || findVillageGu(c.district, c.taluka, c.village);
      return {
        ...c,
        villageGu: vGu,
        pricePer20kg: c.pricePer20kg || Math.round((c.pricePerQuintal || 0) / 5),
        farmer: c.farmer ? { ...c.farmer, villageGu: c.farmer.villageGu || vGu } : null,
      };
    });

    const aggStats = completedDealsAgg[0] || { dealsCount: 0, totalVolumeRs: 0 };

    res.json({
      success: true,
      stats: {
        farmersCount,
        verifiedFarmersCount,
        tradersCount,
        publicBuyersCount,
        activeCropsCount,
        apmcRatesCount,
        completedDealsCount: aggStats.dealsCount || 0,
        tradeVolumeRs: aggStats.totalVolumeRs || 0,
      },
      districtCounts,
      categoryCounts,
      featuredCrops,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/crops
// @desc    Get all public Active crops (with filters)
// @access  Public
exports.getCrops = async (req, res) => {
  try {
    const {
      category,
      grade,
      district,
      districts,
      organic,
      verified712,
      minPrice,
      maxPrice,
      minPrice20kg,
      maxPrice20kg,
      minQty,
      search,
      sort = 'latest',
      page = 1,
      limit = 24,
    } = req.query;

    const query = { status: 'Active' };
    if (category) {
      const cats = String(category).split(',').map((s) => s.trim()).filter(Boolean);
      if (cats.length === 1) {
        query.category = new RegExp(cats[0], 'i');
      } else if (cats.length > 1) {
        query.category = { $in: cats.map((c) => new RegExp(c, 'i')) };
      }
    }
    if (grade) query.grade = new RegExp(grade, 'i');
    if (organic === 'true') query.isOrganic = true;

    const distParam = districts || district;
    if (distParam) {
      const distList = String(distParam)
        .split(',')
        .map((d) => d.split('(')[0].trim())
        .filter(Boolean);
      if (distList.length === 1) {
        query.district = new RegExp(distList[0], 'i');
      } else if (distList.length > 1) {
        query.district = { $in: distList.map((d) => new RegExp(d, 'i')) };
      }
    }
    if (minPrice20kg || maxPrice20kg) {
      query.pricePer20kg = {};
      if (minPrice20kg) query.pricePer20kg.$gte = Number(minPrice20kg);
      if (maxPrice20kg) query.pricePer20kg.$lte = Number(maxPrice20kg);
    } else if (minPrice || maxPrice) {
      query.pricePerQuintal = {};
      if (minPrice) query.pricePerQuintal.$gte = Number(minPrice);
      if (maxPrice) query.pricePerQuintal.$lte = Number(maxPrice);
    }
    if (minQty) query.quantity = { $gte: Number(minQty) };
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { titleGu: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { variety: { $regex: search, $options: 'i' } },
        { lotId: { $regex: search, $options: 'i' } },
        { district: { $regex: search, $options: 'i' } },
        { taluka: { $regex: search, $options: 'i' } },
        { village: { $regex: search, $options: 'i' } },
      ];
    }

    const sortSpec =
      sort === 'qty_desc'
        ? { quantity: -1, createdAt: -1 }
        : sort === 'price_asc'
        ? { pricePer20kg: 1, pricePerQuintal: 1 }
        : sort === 'price_desc'
        ? { pricePer20kg: -1, pricePerQuintal: -1 }
        : { createdAt: -1 };

    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 24));
    let crops = await Crop.find(query)
      .populate(
        'farmer',
        'name nameEn district taluka village villageGu mobile isVerified verified712 blueTick profilePhoto surveyNo rating dealsCount'
      )
      .sort(sortSpec)
      .skip((Number(page) - 1) * safeLimit)
      .limit(safeLimit)
      .lean();

    if (verified712 === 'true') {
      crops = crops.filter((c) => c.farmer?.verified712 || c.farmer?.isVerified);
    }

    const enrichedCrops = crops.map((c) => {
      const vGu = c.villageGu || findVillageGu(c.district, c.taluka, c.village);
      return {
        ...c,
        villageGu: vGu,
        pricePer20kg: c.pricePer20kg || Math.round((c.pricePerQuintal || 0) / 5),
        farmer: c.farmer ? { ...c.farmer, villageGu: c.farmer.villageGu || vGu } : null,
      };
    });

    const total = verified712 === 'true' ? enrichedCrops.length : await Crop.countDocuments(query);
    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.max(1, Math.ceil(total / safeLimit)),
      crops: enrichedCrops,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/crops/my
// @desc    Get logged-in farmer's own crops across all statuses with counts & offers summary
// @access  Farmer only
exports.getMyCrops = async (req, res) => {
  try {
    const { status = 'all', district, grade, search, sort = 'newest' } = req.query;

    const allFarmerCrops = await Crop.find({ farmer: req.user._id })
      .populate('soldToTrader', 'name companyName companyNameEn district')
      .sort({ createdAt: -1 })
      .lean();

    const counts = {
      all: allFarmerCrops.length,
      active: allFarmerCrops.filter((c) => c.status === 'Active').length,
      negotiating: allFarmerCrops.filter((c) => c.status === 'In Negotiation').length,
      paused: allFarmerCrops.filter((c) => c.status === 'Paused').length,
      draft: allFarmerCrops.filter((c) => c.status === 'Draft').length,
      sold: allFarmerCrops.filter((c) => c.status === 'Sold').length,
    };

    // Fetch offers per crop so UI can display real highest bid & negotiating trader
    const cropIds = allFarmerCrops.map((c) => c._id);
    const allOffers = cropIds.length
      ? await Offer.find({ crop: { $in: cropIds } })
          .populate('trader', 'name nameEn companyName companyNameEn district')
          .sort({ bidPer20kg: -1, createdAt: -1 })
          .lean()
      : [];

    const offersByCrop = {};
    for (const o of allOffers) {
      const k = String(o.crop);
      if (!offersByCrop[k]) offersByCrop[k] = [];
      offersByCrop[k].push(o);
    }

    let filtered = allFarmerCrops.map((crop) => {
      const cOffers = offersByCrop[String(crop._id)] || [];
      const activeOffers = cOffers.filter((o) => o.status !== 'Rejected');
      const highestOffer = activeOffers[0] || null;
      return {
        ...crop,
        villageGu: crop.villageGu || findVillageGu(crop.district, crop.taluka, crop.village),
        pricePer20kg: crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5),
        offersList: cOffers,
        offersCount: Math.max(crop.offersCount || 0, cOffers.length),
        highestOffer,
      };
    });

    if (status && status !== 'all') {
      const targetStatus = STATUS_MAP[String(status).toLowerCase()] || status;
      filtered = filtered.filter((c) => c.status === targetStatus);
    }
    if (district && district !== 'all') {
      const qDist = district.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          (c.district || '').toLowerCase().includes(qDist) ||
          (c.stockLocation || '').toLowerCase().includes(qDist)
      );
    }
    if (grade && grade !== 'all') {
      filtered = filtered.filter((c) => (c.grade || '').toLowerCase().includes(grade.toLowerCase()));
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (c) =>
          (c.title || '').toLowerCase().includes(q) ||
          (c.titleGu || '').toLowerCase().includes(q) ||
          (c.variety || '').toLowerCase().includes(q) ||
          (c.lotId || '').toLowerCase().includes(q)
      );
    }

    if (sort === 'price_high') {
      filtered.sort((a, b) => (b.pricePer20kg || 0) - (a.pricePer20kg || 0));
    } else if (sort === 'views') {
      filtered.sort((a, b) => (b.views || 0) - (a.views || 0));
    } else {
      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    res.json({ success: true, counts, crops: filtered });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/crops/farmer/dashboard
// @desc    Aggregated live Farmer Dashboard analytics, crops, APMC rates, and pending offers
// @access  Farmer only
exports.getFarmerDashboard = async (req, res) => {
  try {
    const farmerId = req.user._id;
    const farmerDistrict = (req.user.district || 'Rajkot').split('(')[0].trim();

    const [crops, offers, districtPrices] = await Promise.all([
      Crop.find({ farmer: farmerId }).sort({ createdAt: -1 }).lean(),
      Offer.find({ farmer: farmerId })
        .populate('trader', 'name nameEn companyName companyNameEn district taluka mobile apmcLicense rating dealsCount')
        .populate('crop', 'title titleGu lotId category quantity quantityUnit pricePer20kg photos')
        .sort({ createdAt: -1 })
        .lean(),
      ApmcPrice.find({ district: new RegExp(farmerDistrict, 'i') }).sort({ date: -1 }).limit(8).lean(),
    ]);

    let apmcRates = districtPrices;
    if (!apmcRates || apmcRates.length === 0) {
      apmcRates = await ApmcPrice.find({}).sort({ date: -1 }).limit(6).lean();
    }

    const activeOrNeg = crops.filter((c) => ['Active', 'In Negotiation'].includes(c.status));
    const totalQuintals = Number(
      activeOrNeg
        .reduce((sum, c) => sum + toQuintals(c.remainingQuantity ?? c.quantity ?? 0, c.quantityUnit), 0)
        .toFixed(2)
    );
    const totalViews = crops.reduce((sum, c) => sum + Number(c.views || 0), 0);

    const pendingOffers = offers.filter((o) => ['Pending', 'Countered'].includes(o.status));
    const highestBidPer20kg = offers.reduce((max, o) => Math.max(max, Number(o.bidPer20kg || 0)), 0);

    // Estimated Stock Value (normalized to Quintals; 1 Quintal = 5 Maunds of 20kg)
    const estimatedValueInr = Math.round(
      activeOrNeg.reduce((sum, c) => {
        const qtyQtl = toQuintals(c.remainingQuantity ?? c.quantity ?? 0, c.quantityUnit);
        const rateQ = Number(c.pricePerQuintal || (c.pricePer20kg ? c.pricePer20kg * 5 : 0));
        return sum + qtyQtl * rateQ;
      }, 0)
    );

    // Enrich recent crops with best offer & nearby APMC benchmark
    const offersByCrop = {};
    for (const o of offers) {
      if (!o.crop) continue;
      const cid = String(o.crop._id || o.crop);
      if (!offersByCrop[cid]) offersByCrop[cid] = [];
      offersByCrop[cid].push(o);
    }

    let marketGainInr = 0;
    const recentCrops = crops.slice(0, 6).map((c) => {
      const cOffers = offersByCrop[String(c._id)] || [];
      const sortedOffers = [...cOffers].sort((a, b) => (b.bidPer20kg || 0) - (a.bidPer20kg || 0));
      const bestBid20 = sortedOffers[0]?.bidPer20kg || null;

      const askPer20 = c.pricePer20kg || Math.round((c.pricePerQuintal || 0) / 5);
      const matchedApmc = apmcRates.find((p) => (p.commodity || '').toLowerCase() === (c.category || '').toLowerCase());
      const apmcPer20 = matchedApmc
        ? Math.round(matchedApmc.modalPrice / 5)
        : c.apmcSuggestedPrice
        ? Math.round(c.apmcSuggestedPrice / 5)
        : Math.max(100, Math.round(askPer20 * 0.96));

      const qtyQtl = toQuintals(c.remainingQuantity ?? c.quantity ?? 0, c.quantityUnit);
      if (bestBid20 && bestBid20 > apmcPer20) {
        marketGainInr += Math.round((bestBid20 - apmcPer20) * 5 * qtyQtl);
      } else if (askPer20 > apmcPer20) {
        marketGainInr += Math.round((askPer20 - apmcPer20) * 5 * qtyQtl);
      }

      return {
        ...c,
        villageGu: c.villageGu || findVillageGu(c.district, c.taluka, c.village),
        pricePer20kg: askPer20,
        bestOfferPer20kg: bestBid20 || askPer20,
        hasRealOffer: Boolean(bestBid20),
        apmcBenchmarkPer20kg: apmcPer20,
        offersCount: Math.max(c.offersCount || 0, cOffers.length),
        offersList: cOffers,
      };
    });

    res.json({
      success: true,
      stats: {
        activeCount: activeOrNeg.length,
        totalCropsCount: crops.length,
        totalQuintals,
        totalViews,
        pendingOffersCount: pendingOffers.length,
        totalOffersCount: offers.length,
        highestBidPer20kg,
        estimatedValueInr,
        marketGainInr,
        categories: [...new Set(activeOrNeg.map((c) => c.category))],
      },
      recentCrops,
      nearbyApmcRates: apmcRates,
      pendingOffers: offers.slice(0, 6),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/crops/:id
// @access  Public (or Owner for Draft/Paused/Sold)
exports.getCropById = async (req, res) => {
  try {
    const crop = await Crop.findById(req.params.id).populate(
      'farmer',
      'name nameEn district taluka village villageGu mobile isVerified verified712 blueTick profilePhoto surveyNo rating dealsCount'
    );
    if (!crop) return res.status(404).json({ success: false, message: 'Crop not found' });

    const isOwner = req.user && crop.farmer && crop.farmer._id.toString() === req.user._id.toString();
    if (crop.status !== 'Active' && !isOwner && req.user?.role !== 'admin') {
      // Allow viewing Negotiating/Sold when linked by owner or trader; block private Drafts from strangers
      if (crop.status === 'Draft') {
        return res.status(403).json({ success: false, message: 'This crop is still a private draft' });
      }
    }

    if (!isOwner) {
      crop.views += 1;
      await crop.save();
    }

    const offers = isOwner
      ? await Offer.find({ crop: crop._id })
          .populate('trader', 'name companyName companyNameEn district rating mobile')
          .sort({ createdAt: -1 })
      : [];

    const cropObj = crop.toObject ? crop.toObject() : crop;
    const vGu = cropObj.villageGu || findVillageGu(cropObj.district, cropObj.taluka, cropObj.village);
    cropObj.villageGu = vGu;
    if (cropObj.farmer) {
      cropObj.farmer.villageGu = cropObj.farmer.villageGu || vGu;
    }

    res.json({ success: true, crop: cropObj, offers });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   POST /api/crops
// @access  Farmer only
exports.createCrop = async (req, res) => {
  try {
    const payload = normalizePricePair(req.body);
    if (!payload.district) payload.district = req.user.district || 'Rajkot';
    if (!payload.taluka) payload.taluka = req.user.taluka || '';
    if (!payload.village) payload.village = req.user.village || '';
    if (!payload.villageGu && payload.village) {
      payload.villageGu = findVillageGu(payload.district, payload.taluka, payload.village);
    }

    const crop = await Crop.create({
      ...payload,
      farmer: req.user._id,
      status: STATUS_MAP[String(payload.status || 'Active').toLowerCase()] || payload.status || 'Active',
    });

    // Auto-persist confirmed farm survey parcel coordinates in FarmParcel registry
    if (crop.surveyNo && crop.coordinates?.lat && crop.coordinates?.lng && (crop.village || crop.taluka)) {
      const sKey = normalizeSurveyKey(crop.surveyNo);
      if (sKey) {
        const cleanDist = String(crop.district || 'Rajkot').split('(')[0].trim();
        const cleanTal = String(crop.taluka || '').split('(')[0].trim();
        const cleanVil = String(crop.village || cleanTal).split('(')[0].trim();
        await FarmParcel.findOneAndUpdate(
          {
            districtKey: cleanDist.toLowerCase(),
            talukaKey: cleanTal.toLowerCase(),
            villageKey: cleanVil.toLowerCase(),
            surveyNoKey: sKey,
          },
          {
            $set: {
              district: cleanDist,
              taluka: cleanTal,
              village: cleanVil,
              surveyNoRaw: crop.surveyNo,
              landmark: crop.farmLandmark || '',
              lat: Number(Number(crop.coordinates.lat).toFixed(6)),
              lng: Number(Number(crop.coordinates.lng).toFixed(6)),
              source: 'crop_listing',
              updatedBy: req.user._id,
            },
          },
          { upsert: true, new: true }
        ).catch(() => {});
      }
    }

    res.status(201).json({ success: true, crop });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// @route   PUT /api/crops/:id
// @access  Farmer only
exports.updateCrop = async (req, res) => {
  try {
    let crop = await Crop.findById(req.params.id);
    if (!crop) return res.status(404).json({ success: false, message: 'Crop not found' });
    if (crop.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const updates = normalizePricePair(req.body);
    delete updates.farmer;
    if (updates.status) {
      updates.status = STATUS_MAP[String(updates.status).toLowerCase()] || updates.status;
    }

    crop = await Crop.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true, runValidators: true });
    res.json({ success: true, crop });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// @route   PATCH /api/crops/:id/status
// @access  Farmer only
exports.updateCropStatus = async (req, res) => {
  try {
    const crop = await Crop.findById(req.params.id);
    if (!crop) return res.status(404).json({ success: false, message: 'Crop not found' });
    if (crop.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const nextStatus = STATUS_MAP[String(req.body.status || '').toLowerCase()] || req.body.status;
    if (!['Active', 'Paused', 'In Negotiation', 'Sold', 'Draft'].includes(nextStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    crop.status = nextStatus;
    if (nextStatus === 'Sold') {
      crop.soldAt = new Date();
      crop.remainingQuantity = 0;
      if (!crop.receiptId) {
        crop.receiptId = `#APMC-PAY-${Math.floor(10000 + Math.random() * 90000)}`;
      }
    }
    await crop.save();
    res.json({ success: true, crop });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   DELETE /api/crops/:id
// @access  Farmer only
exports.deleteCrop = async (req, res) => {
  try {
    const crop = await Crop.findById(req.params.id);
    if (!crop) return res.status(404).json({ success: false, message: 'Crop not found' });
    if (crop.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await crop.deleteOne();
    await Offer.deleteMany({ crop: req.params.id });
    res.json({ success: true, message: 'Crop deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   POST /api/crops/:id/photos
// @access  Farmer only
exports.uploadCropPhotos = async (req, res) => {
  try {
    const crop = await Crop.findById(req.params.id);
    if (!crop) return res.status(404).json({ success: false, message: 'Crop not found' });
    if (crop.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const photos = Array.isArray(req.body.photos) ? req.body.photos : [];
    crop.photos = [...crop.photos, ...photos].slice(0, 5);
    await crop.save();
    res.json({ success: true, crop });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
