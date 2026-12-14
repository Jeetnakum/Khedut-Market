const fs = require('fs');
const path = require('path');
const https = require('https');
const Location = require('../models/Location');
const FarmParcel = require('../models/FarmParcel');
const Crop = require('../models/Crop');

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

// All 33 Gujarat District Headquarters & Main APMC Coordinates (WGS84)
const DISTRICT_COORDS = {
  ahmedabad: { lat: 23.0225, lng: 72.5714, apmcEn: 'Ahmedabad (Jetalpur / Bavla APMC)', apmcGu: 'અમદાવાદ (જેતલપુર / બાવળા APMC)' },
  amreli: { lat: 21.6032, lng: 71.2221, apmcEn: 'Amreli (Savarkundla / Amreli APMC)', apmcGu: 'અમરેલી (સાવરકુંડલા / અમરેલી APMC)' },
  anand: { lat: 22.5645, lng: 72.9289, apmcEn: 'Anand (Borsad / Petlad APMC)', apmcGu: 'આણંદ (બોરસદ / પેટલાદ APMC)' },
  aravalli: { lat: 23.4643, lng: 73.2988, apmcEn: 'Modasa APMC', apmcGu: 'મોડાસા APMC' },
  banaskantha: { lat: 24.1742, lng: 72.4323, apmcEn: 'Deesa / Palanpur APMC', apmcGu: 'ડીસા / પાલનપુર APMC' },
  bharuch: { lat: 21.7051, lng: 72.9959, apmcEn: 'Bharuch / Ankleshwar APMC', apmcGu: 'ભરૂચ / અંકલેશ્વર APMC' },
  bhavnagar: { lat: 21.7645, lng: 72.1519, apmcEn: 'Mahuva / Bhavnagar APMC', apmcGu: 'મહુવા / ભાવનગર APMC' },
  botad: { lat: 22.1704, lng: 71.6663, apmcEn: 'Botad APMC', apmcGu: 'બોટાદ APMC' },
  'chhota udaipur': { lat: 22.3045, lng: 74.0119, apmcEn: 'Bodeli / Chhota Udaipur APMC', apmcGu: 'બોડેલી / છોટા ઉદેપુર APMC' },
  dahod: { lat: 22.8379, lng: 74.2531, apmcEn: 'Dahod APMC', apmcGu: 'દાહોદ APMC' },
  dang: { lat: 20.7537, lng: 73.6866, apmcEn: 'Ahwa Collection Yard', apmcGu: 'આહવા માર્કેટ યાર્ડ' },
  'devbhumi dwarka': { lat: 22.2046, lng: 69.6583, apmcEn: 'Khambhalia / Bhatia APMC', apmcGu: 'ખંભાળિયા / ભાટિયા APMC' },
  gandhinagar: { lat: 23.2156, lng: 72.6369, apmcEn: 'Mansa / Dehgam APMC', apmcGu: 'માણસા / દહેગામ APMC' },
  'gir somnath': { lat: 20.906, lng: 70.3844, apmcEn: 'Veraval / Kodinar / Talala APMC', apmcGu: 'વેરાવળ / કોડીનાર / તાલાલા APMC' },
  jamnagar: { lat: 22.4707, lng: 70.0577, apmcEn: 'Hapa (Jamnagar) / Kalavad APMC', apmcGu: 'હાપા (જામનગર) / કાલાવડ APMC' },
  junagadh: { lat: 21.5222, lng: 70.4579, apmcEn: 'Junagadh / Visavadar APMC', apmcGu: 'જૂનાગઢ / વિસાવદર APMC' },
  kheda: { lat: 22.7507, lng: 72.6847, apmcEn: 'Nadiad / Kapadvanj APMC', apmcGu: 'નડિયાદ / કપડવંજ APMC' },
  kutch: { lat: 23.242, lng: 69.6669, apmcEn: 'Bhuj / Anjar / Rapar APMC', apmcGu: 'ભુજ / અંજાર / રાપર APMC' },
  mahisagar: { lat: 23.1307, lng: 73.613, apmcEn: 'Lunawada APMC', apmcGu: 'લુણાવાડા APMC' },
  mehsana: { lat: 23.588, lng: 72.3693, apmcEn: 'Unjha / Visnagar / Mehsana APMC', apmcGu: 'ઊંઝા / વિસનગર / મહેસાણા APMC' },
  morbi: { lat: 22.8173, lng: 70.8377, apmcEn: 'Morbi / Wankaner / Halvad APMC', apmcGu: 'મોરબી / વાંકાનેર / હળવદ APMC' },
  narmada: { lat: 21.8703, lng: 73.5026, apmcEn: 'Rajpipla APMC', apmcGu: 'રાજપીપળા APMC' },
  navsari: { lat: 20.9467, lng: 72.952, apmcEn: 'Navsari / Bilimora APMC', apmcGu: 'નવસારી / બીલીમોરા APMC' },
  panchmahal: { lat: 22.7788, lng: 73.6143, apmcEn: 'Godhra / Halol APMC', apmcGu: 'ગોધરા / હાલોલ APMC' },
  patan: { lat: 23.8493, lng: 72.1266, apmcEn: 'Patan / Harij / Siddhpur APMC', apmcGu: 'પાટણ / હારીજ / સિદ્ધપુર APMC' },
  porbandar: { lat: 21.6417, lng: 69.6293, apmcEn: 'Porbandar / Kutiyana APMC', apmcGu: 'પોરબંદર / કુતિયાણા APMC' },
  rajkot: { lat: 22.3039, lng: 70.8022, apmcEn: 'Bedi (Rajkot) / Gondal / Jetpur APMC', apmcGu: 'બેડી (રાજકોટ) / ગોંડલ / જેતપુર APMC' },
  sabarkantha: { lat: 23.5969, lng: 72.9668, apmcEn: 'Himatnagar / Idar / Talod APMC', apmcGu: 'હિંમતનગર / ઈડર / તલોદ APMC' },
  surat: { lat: 21.1702, lng: 72.8311, apmcEn: 'Surat / Bardoli APMC', apmcGu: 'સુરત / બારડોલી APMC' },
  surendranagar: { lat: 22.7281, lng: 71.637, apmcEn: 'Dhrangadhra / Wadhwan APMC', apmcGu: 'ધ્રાંગધ્રા / વઢવાણ APMC' },
  tapi: { lat: 21.1132, lng: 73.3934, apmcEn: 'Vyara APMC', apmcGu: 'વ્યારા APMC' },
  vadodara: { lat: 22.3072, lng: 73.1812, apmcEn: 'Vadodara (Sayajipura) / Padra APMC', apmcGu: 'વડોદરા (સયાજીપુરા) / પાદરા APMC' },
  valsad: { lat: 20.5992, lng: 72.9342, apmcEn: 'Valsad / Vapi / Pardi APMC', apmcGu: 'વલસાડ / વાપી / પારડી APMC' },
};

