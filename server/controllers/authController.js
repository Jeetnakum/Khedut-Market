const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Otp = require('../models/Otp');
const { sendOtpSms } = require('../services/smsService');
const { findVillageGu } = require('./locationController');

async function syncUserLocalizedFields(user) {
  if (!user) return user;
  let changed = false;
  if (user.village && !user.villageGu) {
    const vGu = findVillageGu(user.district, user.taluka, user.village);
    if (vGu) {
      user.villageGu = vGu;
      changed = true;
    }
  }
  // Repair accounts where 7/12 Khatedar name accidentally overwrote the registered user name
  if (
    user.role === 'farmer' &&
    user.name === 'વલ્લભ ભીમા દલવાડી' &&
    user.nameEn &&
    user.nameEn !== user.name
  ) {
    user.landRecords = user.landRecords || {};
    if (!user.landRecords.khatedarName) {
      user.landRecords.khatedarName = user.name;
    }
    user.name = user.nameEn;
    changed = true;
  }
  if (changed && typeof user.save === 'function') {
    await user.save().catch(() => {});
  }
  return user;
}

const OTP_COOLDOWN_MS = 30 * 1000;
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '30d',
  });
};

// @route   POST /api/auth/send-otp
// @desc    Generate & store 6-digit OTP in MongoDB and send real SMS if gateway configured
// @access  Public
exports.sendOtp = async (req, res) => {
  try {
    const mobile = String(req.body.mobile || '').replace(/\D/g, '');
    if (!/^\d{10}$/.test(mobile)) {
      return res.status(400).json({ success: false, message: 'Valid 10-digit Indian mobile number required' });
    }

    // Rate-limit resend cooldown (30 seconds)
    const latestOtp = await Otp.findOne({ mobile }).sort({ createdAt: -1 });
    if (latestOtp && Date.now() - new Date(latestOtp.createdAt).getTime() < OTP_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_COOLDOWN_MS - (Date.now() - new Date(latestOtp.createdAt).getTime())) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSec} seconds before requesting another OTP.`,
      });
    }

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    await Otp.deleteMany({ mobile });
    await Otp.create({ mobile, otp, attempts: 0, verified: false, expiresAt });

    // Attempt real SMS delivery via configured gateway (2Factor / Fast2SMS / Twilio)
    let smsResult = { sent: false, provider: 'dev_console' };
    try {
      smsResult = await sendOtpSms(mobile, otp);
    } catch (smsErr) {
      await Otp.deleteMany({ mobile });
      console.error('❌ SMS Gateway Error:', smsErr.response?.data || smsErr.message);
      return res.status(502).json({
        success: false,
        message: `OTP delivery failed: ${smsErr.message}`,
      });
    }

    if (smsResult.sent) {
      console.log(`📲 [REAL SMS via ${smsResult.provider}] OTP dispatched to +91 ${mobile}`);
    } else {
      console.log(`📱 [DEV OTP] +91 ${mobile} => ${otp} (Add FAST2SMS_API_KEY / TWOFACTOR_API_KEY / TWILIO_* in server/.env for real phone SMS)`);
    }

    const existingUser = await User.findOne({ mobile }).select('_id role name');

    res.json({
      success: true,
      smsSent: smsResult.sent,
      provider: smsResult.provider,
      message: smsResult.sent
        ? `Real OTP SMS sent to +91 ${mobile}`
        : `OTP generated (Add SMS API key in server/.env to deliver to physical phone)`,
      userExists: Boolean(existingUser),
      // SECURITY: Never expose OTP in API response once a real SMS gateway is active or in production!
      ...(!smsResult.sent && process.env.NODE_ENV !== 'production' && { otp }),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   POST /api/auth/verify-otp
// @desc    Verify OTP against MongoDB (max 5 tries) and login if user exists
// @access  Public
exports.verifyOtp = async (req, res) => {
  try {
    const mobile = String(req.body.mobile || '').replace(/\D/g, '');
    const otp = String(req.body.otp || '').trim();

    if (!/^\d{10}$/.test(mobile) || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, message: 'Valid 10-digit mobile and 6-digit OTP required' });
    }

    const stored = await Otp.findOne({ mobile }).sort({ createdAt: -1 });
    if (!stored || stored.expiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP not found or expired. Please request a new OTP.' });
    }

    if (stored.attempts >= MAX_OTP_ATTEMPTS) {
      await Otp.deleteMany({ mobile });
      return res.status(429).json({ success: false, message: 'Too many wrong attempts. Please request a new OTP.' });
    }

    if (stored.otp !== otp) {
      stored.attempts += 1;
      await stored.save();
      const left = Math.max(0, MAX_OTP_ATTEMPTS - stored.attempts);
      return res.status(400).json({
        success: false,
        message: left > 0 ? `Invalid OTP. ${left} attempt(s) remaining.` : 'Too many wrong attempts. Please request a new OTP.',
      });
    }

    stored.verified = true;
    await stored.save();

    const user = await User.findOne({ mobile });
    if (user) {
      if (user.isBlocked) {
        return res.status(403).json({ success: false, message: 'Your account has been suspended by APMC Admin.' });
      }
      await syncUserLocalizedFields(user);
      await Otp.deleteMany({ mobile });
      const token = generateToken(user._id);
      return res.json({ success: true, isNewUser: false, token, user });
    }

    res.json({ success: true, isNewUser: true, mobile });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   POST /api/auth/register
// @desc    Register a real new user in MongoDB (Farmer / Trader / Public Buyer)
// @access  Public
exports.register = async (req, res) => {
  try {
    const {
      name,
      nameEn,
      mobile: rawMobile,
      otp,
      role = 'farmer',
      district,
      taluka,
      village,
      city,
      pincode,
      primaryCrops,
      companyName,
      buyerType,
    } = req.body;

    const mobile = String(rawMobile || '').replace(/\D/g, '');
    if (!/^\d{10}$/.test(mobile)) {
      return res.status(400).json({ success: false, message: 'Valid 10-digit mobile number required' });
    }
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Full name is required' });
    }
    if (!['farmer', 'trader', 'publicBuyer'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role selected' });
    }

    const storedOtp = await Otp.findOne({ mobile }).sort({ createdAt: -1 });
    if (!storedOtp || storedOtp.expiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'Please send and verify OTP first.' });
    }
    if (!storedOtp.verified) {
      if (storedOtp.attempts >= MAX_OTP_ATTEMPTS) {
        await Otp.deleteMany({ mobile });
        return res.status(429).json({ success: false, message: 'Too many wrong attempts. Request a new OTP.' });
      }
      if (storedOtp.otp !== String(otp || '').trim()) {
        storedOtp.attempts += 1;
        await storedOtp.save();
        return res.status(400).json({ success: false, message: 'Invalid OTP code.' });
      }
    }

    const existingUser = await User.findOne({ mobile });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Mobile number already registered. Please Login.' });
    }

    const userPayload = {
      name: String(name).trim(),
      nameEn: nameEn ? String(nameEn).trim() : String(name).trim(),
      mobile,
      role,
      district: district || 'Rajkot',
      taluka: taluka || '',
      village: village || '',
      villageGu: findVillageGu(district || 'Rajkot', taluka || '', village || ''),
      city: city || district || 'Ahmedabad',
      pincode: pincode || '',
      primaryCrops: Array.isArray(primaryCrops) ? primaryCrops : [],
      memberSince: new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
      isVerified: false,
    };

    if (role === 'farmer') {
      userPayload.farmerId = `#KB-GUJ-${Math.floor(1000 + Math.random() * 9000)}`;
      userPayload.primaryApmc = `${taluka || district || 'Rajkot'} APMC`;
    } else if (role === 'trader') {
      userPayload.companyName = companyName || String(name).trim();
      userPayload.companyNameEn = companyName || String(nameEn || name).trim();
      userPayload.proprietor = String(name).trim();
      userPayload.proprietorEn = String(nameEn || name).trim();
    } else if (role === 'publicBuyer') {
      userPayload.buyerType = buyerType || 'family';
      userPayload.isVerified = true;
    }

    const user = await User.create(userPayload);
    await Otp.deleteMany({ mobile });

    const token = generateToken(user._id);
    res.status(201).json({ success: true, token, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   POST /api/auth/demo-login
// @desc    Internal role-switch endpoint (kept for ProtectedRoute compatibility)
// @access  Public
exports.demoLogin = async (req, res) => {
  try {
    const role = req.body.role || 'farmer';
    const fallbackMobiles = {
      farmer: '9825478210',
      trader: '9825499999',
      publicBuyer: '9876543210',
      admin: '9999900000',
    };
    const mobile = fallbackMobiles[role];
    if (!mobile) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }
    const user = await User.findOne({ mobile });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    const token = generateToken(user._id);
    res.json({ success: true, token, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/auth/me
// @desc    Get current logged-in MongoDB user
// @access  Private
exports.getMe = async (req, res) => {
  await syncUserLocalizedFields(req.user);
  res.json({ success: true, user: req.user });
};
