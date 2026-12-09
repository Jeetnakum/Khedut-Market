const fs = require('fs');
const path = require('path');
const Location = require('../models/Location');

const DATA_FILE = path.join(__dirname, '..', 'data', 'gujarat_locations.json');

let memoryCache = null;
let seededChecked = false;

function loadJsonFallback() {
  if (!memoryCache) {
    memoryCache = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  }
  return memoryCache;
}

function escapeRegex(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function ensureLocationsSeeded() {
  if (seededChecked) return;
  try {
    const count = await Location.countDocuments();
    if (count < 33) {
      const data = loadJsonFallback();
      const ops = data.map((doc) => ({
        updateOne: {
          filter: { district: doc.district },
          update: { $set: doc },
          upsert: true,
        },
      }));
      await Location.bulkWrite(ops);
      console.log(`🗺️ Synced all ${data.length} Gujarat districts to MongoDB`);
    }
    seededChecked = true;
  } catch {
    // Fallback to local JSON if DB not ready
  }
}

// @desc    Get all 33 Gujarat districts (optionally include talukas)
// @route   GET /api/locations/districts
// @access  Public
exports.getDistricts = async (req, res) => {
  try {
    await ensureLocationsSeeded();
    const includeTalukas = req.query.includeTalukas === 'true';

    let docs = await Location.find({})
      .select(includeTalukas ? '-talukas.villages' : 'district districtGu apmcEn apmcGu')
      .sort({ district: 1 })
      .lean();

    if (!docs || docs.length === 0) {
      docs = loadJsonFallback();
    }

    const districts = docs.map((d) => ({
      district: d.district,
      districtGu: d.districtGu,
      apmcEn: d.apmcEn || '',
      apmcGu: d.apmcGu || '',
      ...(includeTalukas
        ? {
            talukas: (d.talukas || []).map((t) => ({
              taluka: t.taluka,
              talukaGu: t.talukaGu,
              villageCount: Array.isArray(t.villages) ? t.villages.length : t.villageCount || 0,
            })),
          }
        : {}),
    }));

    return res.json({ success: true, count: districts.length, districts });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load Gujarat districts', error: error.message });
  }
};

// @desc    Get all talukas for a specific Gujarat district
// @route   GET /api/locations/talukas?district=Rajkot
// @access  Public
exports.getTalukas = async (req, res) => {
  try {
    await ensureLocationsSeeded();
    const { district } = req.query;

    if (!district || !district.trim()) {
      return res.status(400).json({ success: false, message: 'district query parameter is required' });
    }

    const cleanDist = district.trim().split('(')[0].trim();
    const regex = new RegExp(`^${escapeRegex(cleanDist)}$`, 'i');

    let doc = await Location.findOne({ district: regex }).lean();
    if (!doc) {
      const json = loadJsonFallback();
      doc = json.find((item) => item.district.toLowerCase() === cleanDist.toLowerCase());
    }

    if (!doc) {
      return res.status(404).json({ success: false, message: `District "${cleanDist}" not found` });
    }

    const talukas = (doc.talukas || []).map((t) => ({
      taluka: t.taluka,
      talukaGu: t.talukaGu,
      villageCount: (t.villages || []).length,
    }));

    return res.json({
      success: true,
      district: doc.district,
      districtGu: doc.districtGu,
      count: talukas.length,
      talukas,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load talukas', error: error.message });
  }
};

// @desc    Get all villages for a Gujarat district + taluka
// @route   GET /api/locations/villages?district=Rajkot&taluka=Jetpur&q=
// @access  Public
exports.getVillages = async (req, res) => {
  try {
    await ensureLocationsSeeded();
    const { district, taluka, q } = req.query;

    if (!district || !taluka) {
      return res.status(400).json({ success: false, message: 'Both district and taluka query parameters are required' });
    }

    const cleanDist = district.trim().split('(')[0].trim();
    const cleanTal = taluka.trim().split('(')[0].trim();

    let doc = await Location.findOne({ district: new RegExp(`^${escapeRegex(cleanDist)}$`, 'i') }).lean();
    if (!doc) {
      const json = loadJsonFallback();
      doc = json.find((item) => item.district.toLowerCase() === cleanDist.toLowerCase());
    }

    if (!doc) {
      return res.status(404).json({ success: false, message: `District "${cleanDist}" not found` });
    }

    const talukas = doc.talukas || [];
    const foundTaluka =
      talukas.find((t) => t.taluka.toLowerCase() === cleanTal.toLowerCase()) ||
      talukas.find(
        (t) =>
          t.taluka.toLowerCase().includes(cleanTal.toLowerCase()) ||
          cleanTal.toLowerCase().includes(t.taluka.toLowerCase())
      );

    if (!foundTaluka) {
      return res.status(404).json({
        success: false,
        message: `Taluka "${cleanTal}" not found in ${doc.district}`,
      });
    }

    const rawVillages = foundTaluka.villages || [];
    const rawVillagesGu = foundTaluka.villagesGu || [];
    let paired = rawVillages.map((en, idx) => ({
      en,
      gu: rawVillagesGu[idx] || en,
    }));

    if (q && q.trim()) {
      const searchLower = q.trim().toLowerCase();
      paired = paired.filter(
        (v) => v.en.toLowerCase().includes(searchLower) || v.gu.toLowerCase().includes(searchLower)
      );
    }

    return res.json({
      success: true,
      district: doc.district,
      districtGu: doc.districtGu,
      taluka: foundTaluka.taluka,
      talukaGu: foundTaluka.talukaGu,
      count: paired.length,
      villages: paired.map((v) => v.en),
      villagesGu: paired.map((v) => v.gu),
      villageOptions: paired,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load villages', error: error.message });
  }
};

// @desc    Search Gujarat villages / talukas / districts
// @route   GET /api/locations/search?q=Jetpur
// @access  Public
exports.searchLocations = async (req, res) => {
  try {
    await ensureLocationsSeeded();
    const query = (req.query.q || '').trim().toLowerCase();
    if (query.length < 2) {
      return res.json({ success: true, results: [] });
    }

    let docs = await Location.find({}).lean();
    if (!docs || docs.length === 0) {
      docs = loadJsonFallback();
    }

    const results = [];
    for (const d of docs) {
      for (const t of d.talukas || []) {
        if ((t.taluka.toLowerCase().includes(query) || (t.talukaGu || '').includes(query)) && results.length < 30) {
          results.push({ type: 'taluka', district: d.district, districtGu: d.districtGu, taluka: t.taluka, talukaGu: t.talukaGu });
        }
        const vList = t.villages || [];
        const vGuList = t.villagesGu || [];
        for (let idx = 0; idx < vList.length; idx++) {
          const v = vList[idx];
          const vGu = vGuList[idx] || v;
          if (v.toLowerCase().includes(query) || vGu.includes(query)) {
            results.push({ type: 'village', district: d.district, districtGu: d.districtGu, taluka: t.taluka, talukaGu: t.talukaGu, village: v, villageGu: vGu });
            if (results.length >= 30) break;
          }
        }
        if (results.length >= 30) break;
      }
      if (results.length >= 30) break;
    }

    return res.json({ success: true, count: results.length, results });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Location search failed', error: error.message });
  }
};