const GUJ_DIGIT_MAP = {
  '૦': '0',
  '૧': '1',
  '૨': '2',
  '૩': '3',
  '૪': '4',
  '૫': '5',
  '૬': '6',
  '૭': '7',
  '૮': '8',
  '૯': '9',
};

function toAsciiDigits(str) {
  return String(str || '').replace(/[૦-૯]/g, (d) => GUJ_DIGIT_MAP[d] || d);
}

function normalizeSurveyKey(raw) {
  let s = toAsciiDigits(raw).trim().toLowerCase();
  s = s
    .replace(/^(સર્વે\s*નંબર|સર્વે\s*નં\.?|બ્લોક\s*નં\.?|ખાતા\s*નં\.?|survey\s*number|survey\s*no\.?|block\s*no\.?|khata\s*no\.?|s\.?\s*no\.?|sr\.?\s*no\.?)\s*[:#-]?\s*/i, '')
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, ' ')
    .trim();
  return s;
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

// In-memory geocode cache for super-fast repeat village lookups
const geoCache = new Map();

function httpsGetJson(url, timeoutMs = 3500) {
  return new Promise((resolve) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'KhedutMarket-GujaratAgriPlatform/1.0 (https://github.com/Jeetnakum/Khedut-Market)',
          Accept: 'application/json',
          'Accept-Language': 'en,gu',
        },
        timeout: timeoutMs,
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return resolve(null);
        }
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve(JSON.parse(body));
          } catch {
            resolve(null);
          }
        });
      }
    );
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
    req.on('error', () => resolve(null));
  });
}

