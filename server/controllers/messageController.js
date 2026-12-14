const { Message, Conversation } = require('../models/Message');
const Offer = require('../models/Offer');
const Crop = require('../models/Crop');
const { findVillageGu } = require('./locationController');

function enrichConvParticipants(conv) {
  if (!conv) return conv;
  const participants = Array.isArray(conv.participants)
    ? conv.participants.map((p) =>
        p && typeof p === 'object'
          ? { ...p, villageGu: p.villageGu || findVillageGu(p.district, p.taluka, p.village) }
          : p
      )
    : [];
  return { ...conv, participants };
}

// @route   GET /api/messages/conversations
// @access  Private
exports.getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .populate(
        'participants',
        'name nameEn proprietor proprietorEn companyName companyNameEn district taluka village villageGu mobile profilePhoto role isVerified blueTick apmcLicense rating dealsCount'
      )
      .populate('crop', 'title titleGu lotId photos pricePer20kg pricePerQuintal quantity quantityUnit')
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .lean();

    // Attach latest active deal proposal message to each conversation so list badge & deal box render immediately
    const convIds = conversations.map((c) => c._id);
    const dealMsgs = convIds.length
      ? await Message.find({ conversation: { $in: convIds }, isDealProposal: true })
          .sort({ createdAt: -1 })
          .lean()
      : [];

    const latestDealMap = {};
    for (const m of dealMsgs) {
      const k = String(m.conversation);
      if (!latestDealMap[k]) latestDealMap[k] = m;
    }

    const enriched = conversations.map((c) => ({
      ...enrichConvParticipants(c),
      latestProposalMessage: latestDealMap[String(c._id)] || null,
    }));

    res.json({ success: true, conversations: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   POST /api/messages/conversations
// @access  Private
exports.createConversation = async (req, res) => {
  try {
    const { recipientId, cropId } = req.body;
    if (!recipientId) {
      return res.status(400).json({ success: false, message: 'recipientId is required' });
    }
    if (String(recipientId) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'Cannot chat with yourself' });
    }

    const query = { participants: { $all: [req.user._id, recipientId] } };
    if (cropId) query.crop = cropId;

    let conversation = await Conversation.findOne(query);
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, recipientId],
        ...(cropId ? { crop: cropId } : {}),
        status: 'Active',
        lastMessageAt: new Date(),
      });
    }

    const populated = await Conversation.findById(conversation._id)
      .populate(
        'participants',
        'name nameEn proprietor proprietorEn companyName companyNameEn district taluka village villageGu mobile profilePhoto role isVerified blueTick apmcLicense rating dealsCount'
      )
      .populate('crop', 'title titleGu lotId photos pricePer20kg pricePerQuintal quantity quantityUnit')
      .lean();

    res.json({ success: true, conversation: enrichConvParticipants(populated) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/messages/conversations/:id/messages
// @access  Private (participants only)
exports.getMessages = async (req, res) => {
  try {
    const conv = await Conversation.findById(req.params.id);
    if (!conv) return res.status(404).json({ success: false, message: 'Conversation not found' });

    const isParticipant = conv.participants.some((p) => String(p) === String(req.user._id));
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this conversation' });
    }

    const messages = await Message.find({ conversation: req.params.id })
      .populate('sender', 'name nameEn companyName companyNameEn profilePhoto role')
      .sort({ createdAt: 1 });

    // Mark incoming messages as read
    await Message.updateMany(
      { conversation: req.params.id, sender: { $ne: req.user._id }, isRead: false },
      { isRead: true }
    );

    res.json({ success: true, messages });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   POST /api/messages/conversations/:id/send
// @access  Private (participants only)
exports.sendMessage = async (req, res) => {
  try {
    const conv = await Conversation.findById(req.params.id);
    if (!conv) return res.status(404).json({ success: false, message: 'Conversation not found' });

    const isParticipant = conv.participants.some((p) => String(p) === String(req.user._id));
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Not authorized to send message here' });
    }

    const { text, image, isDealProposal, dealProposal } = req.body;
    if (!text && !image && !isDealProposal) {
      return res.status(400).json({ success: false, message: 'Message text or image is required' });
    }

    const message = await Message.create({
      conversation: req.params.id,
      sender: req.user._id,
      text: text || '',
      image: image || '',
      isDealProposal: Boolean(isDealProposal),
      ...(dealProposal ? { dealProposal } : {}),
    });

    await Conversation.findByIdAndUpdate(req.params.id, {
      lastMessage: text || (isDealProposal ? '📋 Deal Proposal Sent' : '📷 Photo'),
      lastMessageAt: new Date(),
    });

    const populated = await message.populate('sender', 'name nameEn companyName companyNameEn profilePhoto role');

    // Broadcast real-time over Socket.io
    const io = req.app.get('io');
    if (io) {
      io.to(String(req.params.id)).emit('newMessage', populated);
    }

    res.status(201).json({ success: true, message: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   PUT /api/messages/deal/:messageId/respond
// @desc    Respond to a deal proposal directly inside chat
// @access  Private
exports.respondToDealMessage = async (req, res) => {
  try {
    const { action, counterPricePer20kg } = req.body;
    const msg = await Message.findById(req.params.messageId);
    if (!msg || !msg.isDealProposal) {
      return res.status(404).json({ success: false, message: 'Deal proposal message not found' });
    }

    const conv = await Conversation.findById(msg.conversation);
    if (!conv || !conv.participants.some((p) => String(p) === String(req.user._id))) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const act = String(action || '').toLowerCase();
    const statusMap = { accept: 'Accepted', counter: 'Countered', reject: 'Rejected' };
    const nextStatus = statusMap[act];
    if (!nextStatus) {
      return res.status(400).json({ success: false, message: 'Invalid action (accept, counter, reject)' });
    }

    msg.dealProposal.status = nextStatus;
    if (act === 'counter' && counterPricePer20kg) {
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
      const maundFactor = UNIT_TO_MAUND[msg.dealProposal.quantityUnit || 'quintal'] ?? 5;
      msg.dealProposal.pricePer20kg = Number(counterPricePer20kg);
      msg.dealProposal.pricePerQuintal = Number(counterPricePer20kg) * 5;
      msg.dealProposal.totalAmount = Math.round(Number(msg.dealProposal.quantity || 0) * maundFactor * Number(counterPricePer20kg));
    }
    await msg.save();

    if (msg.dealProposal.offerId) {
      await Offer.findByIdAndUpdate(msg.dealProposal.offerId, {
        status: nextStatus,
        ...(act === 'counter' && counterPricePer20kg ? { counterPricePer20kg: Number(counterPricePer20kg) } : {}),
        respondedAt: new Date(),
      });
    }

    if (act === 'accept') {
      await Conversation.findByIdAndUpdate(conv._id, {
        status: 'Deal Done',
        lastMessage: `✓ Deal Accepted: ₹${msg.dealProposal.pricePer20kg || Math.round((msg.dealProposal.pricePerQuintal || 0) / 5)}/20kg`,
        lastMessageAt: new Date(),
      });
      if (msg.dealProposal.cropId) {
        await Crop.findByIdAndUpdate(msg.dealProposal.cropId, { status: 'In Negotiation' });
      }
    }

    const rateLabel = msg.dealProposal.pricePer20kg || Math.round((msg.dealProposal.pricePerQuintal || 0) / 5);
    const sysText =
      act === 'accept'
        ? `🎉 Offer of ₹${rateLabel}/20kg accepted! Legal APMC digital contract generated.`
        : act === 'counter'
        ? `⇄ Counter offer proposed at ₹${rateLabel}/20kg.`
        : '✕ This deal proposal has been declined.';

    const sysMsg = await Message.create({
      conversation: conv._id,
      sender: req.user._id,
      text: sysText,
      isSystem: true,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(String(conv._id)).emit('dealUpdated', {
        conversationId: String(conv._id),
        messageId: String(msg._id),
        status: nextStatus,
        systemMessage: sysMsg,
      });
      io.to(String(conv._id)).emit('newMessage', sysMsg);
    }

    res.json({ success: true, message: msg, systemMessage: sysMsg });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
