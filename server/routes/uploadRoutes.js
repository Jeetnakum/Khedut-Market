const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');
const User = require('../models/User');
const { extractRawTextFrom712File, parse712Text } = require('../utils/parse712Extractor');

// @route   POST /api/uploads/single?folder=crops|profiles|chat|docs
// @access  Private
router.post('/single', protect, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message || 'Upload failed' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file selected' });
    }
    const folder = req._uploadFolder || 'crops';
    return res.status(201).json({
      success: true,
      file: {
        url: `/uploads/${folder}/${req.file.filename}`,
        filename: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
      },
    });
  });
});

// @route   POST /api/uploads/multiple?folder=crops
// @access  Private
router.post('/multiple', protect, (req, res) => {
  upload.array('files', 5)(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message || 'Upload failed' });
    }
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files selected' });
    }
    const folder = req._uploadFolder || 'crops';
    const files = req.files.map((f) => ({
      url: `/uploads/${folder}/${f.filename}`,
      filename: f.originalname,
      size: f.size,
      mimetype: f.mimetype,
    }));
    return res.status(201).json({ success: true, files });
  });
});

// @route   POST /api/uploads/parse-712
// @desc    Upload 7/12 or 8-A PDF/Image, run Gujarati+English OCR / PDF parser, and return extracted fields
// @access  Private
router.post('/parse-712', protect, (req, res) => {
  req.query.folder = 'docs';
  upload.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message || '7/12 upload failed' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select a 7/12 PDF or image file' });
    }

    try {
      const fileUrl = `/uploads/docs/${req.file.filename}`;
      const { rawText, method } = await extractRawTextFrom712File(req.file.path, req.file.mimetype);
      const extracted = parse712Text(rawText);

      // Persist uploaded 7/12 proof URL on user's profile immediately
      if (req.user?._id) {
        const otherDocs = (req.user.documents || []).filter((d) => d.type !== '7/12');
        await User.findByIdAndUpdate(req.user._id, {
          $set: {
            documents: [...otherDocs, { type: '7/12', url: fileUrl, verified: extracted.extractedCount >= 2 }],
            ...(extracted.extractedCount >= 2 ? { verified712: true } : {}),
          },
        }).catch(() => {});
      }

      return res.status(200).json({
        success: true,
        method,
        file: {
          url: fileUrl,
          filename: req.file.originalname,
          size: req.file.size,
          mimetype: req.file.mimetype,
        },
        extracted,
        rawTextPreview: rawText.slice(0, 500),
      });
    } catch (parseErr) {
      return res.status(500).json({
        success: false,
        message: parseErr.message || 'Failed to scan 7/12 document',
      });
    }
  });
});

module.exports = router;
