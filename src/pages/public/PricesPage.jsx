import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useLanguage } from '../../context/LanguageContext';
import { getPrices, getPriceHighlights, syncLivePrices } from '../../services/api';
import { formatNumber, formatPrice, formatDigits } from '../../utils/numberUtils';
import {
  GUJARAT_DISTRICTS,
  getDistrictLabel,
  getApmcYardLabel,
} from '../../data/gujaratLocations';
import {
  getOfficialDistrictApmcList,
  normalizeOfficialApmcKey,
} from '../../data/officialGujaratApmcs';
import {
  getApmcCommodityLabel,
  getApmcVarietyLabel,
  getApmcGradeLabel,
} from '../../utils/apmcLocalization';
import { CROP_GROUPS } from '../../utils/cropConstants';
import toast from 'react-hot-toast';
import './PricesPage.css';

function normalizeCommodityFilterKey(raw) {
  const s = String(raw || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (/cummin|cumin|jeera/.test(s)) return 'cumin';
  if (/ground\s*nut|groundnut/.test(s)) return 'groundnut';
  if (/cotton\s*seed/.test(s)) return 'cottonseed';
  if (/cotton/.test(s)) return 'cotton';
  if (/bengal\s*gram|chickpea|gram\s*whole/.test(s)) return 'chickpea';
  if (/green\s*gram|moong|mung/.test(s)) return 'greengram';
  if (/black\s*gram|urd|urad/.test(s)) return 'blackgram';
  if (/arhar|tur|red\s*gram|pegeon\s*pea|pigeon\s*pea/.test(s)) return 'tuver';
  if (/sesamum|sesame|gingelly|til/.test(s)) return 'sesame';
  if (/soyabean|soybean/.test(s)) return 'soybean';
  if (/corri?ander\s*seed/.test(s)) return 'corianderseed';
  if (/corri?ander/.test(s)) return 'corianderleaves';
  if (/fennel|soanf|variyali/.test(s)) return 'fennel';
  if (/bajra|pearl\s*millet/.test(s)) return 'bajra';
  if (/jowar|sorghum/.test(s)) return 'jowar';
  if (/paddy|rice/.test(s)) return 'rice';
  if (/bhindi|okra|ladies\s*finger/.test(s)) return 'okra';
  if (/brinjal/.test(s)) return 'brinjal';
  if (/bottle\s*gourd/.test(s)) return 'bottlegourd';
  if (/bitter\s*gourd/.test(s)) return 'bittergourd';
  if (/ridge\s*guard|ridge\s*gourd/.test(s)) return 'ridgegourd';
  if (/sponge\s*gourd/.test(s)) return 'spongegourd';
  if (/snake\s*guard|snake\s*gourd/.test(s)) return 'snakegourd';
  if (/pointed\s*gourd/.test(s)) return 'pointedgourd';
  if (/little\s*gourd|ivy\s*gourd/.test(s)) return 'ivygourd';
  if (/cucumbar|cucumber/.test(s)) return 'cucumber';
  if (/water\s*melon|watermelon/.test(s)) return 'watermelon';
  if (/sweet\s*potato/.test(s)) return 'sweetpotato';
  if (/drumstick/.test(s)) return 'drumstick';
  if (/dry\s*chilli|dry\s*red\s*chilli/.test(s)) return 'drychilli';
  if (/green\s*chill?i/.test(s)) return 'greenchilli';
  if (/ajwan|ajwain/.test(s)) return 'ajwain';
  if (/garlic/.test(s)) return 'garlic';
  if (/ginger/.test(s)) return 'ginger';
  if (/turmeric/.test(s)) return 'turmeric';
  if (/chikoos|sapota/.test(s)) return 'sapota';
  if (/seetap[ah]l|custard\s*apple/.test(s)) return 'custardapple';
  if (/ber\b|jujube/.test(s)) return 'ber';
  if (/radd?ish/.test(s)) return 'radish';
  if (/mataki|moth\s*bean/.test(s)) return 'mothbean';
  if (/kulthi|horse\s*gram/.test(s)) return 'horsegram';
  if (/cluster\s*beans/.test(s)) return 'guar';
  if (/guar\s*seed/.test(s)) return 'guarseed';
  return s.replace(/\s+/g, '');
}

const PricesPage = () => {
  const { lang } = useLanguage();
  const isGu = lang === 'gu';

  const [selectedDistrict, setSelectedDistrict] = useState('all');
  const [selectedApmc, setSelectedApmc] = useState('all');
  const [selectedCommodity, setSelectedCommodity] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [unitMode, setUnitMode] = useState('20kg'); // '20kg' (મણ) | 'quintal'
  const [currentPage, setCurrentPage] = useState(1);

  const [prices, setPrices] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [availableDistricts, setAvailableDistricts] = useState([]);
  const [districtCounts, setDistrictCounts] = useState({});
  const [availableMarkets, setAvailableMarkets] = useState([]);
  const [marketCounts, setMarketCounts] = useState({});
  const [availableCommodities, setAvailableCommodities] = useState([]);
  const [commodityCounts, setCommodityCounts] = useState({});
  const [latestArrivalDate, setLatestArrivalDate] = useState('');
  const [highlights, setHighlights] = useState([]);
  const [chartRows, setChartRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const fetchRatesData = useCallback(() => {
    return Promise.all([
      getPrices({
        district: selectedDistrict,
        apmc: selectedApmc,
        commodity: selectedCommodity,
        date: selectedDate || undefined,
        search: searchText.trim() || undefined,
        page: currentPage,
        limit: 15,
      }),
      getPriceHighlights({
        district: selectedDistrict,
        apmc: selectedApmc,
        commodity: selectedCommodity,
      }).catch(() => ({ data: {} })),
    ]);
  }, [selectedDistrict, selectedApmc, selectedCommodity, selectedDate, searchText, currentPage]);

  const applyRatesPayload = useCallback((listRes, hlRes) => {
    const d = listRes.data || {};
    setPrices(Array.isArray(d.prices) ? d.prices : []);
    setTotalRecords(Number(d.total || 0));
    setTotalPages(Number(d.pages || 1));
    if (Array.isArray(d.districts)) setAvailableDistricts(d.districts);
    if (d.districtCounts && typeof d.districtCounts === 'object') setDistrictCounts(d.districtCounts);
    if (Array.isArray(d.markets)) setAvailableMarkets(d.markets);
    if (d.marketCounts && typeof d.marketCounts === 'object') setMarketCounts(d.marketCounts);
    if (Array.isArray(d.commodities)) setAvailableCommodities(d.commodities);
    if (d.commodityCounts && typeof d.commodityCounts === 'object') setCommodityCounts(d.commodityCounts);
    if (d.latestArrivalDate) setLatestArrivalDate(d.latestArrivalDate);

    if (hlRes?.data) {
      if (Array.isArray(hlRes.data.highlights)) setHighlights(hlRes.data.highlights);
      if (Array.isArray(hlRes.data.chartRows)) setChartRows(hlRes.data.chartRows);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchRatesData()
      .then(([listRes, hlRes]) => {
        if (!cancelled) applyRatesPayload(listRes, hlRes);
      })
      .catch(() => {
        if (!cancelled) {
          toast.error(isGu ? 'લાઈવ APMC ભાવ લોડ કરવામાં ભૂલ થઈ' : 'Failed to load live APMC rates');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchRatesData, applyRatesPayload, isGu]);

  const handleRefreshLive = async () => {
    try {
      setSyncing(true);
      const res = await syncLivePrices();
      if (res.data?.synced) {
        toast.success(
          isGu
            ? `✅ data.gov.in માંથી ગુજરાતના ${formatNumber(res.data.count, true)} લાઈવ ભાવ અપડેટ થયા!`
            : `✅ Synced ${res.data.count} live Gujarat APMC records from data.gov.in!`
        );
        const [listRes, hlRes] = await fetchRatesData();
        applyRatesPayload(listRes, hlRes);
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || (isGu ? 'લાઈવ સિંક નિષ્ફળ ગયું' : 'Live API sync failed')
      );
    } finally {
      setSyncing(false);
    }
  };

  const toDisplayRate = useCallback(
    (qtlRate) => {
      const n = Number(qtlRate || 0);
      return unitMode === '20kg' ? Math.round(n / 5) : Math.round(n);
    },
    [unitMode]
  );

  const unitTag = unitMode === '20kg' ? (isGu ? '૨૦ કિગ્રા (મણ)' : '20 kg (Man)') : isGu ? '૧૦૦ કિગ્રા (ક્વિન્ટલ)' : '100 kg (Quintal)';

  // Merge all 33 Gujarat districts + any live district returned from data.gov.in with live record count
  const districtSelectOptions = useMemo(() => {
    const base = GUJARAT_DISTRICTS.map((d) => {
      const count = Number(districtCounts[d.district] || 0);
      const name = isGu ? d.gu : d.district;
      return {
        val: d.district,
        label: count > 0 ? `${name} (${formatNumber(count, isGu)})` : name,
      };
    });
    const seen = new Set(base.map((b) => b.val.toLowerCase()));
    for (const d of availableDistricts) {
      if (d && !seen.has(d.toLowerCase())) {
        seen.add(d.toLowerCase());
        const count = Number(districtCounts[d] || 0);
        const name = getDistrictLabel(d, lang);
        base.push({
          val: d,
          label: count > 0 ? `${name} (${formatNumber(count, isGu)})` : name,
        });
      }
    }
    return base;
  }, [availableDistricts, districtCounts, isGu, lang]);

  // Official DOAMRF APMC list merged with live data.gov.in markets for the selected district
  const apmcSelectOptions = useMemo(() => {
    const scopeDist = selectedDistrict === 'all' ? '' : selectedDistrict;
    const items = [];
    const seenKeys = new Set();

    for (const m of availableMarkets) {
      if (!m) continue;
      const key = normalizeOfficialApmcKey(m, scopeDist);
      seenKeys.add(key);
      const count = Number(marketCounts[m] || 0);
      const baseName = getApmcYardLabel(m, scopeDist, lang);
      items.push({
        val: m,
        baseName,
        label: count > 0 ? `${baseName} (${formatNumber(count, isGu)})` : baseName,
        count,
        isLive: count > 0,
      });
    }

    const catalogDists =
      selectedDistrict !== 'all' ? [selectedDistrict] : GUJARAT_DISTRICTS.map((d) => d.district);

    for (const dist of catalogDists) {
      for (const entry of getOfficialDistrictApmcList(dist, lang)) {
        if (!entry.key || seenKeys.has(entry.key)) continue;
        seenKeys.add(entry.key);
        items.push({
          val: entry.apmc,
          baseName: entry.label,
          label: entry.label,
          count: 0,
          isLive: false,
        });
      }
    }

    return items;
  }, [availableMarkets, marketCounts, selectedDistrict, isGu, lang]);

  const liveApmcs = useMemo(() => apmcSelectOptions.filter((m) => m.isLive), [apmcSelectOptions]);
  const otherOfficialApmcs = useMemo(() => apmcSelectOptions.filter((m) => !m.isLive), [apmcSelectOptions]);

  // Merge live AGMARKNET commodities with full 225+ Gujarat crop catalog
  const { liveCommodityItems, catalogCommodityGroups, totalCommodityCount } = useMemo(() => {
    const liveItems = [];
    const seenKeys = new Set();

    for (const c of availableCommodities) {
      if (!c) continue;
      seenKeys.add(normalizeCommodityFilterKey(c));
      const cnt = Number(commodityCounts[c] || 0);
      const baseLbl = getApmcCommodityLabel(c, lang);
      liveItems.push({
        val: c,
        label: cnt > 0 ? `${baseLbl} (${formatNumber(cnt, isGu)})` : baseLbl,
      });
    }

    const groups = [];
    let total = liveItems.length;
    for (const g of CROP_GROUPS) {
      const items = [];
      for (const crop of g.crops) {
        const key = normalizeCommodityFilterKey(crop.nameEn);
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        const queryVal = crop.nameEn.split('(')[0].split('/')[0].trim();
        items.push({
          val: queryVal,
          label: isGu ? crop.nameGu : crop.nameEn,
        });
      }
      if (items.length > 0) {
        groups.push({
          key: g.key,
          groupLabel: isGu ? g.gu : g.en,
          items,
        });
        total += items.length;
      }
    }

    return { liveCommodityItems: liveItems, catalogCommodityGroups: groups, totalCommodityCount: total };
  }, [availableCommodities, commodityCounts, isGu, lang]);

  // Build chart data comparing real APMC modal prices across active yards
  const { chartData, chartStats } = useMemo(() => {
    const src = chartRows.length > 0 ? chartRows : prices.slice(0, 10);
    const points = src.slice(0, 8).map((r) => ({
      name: `${getApmcYardLabel(r.apmc, r.district, lang).replace(/ APMC/i, '')}`,
      price: toDisplayRate(r.modalPrice),
      min: toDisplayRate(r.minPrice || r.modalPrice),
      max: toDisplayRate(r.maxPrice || r.modalPrice),
      commodity: getApmcCommodityLabel(r.commodity, lang),
    }));
    if (points.length === 0) {
      return { chartData: [], chartStats: { high: 0, low: 0, avg: 0 } };
    }
    const maxVal = Math.max(...points.map((p) => p.max || p.price));
    const minVal = Math.min(...points.map((p) => p.min || p.price));
    const avgVal = Math.round(points.reduce((s, p) => s + p.price, 0) / points.length);
    return {
      chartData: points,
      chartStats: { high: maxVal, low: minVal, avg: avgVal },
    };
  }, [chartRows, prices, lang, toDisplayRate]);

  const handleShare = () => {
    const top = prices[0];
    const msgText = top
      ? isGu
        ? `ગુજરાત APMC લાઈવ ભાવ (${formatDigits(latestArrivalDate || 'આજે', true)}): ${getApmcYardLabel(top.apmc, top.district, 'gu')} - ${getApmcCommodityLabel(top.commodity, 'gu')} ${formatPrice(toDisplayRate(top.minPrice), true)} થી ${formatPrice(toDisplayRate(top.maxPrice), true)} / ${unitTag} • જુઓ: ${window.location.href}`
        : `Gujarat Live APMC Rate (${latestArrivalDate || 'Today'}): ${top.apmc} - ${top.commodity} ${formatPrice(toDisplayRate(top.minPrice), false)} - ${formatPrice(toDisplayRate(top.maxPrice), false)} per ${unitTag} • ${window.location.href}`
      : isGu
      ? `ગુજરાત APMC લાઈવ બજાર ભાવ જુઓ કિસાન બજાર પર: ${window.location.href}`
      : `View Live Gujarat APMC Mandi Rates on KisanBazaar: ${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msgText)}`, '_blank', 'noopener,noreferrer');
  };

  const handleExportCsv = () => {
    if (prices.length === 0) {
      toast.error(isGu ? 'એક્સપોર્ટ કરવા માટે કોઈ ડેટા નથી' : 'No price rows to export');
      return;
    }
    const header = isGu
      ? `જિલ્લો,APMC યાર્ડ,પાક,જાત,ગુણવત્તા,તારીખ,ન્યૂનતમ ભાવ (${unitTag}),મહત્તમ ભાવ (${unitTag}),મોડલ સરેરાશ ભાવ (${unitTag})\n`
      : `District,APMC Market,Commodity,Variety,Grade,Arrival Date,Min (${unitTag}),Max (${unitTag}),Modal (${unitTag})\n`;
    const rows = prices
      .map((r) =>
        [
          `"${getDistrictLabel(r.district, lang) || ''}"`,
          `"${getApmcYardLabel(r.apmc, r.district, lang) || ''}"`,
          `"${getApmcCommodityLabel(r.commodity, lang) || ''}"`,
          `"${getApmcVarietyLabel(r.variety, r.commodity, lang) || ''}"`,
          `"${getApmcGradeLabel(r.grade, lang) || ''}"`,
          `"${formatDigits(r.arrivalDateStr || '', isGu)}"`,
          `"${formatDigits(toDisplayRate(r.minPrice || r.modalPrice), isGu)}"`,
          `"${formatDigits(toDisplayRate(r.maxPrice || r.modalPrice), isGu)}"`,
          `"${formatDigits(toDisplayRate(r.modalPrice), isGu)}"`,
        ].join(',')
      )
      .join('\n');

    const blob = new Blob([`\uFEFF${header}${rows}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Gujarat_APMC_Rates_${latestArrivalDate.replace(/\//g, '-') || 'Live'}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(isGu ? 'APMC લાઈવ ભાવ CSV / Excel શીટ ડાઉનલોડ થઈ!' : 'APMC Live Rate Sheet downloaded (CSV/Excel)!');
  };

  const handleResetFilters = () => {
    setSelectedDistrict('all');
    setSelectedApmc('all');
    setSelectedCommodity('all');
    setSelectedDate('');
    setSearchText('');
    setCurrentPage(1);
  };

  return (
    <div className="prices-pdf1-wrapper">
      {/* 1. Header Area */}
      <div className="pp-header-section">
        <div className="pp-header-inner">
          <div>
            <div className="pp-badge">
              ●{' '}
              {isGu
                ? `ભારત સરકાર AGMARKNET / data.gov.in સત્તાવાર લાઈવ ડેટા${latestArrivalDate ? ` (${formatDigits(latestArrivalDate, true)})` : ''}`
                : `Official Govt of India AGMARKNET / data.gov.in Live Feed${latestArrivalDate ? ` (${latestArrivalDate})` : ''}`}
            </div>
            <h1 className="pp-main-heading">
              {selectedDistrict !== 'all'
                ? isGu
                  ? `${getDistrictLabel(selectedDistrict, 'gu')} જિલ્લાના APMC લાઈવ બજાર ભાવ`
                  : `${getDistrictLabel(selectedDistrict, 'en')} District APMC Live Rates`
                : isGu
                ? 'ગુજરાત APMC લાઈવ બજાર ભાવ'
                : 'Gujarat APMC Live Mandi Rates'}
            </h1>
            <p className="pp-sub-heading">
              {selectedDistrict !== 'all'
                ? isGu
                  ? `${getDistrictLabel(selectedDistrict, 'gu')} જિલ્લાના ${formatNumber(availableMarkets.length, true)} APMC યાર્ડ • ${formatNumber(availableCommodities.length, true)} પાકના કુલ ${formatNumber(totalRecords, true)} લાઈવ ભાવ`
                  : `${getDistrictLabel(selectedDistrict, 'en')} District — ${availableMarkets.length} APMC yards • ${totalRecords} live rates across ${availableCommodities.length} commodities`
                : isGu
                ? `ગુજરાતના ૩૩ જિલ્લા અને ${formatNumber(availableMarkets.length, true)} APMC યાર્ડના ${formatNumber(availableCommodities.length, true)}+ પાકના રોજેરોજના સાચા ભાવ`
                : `Daily real-time mandi rates across 33 Gujarat districts, ${availableMarkets.length} APMC yards & ${availableCommodities.length}+ commodities`}
            </p>
          </div>

          <div className="pp-header-actions">
            <button
              type="button"
              className="pp-btn-export"
              disabled={syncing}
              onClick={handleRefreshLive}
            >
              🔄 {syncing ? (isGu ? 'અપડેટ થાય છે...' : 'Syncing...') : isGu ? 'લાઈવ અપડેટ' : 'Refresh Live'}
            </button>
            <button type="button" className="pp-btn-wa" onClick={handleShare}>
              💬 {isGu ? 'WhatsApp શેર' : 'WhatsApp Share'}
            </button>
            <button type="button" className="pp-btn-export" onClick={handleExportCsv}>
              ⬇ {isGu ? 'એક્સેલ / CSV ડાઉનલોડ' : 'Excel / CSV'}
            </button>
          </div>
        </div>
      </div>

      <div className="pp-container">
        {/* 2. Real Live Filter Bar */}
        <div className="pp-filter-card" style={{ flexWrap: 'wrap' }}>
          <div className="pp-filter-col">
            <label className="pp-filter-label">
              {isGu ? 'જિલ્લો પસંદ કરો (૩૩ જિલ્લા):' : 'Select District (33):'}
            </label>
            <select
              className="pp-select"
              value={selectedDistrict}
              onChange={(e) => {
                setSelectedDistrict(e.target.value);
                setSelectedApmc('all');
                setSelectedCommodity('all');
                setCurrentPage(1);
              }}
            >
              <option value="all">{isGu ? 'બધા ગુજરાત જિલ્લા (૩૩)' : 'All Gujarat Districts (33)'}</option>
              {districtSelectOptions.map((d) => (
                <option key={d.val} value={d.val}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="pp-filter-col">
            <label className="pp-filter-label">{isGu ? 'APMC માર્કેટ યાર્ડ:' : 'Select APMC Yard:'}</label>
            <select
              className="pp-select"
              value={selectedApmc}
              onChange={(e) => {
                setSelectedApmc(e.target.value);
                setSelectedCommodity('all');
                setCurrentPage(1);
              }}
            >
              <option value="all">
                {isGu
                  ? `બધા APMC યાર્ડ (${formatNumber(apmcSelectOptions.length, true)})`
                  : `All APMC Yards (${apmcSelectOptions.length})`}
              </option>
              {liveApmcs.length > 0 && (
                <optgroup
                  label={
                    isGu
                      ? `✅ આજના લાઈવ ભાવ ઉપલબ્ધ (${formatNumber(liveApmcs.length, true)})`
                      : `✅ Live Rates Today (${liveApmcs.length})`
                  }
                >
                  {liveApmcs.map((m) => (
                    <option key={m.val} value={m.val}>
                      {m.label}
                    </option>
                  ))}
                </optgroup>
              )}
              {otherOfficialApmcs.length > 0 && (
                <optgroup
                  label={
                    isGu
                      ? `🏛️ ગુજરાતના અન્ય અધિકૃત યાર્ડ (${formatNumber(otherOfficialApmcs.length, true)})`
                      : `🏛️ Other Official DOAMRF APMCs (${otherOfficialApmcs.length})`
                  }
                >
                  {otherOfficialApmcs.map((m) => (
                    <option key={m.val} value={m.val}>
                      {m.label}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div className="pp-filter-col">
            <label className="pp-filter-label">{isGu ? 'પાક પસંદ કરો:' : 'Select Commodity:'}</label>
            <select
              className="pp-select"
              value={selectedCommodity}
              onChange={(e) => {
                setSelectedCommodity(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="all">
                {isGu
                  ? `બધા પાક (${formatNumber(totalCommodityCount, true)})`
                  : `All Commodities (${totalCommodityCount})`}
              </option>
              {liveCommodityItems.length > 0 && (
                <optgroup
                  label={
                    isGu
                      ? `✅ આજના લાઈવ APMC ભાવ (${formatNumber(liveCommodityItems.length, true)})`
                      : `✅ Live APMC Rates Today (${liveCommodityItems.length})`
                  }
                >
                  {liveCommodityItems.map((c) => (
                    <option key={c.val} value={c.val}>
                      {c.label}
                    </option>
                  ))}
                </optgroup>
              )}
              {catalogCommodityGroups.map((grp) => (
                <optgroup key={grp.key} label={grp.groupLabel}>
                  {grp.items.map((c) => (
                    <option key={`${grp.key}-${c.val}`} value={c.val}>
                      {c.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="pp-filter-col">
            <label className="pp-filter-label">{isGu ? 'શોધ (યાર્ડ / પાક):' : 'Search Yard / Crop:'}</label>
            <input
              type="text"
              className="pp-date-input"
              placeholder={isGu ? 'દા.ત. રાજકોટ, ઊંઝા, કપાસ...' : 'e.g. Jasdan, Unjha, Cotton...'}
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <div className="pp-filter-col">
            <label className="pp-filter-label">{isGu ? 'તારીખ (વૈકલ્પિક):' : 'Date (Optional):'}</label>
            <input
              type="date"
              className="pp-date-input"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <button type="button" className="pp-filter-submit-btn" onClick={handleResetFilters}>
            ↺ {isGu ? 'ફિલ્ટર સાફ' : 'Reset'}
          </button>
        </div>

        {/* Complete APMC Yards strip for the selected district */}
        {selectedDistrict !== 'all' && apmcSelectOptions.length > 0 && (
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              padding: '12px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>
                🏛️{' '}
                {isGu
                  ? `${getDistrictLabel(selectedDistrict, 'gu')} જિલ્લાના બધા APMC યાર્ડ (${formatNumber(apmcSelectOptions.length, true)}) — લાઈવ સક્રિય: ${formatNumber(availableMarkets.length, true)}`
                  : `All APMC Yards in ${getDistrictLabel(selectedDistrict, 'en')} (${apmcSelectOptions.length} total • ${availableMarkets.length} live today)`}
              </span>
              {selectedApmc !== 'all' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedApmc('all');
                    setCurrentPage(1);
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#15803d',
                    fontWeight: 700,
                    fontSize: 12.5,
                    cursor: 'pointer',
                  }}
                >
                  {isGu ? 'બધા યાર્ડ બતાવો' : 'Show All Yards'}
                </button>
              )}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {apmcSelectOptions.map((m) => {
                const isActive = selectedApmc === m.val;
                return (
                  <button
                    key={m.val}
                    type="button"
                    onClick={() => {
                      setSelectedApmc(isActive ? 'all' : m.val);
                      setSelectedCommodity('all');
                      setCurrentPage(1);
                    }}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 999,
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: isActive
                        ? '1px solid #15803d'
                        : m.isLive
                        ? '1px solid #bbf7d0'
                        : '1px solid #e2e8f0',
                      background: isActive ? '#15803d' : m.isLive ? '#f0fdf4' : '#f8fafc',
                      color: isActive ? '#ffffff' : m.isLive ? '#166534' : '#64748b',
                    }}
                  >
                    {m.baseName}
                    {m.isLive ? ` (${formatNumber(m.count, isGu)})` : ''}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Daily Mandi Rate Sheet Table */}
        <div className="pp-table-card">
          <div className="pp-table-header-row" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 className="pp-table-title">
                {isGu ? 'દૈનિક મંડી ભાવ પત્રક (AGMARKNET લાઈવ)' : 'APMC Daily Rate Sheet (AGMARKNET Live)'}
              </h2>
              <span className="pp-table-sub">
                {isGu
                  ? `બધા ભાવ ${unitTag} દીઠ દર્શાવેલ છે • સરકારી ડેટાબેઝ મુજબ (${formatNumber(totalRecords, true)} પરિણામો)`
                  : `All rates displayed per ${unitTag} • Live Govt Bulletin (${totalRecords} records)`}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setUnitMode('20kg')}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  fontWeight: 700,
                  fontSize: 12.5,
                  cursor: 'pointer',
                  background: unitMode === '20kg' ? '#15803d' : '#f8fafc',
                  color: unitMode === '20kg' ? '#fff' : '#334155',
                }}
              >
                {isGu ? '₹ / ૨૦ કિગ્રા (મણ)' : '₹ / 20kg (Man)'}
              </button>
              <button
                type="button"
                onClick={() => setUnitMode('quintal')}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  fontWeight: 700,
                  fontSize: 12.5,
                  cursor: 'pointer',
                  background: unitMode === 'quintal' ? '#15803d' : '#f8fafc',
                  color: unitMode === 'quintal' ? '#fff' : '#334155',
                }}
              >
                {isGu ? '₹ / ક્વિન્ટલ (૧૦૦ કિગ્રા)' : '₹ / Quintal (100kg)'}
              </button>
              <span className="pp-verified-tag">
                {isGu ? '✓ data.gov.in લાઈવ' : '✓ data.gov.in Verified'}
              </span>
            </div>
          </div>

          <div className="pp-table-wrap">
            <table className="pp-rates-table">
              <thead>
                <tr>
                  <th>{isGu ? 'માર્કેટ યાર્ડ & જિલ્લો' : 'APMC Yard & District'}</th>
                  <th>{isGu ? 'પાક અને જાત' : 'Crop & Variety'}</th>
                  <th>{isGu ? 'તારીખ' : 'Arrival Date'}</th>
                  <th>{isGu ? 'ન્યૂનતમ ભાવ' : 'Min Rate'}</th>
                  <th>{isGu ? 'મહત્તમ ભાવ' : 'Max Rate'}</th>
                  <th>{isGu ? 'સરેરાશ મોડલ ભાવ' : 'Modal Avg'}</th>
                  <th>{isGu ? 'ટ્રેન્ડ' : 'Trend'}</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: '#64748b', fontWeight: 600 }}>
                      {isGu ? 'ગુજરાત APMC ના લાઈવ ભાવ લોડ થઈ રહ્યા છે...' : 'Loading live Gujarat APMC prices...'}
                    </td>
                  </tr>
                ) : prices.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: '#64748b' }}>
                      <div style={{ marginBottom: 12, fontWeight: 600 }}>
                        {selectedCommodity !== 'all'
                          ? isGu
                            ? `"${getApmcCommodityLabel(selectedCommodity, 'gu')}" પાક માટે આજની (${formatDigits(latestArrivalDate || 'આજે', true)}) સરકારી data.gov.in યાદીમાં કોઈ લાઈવ હરાજી નોંધાયેલ નથી — ખેડૂત લિસ્ટિંગ બજારમાં આ પાક જોઈ શકો છો.`
                            : `No live APMC arrivals reported for "${getApmcCommodityLabel(selectedCommodity, 'en')}" on ${latestArrivalDate || 'today'}'s data.gov.in bulletin.`
                          : selectedApmc !== 'all'
                          ? isGu
                            ? `${getApmcYardLabel(selectedApmc, selectedDistrict === 'all' ? '' : selectedDistrict, 'gu')} માટે આજની (${formatDigits(latestArrivalDate || 'આજે', true)}) સરકારી data.gov.in યાદીમાં હજુ હરાજીના ભાવ અપલોડ થયા નથી.`
                            : `No live auction arrivals uploaded yet for ${getApmcYardLabel(selectedApmc, selectedDistrict === 'all' ? '' : selectedDistrict, 'en')} on ${latestArrivalDate || 'today'}'s data.gov.in feed.`
                          : selectedDistrict !== 'all'
                          ? isGu
                            ? `${getDistrictLabel(selectedDistrict, 'gu')} જિલ્લામાં આજની સરકારી AGMARKNET યાદીમાં કોઈ હરાજી નોંધાયેલ નથી (${formatDigits(latestArrivalDate || 'આજે', true)}).`
                            : `No auction arrivals reported on today's official AGMARKNET feed for ${getDistrictLabel(selectedDistrict, 'en')} (${latestArrivalDate || 'Today'}).`
                          : isGu
                          ? 'આ ફિલ્ટર માટે કોઈ મંડી ભાવ મળ્યા નથી — "ફિલ્ટર સાફ" અથવા "લાઈવ અપડેટ" દબાવો.'
                          : 'No APMC rate records match these filters — try Reset or Refresh Live.'}
                      </div>
                      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                        {selectedApmc !== 'all' && selectedDistrict !== 'all' && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedApmc('all');
                              setCurrentPage(1);
                            }}
                            style={{
                              padding: '8px 16px',
                              borderRadius: 8,
                              border: '1px solid #15803d',
                              background: '#f0fdf4',
                              color: '#166534',
                              fontWeight: 700,
                              fontSize: 13,
                              cursor: 'pointer',
                            }}
                          >
                            {isGu
                              ? `${getDistrictLabel(selectedDistrict, 'gu')} ના બધા સક્રિય યાર્ડ જુઓ`
                              : `View All Live Yards in ${getDistrictLabel(selectedDistrict, 'en')}`}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          style={{
                            padding: '8px 16px',
                            borderRadius: 8,
                            border: 'none',
                            background: '#15803d',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: 13,
                            cursor: 'pointer',
                          }}
                        >
                          ↺ {isGu ? 'બધા ગુજરાત જિલ્લા જુઓ' : 'Show All Gujarat Districts'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  prices.map((r) => {
                    const isUp = r.trend === 'up';
                    const isDown = r.trend === 'down';
                    const pct = r.trendPercent
                      ? `${r.trendPercent > 0 ? '+' : ''}${formatDigits(r.trendPercent, isGu)}%`
                      : isGu
                      ? 'સ્થિર'
                      : 'Live';
                    const varietyLabel = getApmcVarietyLabel(r.variety, r.commodity, lang);
                    const gradeLabel = getApmcGradeLabel(r.grade, lang);

                    return (
                      <tr key={r._id}>
                        <td className="cell-apmc">
                          <div>🏢 {getApmcYardLabel(r.apmc, r.district, lang)}</div>
                          <small style={{ color: '#64748b', fontSize: 11.5 }}>
                            {getDistrictLabel(r.district, lang)}
                          </small>
                        </td>
                        <td className="cell-crop">
                          <div className="crop-title-bold">{getApmcCommodityLabel(r.commodity, lang)}</div>
                          <span className="grade-tag badge-a">
                            {varietyLabel ? `${varietyLabel} • ` : ''}
                            {gradeLabel}
                          </span>
                        </td>
                        <td className="cell-arrival">
                          {formatDigits(r.arrivalDateStr || new Date(r.date).toLocaleDateString('en-IN'), isGu)}
                        </td>
                        <td className="cell-price">{formatPrice(toDisplayRate(r.minPrice || r.modalPrice), isGu)}</td>
                        <td className="cell-price">{formatPrice(toDisplayRate(r.maxPrice || r.modalPrice), isGu)}</td>
                        <td className="cell-modal">{formatPrice(toDisplayRate(r.modalPrice), isGu)}</td>
                        <td className="cell-trend">
                          <span className={`trend-badge ${isUp ? 'up' : isDown ? 'down' : 'neutral'}`}>
                            {isUp ? '▲ ' : isDown ? '▼ ' : '● '}
                            {pct}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Real Dynamic Pagination */}
          <div className="pp-table-footer">
            <div className="pp-table-summary">
              {isGu
                ? `કુલ ${formatNumber(totalRecords, true)} લાઈવ રેકોર્ડ્સ • પેજ ${formatNumber(currentPage, true)} / ${formatNumber(totalPages, true)}`
                : `Total ${totalRecords} live records • Page ${currentPage} of ${totalPages}`}
            </div>

            {totalPages > 1 && (
              <div className="pp-pagination">
                <button
                  type="button"
                  className="pp-pg-btn"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  {isGu ? 'અગાઉ' : 'Prev'}
                </button>
                {[currentPage - 1, currentPage, currentPage + 1]
                  .filter((p) => p >= 1 && p <= totalPages)
                  .map((p) => (
                    <button
                      type="button"
                      key={p}
                      className={`pp-pg-num ${currentPage === p ? 'active' : ''}`}
                      onClick={() => setCurrentPage(p)}
                    >
                      {formatNumber(p, isGu)}
                    </button>
                  ))}
                <button
                  type="button"
                  className="pp-pg-btn"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  {isGu ? 'આગળ' : 'Next'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 4. Top Live Mandi Highlights */}
        {highlights.length > 0 && (
          <div className="pp-highlights-section">
            <div className="pp-sec-head-row">
              <div className="pp-sec-title">
                📈 {isGu ? 'મુખ્ય ગુજરાત APMC હાઇલાઇટ્સ' : 'Top Gujarat APMC Highlights'}
              </div>
              <div className="pp-sec-meta">
                {latestArrivalDate
                  ? `${isGu ? 'તારીખ:' : 'Bulletin:'} ${formatDigits(latestArrivalDate, isGu)}`
                  : isGu
                  ? 'લાઈવ ડેટા'
                  : 'Live Data'}
              </div>
            </div>

            <div className="pp-highlights-grid">
              {highlights.slice(0, 3).map((item) => (
                <div key={item._id} className="pp-hl-card">
                  <div className="pp-hl-top">
                    <span className="pp-hl-apmc">{getApmcYardLabel(item.apmc, item.district, lang)}</span>
                    <span className={`pp-hl-tag ${item.trend === 'down' ? 'tag-down' : 'tag-up'}`}>
                      {getDistrictLabel(item.district, lang)}
                    </span>
                  </div>
                  <h3 className="pp-hl-title">{getApmcCommodityLabel(item.commodity, lang)}</h3>
                  <div className="pp-hl-data-row">
                    <div>
                      <span className="hl-label">{isGu ? 'ભાવ રેન્જ' : 'Price Range'}</span>
                      <div className="hl-val-price">
                        {formatPrice(toDisplayRate(item.minPrice || item.modalPrice), isGu)} -{' '}
                        {formatPrice(toDisplayRate(item.maxPrice || item.modalPrice), isGu)} /{' '}
                        {unitMode === '20kg' ? (isGu ? 'મણ' : '20kg') : isGu ? 'ક્વિ.' : 'Qtl'}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="hl-label">{isGu ? 'મોડલ સરેરાશ' : 'Modal Avg'}</span>
                      <div className="hl-val-arr">{formatPrice(toDisplayRate(item.modalPrice), isGu)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. Live APMC Yard Modal Price Comparison Chart */}
        {chartData.length > 0 && (
          <div className="pp-chart-card">
            <div className="pp-chart-header">
              <div>
                <h2 className="pp-chart-title">
                  {isGu
                    ? 'APMC યાર્ડ મુજબ લાઈવ ભાવ સરખામણી'
                    : 'Live APMC Yard Modal Price Comparison'}
                </h2>
                <span className="pp-chart-sub">
                  {selectedDistrict !== 'all'
                    ? isGu
                      ? `${getDistrictLabel(selectedDistrict, 'gu')} જિલ્લાના સક્રિય APMC યાર્ડમાં ${selectedCommodity === 'all' ? 'મુખ્ય પાકના' : getApmcCommodityLabel(selectedCommodity, 'gu')} મોડલ ભાવ (${unitTag})`
                      : `Live modal prices across ${getDistrictLabel(selectedDistrict, 'en')} APMC yards (${unitTag})`
                    : isGu
                    ? `ગુજરાતના સક્રિય APMC માર્કેટમાં ${selectedCommodity === 'all' ? 'મુખ્ય પાકના' : getApmcCommodityLabel(selectedCommodity, 'gu')} મોડલ ભાવ (${unitTag})`
                    : `Live modal prices across Gujarat APMC yards (${unitTag})`}
                </span>
              </div>

              <div className="pp-chart-stats">
                <div className="pp-chart-stat-item">
                  <span className="cs-label">{isGu ? 'સૌથી ઊંચો ભાવ' : 'Highest Rate'}</span>
                  <span className="cs-val text-green">{formatPrice(chartStats.high, isGu)}</span>
                </div>
                <div className="pp-chart-stat-item">
                  <span className="cs-label">{isGu ? 'સૌથી નીચો ભાવ' : 'Lowest Rate'}</span>
                  <span className="cs-val text-red">{formatPrice(chartStats.low, isGu)}</span>
                </div>
                <div className="pp-chart-stat-item">
                  <span className="cs-label">{isGu ? 'સરેરાશ મોડલ ભાવ' : 'Modal Average'}</span>
                  <span className="cs-val text-blue">{formatPrice(chartStats.avg, isGu)}</span>
                </div>
              </div>
            </div>

            <div className="pp-chart-body">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 11, fontWeight: 600 }} />
                  <YAxis
                    stroke="#64748b"
                    tick={{ fontSize: 12 }}
                    tickFormatter={(val) => formatPrice(val, isGu)}
                  />
                  <Tooltip
                    labelFormatter={(lbl, payload) =>
                      payload?.[0]?.payload?.commodity
                        ? `${lbl} • ${payload[0].payload.commodity}`
                        : lbl
                    }
                    formatter={(val) => [
                      `${formatPrice(val, isGu)} / ${unitMode === '20kg' ? (isGu ? 'મણ' : '20kg') : isGu ? 'ક્વિ.' : 'Qtl'}`,
                      isGu ? 'મોડલ ભાવ' : 'Modal Price',
                    ]}
                    contentStyle={{ background: '#1e293b', color: '#fff', borderRadius: '8px', border: 'none' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke="#15803d"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#15803d', stroke: '#ffffff', strokeWidth: 2 }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* 6. Bottom Sell Crop Callout */}
        <div className="pp-callout-card">
          <div className="pp-callout-inner">
            <div>
              <span className="callout-tag">
                {isGu ? 'ખેડૂતો માટે ખાસ' : 'Special for Farmers'}
              </span>
              <h3 className="callout-title">
                {isGu
                  ? 'તમારો પાક સારા ભાવે વેચવા માટે ખેડૂત લિસ્ટિંગ મૂકો'
                  : 'List Your Crop to Get Best Market Rates'}
              </h3>
              <p className="callout-desc">
                {isGu
                  ? 'દલાલ કે વચેટિયા વગર ગુજરાતભરના ચકાસાયેલ વેપારીઓ પાસેથી સીધા તમારા ખેતર કે ગોડાઉનથી ઉત્તમ બોલીઓ મેળવો.'
                  : 'Get direct bids from verified traders across Gujarat without brokers or commission directly from your farm.'}
              </p>
            </div>

            <div className="callout-actions">
              <Link to="/farmer/add-crop" className="callout-btn-orange">
                🌾 {isGu ? 'પાક લિસ્ટ કરો' : 'List Crop (Sell)'}
              </Link>
              <a href="tel:1800543388" className="callout-btn-outline">
                📞 {isGu ? 'ટોલ-ફ્રી હેલ્પલાઇન' : 'Toll-Free Helpline'}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricesPage;
