const { ApmcPrice } = require('../models/Market');
const { syncGujaratApmcPrices, normalizeGujaratDistrict } = require('../utils/apmcSyncService');

// Map common English / Gujarati crop filter keywords to Agmarknet commodity naming variants
const COMMODITY_SYNONYM_REGEX = {
  cotton: 'Cotton',
  cumin: 'Cummin|Cumin|Jeera',
  groundnut: 'Groundnut|Ground Nut',
  mandvo: 'Groundnut|Ground Nut',
  mandvi: 'Groundnut|Ground Nut',
  wheat: 'Wheat',
  'lokwan wheat': 'Wheat',
  'bhalia wheat': 'Wheat',
  chana: 'Bengal Gram|Gram|Chickpea',
  chickpea: 'Bengal Gram|Gram|Chickpea|Kabuli Chana',
  'kabuli chana': 'Kabuli Chana',
  'desi chickpea': 'Bengal Gram|Gram\\(Whole\\)',
  sesame: 'Sesamum|Sesame|Til',
  'black sesame': 'Sesamum|Sesame',
  mustard: 'Mustard|Raydo',
  castor: 'Castor',
  soybean: 'Soyabean|Soybean',
  onion: 'Onion',
  'white onion': 'Onion',
  'spring onion': 'Onion Green',
  potato: 'Potato',
  paddy: 'Paddy|Rice',
  rice: 'Paddy|Rice',
  bajra: 'Bajra|Pearl Millet',
  'pearl millet': 'Bajra|Pearl Millet',
  maize: 'Maize',
  jowar: 'Jowar|Sorghum',
  sorghum: 'Jowar|Sorghum',
  moong: 'Green Gram|Moong',
  mung: 'Green Gram|Moong',
  'green gram': 'Green Gram|Moong',
  urad: 'Black Gram|Urd',
  'black gram': 'Black Gram|Urd',
  tuver: 'Arhar|Tur|Red Gram|Pegeon Pea',
  'pigeon pea': 'Arhar|Tur|Red Gram|Pegeon Pea',
  garlic: 'Garlic',
  'garlic (dry)': 'Garlic',
  'garlic (fresh)': 'Garlic',
  coriander: 'Corri?ander',
  'coriander seeds': 'Corri?ander seed',
  'coriander leaves': 'Corri?ander\\(Leaves\\)',
  fennel: 'Fennel|Soanf|Variyali',
  isabgol: 'Isabgol',
  chilli: 'Chilli|Chillies',
  'dry red chilli': 'Dry Chillies',
  'green chilli': 'Green Chilli',
  banana: 'Banana',
  'raw banana': 'Banana - Green',
  tomato: 'Tomato',
  brinjal: 'Brinjal',
  okra: 'Bhindi|Ladies Finger',
  bhindi: 'Bhindi|Ladies Finger',
  cabbage: 'Cabbage',
  cauliflower: 'Cauliflower',
  carrot: 'Carrot',
  radish: 'Raddish|Radish',
  lemon: 'Lemon',
  mango: 'Mango',
  papaya: 'Papaya',
  'raw papaya': 'Papaya\\(Raw\\)',
  guava: 'Guava',
  sapota: 'Chikoos|Sapota',
  pomegranate: 'Pomegranate',
  watermelon: 'Water Melon',
  grapes: 'Grapes',
  turmeric: 'Turmeric',
  ginger: 'Ginger',
  ajwain: 'Ajwan',
  'dill seeds': 'Suva',
  'fenugreek seeds': 'Methi Seeds',
  'fenugreek leaves': 'Methi\\(Leaves\\)',
  spinach: 'Spinach',
  'bottle gourd': 'Bottle gourd',
  'bitter gourd': 'Bitter gourd',
  'ridge gourd': 'Ridgeguard',
  'sponge gourd': 'Sponge gourd',
  'snake gourd': 'Snakeguard',
  'pointed gourd': 'Pointed gourd',
  'ivy gourd': 'Little gourd',
  'round gourd': 'Tinda',
  cucumber: 'Cucumbar|Cucumber|Long Melon',
  drumstick: 'Drumstick',
  'cluster beans': 'Cluster beans|Guar',
  'guar seed': 'Guar Seed|Guar',
  cowpea: 'Cowpea',
  'moth bean': 'Mataki|Moath',
  'horse gram': 'Kulthi',
  'green peas': 'Pea Pod|Peas Wet',
  pumpkin: 'Pumpkin',
  'sweet potato': 'Sweet Potato',
  coconut: 'Tender Coconut',
};

