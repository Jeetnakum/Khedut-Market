const { ApmcPrice } = require('../models/Market');

const DATA_GOV_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';
const SYNC_TTL_MS = 5 * 60 * 1000; // Refresh from data.gov.in every 5 minutes as APMCs upload throughout the day

const DISTRICT_ALIAS_MAP = {
  banaskanth: 'Banaskantha',
  'banas kantha': 'Banaskantha',
  banaskantha: 'Banaskantha',
  sabarkanth: 'Sabarkantha',
  'sabar kantha': 'Sabarkantha',
  sabarkantha: 'Sabarkantha',
  junagarh: 'Junagadh',
  junagadh: 'Junagadh',
  kachchh: 'Kutch',
  kutch: 'Kutch',
  mahesana: 'Mehsana',
  mehsana: 'Mehsana',
  panchmahals: 'Panchmahal',
  'panch mahals': 'Panchmahal',
  panchmahal: 'Panchmahal',
  chhotaudepur: 'Chhota Udaipur',
  'chhota udaipur': 'Chhota Udaipur',
  'devbhoomi dwarka': 'Devbhumi Dwarka',
  'devbhumi dwarka': 'Devbhumi Dwarka',
  dohad: 'Dahod',
  dahod: 'Dahod',
  baroda: 'Vadodara',
  vadodara: 'Vadodara',
  ahmadabad: 'Ahmedabad',
  ahmedabad: 'Ahmedabad',
  'gir somnath': 'Gir Somnath',
  'the dangs': 'Dang',
  dangs: 'Dang',
  dang: 'Dang',
  'mahisagar': 'Mahisagar',
  'aravalli': 'Aravalli',
  'arvalli': 'Aravalli',
};

const APMC_TO_DISTRICT_OVERRIDE = [
  [/\b(modasa|meghraj|dhansura|bayad|bhiloda|malpur)\b/i, 'Aravalli'],
  [/\b(songadh|vyara|vyra|nizar|valod)\b/i, 'Tapi'],
  [/\b(chikli|chikhli)\b/i, 'Navsari'],
  [/\b(botad|gadhada|ranpur|barvala)\b/i, 'Botad'],
  [/\b(jam\s*khambalia|khambhalia|khambhaliya|bhanvad|kalyanpur)\b/i, 'Devbhumi Dwarka'],
  [/\b(lunawada|santrampur|kadana|balasinor|khanpur)\b/i, 'Mahisagar'],
  [/\b(godhra|halol|gogamba|morva\s*hafad|kalol\(pms\)|jambughoda|shahera|shehera)\b/i, 'Panchmahal'],
  [/\b(bodeli|bodeliu|chhota\s*udaipur|jetpur\s*pavi|kavant|nasvadi|sankheda)\b/i, 'Chhota Udaipur'],
  [/\b(talala|talalagir|veraval|kodinar|una|sutrapada)\b/i, 'Gir Somnath'],
  [/\b(halvad|morbi|vankaner|wankaner|tankara)\b/i, 'Morbi'],
  [/\b(ahwa|waghai|subir)\b/i, 'Dang'],
];

function normalizeGujaratDistrict(rawDist, marketName = '') {
  const mStr = String(marketName || '').trim();
  if (mStr) {
    for (const [re, targetDist] of APMC_TO_DISTRICT_OVERRIDE) {
      if (re.test(mStr)) return targetDist;
    }
  }
  const clean = String(rawDist || '').split('(')[0].trim();
  if (!clean) return 'Gujarat';
  const key = clean.toLowerCase();
  return DISTRICT_ALIAS_MAP[key] || clean;
}

function parseArrivalDate(dateStr) {
  const s = String(dateStr || '').trim();
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) {
    return new Date(Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1])));
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

let lastSyncAt = 0;
let lastSyncSummary = null;
let inFlightSync = null;