async function geocodeGujaratPlace(queries) {
  for (const q of queries) {
    const cleanQ = q.trim();
    if (!cleanQ) continue;
    const cacheKey = cleanQ.toLowerCase();
    if (geoCache.has(cacheKey)) {
      return geoCache.get(cacheKey);
    }
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&countrycodes=in&viewbox=68.1,24.75,74.5,20.1&q=${encodeURIComponent(cleanQ)}`;
    const data = await httpsGetJson(url, 3500);
    if (Array.isArray(data) && data.length > 0) {
      // Pick first result inside Gujarat bounding box
      const valid = data.find((item) => {
        const la = Number(item.lat);
        const ln = Number(item.lon);
        return la >= 20.0 && la <= 24.85 && ln >= 68.0 && ln <= 74.65;
      });
      if (valid) {
        const hit = {
          lat: Number(Number(valid.lat).toFixed(6)),
          lng: Number(Number(valid.lon).toFixed(6)),
          displayName: valid.display_name || cleanQ,
        };
        geoCache.set(cacheKey, hit);
        return hit;
      }
    }
  }
  return null;
}

// Places an unconfirmed survey number in the agricultural outskirts ("મોજે ગામ સીમ") around the village center
function applySurveySimOffset(baseLat, baseLng, surveyKey) {
  if (!surveyKey) return { lat: baseLat, lng: baseLng };
  let hash = 0;
  for (let i = 0; i < surveyKey.length; i++) {
    hash = (hash * 31 + surveyKey.charCodeAt(i)) >>> 0;
  }
  const numMatch = surveyKey.match(/\d+/);
  const primaryNum = numMatch ? parseInt(numMatch[0], 10) : hash % 200;
  // Angle around village residential core (0 to 2π) + agricultural Sim belt radius (~950m to 1650m outside residential area)
  const angle = ((primaryNum * 137.5 + (hash % 360)) % 360) * (Math.PI / 180);
  const radiusMeters = 950 + (hash % 700);
  const dLat = (radiusMeters * Math.cos(angle)) / 111320;
  const dLng = (radiusMeters * Math.sin(angle)) / (111320 * Math.cos((baseLat * Math.PI) / 180));
  return {
    lat: Number((baseLat + dLat).toFixed(6)),
    lng: Number((baseLng + dLng).toFixed(6)),
  };
}

async function resolveBilingualNames(cleanDist, cleanTal, cleanVil) {
  let districtGu = cleanDist;
  let talukaGu = cleanTal;
  let villageGu = cleanVil;
  try {
    let doc = await Location.findOne({ district: new RegExp(`^${escapeRegex(cleanDist)}$`, 'i') }).lean();
    if (!doc) {
      const json = loadJsonFallback();
      doc = json.find((item) => item.district.toLowerCase() === cleanDist.toLowerCase());
    }
    if (doc) {
      districtGu = doc.districtGu || cleanDist;
      const foundTal = (doc.talukas || []).find(
        (t) => t.taluka.toLowerCase() === cleanTal.toLowerCase()
      );
      if (foundTal) {
        talukaGu = foundTal.talukaGu || cleanTal;
        if (cleanVil) {
          const vIdx = (foundTal.villages || []).findIndex(
            (v) => v.toLowerCase() === cleanVil.toLowerCase()
          );
          if (vIdx >= 0 && foundTal.villagesGu?.[vIdx]) {
            villageGu = foundTal.villagesGu[vIdx];
          }
        }
      }
    }
  } catch {
    // fallback to English labels
  }
  return { districtGu, talukaGu, villageGu };
}

// @desc    Locate farm coordinates from Survey Number + Village + Taluka + District
// @route   GET /api/locations/farm-locate?district=Rajkot&taluka=Jetpur&village=Navagadh&surveyNo=142/2&landmark=
// @access  Public
exports.locateFarmBySurvey = async (req, res) => {
  try {
    await ensureLocationsSeeded();
    const cleanDist = String(req.query.district || 'Rajkot').split('(')[0].trim();
    const cleanTal = String(req.query.taluka || '').split('(')[0].trim();
    const cleanVil = String(req.query.village || '').split('(')[0].trim();
    const rawSurvey = String(req.query.surveyNo || '').trim();
    const landmark = String(req.query.landmark || '').trim();

    const distKey = cleanDist.toLowerCase();
    const talKey = cleanTal.toLowerCase();
    const vilKey = (cleanVil || cleanTal).toLowerCase();
    const surveyKey = normalizeSurveyKey(rawSurvey);

    const { districtGu, talukaGu, villageGu } = await resolveBilingualNames(cleanDist, cleanTal, cleanVil);
    const distRef = DISTRICT_COORDS[distKey] || DISTRICT_COORDS.rajkot;

    let lat = distRef.lat;
    let lng = distRef.lng;
    let source = 'district_fallback';
    let exactParcel = false;
    let zoom = 13;
    let savedLandmark = landmark;

    // 1. Check MongoDB FarmParcel Registry for exact previously confirmed Survey Number plot
    if (surveyKey && vilKey) {
      const savedParcel = await FarmParcel.findOne({
        districtKey: distKey,
        talukaKey: talKey,
        villageKey: vilKey,
        surveyNoKey: surveyKey,
      }).lean();

      if (savedParcel && Number.isFinite(savedParcel.lat) && Number.isFinite(savedParcel.lng)) {
        lat = savedParcel.lat;
        lng = savedParcel.lng;
        source = 'saved_parcel';
        exactParcel = true;
        zoom = 17;
        savedLandmark = landmark || savedParcel.landmark || '';
      } else {
        // Also check previously listed Crops with matching village + surveyNo + coordinates
        const existingCrop = await Crop.findOne({
          district: new RegExp(`^${escapeRegex(cleanDist)}$`, 'i'),
          village: new RegExp(`^${escapeRegex(cleanVil || cleanTal)}$`, 'i'),
          surveyNo: new RegExp(escapeRegex(surveyKey), 'i'),
          'coordinates.lat': { $exists: true, $ne: null },
        })
          .sort({ updatedAt: -1 })
          .lean();

        if (existingCrop?.coordinates?.lat && existingCrop?.coordinates?.lng) {
          lat = existingCrop.coordinates.lat;
          lng = existingCrop.coordinates.lng;
          source = 'saved_parcel';
          exactParcel = true;
          zoom = 17;
          savedLandmark = landmark || existingCrop.farmLandmark || '';
        }
      }
    }

    // 2. Live Geocode Village / Landmark / Taluka in Gujarat via OpenStreetMap
    if (!exactParcel) {
      const queries = [];
      if (landmark && cleanVil) {
        queries.push(`${landmark}, ${cleanVil}, ${cleanTal}, ${cleanDist}, Gujarat, India`);
      }
      if (cleanVil && cleanTal) {
        queries.push(`${cleanVil}, ${cleanTal}, ${cleanDist}, Gujarat, India`);
      }
      if (cleanVil) {
        queries.push(`${cleanVil}, ${cleanDist}, Gujarat, India`);
      }
      if (cleanTal) {
        queries.push(`${cleanTal}, ${cleanDist}, Gujarat, India`);
      }
      queries.push(`${cleanDist}, Gujarat, India`);

      const geo = await geocodeGujaratPlace(queries);
      if (geo) {
        const simCoords =
          surveyKey && (cleanVil || cleanTal)
            ? applySurveySimOffset(geo.lat, geo.lng, surveyKey)
            : { lat: geo.lat, lng: geo.lng };
        lat = simCoords.lat;
        lng = simCoords.lng;
        source = cleanVil ? 'village_sim' : cleanTal ? 'taluka_sim' : 'district_center';
        zoom = cleanVil ? 16 : cleanTal ? 14 : 12;
      } else if (surveyKey) {
        const simCoords = applySurveySimOffset(distRef.lat, distRef.lng, `${talKey}_${vilKey}_${surveyKey}`);
        lat = simCoords.lat;
        lng = simCoords.lng;
        source = 'district_fallback';
        zoom = 14;
      }
    }

    const distanceToApmcKm = haversineKm(lat, lng, distRef.lat, distRef.lng);
    const displaySurveyNum = surveyKey ? surveyKey.toUpperCase() : rawSurvey;
    const surveyDisplayGu = displaySurveyNum ? `સર્વે નં. ${displaySurveyNum}` : '';
    const surveyDisplayEn = displaySurveyNum ? `Survey No. ${displaySurveyNum}` : '';

    const mojeGu = [
      surveyDisplayGu,
      cleanVil ? `મોજે ${villageGu} સીમ` : '',
      cleanTal ? `તા. ${talukaGu}` : '',
      `જિ. ${districtGu}`,
    ]
      .filter(Boolean)
      .join(', ');

    const mojeEn = [
      surveyDisplayEn,
      cleanVil ? `Moje ${cleanVil} Sim` : '',
      cleanTal ? `Ta. ${cleanTal}` : '',
      `Dist. ${cleanDist}`,
    ]
      .filter(Boolean)
      .join(', ');

    return res.json({
      success: true,
      lat,
      lng,
      zoom,
      source,
      exactParcel,
      surveyNoKey: surveyKey,
      surveyDisplayGu,
      surveyDisplayEn,
      landmark: savedLandmark,
      district: cleanDist,
      districtGu,
      taluka: cleanTal,
      talukaGu,
      village: cleanVil,
      villageGu,
      mojeGu,
      mojeEn,
      nearestApmcEn: distRef.apmcEn,
      nearestApmcGu: distRef.apmcGu,
      distanceToApmcKm,
      googleMapsUrl: `https://www.google.com/maps?q=${lat},${lng}`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to locate farm by survey number',
      error: error.message,
    });
  }
};

