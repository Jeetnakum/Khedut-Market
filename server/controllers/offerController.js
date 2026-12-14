const Offer = require('../models/Offer');
const Crop = require('../models/Crop');
const User = require('../models/User');
const { ApmcPrice, Demand, SavedCrop } = require('../models/Market');
const { Message, Conversation } = require('../models/Message');
const { findVillageGu } = require('./locationController');

// @route   POST /api/offers
// @desc    Create a direct deal proposal (Farmer -> Trader) or bid (Trader -> Farmer)
// @access  Private (farmer | trader)
exports.createOffer = async (req, res) => {
  try {
    const {
      cropId,
      traderId,
      farmerId,
      cropName,
      cropNameGu,
      quantity,
      quantityUnit = 'quintal',
      bidPer20kg,
      deliveryTerms,
      paymentTerms,
      weighmentLocation,
      message,
    } = req.body;

    if (!quantity || Number(quantity) <= 0 || !bidPer20kg || Number(bidPer20kg) <= 0) {
      return res.status(400).json({ success: false, message: 'Valid quantity and rate per 20kg are required' });
    }

    let resolvedFarmer = farmerId;
    let resolvedTrader = traderId;
    let resolvedCrop = null;

    if (cropId) {
      resolvedCrop = await Crop.findById(cropId);
      if (!resolvedCrop) return res.status(404).json({ success: false, message: 'Crop not found' });
      resolvedFarmer = resolvedCrop.farmer;
    }

    if (req.user.role === 'farmer') {
      resolvedFarmer = req.user._id;
      if (!resolvedTrader) {
        return res.status(400).json({ success: false, message: 'traderId is required' });
      }
    } else if (req.user.role === 'trader') {
      resolvedTrader = req.user._id;
      if (!resolvedFarmer) {
        return res.status(400).json({ success: false, message: 'farmerId or cropId is required' });
      }
    }

    if (String(resolvedFarmer) === String(resolvedTrader)) {
      return res.status(400).json({ success: false, message: 'Cannot create offer with yourself' });
    }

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
    const rate20 = Number(bidPer20kg);
    const qtyNum = Number(quantity);
    const maundFactor = UNIT_TO_MAUND[quantityUnit] ?? 5;
    const totalAmount = Math.round(qtyNum * maundFactor * rate20);
    const finalCropName = cropName || resolvedCrop?.title || 'Agricultural Produce';
    const finalCropNameGu = cropNameGu || resolvedCrop?.titleGu || finalCropName;

    // 1. Find or create Conversation between Farmer and Trader
    const convQuery = { participants: { $all: [resolvedFarmer, resolvedTrader] } };
    if (resolvedCrop?._id) convQuery.crop = resolvedCrop._id;

    let conversation = await Conversation.findOne(convQuery);
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [resolvedFarmer, resolvedTrader],
        ...(resolvedCrop?._id ? { crop: resolvedCrop._id } : {}),
        status: 'Active',
      });
    }

    // 2. Create Offer in MongoDB
    const offer = await Offer.create({
      ...(resolvedCrop?._id ? { crop: resolvedCrop._id } : {}),
      farmer: resolvedFarmer,
      trader: resolvedTrader,
      conversation: conversation._id,
      initiatedBy: req.user.role === 'farmer' ? 'farmer' : 'trader',
      cropName: finalCropName,
      cropNameGu: finalCropNameGu,
      quantity: qtyNum,
      quantityUnit,
      bidPer20kg: rate20,
      bidPerQuintal: rate20 * 5,
      farmerTargetPer20kg: resolvedCrop?.pricePer20kg || rate20,
      totalAmount,
      deliveryTerms: deliveryTerms || 'Farm Gate Pickup',
      paymentTerms: paymentTerms || '24-Hour RTGS / NEFT',
      weighmentLocation: weighmentLocation || 'APMC Weighbridge',
      message: message || '',
      status: 'Pending',
    });

    // 3. Create Deal Proposal message inside the Conversation
    const proposalCode = `#PROP-${String(offer._id).slice(-4).toUpperCase()}`;
    const msgDoc = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      text:
        message ||
        `📋 Deal Proposal (${proposalCode}): ${finalCropName} (${qtyNum} ${quantityUnit}) at ₹${rate20}/20kg`,
      isDealProposal: true,
      dealProposal: {
        offerId: offer._id,
        ...(resolvedCrop?._id ? { cropId: resolvedCrop._id } : {}),
        proposalCode,
        cropName: finalCropName,
        pricePer20kg: rate20,
        farmerAskPer20kg: resolvedCrop?.pricePer20kg || rate20,
        pricePerQuintal: rate20 * 5,
        quantity: qtyNum,
        quantityUnit,
        totalAmount,
        deliveryTerms: offer.deliveryTerms,
        paymentTerms: offer.paymentTerms,
        weighmentTerms: offer.weighmentLocation,
        status: 'Pending',
      },
    });

    conversation.lastMessage = `📋 Deal Proposal: ₹${rate20}/20kg (${qtyNum} Qtl)`;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    if (resolvedCrop) {
      await Crop.findByIdAndUpdate(resolvedCrop._id, {
        $inc: { offersCount: 1 },
        ...(resolvedCrop.status === 'Active' ? {} : {}),
      });
    }

    const populatedMsg = await msgDoc.populate('sender', 'name nameEn companyName companyNameEn profilePhoto role');
    const io = req.app.get('io');
    if (io) {
      io.to(String(conversation._id)).emit('newMessage', populatedMsg);
    }

    res.status(201).json({ success: true, offer, conversation, message: populatedMsg });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/offers/farmer