async function fetchGujaratPage(apiKey, offset = 0, limit = 500) {
  const url =
    `https://api.data.gov.in/resource/${DATA_GOV_RESOURCE_ID}` +
    `?api-key=${encodeURIComponent(apiKey)}&format=json&filters%5Bstate%5D=Gujarat&limit=${limit}&offset=${offset}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`data.gov.in HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function syncGujaratApmcPrices({ force = false } = {}) {
  const apiKey = (process.env.DATA_GOV_IN_API_KEY || '').trim();
  if (!apiKey) {
    return { synced: false, reason: 'DATA_GOV_IN_API_KEY not configured' };
  }

  const now = Date.now();
  if (!force && lastSyncAt && now - lastSyncAt < SYNC_TTL_MS && lastSyncSummary) {
    return { ...lastSyncSummary, cached: true };
  }

  if (inFlightSync) {
    return inFlightSync;
  }

  inFlightSync = (async () => {
    try {
      const firstPage = await fetchGujaratPage(apiKey, 0, 500);
      const total = Number(firstPage.total || 0);
      let allRecords = Array.isArray(firstPage.records) ? [...firstPage.records] : [];

      // Fetch remaining pages if Gujarat has > 500 daily rows (typically 500-900 rows)
      let offset = allRecords.length;
      while (offset < total && offset < 2500) {
        const nextPage = await fetchGujaratPage(apiKey, offset, 500);
        const batch = Array.isArray(nextPage.records) ? nextPage.records : [];
        if (batch.length === 0) break;
        allRecords = allRecords.concat(batch);
        offset += batch.length;
      }

      if (allRecords.length === 0) {
        return { synced: false, count: 0, reason: 'No records returned from data.gov.in' };
      }

      // Build map of previous stored modal prices to compute real daily trend %
      const prevRows = await ApmcPrice.find({ source: 'data.gov.in' })
        .sort({ date: -1 })
        .limit(1500)
        .select('apmc commodity modalPrice arrivalDateStr')
        .lean();

      const prevPriceMap = new Map();
      for (const r of prevRows) {
        const k = `${r.apmc}|${r.commodity}`;
        if (!prevPriceMap.has(k)) {
          prevPriceMap.set(k, { modalPrice: r.modalPrice, arrivalDateStr: r.arrivalDateStr });
        }
      }

      const ops = [];
      for (const rec of allRecords) {
        const market = String(rec.market || '').trim();
        const commodity = String(rec.commodity || '').trim();
        const variety = String(rec.variety || '').trim();
        const grade = String(rec.grade || 'FAQ').trim();
        const arrivalDateStr = String(rec.arrival_date || '').trim();
        const modalPrice = Number(rec.modal_price || 0);
        if (!market || !commodity || !arrivalDateStr || !Number.isFinite(modalPrice) || modalPrice <= 0) {
          continue;
        }

        const minPrice = Number(rec.min_price || modalPrice);
        const maxPrice = Number(rec.max_price || modalPrice);
        const district = normalizeGujaratDistrict(rec.district, market);
        const date = parseArrivalDate(arrivalDateStr);

        let trend = 'stable';
        let trendPercent = 0;
        const prev = prevPriceMap.get(`${market}|${commodity}`);
        if (prev && prev.arrivalDateStr !== arrivalDateStr && prev.modalPrice > 0) {
          const pct = ((modalPrice - prev.modalPrice) / prev.modalPrice) * 100;
          trendPercent = Number(pct.toFixed(1));
          if (pct > 0.2) trend = 'up';
          else if (pct < -0.2) trend = 'down';
        }

        ops.push({
          updateOne: {
            filter: { apmc: market, commodity, variety, arrivalDateStr },
            update: {
              $set: {
                apmc: market,
                district,
                state: 'Gujarat',
                commodity,
                variety,
                grade,
                date,
                arrivalDateStr,
                minPrice,
                maxPrice,
                modalPrice,
                unit: 'per quintal',
                trend,
                trendPercent,
                source: 'data.gov.in',
              },
            },
            upsert: true,
          },
        });
      }

      if (ops.length > 0) {
        await ApmcPrice.bulkWrite(ops, { ordered: false });
      }

      lastSyncAt = Date.now();
      lastSyncSummary = {
        synced: true,
        count: ops.length,
        totalFromApi: total,
        apiUpdatedAt: firstPage.updated_date || new Date().toISOString(),
        syncedAt: new Date(lastSyncAt).toISOString(),
      };
      return lastSyncSummary;
    } catch (err) {
      return { synced: false, error: err.message };
    } finally {
      inFlightSync = null;
    }
  })();

  return inFlightSync;
}

module.exports = {
  syncGujaratApmcPrices,
  normalizeGujaratDistrict,
};
