const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getSavedCrops,
  toggleSavedCrop,
  toggleSavedAlert,
  removeSavedCrop,
} = require('../controllers/savedCropController');

router.get('/', protect, getSavedCrops);
router.post('/toggle', protect, toggleSavedCrop);
router.patch('/:id/alert', protect, toggleSavedAlert);
router.delete('/:id', protect, removeSavedCrop);

module.exports = router;
