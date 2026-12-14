const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  createOffer,
  getFarmerOffers,
  getTraderOffers,
  getTraderDashboard,
  respondToOffer,
  uploadWeighbridgeSlip,
  settleOfferRtgs,
  cancelOffer,
} = require('../controllers/offerController');

router.post('/', protect, authorize('farmer', 'trader'), createOffer);
router.get('/farmer', protect, authorize('farmer'), getFarmerOffers);
router.get('/trader', protect, authorize('trader'), getTraderOffers);
router.get('/trader/dashboard', protect, authorize('trader'), getTraderDashboard);
router.put('/:id/respond', protect, authorize('farmer', 'trader'), respondToOffer);
router.put('/:id/weighbridge', protect, authorize('trader'), uploadWeighbridgeSlip);
router.put('/:id/settle', protect, authorize('trader'), settleOfferRtgs);
router.put('/:id/cancel', protect, authorize('trader'), cancelOffer);

module.exports = router;
