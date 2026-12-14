import { useState, useMemo, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { getCrops, getSavedCrops, toggleSavedCrop, createOffer } from '../../services/api';
import { GUJARAT_DISTRICTS, getDistrictLabel, getTalukaLabel, getApmcYardLabel } from '../../data/gujaratLocations';
import {
  translateCropName,
  translateGrade,
  WEIGHT_UNITS,
  getWeightUnitLabel,
  convertToQuintals,
  convertToMaunds,
  formatEquivalentWeights,
  resolveMediaUrl,
  getCropCategoryFallbackImg,
  getCropDisplayTitle,
  getPersonDisplayName,
} from '../../utils/cropConstants';
import { formatNumber, formatPrice, formatDigits, cleanNumericInput } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import './BrowseMarketPage.css';

const PAGE_SIZE = 10;

const BrowseMarketPage = () => {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const isGu = lang === 'gu';

  const [crops, setCrops] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMinVolume, setSelectedMinVolume] = useState('');
  const [minVolumeUnit, setMinVolumeUnit] = useState('quintal');
  const [certifications, setCertifications] = useState({
    land712: false,
    moistureLab: false,
    npopOrganic: false,
  });
  const [selectedDistricts, setSelectedDistricts] = useState([]);
  const [districtQuery, setDistrictQuery] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [currentPage, setCurrentPage] = useState(1);

  // Quick Offer Modal
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [quickOfferPrice, setQuickOfferPrice] = useState(1700);
  const [quickVolume, setQuickVolume] = useState(50);
  const [quickUnit, setQuickUnit] = useState('quintal');
  const [submittingOffer, setSubmittingOffer] = useState(false);

  const loadMarketData = useCallback(async (showSpinner = false) => {
    try {
      if (showSpinner) setLoading(true);
      const [cropsRes, savedRes] = await Promise.all([
        getCrops({ limit: 100 }),
        getSavedCrops().catch(() => ({ data: { savedCrops: [] } })),
      ]);
      const list = Array.isArray(cropsRes.data?.crops) ? cropsRes.data.crops : [];
      setCrops(list);
      const sList = Array.isArray(savedRes.data?.savedCrops) ? savedRes.data.savedCrops : [];
      setSavedIds(new Set(sList.map((s) => String(s.crop?._id || s.crop))));
    } catch {
      toast.error(isGu ? 'માર્કેટ પાક લોડ કરવામાં ભૂલ થઈ' : 'Failed to load marketplace crops');
    } finally {
      setLoading(false);
    }
  }, [isGu]);

  useEffect(() => {
    Promise.resolve().then(() => loadMarketData(false));
  }, [loadMarketData]);

  const handleToggleBookmark = async (crop) => {
    try {
      const res = await toggleSavedCrop(crop._id);
      const isNowSaved = Boolean(res.data?.saved);
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (isNowSaved) next.add(String(crop._id));
        else next.delete(String(crop._id));
        return next;
      });
      toast.success(
        isNowSaved
          ? isGu
            ? '⭐ પાક વોચલિસ્ટમાં સેવ થયો!'
            : '⭐ Crop saved to Watchlist!'
          : isGu
          ? 'વોચલિસ્ટમાંથી દૂર કર્યો'
          : 'Removed from Watchlist'
      );
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'સેવ કરવામાં ભૂલ થઈ' : 'Failed to update bookmark'));
    }
  };

  const handleResetFilters = () => {
    setSelectedMinVolume('');
    setMinVolumeUnit('quintal');
    setCertifications({ land712: false, moistureLab: false, npopOrganic: false });
    setSelectedDistricts([]);
    setDistrictQuery('');
    setSearchQuery('');
    setSortBy('latest');
    setCurrentPage(1);
    toast.success(isGu ? 'ફિલ્ટર્સ રીસેટ કર્યા, બધા પાક ઉપલબ્ધ' : 'Filters reset, all crops displayed');
  };

  // Real Filtering & Sorting
  const filteredCrops = useMemo(() => {
    let result = [...crops];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (c) =>
          c.title?.toLowerCase().includes(q) ||
          c.titleGu?.toLowerCase().includes(q) ||
          c.category?.toLowerCase().includes(q) ||
          c.variety?.toLowerCase().includes(q) ||
          c.lotId?.toLowerCase().includes(q) ||
          c.farmer?.name?.toLowerCase().includes(q) ||
          c.farmer?.nameEn?.toLowerCase().includes(q) ||
          c.district?.toLowerCase().includes(q) ||
          c.taluka?.toLowerCase().includes(q) ||
          c.village?.toLowerCase().includes(q) ||
          c.villageGu?.includes(q)
      );
    }

    if (selectedMinVolume) {
      const minQtl = convertToQuintals(Number(selectedMinVolume), minVolumeUnit);
      result = result.filter(
        (c) => convertToQuintals(c.remainingQuantity ?? c.quantity ?? 0, c.quantityUnit || 'quintal') >= minQtl
      );
    }

    if (certifications.land712) {
      result = result.filter((c) => c.farmer?.verified712 || c.farmer?.isVerified);
    }
    if (certifications.npopOrganic) {
      result = result.filter((c) => Boolean(c.isOrganic));
    }
    if (certifications.moistureLab) {
      result = result.filter((c) => {
        const m = Number(String(c.moisturePercent || c.moisture || '').replace(/[^\d.]/g, ''));
        return Number.isFinite(m) && m > 0 && m <= 10;
      });
    }

    if (selectedDistricts.length > 0) {
      result = result.filter((c) =>
        selectedDistricts.some((ad) => {
          const dObj = GUJARAT_DISTRICTS.find((item) => item.district === ad);
          const gu = dObj?.gu || ad;
          const distStr = `${c.district || ''} ${c.farmer?.district || ''}`;
          return distStr.toLowerCase().includes(ad.toLowerCase()) || distStr.includes(gu);
        })
      );
    }

    if (sortBy === 'qty_desc') {
      result.sort(
        (a, b) =>
          convertToQuintals(b.remainingQuantity ?? b.quantity ?? 0, b.quantityUnit || 'quintal') -
          convertToQuintals(a.remainingQuantity ?? a.quantity ?? 0, a.quantityUnit || 'quintal')
      );
    } else if (sortBy === 'price_asc') {
      result.sort((a, b) => (a.pricePer20kg || 0) - (b.pricePer20kg || 0));
    } else if (sortBy === 'price_desc') {
      result.sort((a, b) => (b.pricePer20kg || 0) - (a.pricePer20kg || 0));
    } else {
      result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }

    return result;
  }, [crops, searchQuery, selectedMinVolume, minVolumeUnit, certifications, selectedDistricts, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredCrops.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCrops = filteredCrops.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const totalAvailableQtl = useMemo(
    () =>
      filteredCrops.reduce(
        (sum, c) =>
          sum + convertToQuintals(c.remainingQuantity ?? c.quantity ?? 0, c.quantityUnit || 'quintal'),
        0
      ),
    [filteredCrops]
  );

  const handleOpenQuickOffer = (crop) => {
    const rawQty = Number(crop.remainingQuantity ?? crop.quantity ?? 10);
    const cropUnit = crop.quantityUnit || 'quintal';
    const ask20 = crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5) || 1000;
    setSelectedCrop(crop);
    setQuickOfferPrice(ask20);
    setQuickVolume(rawQty);
    setQuickUnit(cropUnit);
    setShowOfferModal(true);
  };

  const handleSubmitQuickOffer = async (e) => {
    e.preventDefault();
    if (!selectedCrop) return;
    if (Number(quickOfferPrice) <= 0 || Number(quickVolume) <= 0) {
      toast.error(isGu ? 'કૃપા કરીને માન્ય ભાવ અને જથ્થો દાખલ કરો' : 'Please enter valid price and quantity');
      return;
    }
    try {
      setSubmittingOffer(true);
      const unitLblGu = getWeightUnitLabel(quickUnit, 'gu');
      const unitLblEn = getWeightUnitLabel(quickUnit, 'en');
      const res = await createOffer({
        cropId: selectedCrop._id,
        cropName: selectedCrop.title || translateCropName(selectedCrop.category, 'en'),
        cropNameGu: selectedCrop.titleGu || translateCropName(selectedCrop.category, 'gu'),
        quantity: Number(quickVolume),
        quantityUnit: quickUnit,
        bidPer20kg: Number(quickOfferPrice),
        message: isGu
          ? `${selectedCrop.titleGu || selectedCrop.title} માટે ${formatNumber(quickVolume, true)} ${unitLblGu} નો ભાવ પ્રસ્તાવ ₹${formatNumber(quickOfferPrice, true)}/મણ મોકલેલ છે.`
          : `Placed offer of ₹${quickOfferPrice}/20kg for ${quickVolume} ${unitLblEn}.`,
      });
      setShowOfferModal(false);
      toast.success(
        isGu
          ? `✅ ઑફર ${formatPrice(quickOfferPrice, true)}/મણ સફળતાપૂર્વક મોકલાઈ!`
          : `✅ Offer of ${formatPrice(quickOfferPrice, false)}/20kg submitted!`
      );
      const convId = res.data?.conversation?._id || res.data?.offer?.conversation;
      navigate(convId ? `/buyer/messages?conv=${convId}` : '/buyer/messages');
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'ઓફર મોકલવામાં ભૂલ થઈ' : 'Failed to submit offer'));
    } finally {
      setSubmittingOffer(false);
    }
  };

  return (
    <div className="bmp-page">
      {/* 1. Header Banner */}
      <div className="bmp-header">
        <div className="bmp-sub-bread">
          {isGu
            ? 'B2B બલ્ક ટ્રેડિંગ પોર્ટલ / મિલર્સ અને પ્રોસેસર્સ માટે સીધી ખરીદી'
            : 'B2B Bulk Crop Procurement Engine / Direct Farmer-to-Trader Marketplace'}
        </div>
        <div className="bmp-title-bar">
          <div className="bmp-title-left">
            <h1 className="bmp-title">{isGu ? 'મોટા જથ્થામાં પાક બજાર' : 'Bulk Crop Marketplace'}</h1>
            <span className="bmp-tag-verified">{isGu ? 'લાઇવ ખેડૂત લોટ્સ' : 'Live Farmer Lots'}</span>
          </div>
          <div className="bmp-top-stats">
            <span className="bmp-stat-pill">
              {isGu ? '📦 કુલ ઉપલબ્ધ જથ્થો:' : '📦 Total Available:'}{' '}
              <strong>
                {formatNumber(Math.round(totalAvailableQtl), isGu)} {isGu ? 'ક્વિન્ટલ' : 'Quintals'}
              </strong>
            </span>
            <span className="bmp-stat-pill text-green">
              {isGu ? '✓ સક્રિય લોટ્સ:' : '✓ Active Lots:'}{' '}
              <strong>{formatNumber(filteredCrops.length, isGu)}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* 2. Top Summary & Sort Strip */}
      <div className="bmp-action-strip">
        <div className="bmp-count-wrap">
          <span className="bmp-count-dot"></span>
          <strong className="bmp-count-num">{formatNumber(filteredCrops.length, isGu)}</strong>
          <span className="bmp-count-text">
            {isGu ? 'બલ્ક લિસ્ટિંગ્સ ઉપલબ્ધ' : 'Bulk Listings Active'}
          </span>
        </div>

        {/* Search Input Box */}
        <div className="bmp-search-box">
          <span className="bmp-sb-icon">🔍</span>
          <input
            type="text"
            placeholder={isGu ? 'પાક, ખેડૂત અથવા જિલ્લો શોધો...' : 'Search crop, farmer or district...'}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="bmp-sb-input"
          />
          {searchQuery && (
            <button
              type="button"
              className="bmp-sb-clear"
              onClick={() => setSearchQuery('')}
            >
              ✕
            </button>
          )}
        </div>

        <button
          type="button"
          className="bmp-mobile-filter-toggle"
          onClick={() => setShowMobileFilters((prev) => !prev)}
        >
          🎛️ {isGu ? (showMobileFilters ? 'ફિલ્ટર છુપાવો' : 'ફિલ્ટર્સ') : showMobileFilters ? 'Hide Filters' : 'Filters'}
        </button>

        {/* Sort Dropdown */}
        <div className="bmp-sort-wrap">
          <label htmlFor="bmpSort">{isGu ? 'ક્રમ ગોઠવો:' : 'Sort By:'}</label>
          <select
            id="bmpSort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bmp-sort-select"
          >
            <option value="latest">{isGu ? 'તાજા લિસ્ટિંગ્સ' : 'Latest Added'}</option>
            <option value="qty_desc">{isGu ? 'જથ્થો: વધુથી ઓછો' : 'Highest Quantity First'}</option>
            <option value="price_asc">{isGu ? 'ભાવ: ઓછાથી વધુ' : 'Price: Low to High'}</option>
            <option value="price_desc">{isGu ? 'ભાવ: વધુથી ઓછો' : 'Price: High to Low'}</option>
          </select>
        </div>
      </div>

      {/* 3. Main Split Layout */}
      <div className="bmp-layout">
        {/* ================= LEFT SIDEBAR: FILTERS ================= */}
        <aside className={`bmp-sidebar ${showMobileFilters ? 'open' : ''}`}>
          <div className="bmp-sb-header">
            <h3>{isGu ? 'બલ્ક ફિલ્ટર્સ' : 'Bulk Filters'}</h3>
            <button type="button" className="bmp-btn-reset" onClick={handleResetFilters}>
              {isGu ? 'રીસેટ કરો' : 'Reset'}
            </button>
          </div>

          {/* Section 1: Bulk Quantity */}
          <div className="bmp-filter-sec">
            <h4 className="bmp-fs-title">
              {isGu ? 'ન્યૂનતમ જથ્થો' : 'Min Quantity (All Units)'}
            </h4>
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              <input
                type="text"
                inputMode="decimal"
                placeholder={isGu ? 'દા.ત. ૫૦' : 'e.g. 50'}
                value={formatDigits(selectedMinVolume, isGu)}
                onChange={(e) => {
                  setSelectedMinVolume(cleanNumericInput(e.target.value, true));
                  setCurrentPage(1);
                }}
                className="bmp-dist-search"
                style={{ marginBottom: 0, flex: 1 }}
              />
              <select
                value={minVolumeUnit}
                onChange={(e) => {
                  setMinVolumeUnit(e.target.value);
                  setCurrentPage(1);
                }}
                className="bmp-dist-search"
                style={{ marginBottom: 0, flex: 1 }}
              >
                {WEIGHT_UNITS.map((u) => (
                  <option key={u.value} value={u.value}>
                    {isGu ? u.shortGu : u.shortEn}
                  </option>
                ))}
              </select>
            </div>
            <div className="bmp-radio-group">
              {[
                { val: '', gu: 'બધા જથ્થા (તમામ પાક)', en: 'All Volumes (All Crops)' },
                { val: '20', gu: '૨૦+', en: '20+' },
                { val: '100', gu: '૧૦૦+', en: '100+' },
                { val: '250', gu: '૨૫૦+', en: '250+' },
                { val: '500', gu: '૫૦૦+', en: '500+' },
              ].map((opt) => (
                <label
                  key={opt.val || 'all'}
                  className={`bmp-radio-item ${selectedMinVolume === opt.val ? 'selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="volume"
                    value={opt.val}
                    checked={selectedMinVolume === opt.val}
                    onChange={() => {
                      setSelectedMinVolume(opt.val);
                      setCurrentPage(1);
                    }}
                  />
                  <span className="bmp-opt-dot"></span>
                  <span className="bmp-opt-text">
                    {opt.val
                      ? `${isGu ? opt.gu : opt.en} ${getWeightUnitLabel(minVolumeUnit, lang)}`
                      : isGu
                      ? opt.gu
                      : opt.en}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Section 2: Certification & Quality */}
          <div className="bmp-filter-sec">
            <h4 className="bmp-fs-title">{isGu ? 'ચકાસણી અને ગુણવત્તા' : 'Verification & Quality'}</h4>
            <div className="bmp-checkbox-group">
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={certifications.land712}
                  onChange={(e) => {
                    setCertifications({ ...certifications, land712: e.target.checked });
                    setCurrentPage(1);
                  }}
                />
                <span>{isGu ? '✓ ૭/૧૨ વેરિફાઇડ ખેડૂત' : '✓ 7/12 Land Record Verified'}</span>
              </label>
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={certifications.moistureLab}
                  onChange={(e) => {
                    setCertifications({ ...certifications, moistureLab: e.target.checked });
                    setCurrentPage(1);
                  }}
                />
                <span>{isGu ? '✓ ઓછો ભેજ (< ૧૦%)' : '✓ Low Moisture (< 10%)'}</span>
              </label>
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={certifications.npopOrganic}
                  onChange={(e) => {
                    setCertifications({ ...certifications, npopOrganic: e.target.checked });
                    setCurrentPage(1);
                  }}
                />
                <span>{isGu ? '🌿 ઓર્ગેનિક પાક' : '🌿 Organic Certified'}</span>
              </label>
            </div>
          </div>

          {/* Section 3: District Filter (All 33 Gujarat Districts) */}
          <div className="bmp-filter-sec">
            <h4 className="bmp-fs-title">{isGu ? 'જિલ્લા ફિલ્ટર (૩૩ જિલ્લા)' : 'Select District (33)'}</h4>
            <input
              type="text"
              value={districtQuery}
              onChange={(e) => setDistrictQuery(e.target.value)}
              placeholder={isGu ? 'જિલ્લો શોધો...' : 'Search district...'}
              className="bmp-dist-search"
            />
            <div className="bmp-dist-grid">
              {GUJARAT_DISTRICTS.filter((d) => {
                if (!districtQuery.trim()) return true;
                const q = districtQuery.toLowerCase();
                return d.district.toLowerCase().includes(q) || d.gu.includes(q);
              }).map((d) => (
                <label key={d.district} className="bmp-chk-item">
                  <input
                    type="checkbox"
                    checked={selectedDistricts.includes(d.district)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedDistricts((prev) => [...prev, d.district]);
                      } else {
                        setSelectedDistricts((prev) => prev.filter((item) => item !== d.district));
                      }
                      setCurrentPage(1);
                    }}
                  />
                  <span>{isGu ? d.gu : d.district}</span>
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* ================= RIGHT MAIN: LISTING CARDS ================= */}
        <main className="bmp-listings-main">
          {loading ? (
            <div className="bmp-empty-box">
              <span className="bmp-empty-icon">🌾</span>
              <h3>{isGu ? 'બજાર લોટ્સ લોડ થઈ રહ્યા છે...' : 'Loading live farmer crop lots...'}</h3>
            </div>
          ) : paginatedCrops.length === 0 ? (
            <div className="bmp-empty-box">
              <span className="bmp-empty-icon">🌾</span>
              <h3>{isGu ? 'કોઈ પાક લિસ્ટિંગ મળ્યો નથી' : 'No crop listings found'}</h3>
              <p>
                {isGu
                  ? 'તમારા ફિલ્ટર્સ બદલીને અથવા રીસેટ કરીને ફરીથી પ્રયત્ન કરો.'
                  : 'Try adjusting or resetting your filter criteria.'}
              </p>
              <button type="button" className="bmp-btn-reset-empty" onClick={handleResetFilters}>
                {isGu ? 'ફિલ્ટર્સ રીસેટ કરો' : 'Reset Filters'}
              </button>
            </div>
          ) : (
            <div className="bmp-cards-list">
              {paginatedCrops.map((crop) => {
                const isSaved = savedIds.has(String(crop._id));
                const title = getCropDisplayTitle(crop, lang);
                const farmerName = getPersonDisplayName(crop.farmer, lang, 'Farmer', 'ખેડૂત');
                const villageText = isGu ? crop.villageGu || crop.village : crop.village;
                const talukaText = getTalukaLabel(crop.taluka, crop.district, lang);
                const districtText = getDistrictLabel(crop.district, lang);
                const locLabel = [villageText, talukaText, districtText].filter(Boolean).join(', ');
                const rawQty = crop.remainingQuantity ?? crop.quantity ?? 0;
                const qtlVal = Math.round(convertToQuintals(rawQty, crop.quantityUnit || 'quintal'));
                const manVal = Math.round(convertToMaunds(rawQty, crop.quantityUnit || 'quintal'));
                const ask20 = crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5);
                const askQtl = crop.pricePerQuintal || ask20 * 5;
                const imgSrc = resolveMediaUrl(
                  crop.photos?.[0],
                  getCropCategoryFallbackImg(crop.category)
                );

                return (
                  <div key={crop._id} className="bmp-crop-card">
                    <div className="bmp-cc-img-wrap">
                      <img
                        src={imgSrc}
                        alt={title}
                        className="bmp-cc-img"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = getCropCategoryFallbackImg(crop.category);
                        }}
                      />
                      <span className="bmp-cc-badge">
                        {crop.isOrganic
                          ? isGu
                            ? '🌿 ઓર્ગેનિક'
                            : '🌿 Organic'
                          : translateGrade(crop.grade || 'Grade A', lang)}
                      </span>
                      <div className="bmp-cc-loc-tag">📍 {locLabel}</div>
                    </div>

                    <div className="bmp-cc-content">
                      <div className="bmp-cc-head">
                        <div>
                          <h2 className="bmp-cc-title">
                            <Link to={`/buyer/crop/${crop._id}`} className="bmp-cc-title-link">
                              {title}
                            </Link>
                          </h2>
                          <p className="bmp-cc-farmer-line">
                            {farmerName} •{' '}
                            <span className="text-green">
                              {crop.farmer?.verified712 || crop.farmer?.isVerified
                                ? isGu
                                  ? '✓ ૭/૧૨ પ્રમાણિત ખેડૂત'
                                  : '✓ 7/12 Verified Farmer'
                                : isGu
                                ? 'રજિસ્ટર્ડ ખેડૂત'
                                : 'Registered Farmer'}
                            </span>
                            {crop.surveyNo && (
                              <span>
                                {' '}
                                • {isGu ? 'સર્વે નં:' : 'Survey:'} {formatDigits(crop.surveyNo, isGu)}
                              </span>
                            )}
                          </p>
                        </div>

                        <div className="bmp-cc-price-box">
                          <span className="bmp-cc-price-lbl">{isGu ? 'અપેક્ષિત ભાવ' : 'Expected Rate'}</span>
                          <strong className="bmp-cc-price-val">
                            {formatPrice(ask20, isGu)}{' '}
                            <small>{isGu ? '/ મણ (૨૦ કિગ્રા)' : '/ 20kg'}</small>
                          </strong>
                          <span className="bmp-cc-price-qtl">
                            {formatPrice(askQtl, isGu)} {isGu ? '/ ક્વિન્ટલ' : '/ Quintal'}
                          </span>
                        </div>
                      </div>

                      <div className="bmp-cc-grid">
                        <div className="bmp-grid-cell">
                          <span className="bmp-cell-lbl">{isGu ? 'કુલ જથ્થો' : 'Available Volume'}</span>
                          <strong className="bmp-cell-val text-green">
                            {formatNumber(rawQty, isGu)} {getWeightUnitLabel(crop.quantityUnit || 'quintal', lang)}{' '}
                            {crop.quantityUnit !== 'quintal' && `(${formatNumber(qtlVal, isGu)} ${isGu ? 'ક્વિન્ટલ' : 'Qtl'})`}
                          </strong>
                        </div>
                        <div className="bmp-grid-cell">
                          <span className="bmp-cell-lbl">{isGu ? 'મણ મુજબ' : 'In Maunds'}</span>
                          <strong className="bmp-cell-val">
                            {formatNumber(manVal, isGu)} {isGu ? 'મણ' : 'Man (20kg)'}
                          </strong>
                        </div>
                        <div className="bmp-grid-cell">
                          <span className="bmp-cell-lbl">{isGu ? 'ગ્રેડ / જાત' : 'Grade / Variety'}</span>
                          <strong className="bmp-cell-val">
                            {crop.variety
                              ? formatDigits(crop.variety, isGu)
                              : translateGrade(crop.grade || 'Grade A', lang)}
                          </strong>
                        </div>
                        <div className="bmp-grid-cell">
                          <span className="bmp-cell-lbl">{isGu ? 'ભેજ / લોટ ID' : 'Moisture / Lot ID'}</span>
                          <strong className="bmp-cell-val text-green">
                            {crop.moisturePercent
                              ? `${formatDigits(crop.moisturePercent, isGu)}%`
                              : formatDigits(crop.lotId || crop._id.slice(-6), isGu)}
                          </strong>
                        </div>
                      </div>

                      <div className="bmp-cc-facilities">
                        <span className="bmp-fac-item">
                          📍 {getApmcYardLabel(crop.apmcNearest, crop.district, lang)}
                        </span>
                        {crop.farmLocation?.lat && crop.farmLocation?.lng && (
                          <span className="bmp-fac-item">
                            🛰️ {isGu ? 'ફાર્મ GPS લોકેશન ઉપલબ્ધ' : 'Farm GPS Location Verified'}
                          </span>
                        )}
                      </div>

                      <div className="bmp-cc-actions">
                        <button
                          type="button"
                          className="bmp-btn-make-offer"
                          onClick={() => handleOpenQuickOffer(crop)}
                        >
                          ✉️ {isGu ? 'ઓફર મોકલો' : 'Make Offer'}
                        </button>
                        <Link to={`/buyer/crop/${crop._id}`} className="bmp-btn-view-details">
                          👁️ {isGu ? 'વિગત & લોકેશન જુઓ' : 'View Details & Map'}
                        </Link>
                        <button
                          type="button"
                          className={`bmp-btn-bookmark ${isSaved ? 'saved' : ''}`}
                          onClick={() => handleToggleBookmark(crop)}
                        >
                          {isSaved
                            ? isGu
                              ? '✓ સેવ કરેલ'
                              : '✓ Saved'
                            : isGu
                            ? '🔖 સેવ કરો'
                            : '🔖 Bookmark'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Real Pagination Strip */}
          {filteredCrops.length > 0 && (
            <div className="bmp-pagination">
              <span className="bmp-pg-info">
                {isGu
                  ? `દર્શાવી રહ્યા છીએ: ${formatNumber((safePage - 1) * PAGE_SIZE + 1, true)} થી ${formatNumber(Math.min(safePage * PAGE_SIZE, filteredCrops.length), true)} / કુલ ${formatNumber(filteredCrops.length, true)} લોટ્સ`
                  : `Showing ${(safePage - 1) * PAGE_SIZE + 1} to ${Math.min(safePage * PAGE_SIZE, filteredCrops.length)} of ${filteredCrops.length} lots`}
              </span>
              <div className="bmp-pg-btns">
                <button
                  type="button"
                  className="bmp-pg-btn"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  {isGu ? '< પાછળ' : '< Prev'}
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pg) => (
                  <button
                    key={pg}
                    type="button"
                    className={`bmp-pg-btn ${safePage === pg ? 'active' : ''}`}
                    onClick={() => setCurrentPage(pg)}
                  >
                    {formatNumber(pg, isGu)}
                  </button>
                ))}
                <button
                  type="button"
                  className="bmp-pg-btn"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  {isGu ? 'આગળ >' : 'Next >'}
                </button>
              </div>
            </div>
          )}

          {/* Bottom Custom Procurement Banner */}
          <div className="bmp-mill-banner">
            <div className="bmp-mb-icon">🏭</div>
            <div className="bmp-mb-text">
              <h4>
                {isGu
                  ? 'તમારી જરૂરિયાત મુજબ પાક નથી મળતો? ખરીદ માંગ મૂકો!'
                  : 'Need specific crop volume across districts? Post a Buying Demand!'}
              </h4>
              <p>
                {isGu
                  ? 'તમારો ટાર્ગેટ ભાવ અને જથ્થો જાહેર કરો — ખેડૂતો સીધા તમને ઓફર મોકલશે.'
                  : 'Broadcast your required crop, quantity & target rate directly to verified farmers.'}
              </p>
            </div>
            <Link to="/buyer/post-demand" className="bmp-mb-phone" style={{ textDecoration: 'none' }}>
              📋 {isGu ? '+ ખરીદ માંગ મૂકો' : '+ Post Buying Demand'}
            </Link>
          </div>
        </main>
      </div>

      {/* Quick Offer Modal */}
      {showOfferModal && selectedCrop && (
        <div className="bmp-modal-overlay" onClick={() => setShowOfferModal(false)}>
          <div className="bmp-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="bmp-modal-header">
              <h3>
                ✉️{' '}
                {isGu
                  ? `${getCropDisplayTitle(selectedCrop, 'gu')} માટે ઝડપી ભાવ પ્રસ્તાવ`
                  : `Quick Offer for ${getCropDisplayTitle(selectedCrop, 'en')}`}
              </h3>
              <button
                type="button"
                className="bmp-modal-close"
                onClick={() => setShowOfferModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmitQuickOffer} className="bmp-modal-form">
              <p className="bmp-mf-sub">
                {isGu ? 'ખેડૂત:' : 'Farmer:'}{' '}
                <strong>{getPersonDisplayName(selectedCrop.farmer, lang, 'Farmer', 'ખેડૂત')}</strong>{' '}
                • {isGu ? 'પૂછેલ ભાવ:' : 'Ask Rate:'}{' '}
                <strong className="text-green">
                  {formatPrice(selectedCrop.pricePer20kg || 0, isGu)}/{isGu ? 'મણ' : '20kg'}
                </strong>
              </p>
              <div className="bmp-mf-group">
                <label>
                  {isGu ? 'તમારો ઓફર ભાવ (₹/મણ - ૨૦ કિગ્રા):' : 'Your Offer Price (₹/20kg):'}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={formatDigits(quickOfferPrice, isGu)}
                  onChange={(e) => setQuickOfferPrice(cleanNumericInput(e.target.value, true))}
                  placeholder={isGu ? 'દા.ત. ૧૦૦૦' : 'e.g. 1000'}
                  className="bmp-mf-input"
                  required
                />
              </div>
              <div className="bmp-mf-group">
                <label>{isGu ? 'જથ્થો અને વજન એકમ:' : 'Volume & Weight Unit:'}</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={formatDigits(quickVolume, isGu)}
                    onChange={(e) => setQuickVolume(cleanNumericInput(e.target.value, true))}
                    placeholder={isGu ? 'દા.ત. ૫૦' : 'e.g. 50'}
                    className="bmp-mf-input"
                    style={{ flex: 1 }}
                    required
                  />
                  <select
                    value={quickUnit}
                    onChange={(e) => setQuickUnit(e.target.value)}
                    className="bmp-mf-input"
                    style={{ flex: 1 }}
                  >
                    {WEIGHT_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>
                        {isGu ? u.labelGu : u.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
                <small style={{ color: '#15803d', fontWeight: 600 }}>
                  ⚖️ {formatEquivalentWeights(quickVolume, quickUnit, isGu)}
                </small>
              </div>
              <div className="bmp-mf-total">
                <span>{isGu ? 'અંદાજિત સોદા મૂલ્ય:' : 'Est. Deal Value:'}</span>
                <strong>
                  {formatPrice(Math.round(convertToMaunds(quickVolume, quickUnit) * quickOfferPrice), isGu)}
                </strong>
              </div>
              <div className="bmp-modal-actions">
                <button
                  type="button"
                  className="bmp-btn-modal-cancel"
                  onClick={() => setShowOfferModal(false)}
                >
                  {isGu ? 'રદ કરો' : 'Cancel'}
                </button>
                <button type="submit" className="bmp-btn-modal-submit" disabled={submittingOffer}>
                  {submittingOffer
                    ? isGu
                      ? 'મોકલાઈ રહ્યું છે...'
                      : 'Submitting...'
                    : isGu
                    ? '▶ ઓફર સબમિટ કરો'
                    : '▶ Submit Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BrowseMarketPage;