function buildCommodityRegex(input) {
  const clean = String(input || '').trim();
  if (!clean) return null;
  const key = clean.toLowerCase();
  const mapped = COMMODITY_SYNONYM_REGEX[key];
  if (mapped) return new RegExp(mapped, 'i');
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(escaped, 'i');
}

exports.getPrices = async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === 'true';
    const liveCount = await ApmcPrice.countDocuments({ source: 'data.gov.in' });
    // Ensure live sync runs cleanly (wait on initial cold start or explicit refresh; non-blocking if DB already populated)
    if (forceRefresh || liveCount === 0) {
      await syncGujaratApmcPrices({ force: forceRefresh });
    } else {
      syncGujaratApmcPrices({ force: false }).catch(() => {});
    }

    const { commodity, district, apmc, date, search, page = 1, limit = 100 } = req.query;
    const query = {};
    if (liveCount > 0 || forceRefresh) {
      query.source = 'data.gov.in';
    }

    if (commodity && commodity !== 'all') {
      const cRe = buildCommodityRegex(commodity);
      if (cRe) query.commodity = cRe;
    }
    if (district && district !== 'all') {
      const normDist = normalizeGujaratDistrict(district);
      const escDist = normDist.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.district = new RegExp(`^${escDist}$`, 'i');
    }
    if (apmc && apmc !== 'all') {
      const escApmc = String(apmc).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.apmc = new RegExp(`^${escApmc}$`, 'i');
    }
    if (date) {
      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(`${date}T23:59:59.999Z`);
      if (!Number.isNaN(start.getTime())) {
        query.date = { $gte: start, $lte: end };
      }
    }
    if (search && search.trim()) {
      const sRe = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { commodity: sRe },
        { variety: sRe },
        { apmc: sRe },
        { district: sRe },
      ];
    }

    const safeLimit = Math.min(500, Math.max(1, Number(limit) || 100));
    const safePage = Math.max(1, Number(page) || 1);

    const baseSourceFilter = query.source ? { source: query.source } : {};
    const districtScopedFilter = {
      ...baseSourceFilter,
      ...(query.district ? { district: query.district } : {}),
    };
    const commodityScopedFilter = {
      ...districtScopedFilter,
      ...(query.apmc ? { apmc: query.apmc } : {}),
    };

    const [prices, total, districts, markets, commodities, latestDoc, distAgg, marketAgg, commAgg] = await Promise.all([
      ApmcPrice.find(query)
        .sort({ date: -1, district: 1, apmc: 1, commodity: 1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .lean(),
      ApmcPrice.countDocuments(query),
      ApmcPrice.distinct('district', baseSourceFilter),
      ApmcPrice.distinct('apmc', districtScopedFilter),
      ApmcPrice.distinct('commodity', commodityScopedFilter),
      ApmcPrice.findOne(baseSourceFilter).sort({ updatedAt: -1 }).select('date arrivalDateStr updatedAt').lean(),
      ApmcPrice.aggregate([
        { $match: baseSourceFilter },
        { $group: { _id: '$district', count: { $sum: 1 } } },
      ]),
      ApmcPrice.aggregate([
        { $match: districtScopedFilter },
        { $group: { _id: '$apmc', count: { $sum: 1 } } },
      ]),
      ApmcPrice.aggregate([
        { $match: commodityScopedFilter },
        { $group: { _id: '$commodity', count: { $sum: 1 } } },
      ]),
    ]);

    const districtCounts = {};
    for (const row of distAgg) {
      if (row._id) districtCounts[row._id] = row.count;
    }

    const marketCounts = {};
    for (const row of marketAgg) {
      if (row._id) marketCounts[row._id] = row.count;
    }

    const commodityCounts = {};
    for (const row of commAgg) {
      if (row._id) commodityCounts[row._id] = row.count;
    }

    res.json({
      success: true,
      total,
      page: safePage,
      pages: Math.max(1, Math.ceil(total / safeLimit)),
      districts: districts.filter(Boolean).sort(),
      districtCounts,
      markets: markets.filter(Boolean).sort(),
      marketCounts,
      commodities: commodities.filter(Boolean).sort(),
      commodityCounts,
      latestArrivalDate: latestDoc?.arrivalDateStr || '',
      lastUpdated: latestDoc?.updatedAt || new Date().toISOString(),
      prices,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getPriceHighlights = async (req, res) => {
  try {
    const liveCount = await ApmcPrice.countDocuments({ source: 'data.gov.in' });
    if (liveCount === 0) {
      await syncGujaratApmcPrices({ force: false });
    }

    const baseFilter = liveCount > 0 || (await ApmcPrice.countDocuments({ source: 'data.gov.in' })) > 0
      ? { source: 'data.gov.in' }
      : {};

    const { commodity, district, apmc } = req.query;

    const scopedFilter = { ...baseFilter };
    if (commodity && commodity !== 'all') {
      const cRe = buildCommodityRegex(commodity);
      if (cRe) scopedFilter.commodity = cRe;
    }
    if (district && district !== 'all') {
      const normDist = normalizeGujaratDistrict(district);
      const escDist = normDist.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      scopedFilter.district = new RegExp(`^${escDist}$`, 'i');
    }
    if (apmc && apmc !== 'all') {
      const escApmc = String(apmc).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      scopedFilter.apmc = new RegExp(`^${escApmc}$`, 'i');
    }

    // 1. Ticker items (varied commodities & districts across Gujarat)
    const [recentRows, scopedRows] = await Promise.all([
      ApmcPrice.find(baseFilter).sort({ date: -1, modalPrice: -1 }).limit(120).lean(),
      Object.keys(scopedFilter).length > Object.keys(baseFilter).length
        ? ApmcPrice.find(scopedFilter).sort({ date: -1, modalPrice: -1 }).limit(60).lean()
        : Promise.resolve([]),
    ]);

    const tickerItems = [];
    const seenMarkets = new Set();
    for (const r of recentRows) {
      const k = `${r.apmc}|${r.commodity}`;
      if (!seenMarkets.has(k) && tickerItems.length < 10) {
        seenMarkets.add(k);
        tickerItems.push(r);
      }
    }

    // 2. Top Mandi Highlights (respect selected district / APMC / commodity first)
    const highlightPool =
      Object.keys(scopedFilter).length > Object.keys(baseFilter).length ? scopedRows : recentRows;
    const majorPattern = /Rajkot|Gondal|Unjha|Jasdan|Amreli|Deesa|Mahuva|Jamnagar|Junagadh|Botad/i;
    const highlights = [];
    const preferred =
      highlightPool === recentRows
        ? highlightPool.filter((r) => majorPattern.test(`${r.apmc} ${r.district}`))
        : highlightPool;
    for (const r of preferred) {
      if (highlights.length >= 3) break;
      highlights.push(r);
    }
    if (highlights.length < 3 && highlightPool.length > highlights.length) {
      for (const r of highlightPool) {
        if (!highlights.some((h) => String(h._id) === String(r._id))) {
          highlights.push(r);
          if (highlights.length >= 3) break;
        }
      }
    }

    // 3. Chart comparison across APMCs / commodities matching current filters
    let chartRows = await ApmcPrice.find(scopedFilter).sort({ date: -1, modalPrice: -1 }).limit(12).lean();
    if (chartRows.length === 0 && scopedFilter.commodity) {
      chartRows = await ApmcPrice.find({ ...baseFilter, commodity: scopedFilter.commodity })
        .sort({ date: -1, modalPrice: -1 })
        .limit(12)
        .lean();
    }

    res.json({
      success: true,
      lastUpdated: recentRows[0]?.updatedAt || new Date().toISOString(),
      latestArrivalDate: recentRows[0]?.arrivalDateStr || '',
      tickerItems,
      highlights,
      chartRows,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.syncLivePrices = async (req, res) => {
  try {
    const result = await syncGujaratApmcPrices({ force: true });
    if (!result.synced) {
      return res.status(502).json({
        success: false,
        message: result.error || result.reason || 'Sync failed',
      });
    }
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getPriceById = async (req, res) => {
  try {
    const price = await ApmcPrice.findById(req.params.id);
    if (!price) return res.status(404).json({ success: false, message: 'Price not found' });
    res.json({ success: true, price });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.addPrice = async (req, res) => {
  try {
    const price = await ApmcPrice.create({
      ...req.body,
      source: 'manual',
      updatedBy: req.user._id,
    });
    res.status(201).json({ success: true, price });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updatePrice = async (req, res) => {
  try {
    const price = await ApmcPrice.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!price) return res.status(404).json({ success: false, message: 'Price not found' });
    res.json({ success: true, price });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
