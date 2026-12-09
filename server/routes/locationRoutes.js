const express = require('express');
const router = express.Router();
const {
  getDistricts,
  getTalukas,
  getVillages,
  searchLocations,
} = require('../controllers/locationController');

router.get('/districts', getDistricts);
router.get('/talukas', getTalukas);
router.get('/villages', getVillages);
router.get('/search', searchLocations);

module.exports = router;