// @desc    Save / confirm exact farm parcel coordinates for a Village + Survey Number
// @route   POST /api/locations/farm-parcel
// @access  Public / Optional Auth
exports.saveFarmParcel = async (req, res) => {
  try {
    const { district, taluka, village, surveyNo, landmark = '', lat, lng, source = 'pin_confirmed' } = req.body;
    const latNum = Number(lat);
    const lngNum = Number(lng);
    const cleanDist = String(district || '').split('(')[0].trim();
    const cleanTal = String(taluka || '').split('(')[0].trim();
    const cleanVil = String(village || cleanTal || '').split('(')[0].trim();
    const surveyKey = normalizeSurveyKey(surveyNo);

    if (!cleanDist || !cleanVil || !surveyKey || !Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      return res.status(400).json({
        success: false,
        message: 'District, village, survey number, and valid coordinates are required',
      });
    }

    const parcel = await FarmParcel.findOneAndUpdate(
      {
        districtKey: cleanDist.toLowerCase(),
        talukaKey: cleanTal.toLowerCase(),
        villageKey: cleanVil.toLowerCase(),
        surveyNoKey: surveyKey,
      },
      {
        $set: {
          district: cleanDist,
          taluka: cleanTal,
          village: cleanVil,
          surveyNoRaw: String(surveyNo).trim(),
          landmark: String(landmark || '').trim(),
          lat: Number(latNum.toFixed(6)),
          lng: Number(lngNum.toFixed(6)),
          source,
          ...(req.user?._id ? { updatedBy: req.user._id } : {}),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.json({
      success: true,
      exactParcel: true,
      parcel,
      googleMapsUrl: `https://www.google.com/maps?q=${parcel.lat},${parcel.lng}`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to save farm parcel coordinates',
      error: error.message,
    });
  }
};

// @desc    Reverse geocode farm GPS / pin drag coordinates & auto-correct Gujarat District/Taluka/Village + 7/12 Moje
// @route   GET /api/locations/reverse-geocode?lat=21.75&lng=70.62&district=Rajkot&taluka=...&village=...&surveyNo=...
// @access  Public
exports.reverseGeocodeFarm = async (req, res) => {
  try {
    await ensureLocationsSeeded();
    const latNum = Number(req.query.lat);
    const lngNum = Number(req.query.lng);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      return res.status(400).json({ success: false, message: 'Valid lat and lng are required' });
    }

    const fallbackDist = String(req.query.district || 'Rajkot').split('(')[0].trim();
    const fallbackTal = String(req.query.taluka || '').split('(')[0].trim();
    const fallbackVil = String(req.query.village || '').split('(')[0].trim();
    const rawSurvey = String(req.query.surveyNo || '').trim();
    const surveyKey = normalizeSurveyKey(rawSurvey);

    const revCacheKey = `rev_${latNum.toFixed(4)}_${lngNum.toFixed(4)}`;
    let rev = geoCache.get(revCacheKey);
    if (!rev) {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latNum}&lon=${lngNum}&zoom=15&addressdetails=1`;
      rev = await httpsGetJson(url, 3800);
      if (rev?.address) {
        geoCache.set(revCacheKey, rev);
      } else {
        // Fallback free reverse geocode without strict 1req/sec rate limits
        const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latNum}&longitude=${lngNum}&localityLanguage=en`;
        const bdc = await httpsGetJson(bdcUrl, 3200);
        if (bdc && (bdc.locality || bdc.principalSubdivision)) {
          const adminNames = (bdc.localityInfo?.administrative || []).map((a) => a.name).filter(Boolean);
          rev = {
            display_name: [bdc.locality, bdc.city, ...adminNames].filter(Boolean).join(', '),
            address: {
              village: bdc.locality || '',
              city: bdc.city || '',
              county: adminNames.find((n) => /taluka|tehsil/i.test(n)) || adminNames[3] || '',
              state_district:
                adminNames.find((n) => /district/i.test(n)) ||
                adminNames.find((n) => Object.keys(DISTRICT_COORDS).some((k) => n.toLowerCase().includes(k))) ||
                adminNames[2] ||
                '',
              postcode: bdc.postcode || '',
            },
          };
          geoCache.set(revCacheKey, rev);
        }
      }
    }
    const addr = rev?.address || {};

    let docs = await Location.find({}).lean();
    if (!docs || docs.length === 0) {
      docs = loadJsonFallback();
    }

    const DISTRICT_ALIASES = {
      kachchh: 'Kutch',
      mahesana: 'Mehsana',
      ahmadabad: 'Ahmedabad',
      'banas kantha': 'Banaskantha',
      'sabar kantha': 'Sabarkantha',
      'panch mahals': 'Panchmahal',
      panchmahals: 'Panchmahal',
      dohad: 'Dahod',
      'chhota udaipur': 'Chhota Udaipur',
      'devbhumi dwaraka': 'Devbhumi Dwarka',
      'devbhoomi dwarka': 'Devbhumi Dwarka',
      dwaraka: 'Devbhumi Dwarka',
      'gir-somnath': 'Gir Somnath',
      'surendra nagar': 'Surendranagar',
      the_dangs: 'Dang',
      dangs: 'Dang',
    };

    const rawDistCandidates = [addr.state_district, addr.district, addr.county]
      .filter(Boolean)
      .map((s) => String(s).replace(/\s+(district|taluka|tehsil)$/i, '').trim().toLowerCase());

    let matchedDistDoc = null;
    for (const cand of rawDistCandidates) {
      const canonical = DISTRICT_ALIASES[cand] || cand;
      matchedDistDoc = docs.find(
        (d) =>
          d.district.toLowerCase() === canonical.toLowerCase() ||
          cand.includes(d.district.toLowerCase()) ||
          d.district.toLowerCase().includes(cand)
      );
      if (matchedDistDoc) break;
    }

    // Match Taluka (prefer within matchedDistDoc, or search nearby districts within 120km sorted by proximity)
    const rawSubCandidates = [
      addr.county,
      addr.suburb,
      addr.town,
      addr.city_district,
      addr.city,
      addr.municipality,
    ]
      .filter(Boolean)
      .map((s) => String(s).replace(/\s+(taluka|tehsil|sub-district)$/i, '').trim().toLowerCase());

    let matchedTalDoc = null;
    const distPool = matchedDistDoc
      ? [matchedDistDoc]
      : [...docs]
          .map((d) => {
            const c = DISTRICT_COORDS[d.district.toLowerCase()];
            return { doc: d, km: c ? haversineKm(latNum, lngNum, c.lat, c.lng) : 999 };
          })
          .filter((item) => item.km <= 125)
          .sort((a, b) => a.km - b.km)
          .map((item) => item.doc);

    // Pass 1: exact match across distPool; Pass 2: partial match
    for (const exactOnly of [true, false]) {
      if (matchedTalDoc) break;
      for (const cand of rawSubCandidates) {
        if (!cand || cand.length < 3) continue;
        for (const d of distPool) {
          const hit = (d.talukas || []).find((t) => {
            const tName = t.taluka.split('(')[0].trim().toLowerCase();
            return exactOnly ? tName === cand : cand.includes(tName) || tName.includes(cand);
          });
          if (hit) {
            matchedTalDoc = hit;
            if (!matchedDistDoc) matchedDistDoc = d;
            break;
          }
        }
        if (matchedTalDoc) break;
      }
    }

    // Nearest Gujarat district coordinate fallback if geocoder failed completely
    if (!matchedDistDoc) {
      let bestDistKey = '';
      let minKm = Infinity;
      for (const [k, coords] of Object.entries(DISTRICT_COORDS)) {
        const km = haversineKm(latNum, lngNum, coords.lat, coords.lng);
        if (km < minKm) {
          minKm = km;
          bestDistKey = k;
        }
      }
      if (bestDistKey && minKm < 90) {
        matchedDistDoc = docs.find((d) => d.district.toLowerCase() === bestDistKey);
      }
    }

    if (!matchedDistDoc) {
      matchedDistDoc =
        docs.find((d) => d.district.toLowerCase() === fallbackDist.toLowerCase()) || docs[0];
    }

    const cleanDist = matchedDistDoc?.district || fallbackDist;
    const districtGu = matchedDistDoc?.districtGu || cleanDist;
    const talukas = matchedDistDoc?.talukas || [];

    // Match Village within detected taluka or district
    const rawVilCandidates = [addr.village, addr.hamlet, addr.locality, addr.suburb, addr.town]
      .filter(Boolean)
      .map((s) => String(s).trim().toLowerCase());

    let matchedVillageEn = '';
    let matchedVillageGu = '';

    const searchTalukas = matchedTalDoc ? [matchedTalDoc, ...talukas.filter((t) => t !== matchedTalDoc)] : talukas;
    for (const cand of rawVilCandidates) {
      for (const t of searchTalukas) {
        const vList = t.villages || [];
        const vGuList = t.villagesGu || [];
        const idx = vList.findIndex(
          (v) => v.toLowerCase() === cand || (v.length >= 4 && cand.includes(v.toLowerCase()))
        );
        if (idx >= 0) {
          matchedVillageEn = vList[idx];
          matchedVillageGu = vGuList[idx] || vList[idx];
          if (!matchedTalDoc) matchedTalDoc = t;
          break;
        }
      }
      if (matchedVillageEn) break;
    }

    if (!matchedTalDoc && fallbackTal && cleanDist.toLowerCase() === fallbackDist.toLowerCase()) {
      matchedTalDoc = talukas.find(
        (t) => t.taluka.split('(')[0].trim().toLowerCase() === fallbackTal.toLowerCase()
      );
    }

    const cleanTal = matchedTalDoc ? matchedTalDoc.taluka.split('(')[0].trim() : '';
    const talukaGu = matchedTalDoc ? matchedTalDoc.talukaGu || cleanTal : '';

    if (!matchedVillageEn) {
      if (addr.village || addr.hamlet) {
        matchedVillageEn = String(addr.village || addr.hamlet).trim();
        matchedVillageGu = matchedVillageEn;
      } else if (
        fallbackVil &&
        cleanDist.toLowerCase() === fallbackDist.toLowerCase() &&
        cleanTal.toLowerCase() === fallbackTal.toLowerCase()
      ) {
        const vObj = await resolveBilingualNames(cleanDist, cleanTal, fallbackVil);
        matchedVillageEn = fallbackVil;
        matchedVillageGu = vObj.villageGu || fallbackVil;
      }
    }

    // Check if there are confirmed FarmParcels or Crops near these coordinates (~450m radius), pick closest
    let nearbyParcel = null;
    try {
      const candidates = await FarmParcel.find({
        lat: { $gte: latNum - 0.0045, $lte: latNum + 0.0045 },
        lng: { $gte: lngNum - 0.0045, $lte: lngNum + 0.0045 },
      }).lean();

      if (candidates.length > 0) {
        candidates.sort(
          (a, b) =>
            Math.hypot(a.lat - latNum, a.lng - lngNum) -
            Math.hypot(b.lat - latNum, b.lng - lngNum)
        );
        nearbyParcel = candidates[0];
      } else {
        const cropCandidates = await Crop.find({
          surveyNo: { $exists: true, $ne: '' },
          'coordinates.lat': { $gte: latNum - 0.0045, $lte: latNum + 0.0045 },
          'coordinates.lng': { $gte: lngNum - 0.0045, $lte: lngNum + 0.0045 },
        })
          .select('surveyNo village taluka district coordinates')
          .lean();
        if (cropCandidates.length > 0) {
          cropCandidates.sort(
            (a, b) =>
              Math.hypot(a.coordinates.lat - latNum, a.coordinates.lng - lngNum) -
              Math.hypot(b.coordinates.lat - latNum, b.coordinates.lng - lngNum)
          );
          const best = cropCandidates[0];
          nearbyParcel = {
            surveyNoRaw: best.surveyNo,
            village: best.village,
            taluka: best.taluka,
            district: best.district,
          };
        }
      }
    } catch {
      nearbyParcel = null;
    }

    const distRef = DISTRICT_COORDS[cleanDist.toLowerCase()] || DISTRICT_COORDS.rajkot;
    const distanceToApmcKm = haversineKm(latNum, lngNum, distRef.lat, distRef.lng);

    const placeLabel = [
      addr.road || addr.hamlet || addr.suburb || '',
      matchedVillageEn || addr.village || addr.town || addr.city || cleanTal || '',
      cleanDist || addr.state_district || '',
    ]
      .filter(Boolean)
      .join(', ');

    const displaySurvey = surveyKey ? surveyKey.toUpperCase() : rawSurvey;
    const surveyDisplayGu = displaySurvey ? `સર્વે નં. ${displaySurvey}` : '';
    const surveyDisplayEn = displaySurvey ? `Survey No. ${displaySurvey}` : '';

    const mojeGu = [
      surveyDisplayGu,
      matchedVillageGu ? `મોજે ${matchedVillageGu} સીમ` : '',
      talukaGu ? `તા. ${talukaGu}` : '',
      `જિ. ${districtGu}`,
    ]
      .filter(Boolean)
      .join(', ');

    const mojeEn = [
      surveyDisplayEn,
      matchedVillageEn ? `Moje ${matchedVillageEn} Sim` : '',
      cleanTal ? `Ta. ${cleanTal}` : '',
      `Dist. ${cleanDist}`,
    ]
      .filter(Boolean)
      .join(', ');

    return res.json({
      success: true,
      lat: Number(latNum.toFixed(6)),
      lng: Number(lngNum.toFixed(6)),
      district: cleanDist,
      districtGu,
      taluka: cleanTal,
      talukaGu,
      village: matchedVillageEn,
      villageGu: matchedVillageGu,
      pincode: addr.postcode || '',
      mojeGu,
      mojeEn,
      nearbyParcel: nearbyParcel
        ? {
            surveyNoRaw: nearbyParcel.surveyNoRaw,
            village: nearbyParcel.village,
            taluka: nearbyParcel.taluka,
            district: nearbyParcel.district,
          }
        : null,
      placeLabel: placeLabel || rev?.display_name || '',
      nearestApmcEn: distRef.apmcEn,
      nearestApmcGu: distRef.apmcGu,
      distanceToApmcKm,
      googleMapsUrl: `https://www.google.com/maps?q=${latNum.toFixed(6)},${lngNum.toFixed(6)}`,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Reverse geocode failed', error: error.message });
  }
};

// @desc    Forward geocode a Gujarat village / road / landmark search query for the map search box
// @route   GET /api/locations/map-search?q=Verad Bhanvad
// @access  Public
exports.searchMapPlace = async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      return res.status(400).json({ success: false, message: 'Search query must be at least 2 characters' });
    }
    const queries = [`${q}, Gujarat, India`, q];
    const hit = await geocodeGujaratPlace(queries);
    if (!hit) {
      return res.status(404).json({ success: false, message: 'Place not found in Gujarat' });
    }
    return res.json({
      success: true,
      lat: hit.lat,
      lng: hit.lng,
      displayName: hit.displayName,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Map search failed', error: error.message });
  }
};

function findVillageGu(district, taluka, village) {
  if (!village) return '';
  try {
    const json = loadJsonFallback();
    const cleanDist = String(district || '').split('(')[0].trim().toLowerCase();
    const cleanTal = String(taluka || '').split('(')[0].trim().toLowerCase();
    const cleanVil = String(village || '').split('(')[0].trim().toLowerCase();
    const distPool = cleanDist
      ? json.filter((d) => String(d.district || '').toLowerCase() === cleanDist)
      : json;
    for (const d of distPool) {
      for (const t of d.talukas || []) {
        if (cleanTal && String(t.taluka || '').toLowerCase() !== cleanTal) continue;
        const idx = (t.villages || []).findIndex((v) => String(v || '').toLowerCase() === cleanVil);
        if (idx !== -1 && t.villagesGu?.[idx]) return t.villagesGu[idx];
      }
    }
    // Fallback without taluka constraint
    for (const d of distPool) {
      for (const t of d.talukas || []) {
        const idx = (t.villages || []).findIndex((v) => String(v || '').toLowerCase() === cleanVil);
        if (idx !== -1 && t.villagesGu?.[idx]) return t.villagesGu[idx];
      }
    }
  } catch {
    // ignore JSON lookup error
  }
  return '';
}

exports.findVillageGu = findVillageGu;
exports.normalizeSurveyKey = normalizeSurveyKey;
