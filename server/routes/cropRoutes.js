const express = require('express');
const router = express.Router();
const {
  getCrops,
  getMyCrops,
  getFarmerDashboard,
  getCropById,
  createCrop,
  updateCrop,
  updateCropStatus,
  deleteCrop,
  uploadCropPhotos,
} = require('../controllers/cropController');
const { protect, optionalProtect, authorize } = require('../middleware/authMiddleware');

// Farmer specific list & analytics routes MUST come before /:id
router.get('/my', protect, authorize('farmer'), getMyCrops);
router.get('/farmer/dashboard', protect, authorize('farmer'), getFarmerDashboard);

// Public marketplace & detail routes
router.get('/', getCrops);
router.get('/:id', optionalProtect, getCropById);

// Farmer CRUD & status management
router.post('/', protect, authorize('farmer'), createCrop);
router.put('/:id', protect, authorize('farmer'), updateCrop);
router.patch('/:id/status', protect, authorize('farmer'), updateCropStatus);
router.delete('/:id', protect, authorize('farmer'), deleteCrop);
router.post('/:id/photos', protect, authorize('farmer'), uploadCropPhotos);

module.exports = router;