// @desc    Get all offers received/created by logged-in farmer
// @access  Farmer only
exports.getFarmerOffers = async (req, res) => {
  try {
    const query = { farmer: req.user._id };
    if (req.query.cropId) query.crop = req.query.cropId;
    if (req.query.status) query.status = req.query.status;

    const offers = await Offer.find(query)
      .populate('trader', 'name nameEn companyName companyNameEn district taluka mobile apmcLicense rating dealsCount')
      .populate('crop', 'title titleGu lotId category quantity pricePer20kg photos')
      .sort({ createdAt: -1 });

    res.json({ success: true, offers });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/offers/trader/dashboard
// @desc    Aggregated live Trader Dashboard KPIs, deals, APMC rates & fresh farmer listings
// @access  Trader only
exports.getTraderDashboard = async (req, res) => {
  try {
    const traderId = req.user._id;
    const traderDist = (req.user.district || 'Rajkot').split('(')[0].trim();

    const [offers, activeDemandsCount, watchlistCount, districtRates, freshCrops] = await Promise.all([
      Offer.find({ trader: traderId })
        .populate('farmer', 'name nameEn district taluka village villageGu mobile verified712 profilePhoto rating')
        .populate('crop', 'title titleGu lotId category quantity remainingQuantity quantityUnit pricePer20kg photos district taluka village villageGu surveyNo grade isOrganic')
        .sort({ updatedAt: -1, createdAt: -1 })
        .lean(),
      Demand.countDocuments({ trader: traderId, isActive: true }),
      SavedCrop.countDocuments({ user: traderId }),
      ApmcPrice.find({ district: new RegExp(traderDist, 'i') }).sort({ date: -1 }).limit(6).lean(),
      Crop.find({ status: 'Active' })
        .populate('farmer', 'name nameEn district taluka village villageGu mobile isVerified verified712 blueTick profilePhoto')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
    ]);

    let apmcRates = districtRates;
    if (!apmcRates || apmcRates.length === 0) {
      apmcRates = await ApmcPrice.find({}).sort({ date: -1 }).limit(6).lean();
    }

    const enrichedOffers = offers.map((o) => {
      const f = o.farmer
        ? { ...o.farmer, villageGu: o.farmer.villageGu || findVillageGu(o.farmer.district, o.farmer.taluka, o.farmer.village) }
        : null;
      const c = o.crop
        ? { ...o.crop, villageGu: o.crop.villageGu || findVillageGu(o.crop.district, o.crop.taluka, o.crop.village) }
        : null;
      return { ...o, farmer: f, crop: c };
    });

    const enrichedCrops = freshCrops.map((c) => ({
      ...c,
      villageGu: c.villageGu || findVillageGu(c.district, c.taluka, c.village),
      pricePer20kg: c.pricePer20kg || Math.round((c.pricePerQuintal || 0) / 5),
    }));

    const activeBids = enrichedOffers.filter((o) => ['Pending', 'Countered'].includes(o.status));
    const counterOffers = enrichedOffers.filter((o) => o.status === 'Countered');
    const acceptedDeals = enrichedOffers.filter((o) => ['Accepted', 'Completed'].includes(o.status));
    const totalProcuredValue = acceptedDeals.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    res.json({
      success: true,
      stats: {
        activeBidsCount: activeBids.length,
        counterOffersCount: counterOffers.length,
        acceptedDealsCount: acceptedDeals.length,
        totalDealsCount: enrichedOffers.length,
        watchlistCount,
        activeDemandsCount,
        escrowBalance: Number(req.user.escrowBalance || 0),
        totalProcuredValue,
      },
      deals: enrichedOffers,
      apmcRates,
      recentCrops: enrichedCrops,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/offers/trader
// @desc    Get all offers for logged-in trader
// @access  Trader only
exports.getTraderOffers = async (req, res) => {
  try {
    const offers = await Offer.find({ trader: req.user._id })
      .populate('farmer', 'name nameEn district taluka village villageGu mobile verified712 profilePhoto rating')
      .populate('crop', 'title titleGu lotId category quantity remainingQuantity quantityUnit pricePer20kg photos district taluka village villageGu surveyNo grade isOrganic')
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean();

    const enriched = offers.map((o) => ({
      ...o,
      farmer: o.farmer
        ? { ...o.farmer, villageGu: o.farmer.villageGu || findVillageGu(o.farmer.district, o.farmer.taluka, o.farmer.village) }
        : null,
      crop: o.crop
        ? { ...o.crop, villageGu: o.crop.villageGu || findVillageGu(o.crop.district, o.crop.taluka, o.crop.village) }
        : null,
    }));

    res.json({ success: true, offers: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   PUT /api/offers/:id/respond
// @desc    Accept, Counter, or Reject an offer (updates Offer, Message, Conversation, Crop)
// @access  Private (farmer | trader involved in offer)
exports.respondToOffer = async (req, res) => {
  try {
    const { action, counterPricePer20kg, message } = req.body;
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ success: false, message: 'Offer not found' });

    const uid = String(req.user._id);
    if (String(offer.farmer) !== uid && String(offer.trader) !== uid) {
      return res.status(403).json({ success: false, message: 'Not authorized to respond to this offer' });
    }

    const act = String(action || '').toLowerCase();
    let newStatus = offer.status;
    let msgStatus = 'Pending';
    let sysText = '';

    if (act === 'accept') {
      newStatus = 'Accepted';
      msgStatus = 'Accepted';
      const finalRate = offer.counterPricePer20kg || offer.bidPer20kg;
      sysText = `✓ Deal Accepted at ₹${finalRate}/20kg for ${offer.quantity} Qtl! APMC digital agreement generated.`;

      if (offer.crop) {
        await Crop.findByIdAndUpdate(offer.crop, {
          status: 'In Negotiation',
          soldToTrader: offer.trader,
          soldPricePer20kg: finalRate,
        });
      }
      if (offer.conversation) {
        await Conversation.findByIdAndUpdate(offer.conversation, {
          status: 'Deal Done',
          lastMessage: `✓ Deal Accepted: ₹${finalRate}/20kg`,
          lastMessageAt: new Date(),
        });
      }
    } else if (act === 'counter') {
      if (!counterPricePer20kg || Number(counterPricePer20kg) <= 0) {
        return res.status(400).json({ success: false, message: 'Valid counterPricePer20kg is required' });
      }
      newStatus = 'Countered';
      msgStatus = 'Countered';
      offer.counterPricePer20kg = Number(counterPricePer20kg);
      offer.totalAmount = Number(offer.quantity) * 5 * Number(counterPricePer20kg);
      sysText = message || `⇄ Counter offer proposed at ₹${counterPricePer20kg}/20kg.`;

      if (offer.crop) {
        await Crop.findByIdAndUpdate(offer.crop, { status: 'In Negotiation' });
      }
      if (offer.conversation) {
        await Conversation.findByIdAndUpdate(offer.conversation, {
          lastMessage: `⇄ Counter: ₹${counterPricePer20kg}/20kg`,
          lastMessageAt: new Date(),
        });
      }
    } else if (act === 'reject') {
      newStatus = 'Rejected';
      msgStatus = 'Rejected';
      sysText = message || '✕ Offer declined.';
      if (offer.conversation) {
        await Conversation.findByIdAndUpdate(offer.conversation, {
          lastMessage: '✕ Offer declined',
          lastMessageAt: new Date(),
        });
      }
    } else {
      return res.status(400).json({ success: false, message: 'Invalid action (accept, counter, reject)' });
    }

    offer.status = newStatus;
    offer.respondedAt = new Date();
    await offer.save();

    // Update linked Deal Proposal messages in conversation
    await Message.updateMany(
      { 'dealProposal.offerId': offer._id },
      {
        $set: {
          'dealProposal.status': msgStatus,
          ...(offer.counterPricePer20kg ? { 'dealProposal.pricePer20kg': offer.counterPricePer20kg } : {}),
        },
      }
    );

    let systemMessage = null;
    if (offer.conversation) {
      systemMessage = await Message.create({
        conversation: offer.conversation,
        sender: req.user._id,
        text: sysText,
        isSystem: true,
      });
      const io = req.app.get('io');
      if (io) {
        io.to(String(offer.conversation)).emit('dealUpdated', {
          conversationId: String(offer.conversation),
          offerId: String(offer._id),
          status: newStatus,
          message: systemMessage,
        });
        io.to(String(offer.conversation)).emit('newMessage', systemMessage);
      }
    }

    res.json({ success: true, offer, systemMessage });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   PUT /api/offers/:id/weighbridge
// @desc    Upload official APMC weighbridge slip for an accepted deal
// @access  Trader only
exports.uploadWeighbridgeSlip = async (req, res) => {
  try {
    const { slipNumber, actualWeightQtl, imageUrl } = req.body;
    if (!slipNumber || !String(slipNumber).trim()) {
      return res.status(400).json({ success: false, message: 'Weighbridge slip number is required' });
    }

    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ success: false, message: 'Offer not found' });
    if (String(offer.trader) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const wtNum = actualWeightQtl ? Number(actualWeightQtl) : undefined;
    offer.weighbridgeSlip = {
      slipNumber: String(slipNumber).trim(),
      ...(wtNum ? { actualWeightQtl: wtNum } : {}),
      imageUrl: imageUrl || '',
      uploadedAt: new Date(),
    };
    if (wtNum && wtNum > 0) {
      const finalRate = offer.counterPricePer20kg || offer.bidPer20kg;
      offer.totalAmount = Math.round(wtNum * 5 * finalRate);
    }
    await offer.save();

    if (offer.conversation) {
      const wtNote = wtNum ? ` (${wtNum} Qtl)` : '';
      const sysMsg = await Message.create({
        conversation: offer.conversation,
        sender: req.user._id,
        text: `⚖️ Weighbridge Slip #${offer.weighbridgeSlip.slipNumber}${wtNote} uploaded.`,
        ...(imageUrl ? { image: imageUrl } : {}),
        isSystem: true,
      });
      await Conversation.findByIdAndUpdate(offer.conversation, {
        lastMessage: `⚖️ Weighbridge Slip #${offer.weighbridgeSlip.slipNumber}`,
        lastMessageAt: new Date(),
      });
      const io = req.app.get('io');
      if (io) {
        io.to(String(offer.conversation)).emit('dealUpdated', {
          conversationId: String(offer.conversation),
          offerId: String(offer._id),
          status: offer.status,
        });
        io.to(String(offer.conversation)).emit('newMessage', sysMsg);
      }
    }

    res.json({ success: true, offer });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   PUT /api/offers/:id/settle
// @desc    Record RTGS/NEFT settlement payment for a deal
// @access  Trader only
exports.settleOfferRtgs = async (req, res) => {
  try {
    const { utrNumber, paidAmount, bankRef } = req.body;
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ success: false, message: 'Offer not found' });
    if (String(offer.trader) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const amount = Number(paidAmount || offer.totalAmount || 0);
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Valid settlement amount is required' });
    }

    const utr = String(utrNumber || `UTR${Date.now().toString().slice(-8)}`).trim();
    offer.rtgsPayment = {
      utrNumber: utr,
      paidAmount: amount,
      bankRef: bankRef || '24-Hour RTGS / NEFT',
      paidAt: new Date(),
      status: 'Settled',
    };
    offer.status = 'Completed';
    await offer.save();

    if (offer.crop) {
      const finalRate = offer.counterPricePer20kg || offer.bidPer20kg;
      await Crop.findByIdAndUpdate(offer.crop, {
        status: 'Sold',
        soldToTrader: offer.trader,
        soldPricePer20kg: finalRate,
        soldAt: new Date(),
        receiptId: `#APMC-PAY-${utr.slice(-5)}`,
      });
    }

    await Promise.all([
      User.findByIdAndUpdate(offer.trader, { $inc: { dealsCount: 1 } }),
      User.findByIdAndUpdate(offer.farmer, { $inc: { dealsCount: 1 } }),
    ]);

    if (offer.conversation) {
      const sysMsg = await Message.create({
        conversation: offer.conversation,
        sender: req.user._id,
        text: `🏦 RTGS Payment of ₹${amount.toLocaleString('en-IN')} settled (UTR: ${utr}). Deal Completed!`,
        isSystem: true,
      });
      await Conversation.findByIdAndUpdate(offer.conversation, {
        status: 'Deal Done',
        lastMessage: `✓ RTGS Paid ₹${amount.toLocaleString('en-IN')}`,
        lastMessageAt: new Date(),
      });
      const io = req.app.get('io');
      if (io) {
        io.to(String(offer.conversation)).emit('dealUpdated', {
          conversationId: String(offer.conversation),
          offerId: String(offer._id),
          status: 'Completed',
        });
        io.to(String(offer.conversation)).emit('newMessage', sysMsg);
      }
    }

    res.json({ success: true, offer });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   PUT /api/offers/:id/cancel
// @desc    Cancel a Pending/Countered offer placed by the trader
// @access  Trader only
exports.cancelOffer = async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ success: false, message: 'Offer not found' });
    if (String(offer.trader) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (!['Pending', 'Countered'].includes(offer.status)) {
      return res.status(400).json({ success: false, message: 'Only pending or countered offers can be cancelled' });
    }

    offer.status = 'Cancelled';
    offer.respondedAt = new Date();
    await offer.save();

    await Message.updateMany(
      { 'dealProposal.offerId': offer._id },
      { $set: { 'dealProposal.status': 'Rejected' } }
    );

    if (offer.conversation) {
      const sysMsg = await Message.create({
        conversation: offer.conversation,
        sender: req.user._id,
        text: '✕ Trader cancelled this bid offer.',
        isSystem: true,
      });
      await Conversation.findByIdAndUpdate(offer.conversation, {
        lastMessage: '✕ Bid cancelled by trader',
        lastMessageAt: new Date(),
      });
      const io = req.app.get('io');
      if (io) {
        io.to(String(offer.conversation)).emit('dealUpdated', {
          conversationId: String(offer.conversation),
          offerId: String(offer._id),
          status: 'Cancelled',
        });
        io.to(String(offer.conversation)).emit('newMessage', sysMsg);
      }
    }

    res.json({ success: true, offer });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
