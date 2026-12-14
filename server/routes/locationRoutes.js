const express = require('express');
const router = express.Router();
const {
  getDistricts,
  getTalukas,
  getVillages,
  searchLocations,
  locateFarmBySurvey,
  saveFarmParcel,
  reverseGeocodeFarm,
  searchMapPlace,
} = require('../controllers/locationController');
const { optionalProtect } = require('../middleware/authMiddleware');

router.get('/districts', getDistricts);
router.get('/talukas', getTalukas);
router.get('/villages', getVillages);
router.get('/search', searchLocations);
router.get('/farm-locate', locateFarmBySurvey);
router.get('/reverse-geocode', reverseGeocodeFarm);
router.get('/map-search', searchMapPlace);
router.post('/farm-parcel', optionalProtect, saveFarmParcel);

module.exports = router;
