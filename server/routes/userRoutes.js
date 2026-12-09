const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getUserProfile,
  updateProfile,
  depositEscrow,
  getAddresses,
  addAddress,
  setDefaultAddress,
  deleteAddress,
  getTraders,
  getTraderById,
  getAllUsers,
  verifyUser,
} = require('../controllers/userController');

// Profile & Addresses (Logged-in users)
router.get('/profile', protect, getUserProfile);
router.put('/profile', protect, updateProfile);
router.post('/profile/escrow', protect, authorize('trader'), depositEscrow);

router.get('/addresses', protect, getAddresses);
router.post('/addresses', protect, addAddress);
router.put('/addresses/:addrId/default', protect, setDefaultAddress);
router.delete('/addresses/:addrId', protect, deleteAddress);

// Verified Traders Directory (for Farmers & Public)
router.get('/traders', getTraders);
router.get('/traders/:id', getTraderById);

// Admin User Management
router.get('/', protect, authorize('admin'), getAllUsers);
router.put('/:id/verify', protect, authorize('admin'), verifyUser);

module.exports = router;
