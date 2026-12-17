import { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { getCrops, getPublicPlatformStats, createConversation } from '../../services/api';
import { formatNumber, formatPrice, formatDigits, cleanNumericInput } from '../../utils/numberUtils';
import { GUJARAT_DISTRICTS, getDistrictLabel, getTalukaLabel } from '../../data/gujaratLocations';
import {
  CROP_OPTIONS,
  translateCropName,
  translateGrade,
  getWeightUnitLabel,
  convertToQuintals,
  resolveMediaUrl,
  getCropCategoryFallbackImg,
  getCropDisplayTitle,
  getPersonDisplayName,
} from '../../utils/cropConstants';
import toast from 'react-hot-toast';
import './MarketplacePage.css';

const PAGE_SIZE = 9;

const BASE_CATEGORIES = [
  { val: 'Cotton', icon: '🌿' },
  { val: 'Cumin', icon: '🟡' },
  { val: 'Groundnut', icon: '🥜' },
  { val: 'Wheat', icon: '🌾' },
  { val: 'Mustard', icon: '🌱' },
  { val: 'Sesame', icon: '⚪' },
  { val: 'Castor', icon: '🍃' },
  { val: 'Chickpea', icon: '🫘' },
  { val: 'Soybean', icon: '🫘' },
  { val: 'Onion', icon: '🧅' },
  { val: 'Potato', icon: '🥔' },
  { val: 'Paddy', icon: '🌾' },
];

const GRADE_PILLS = [
  { val: 'Grade A+', gu: 'Grade A+ (સુપર)', en: 'Grade A+ (Super)' },
  { val: 'Grade A', gu: 'Grade A (પ્રીમિયમ)', en: 'Grade A (Premium)' },
  { val: 'Grade B', gu: 'Grade B (મધ્યમ)', en: 'Grade B (Medium)' },
  { val: 'Organic', gu: '🌿 ઓર્ગેનિક સર્ટિફાઇડ', en: '🌿 Certified Organic' },
];

const QTY_PILLS = [
  { min: 25, labelGu: '૨૫+ ક્વિ.', labelEn: '25+ Qtl' },
  { min: 50, labelGu: '૫૦+ ક્વિ.', labelEn: '50+ Qtl' },
  { min: 100, labelGu: '૧૦૦+ ક્વિ.', labelEn: '100+ Qtl' },
];

const MarketplacePage = () => {
  const { lang } = useLanguage();
  const isGu = lang === 'gu';
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [crops, setCrops] = useState([]);
  const [districtCounts, setDistrictCounts] = useState({});
  const [categoryCounts, setCategoryCounts] = useState({});
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState(() => searchParams.get('search') || '');
  const [districtSearch, setDistrictSearch] = useState('');
  const [selectedDistricts, setSelectedDistricts] = useState(() => {
    const d = searchParams.get('district');
    return d ? [d] : [];
  });
  const [selectedCategories, setSelectedCategories] = useState(() => {
    const c = searchParams.get('category');
    return c ? [c] : [];
  });
  const [selectedGrade, setSelectedGrade] = useState(null);
  const [priceMin, setPriceMin] = useState(0);
  const [priceMax, setPriceMax] = useState(15000);
  const [selectedQty, setSelectedQty] = useState(null);
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let active = true;
    Promise.all([
      getCrops({ limit: 100 }),
      getPublicPlatformStats().catch(() => ({ data: {} })),
    ])
      .then(([cropsRes, statsRes]) => {
        if (!active) return;
        const list = Array.isArray(cropsRes.data?.crops) ? cropsRes.data.crops : [];
        setCrops(list);

        if (statsRes.data?.districtCounts) {
          setDistrictCounts(statsRes.data.districtCounts);
        } else {
          const dMap = {};
          for (const c of list) {
            const dist = String(c.district || '').split('(')[0].trim();
            if (dist) dMap[dist] = (dMap[dist] || 0) + 1;
          }
          setDistrictCounts(dMap);
        }

        if (statsRes.data?.categoryCounts) {
          setCategoryCounts(statsRes.data.categoryCounts);
        } else {
          const cMap = {};
          for (const c of list) {
            const cat = String(c.category || '').trim();
            if (cat) cMap[cat] = (cMap[cat] || 0) + 1;
          }
          setCategoryCounts(cMap);
        }
      })
      .catch(() => {
        if (active) {
          toast.error(isGu ? 'બજાર પાક લોડ કરવામાં ભૂલ થઈ' : 'Failed to load marketplace crops');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isGu]);

  // Build real 33 Gujarat districts list with live MongoDB counts
  const districtList = useMemo(() => {
    return GUJARAT_DISTRICTS.map((d) => ({
      gu: d.gu,
      en: d.district,
      val: d.district,
      count: districtCounts[d.district] || 0,
    }));
  }, [districtCounts]);

  // Build category list merging base categories + any extra category from live DB crops
  const categoryList = useMemo(() => {
    const seen = new Set(BASE_CATEGORIES.map((c) => c.val.toLowerCase()));
    const extraCats = Object.keys(categoryCounts)
      .filter((k) => k && !seen.has(k.toLowerCase()))
      .map((val) => {
        const opt = CROP_OPTIONS.find((o) => o.category.toLowerCase() === val.toLowerCase());
        return { val, icon: opt?.icon || '🌾' };
      });

    return [...BASE_CATEGORIES, ...extraCats]
      .map((cat) => {
        const count = Object.entries(categoryCounts).reduce(
          (sum, [k, v]) => (k.toLowerCase() === cat.val.toLowerCase() ? sum + v : sum),
          0
        );
        return {
          ...cat,
          count,
          gu: `${translateCropName(cat.val, 'gu')}`,
          en: translateCropName(cat.val, 'en'),
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [categoryCounts]);

  const filteredDistrictList = useMemo(() => {
    const q = districtSearch.trim().toLowerCase();
    if (!q) return districtList;
    return districtList.filter(
      (d) => d.gu.toLowerCase().includes(q) || d.en.toLowerCase().includes(q)
    );
  }, [districtList, districtSearch]);

  const toggleDistrict = (val) => {
    setSelectedDistricts((prev) =>
      prev.includes(val) ? prev.filter((d) => d !== val) : [...prev, val]
    );
    setCurrentPage(1);
  };

  const toggleCategory = (val) => {
    setSelectedCategories((prev) =>
      prev.includes(val) ? prev.filter((c) => c !== val) : [...prev, val]
    );
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setKeyword('');
    setDistrictSearch('');
    setSelectedDistricts([]);
    setSelectedCategories([]);
    setSelectedGrade(null);
    setPriceMin(0);
    setPriceMax(15000);
    setSelectedQty(null);
    setSortBy('newest');
    setCurrentPage(1);
    toast.success(isGu ? 'બધા ફિલ્ટર્સ સાફ થયા' : 'All filters reset');
  };

  const filteredCrops = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const list = crops.filter((crop) => {
      if (q) {
        const hay = [
          crop.title,
          crop.titleGu,
          crop.category,
          crop.variety,
          crop.lotId,
          crop.district,
          crop.taluka,
          crop.village,
          crop.villageGu,
          crop.farmer?.name,
          crop.farmer?.nameEn,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (selectedDistricts.length > 0) {
        const cropDist = String(crop.district || '').split('(')[0].trim().toLowerCase();
        if (!selectedDistricts.some((d) => d.toLowerCase() === cropDist)) return false;
      }

      if (selectedCategories.length > 0) {
        const cropCat = String(crop.category || '').toLowerCase();
        const cropTitle = `${crop.title || ''} ${crop.titleGu || ''}`.toLowerCase();
        const matched = selectedCategories.some(
          (cat) => cropCat === cat.toLowerCase() || cropTitle.includes(cat.toLowerCase())
        );
        if (!matched) return false;
      }

      if (selectedGrade) {
        if (selectedGrade === 'Organic') {
          if (!crop.isOrganic && !/organic/i.test(crop.grade || '')) return false;
        } else if ((crop.grade || '').toLowerCase() !== selectedGrade.toLowerCase()) {
          return false;
        }
      }

      const rate20 = Number(crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5) || 0);
      if (rate20 < Number(priceMin || 0) || rate20 > Number(priceMax || 15000)) return false;

      if (selectedQty) {
        const qtl = convertToQuintals(
          crop.remainingQuantity ?? crop.quantity ?? 0,
          crop.quantityUnit || 'quintal'
        );
        if (qtl < selectedQty) return false;
      }

      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-low') {
      sorted.sort(
        (a, b) =>
          (a.pricePer20kg || Math.round((a.pricePerQuintal || 0) / 5)) -
          (b.pricePer20kg || Math.round((b.pricePerQuintal || 0) / 5))
      );
    } else if (sortBy === 'price-high') {
      sorted.sort(
        (a, b) =>
          (b.pricePer20kg || Math.round((b.pricePerQuintal || 0) / 5)) -
          (a.pricePer20kg || Math.round((a.pricePerQuintal || 0) / 5))
      );
    } else if (sortBy === 'qty-high') {
      sorted.sort(
        (a, b) =>
          convertToQuintals(b.remainingQuantity ?? b.quantity ?? 0, b.quantityUnit) -
          convertToQuintals(a.remainingQuantity ?? a.quantity ?? 0, a.quantityUnit)
      );
    } else {
      sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }

    return sorted;
  }, [crops, keyword, selectedDistricts, selectedCategories, selectedGrade, priceMin, priceMax, selectedQty, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredCrops.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCrops = filteredCrops.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleOpenChat = async (crop) => {
    if (isAuthenticated && user?.role === 'trader' && crop.farmer?._id) {
      try {
        const res = await createConversation({ recipientId: crop.farmer._id, cropId: crop._id });
        const convId = res.data?.conversation?._id;
        navigate(convId ? `/buyer/messages?conv=${convId}` : `/buyer/crop/${crop._id}`);
      } catch {
        navigate(`/buyer/crop/${crop._id}`);
      }
      return;
    }

    const phone = String(crop.farmer?.mobile || '').replace(/[^0-9]/g, '');
    if (phone.length >= 10) {
      const title = getCropDisplayTitle(crop, lang);
      const fName = getPersonDisplayName(crop.farmer, lang, 'Farmer', 'ખેડૂત');
      const rate = crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5);
      const text = encodeURIComponent(
        isGu
          ? `નમસ્તે ${fName}, મેં કિસાન બજાર પર તમારો ${title} (${formatPrice(rate, true)}/મણ) જોયો છે. મારે ખરીદી માટે વાત કરવી છે.`
          : `Hello ${fName}, I saw your listing for ${title} (${formatPrice(rate, false)}/20kg) on KisanBazaar. I would like to discuss buying.`
      );
      window.open(`https://wa.me/91${phone.slice(-10)}?text=${text}`, '_blank', 'noopener,noreferrer');
      return;
    }

    navigate(`/listings/${crop._id}`);
  };

  return (
    <div className="marketplace-wrapper">
      {/* 1. Sub-Header */}
      <div className="mkt-subheader">
        <div className="mkt-subheader__inner">
          <div className="mkt-breadcrumbs">
            <Link to="/" className="mkt-bread-link">
              🏠 {isGu ? 'મુખ્ય પેજ' : 'Home'}
            </Link>
            <span className="mkt-bread-sep">›</span>
            <span className="mkt-bread-current">
              {isGu ? 'પાક બજાર (લાઈવ મંડી)' : 'Crop Marketplace'}
            </span>
          </div>

          <div className="mkt-trust-badges">
            <div className="mkt-trust-badge">
              <span className="mkt-trust-icon">🛡️</span>
              <span>{isGu ? '૭/૧૨ ચકાસાયેલ ખેડૂતો' : '7/12 Land Record Verified'}</span>
            </div>
            <span className="mkt-trust-sep">•</span>
            <div className="mkt-trust-badge">
              <span className="mkt-trust-icon">🚚</span>
              <span>{isGu ? 'મંડી સીધો વેપાર' : 'Direct Mandi Trade'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Citizen / Public Buyer Direct Purchase Callout Banner */}
      <div style={{ maxWidth: '1240px', margin: '14px auto 0', padding: '0 20px' }}>
        <div
          style={{
            background: 'linear-gradient(135deg, #16a34a, #15803d)',
            borderRadius: '12px',
            padding: '12px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            color: '#ffffff',
            boxShadow: '0 4px 14px rgba(22, 163, 74, 0.2)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>🛒</span>
            <div>
              <strong style={{ fontSize: '15px' }}>
                {isGu
                  ? 'સામાન્ય નાગરિક / પરિવાર કે છૂટક દુકાનદાર છો?'
                  : 'Buying for Family, Household, or Retail Shop?'}
              </strong>
              <p style={{ margin: 0, fontSize: '12px', color: '#dcfce7' }}>
                {isGu
                  ? 'ખેડૂતો પાસેથી સીધા ઘર વપરાશ માટે તાજા અનાજ, કઠોળ, મગફળી અને જીરૂ ખરીદો.'
                  : 'Procure farm-fresh grains, pulses, and spices directly with doorstep delivery.'}
              </p>
            </div>
          </div>
          <Link
            to="/public-buyer/browse"
            style={{
              background: '#ffffff',
              color: '#15803d',
              padding: '7px 16px',
              borderRadius: '8px',
              fontWeight: '700',
              fontSize: '13px',
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {isGu ? 'ગ્રાહક ખરીદી બજાર જુઓ →' : 'Public Buyer Market →'}
          </Link>
        </div>
      </div>

      {/* 2. Main Marketplace 2-Column Layout */}
      <div className="mkt-container">
        {/* LEFT COLUMN: Filters Sidebar */}
        <aside className="mkt-sidebar">
          <div className="mkt-sidebar__header">
            <div className="mkt-sidebar__title">
              <span>{isGu ? 'ફિલ્ટર્સ' : 'Filters'}</span>
            </div>
            <button
              type="button"
              className="mkt-sidebar__reset-btn"
              onClick={handleResetFilters}
            >
              <span className="reset-icon">↺</span>
              <span>{isGu ? 'ફિલ્ટર્સ સાફ કરો' : 'Reset Filters'}</span>
            </button>
          </div>

          {/* Keyword Search */}
          <div className="mkt-filter-block">
            <label className="mkt-filter-label">
              {isGu ? 'શોધ (પાક અથવા ખેડૂત)' : 'Keyword Search'}
            </label>
            <div className="mkt-search-input-wrap">
              <input
                type="text"
                className="mkt-input"
                placeholder={isGu ? 'પાકનું નામ, ગામ અથવા ખેડૂત શોધો...' : 'Search crop, village, or farmer...'}
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setCurrentPage(1);
                }}
              />
              <span className="mkt-input-icon">🔍</span>
            </div>
          </div>

          {/* All 33 Gujarat Districts (Real MongoDB Counts) */}
          <div className="mkt-filter-block">
            <div className="mkt-filter-label-row">
              <label className="mkt-filter-label">
                {isGu ? 'ગુજરાતના જિલ્લાઓ (૩૩)' : 'Gujarat Districts (33)'}
              </label>
              <span className="mkt-label-count">
                {isGu ? `કુલ ${formatDigits('33', true)}` : 'Total 33'}
              </span>
            </div>

            <div className="mkt-search-input-wrap mkt-subsearch">
              <input
                type="text"
                className="mkt-input mkt-input-sm"
                placeholder={isGu ? '🔍 જિલ્લો શોધો...' : '🔍 Search district...'}
                value={districtSearch}
                onChange={(e) => setDistrictSearch(e.target.value)}
              />
            </div>

            <div className="mkt-checkbox-list">
              {filteredDistrictList.map((dist) => (
                <label key={dist.val} className="mkt-checkbox-item">
                  <div className="mkt-cb-left">
                    <input
                      type="checkbox"
                      className="mkt-checkbox"
                      checked={selectedDistricts.includes(dist.val)}
                      onChange={() => toggleDistrict(dist.val)}
                    />
                    <span className="mkt-cb-text">
                      {isGu ? dist.gu : `${dist.en} (${dist.gu})`}
                    </span>
                  </div>
                  <span className="mkt-cb-count">{formatNumber(dist.count, isGu)}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Crop Categories (Real MongoDB Counts) */}
          <div className="mkt-filter-block">
            <label className="mkt-filter-label">
              {isGu ? 'પાક કેટેગરી' : 'Crop Category'}
            </label>
            <div className="mkt-checkbox-list">
              {categoryList.map((cat) => (
                <label key={cat.val} className="mkt-checkbox-item">
                  <div className="mkt-cb-left">
                    <input
                      type="checkbox"
                      className="mkt-checkbox"
                      checked={selectedCategories.some((c) => c.toLowerCase() === cat.val.toLowerCase())}
                      onChange={() => toggleCategory(cat.val)}
                    />
                    <span className="mkt-cat-icon">{cat.icon}</span>
                    <span className="mkt-cb-text">{isGu ? cat.gu : cat.en}</span>
                  </div>
                  <span className="mkt-cb-count">{formatNumber(cat.count, isGu)}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Quality Grade Pills */}
          <div className="mkt-filter-block">
            <label className="mkt-filter-label">
              {isGu ? 'ગુણવત્તા ગ્રેડ' : 'Quality Grade'}
            </label>
            <div className="mkt-pills-wrap">
              {GRADE_PILLS.map((pill) => (
                <button
                  key={pill.val}
                  type="button"
                  className={`mkt-pill-btn ${selectedGrade === pill.val ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedGrade(selectedGrade === pill.val ? null : pill.val);
                    setCurrentPage(1);
                  }}
                >
                  {isGu ? pill.gu : pill.en}
                </button>
              ))}
            </div>
          </div>

          {/* Price Range per 20kg */}
          <div className="mkt-filter-block">
            <label className="mkt-filter-label">
              {isGu ? 'ભાવ રેન્જ (પ્રતિ ૨૦ કિગ્રા મણ)' : 'Price Range (per 20kg)'}
            </label>

            <div className="mkt-slider-container">
              <input
                type="range"
                min="0"
                max="15000"
                step="100"
                value={priceMax}
                onChange={(e) => {
                  setPriceMax(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="mkt-range-slider"
              />
            </div>

            <div className="mkt-price-inputs-row">
              <div className="mkt-price-box">
                <span className="mkt-price-box-label">{isGu ? 'ન્યૂનતમ' : 'Min'}</span>
                <div className="mkt-price-field">
                  <span className="currency-symbol">₹</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatDigits(priceMin, isGu)}
                    onChange={(e) => {
                      const clean = cleanNumericInput(e.target.value, false);
                      setPriceMin(Number(clean) || 0);
                      setCurrentPage(1);
                    }}
                    className="mkt-price-input"
                  />
                </div>
              </div>

              <span className="mkt-price-dash">-</span>

              <div className="mkt-price-box">
                <span className="mkt-price-box-label">{isGu ? 'મહત્તમ' : 'Max'}</span>
                <div className="mkt-price-field">
                  <span className="currency-symbol">₹</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatDigits(priceMax, isGu)}
                    onChange={(e) => {
                      const clean = cleanNumericInput(e.target.value, false);
                      setPriceMax(Number(clean) || 0);
                      setCurrentPage(1);
                    }}
                    className="mkt-price-input"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Quantity Pills */}
          <div className="mkt-filter-block no-border">
            <label className="mkt-filter-label">
              {isGu ? 'ન્યૂનતમ જથ્થો' : 'Minimum Quantity'}
            </label>
            <div className="mkt-qty-pills">
              {QTY_PILLS.map((q) => (
                <button
                  key={q.min}
                  type="button"
                  className={`mkt-qty-btn ${selectedQty === q.min ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedQty(selectedQty === q.min ? null : q.min);
                    setCurrentPage(1);
                  }}
                >
                  {isGu ? q.labelGu : q.labelEn}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* RIGHT COLUMN: Results Header + Real MongoDB Crop Grid */}
        <main className="mkt-main-content">
          <div className="mkt-header-bar">
            <div className="mkt-header-left">
              <h1 className="mkt-results-title">
                {isGu
                  ? `${formatNumber(crops.length, true)} સક્રિય પાક લિસ્ટિંગ્સ`
                  : `${formatNumber(crops.length, false)} Active Crop Listings`}
                <span className="mkt-results-sub">
                  ({formatNumber(filteredCrops.length, isGu)} {isGu ? 'ફિલ્ટર મુજબ' : 'Matching Results'})
                </span>
              </h1>

              {/* Active Filter Badges */}
              <div className="mkt-active-chips">
                {selectedDistricts.length > 0 && (
                  <span className="mkt-chip">
                    {selectedDistricts.map((d) => getDistrictLabel(d, lang)).join(', ')}
                    <button type="button" onClick={() => setSelectedDistricts([])} className="mkt-chip-x">
                      ✕
                    </button>
                  </span>
                )}

                {selectedCategories.length > 0 && (
                  <span className="mkt-chip">
                    {selectedCategories.map((c) => translateCropName(c, lang)).join(', ')}
                    <button type="button" onClick={() => setSelectedCategories([])} className="mkt-chip-x">
                      ✕
                    </button>
                  </span>
                )}

                {selectedGrade && (
                  <span className="mkt-chip">
                    {selectedGrade === 'Organic' ? (isGu ? 'ઓર્ગેનિક' : 'Organic') : translateGrade(selectedGrade, lang)}
                    <button type="button" onClick={() => setSelectedGrade(null)} className="mkt-chip-x">
                      ✕
                    </button>
                  </span>
                )}

                {selectedQty && (
                  <span className="mkt-chip">
                    {formatNumber(selectedQty, isGu)}+ {isGu ? 'ક્વિન્ટલ' : 'Qtl'}
                    <button type="button" onClick={() => setSelectedQty(null)} className="mkt-chip-x">
                      ✕
                    </button>
                  </span>
                )}

                {(selectedDistricts.length > 0 ||
                  selectedCategories.length > 0 ||
                  selectedGrade ||
                  selectedQty ||
                  keyword.trim()) && (
                  <button type="button" className="mkt-clear-all-link" onClick={handleResetFilters}>
                    {isGu ? 'બધા કાઢો' : 'Clear all'}
                  </button>
                )}
              </div>
            </div>

            <div className="mkt-header-right">
              <span className="mkt-sort-label">{isGu ? 'ક્રમમાં ગોઠવો:' : 'Sort by:'}</span>
              <div className="mkt-sort-select-wrapper">
                <select
                  className="mkt-sort-select"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="newest">{isGu ? 'નવા મુકેલા પાક' : 'Newest First'}</option>
                  <option value="price-low">{isGu ? 'ભાવ: ઓછો થી વધુ' : 'Price: Low to High'}</option>
                  <option value="price-high">{isGu ? 'ભાવ: વધુ થી ઓછો' : 'Price: High to Low'}</option>
                  <option value="qty-high">{isGu ? 'સૌથી વધુ જથ્થો' : 'Highest Quantity'}</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="mkt-empty-box">
              <div className="mkt-empty-icon">⏳</div>
              <h3>{isGu ? 'લાઈવ પાક લોટ્સ લોડ થઈ રહ્યા છે...' : 'Loading live crops from MongoDB...'}</h3>
            </div>
          ) : paginatedCrops.length > 0 ? (
            <div className="mkt-cards-grid">
              {paginatedCrops.map((crop) => {
                const title = getCropDisplayTitle(crop, lang);
                const subTitle =
                  lang === 'gu'
                    ? crop.title || translateCropName(crop.category, 'en')
                    : crop.titleGu || translateCropName(crop.category, 'gu');
                const fallbackImg = getCropCategoryFallbackImg(crop.category);
                const imgUrl = resolveMediaUrl(crop.photos?.[0], fallbackImg);
                const qty = crop.remainingQuantity ?? crop.quantity ?? 0;
                const unitLbl = getWeightUnitLabel(crop.quantityUnit || 'quintal', lang);
                const rate20 = crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5) || 0;
                const vil = isGu ? crop.villageGu || crop.village : crop.village;
                const tal = getTalukaLabel(crop.taluka, crop.district, lang);
                const dist = getDistrictLabel(crop.district, lang);
                const locStr = [vil || tal, dist].filter(Boolean).join(', ') || (isGu ? 'ગુજરાત' : 'Gujarat');
                const farmerName = getPersonDisplayName(crop.farmer, lang, 'Farmer', 'ખેડૂત');
                const is712 = Boolean(crop.farmer?.verified712);

                const gradeBadgeCls = /A\+/i.test(crop.grade)
                  ? 'badge-grade-aplus'
                  : crop.isOrganic
                  ? 'badge-grade-organic'
                  : /B/i.test(crop.grade)
                  ? 'badge-grade-bold'
                  : 'badge-grade-a';

                return (
                  <div key={crop._id} className="mkt-card">
                    <div className="mkt-card__image-wrap">
                      <img
                        src={imgUrl}
                        alt={title}
                        className="mkt-card__image"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = fallbackImg;
                        }}
                      />

                      <div className={`mkt-card__grade-badge ${gradeBadgeCls}`}>
                        {translateGrade(crop.grade, lang)}
                        {crop.isOrganic ? (isGu ? ' • ઓર્ગેનિક' : ' • Organic') : ''}
                      </div>

                      <div className="mkt-card__verify-banner">
                        <span className="shield-icon">🛡️</span>
                        <span>
                          {is712
                            ? isGu
                              ? '૭/૧૨ ચકાસાયેલ ખેડૂત'
                              : '7/12 Verified Farmer'
                            : isGu
                            ? 'રજિસ્ટર્ડ ખેડૂત'
                            : 'Verified Farmer'}
                        </span>
                      </div>
                    </div>

                    <div className="mkt-card__body">
                      <div className="mkt-card__title-row">
                        <h2 className="mkt-card__title">{title}</h2>
                        {crop.lotId && (
                          <div className="mkt-card__trend trend-neutral">
                            {formatDigits(crop.lotId, isGu)}
                          </div>
                        )}
                      </div>

                      <div className="mkt-card__subtitle">{subTitle}</div>

                      <div className="mkt-card__specs-box">
                        <div className="mkt-spec-col">
                          <span className="mkt-spec-label">
                            {isGu ? 'ઉપલબ્ધ જથ્થો:' : 'Available Qty:'}
                          </span>
                          <span className="mkt-spec-val">
                            {formatNumber(qty, isGu)} {unitLbl}
                          </span>
                        </div>

                        <div className="mkt-spec-col text-right">
                          <span className="mkt-spec-label">{isGu ? 'સ્થળ:' : 'Location:'}</span>
                          <span className="mkt-spec-val">📍 {locStr}</span>
                        </div>
                      </div>

                      <div className="mkt-card__price-row">
                        <div className="mkt-price-left">
                          <span className="mkt-price-label">
                            {isGu ? 'ભાવ (૨૦ કિલો મણ દીઠ):' : 'Price (per 20 kg):'}
                          </span>
                          <div className="mkt-price-amount">
                            <span className="mkt-price-num">{formatPrice(rate20, isGu)}</span>
                            <span className="mkt-price-unit">{isGu ? '/ મણ' : '/ 20kg'}</span>
                          </div>
                        </div>

                        <div className="mkt-farmer-right">
                          <span className="mkt-farmer-label">{isGu ? 'ખેડૂત:' : 'Farmer:'}</span>
                          <span className="mkt-farmer-name">{farmerName}</span>
                        </div>
                      </div>

                      <div className="mkt-card__actions">
                        <Link to={`/listings/${crop._id}`} className="mkt-btn-view">
                          <span>{isGu ? 'વિગત જુઓ' : 'View Details'}</span>
                          <span className="btn-arrow">→</span>
                        </Link>

                        <button
                          type="button"
                          className="mkt-btn-chat"
                          title={isGu ? 'ખેડૂત સાથે વાત કરો' : 'Chat with Farmer'}
                          onClick={() => handleOpenChat(crop)}
                        >
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mkt-empty-box">
              <div className="mkt-empty-icon">🌾</div>
              <h3>{isGu ? 'કોઈ પાક મળ્યો નથી' : 'No crops match your filters'}</h3>
              <p>
                {isGu
                  ? 'કૃપા કરીને ફિલ્ટર્સ બદલો અથવા સાફ કરો'
                  : 'Try adjusting or clearing your filters'}
              </p>
              <button type="button" className="mkt-reset-empty-btn" onClick={handleResetFilters}>
                {isGu ? 'બધા ફિલ્ટર્સ સાફ કરો' : 'Reset All Filters'}
              </button>
            </div>
          )}

          {/* Real Dynamic Pagination */}
          {totalPages > 1 && (
            <div className="mkt-pagination">
              <button
                type="button"
                className="mkt-page-nav"
                disabled={safePage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                ‹
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                <button
                  type="button"
                  key={pageNum}
                  className={`mkt-page-number ${safePage === pageNum ? 'active' : ''}`}
                  onClick={() => setCurrentPage(pageNum)}
                >
                  {formatNumber(pageNum, isGu)}
                </button>
              ))}
              <button
                type="button"
                className="mkt-page-nav"
                disabled={safePage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                ›
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default MarketplacePage;
