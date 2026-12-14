import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { getFarmerDashboard, respondToOffer } from '../../services/api';
import { formatDigits, formatPrice, formatNumber } from '../../utils/numberUtils';
import {
  resolveMediaUrl,
  getCropCategoryFallbackImg,
  formatShortInr,
  getWeightUnitLabel,
  translateCropName,
  translateStatus,
  translateGrade,
} from '../../utils/cropConstants';
import { getDistrictLabel, getTalukaLabel, getApmcYardLabel } from '../../data/gujaratLocations';
import toast from 'react-hot-toast';
import './FarmerDashboard.css';

const FarmerDashboard = () => {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    activeCount: 0,
    totalCropsCount: 0,
    totalQuintals: 0,
    totalViews: 0,
    pendingOffersCount: 0,
    totalOffersCount: 0,
    highestBidPer20kg: 0,
    estimatedValueInr: 0,
    marketGainInr: 0,
    categories: [],
  });
  const [recentCrops, setRecentCrops] = useState([]);
  const [apmcRates, setApmcRates] = useState([]);
  const [deals, setDeals] = useState([]);

  const [cropSearch, setCropSearch] = useState('');
  const [showFilterBox, setShowFilterBox] = useState(false);
  const [cropSort, setCropSort] = useState('newest'); // newest | price_high
  const [selectedOfferCrop, setSelectedOfferCrop] = useState(null);
  const [respondingId, setRespondingId] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await getFarmerDashboard();
      if (res.data?.success) {
        setStats(res.data.stats || {});
        setRecentCrops(res.data.recentCrops || []);
        setApmcRates(res.data.nearbyApmcRates || []);
        setDeals(res.data.pendingOffers || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'ડેશબોર્ડ ડેટા લોડ થઈ શક્યો નથી' : 'Failed to load dashboard'));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    let active = true;
    getFarmerDashboard()
      .then((res) => {
        if (!active || !res.data?.success) return;
        setStats(res.data.stats || {});
        setRecentCrops(res.data.recentCrops || []);
        setApmcRates(res.data.nearbyApmcRates || []);
        setDeals(res.data.pendingOffers || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const displayedCrops = useMemo(() => {
    let list = [...recentCrops];
    if (cropSearch.trim()) {
      const q = cropSearch.trim().toLowerCase();
      list = list.filter(
        (c) =>
          (c.title || '').toLowerCase().includes(q) ||
          (c.titleGu || '').toLowerCase().includes(q) ||
          (c.lotId || '').toLowerCase().includes(q)
      );
    }
    if (cropSort === 'price_high') {
      list.sort((a, b) => (b.bestOfferPer20kg || 0) - (a.bestOfferPer20kg || 0));
    }
    return list;
  }, [recentCrops, cropSearch, cropSort]);

  const handleAcceptDeal = async (offer) => {
    const traderName =
      lang === 'gu'
        ? (offer.trader?.companyName || offer.trader?.name || 'વેપારી')
        : (offer.trader?.companyNameEn || offer.trader?.nameEn || offer.trader?.name || 'Trader');
    try {
      setRespondingId(offer._id);
      await respondToOffer(offer._id, { action: 'accept' });
      toast.success(
        lang === 'gu'
          ? `${traderName} ની ઑફર સ્વીકારાઈ! APMC ડિજિટલ કોન્ટ્રાક્ટ જનરેટ થયો. 🎉`
          : `Offer accepted from ${traderName}! APMC digital contract generated. 🎉`
      );
      await loadDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'ઑફર સ્વીકારવામાં ભૂલ' : 'Failed to accept offer'));
    } finally {
      setRespondingId(null);
    }
  };

  const farmerDisplayName = lang === 'gu' ? (user?.name || user?.nameEn || 'ખેડૂત મિત્ર') : (user?.nameEn || user?.name || 'Farmer');
  const farmerDistrict = user?.district || 'Rajkot';
  const farmerDistrictLabel = getDistrictLabel(farmerDistrict, lang);
  const farmerVillageLabel = lang === 'gu' ? (user?.villageGu || user?.village) : (user?.village || user?.villageGu);
  const farmerLocationLabel =
    farmerVillageLabel ||
    (user?.taluka ? getTalukaLabel(user.taluka, farmerDistrict, lang) : '') ||
    farmerDistrictLabel;
  const topApmc = apmcRates[0];

  return (
    <div className="farmer-dash-page">
      <div className="fd-container">

        {/* 1. Header Greeting & Quick Actions Banner */}
        <div className="fd-welcome-card">
          <div className="fd-welcome-left">
            <span className="fd-verified-badge">
              🛡️ {user?.verified712
                ? (lang === 'gu' ? '૭/૧૨ અને ૮-અ પ્રમાણિત ખાતાધારક' : '7/12 & 8-A Verified Farmer')
                : (lang === 'gu' ? 'રજિસ્ટર્ડ કિસાન એકાઉન્ટ' : 'Verified KisanBazaar Account')}
            </span>
            <h1 className="fd-welcome-title">
              {lang === 'gu' ? `જય ખેડૂત, ${farmerDisplayName}! 🙏` : `Welcome, ${farmerDisplayName}! 🙏`}
            </h1>
            <p className="fd-welcome-sub">
              {lang === 'gu'
                ? `${farmerLocationLabel} • તમારા પાક અને વેચાણનું આજનું લાઈવ સ્ટેટસ.`
                : `${farmerLocationLabel} • Live status of your listed crops, buyer offers & APMC rates.`}
            </p>
          </div>

          <div className="fd-welcome-actions">
            <Link to="/farmer/add-crop" className="fd-btn-action primary">
              <span className="btn-sym">⊕</span>
              <span>{lang === 'gu' ? '+ નવો પાક ઉમેરો' : '+ Add New Crop'}</span>
            </Link>
            <Link to="/prices" className="fd-btn-action outline">
              <span className="btn-sym">📈</span>
              <span>{lang === 'gu' ? 'મંડી લાઈવ ભાવ' : 'Live APMC Rates'}</span>
            </Link>
            <Link to="/farmer/messages" className="fd-btn-action outline">
              <span className="btn-sym">📬</span>
              <span>{lang === 'gu' ? 'ઓફર્સ & ચેટ' : 'View Offers'}</span>
              {stats.pendingOffersCount > 0 && (
                <span className="fd-orange-bubble">{formatDigits(stats.pendingOffersCount, lang === 'gu')}</span>
              )}
            </Link>
            <Link to="/farmer/traders" className="fd-btn-action outline">
              <span className="btn-sym">🏭</span>
              <span>{lang === 'gu' ? 'વેપારીઓ' : 'Find Traders'}</span>
            </Link>
          </div>
        </div>

        {/* 2. 4 Real Top KPI Cards */}
        <div className="fd-stats-grid">
          <div className="fd-stat-card">
            <div className="fd-stat-top">
              <span className="fd-stat-icon green-bg">🌾</span>
              <span className="fd-stat-badge green">
                {formatDigits(stats.activeCount, lang === 'gu')} {lang === 'gu' ? 'સક્રિય' : 'Active'}
              </span>
            </div>
            <span className="fd-stat-label">{lang === 'gu' ? 'સક્રિય પાક' : 'Active Listings'}</span>
            <div className="fd-stat-main-val">
              {formatDigits(stats.activeCount, lang === 'gu')} {lang === 'gu' ? 'પાક' : 'Crops'}{' '}
              <span className="fd-stat-sub-val">
                ({formatNumber(stats.totalQuintals, lang === 'gu')} {lang === 'gu' ? 'ક્વિન્ટલ' : 'Qtl'})
              </span>
            </div>
            <span className="fd-stat-footer-text">
              {stats.categories?.length > 0
                ? stats.categories.map((cat) => translateCropName(cat, lang)).join(', ')
                : (lang === 'gu' ? 'પાક ઉમેરીને શરૂ કરો' : 'Add crops to get started')}
            </span>
          </div>

          <div className="fd-stat-card">
            <div className="fd-stat-top">
              <span className="fd-stat-icon blue-bg">👁️</span>
              <span className="fd-stat-badge blue">{lang === 'gu' ? 'લાઈવ ટ્રેકિંગ' : 'Live Views'}</span>
            </div>
            <span className="fd-stat-label">{lang === 'gu' ? 'કુલ વ્યૂઝ' : 'Total Buyer Views'}</span>
            <div className="fd-stat-main-val">
              {formatNumber(stats.totalViews, lang === 'gu')}{' '}
              <span className="fd-stat-sub-val">{lang === 'gu' ? 'ચકાસાયેલ વ્યૂ' : 'buyer views'}</span>
            </div>
            <span className="fd-stat-footer-text">
              {lang === 'gu' ? `${farmerDistrictLabel} અને સમગ્ર ગુજરાતના વેપારીઓ` : `Traders across ${farmerDistrictLabel} & Gujarat`}
            </span>
          </div>

          <div className="fd-stat-card">
            <div className="fd-stat-top">
              <span className="fd-stat-icon orange-bg">📬</span>
              <span className="fd-stat-badge orange">
                {formatDigits(stats.pendingOffersCount, lang === 'gu')} {lang === 'gu' ? 'નિર્ણય બાકી' : 'Pending'}
              </span>
            </div>
            <span className="fd-stat-label">{lang === 'gu' ? 'મળેલી ઓફર્સ' : 'Received Offers'}</span>
            <div className="fd-stat-main-val">
              {formatDigits(stats.totalOffersCount, lang === 'gu')} {lang === 'gu' ? 'કુલ ઓફર્સ' : 'Total Offers'}
            </div>
            <span className="fd-stat-footer-text text-green-bold">
              {stats.highestBidPer20kg > 0
                ? (lang === 'gu' ? `સૌથી ઊંચી બોલી: ${formatPrice(stats.highestBidPer20kg, true)}/મણ` : `Highest Bid: ${formatPrice(stats.highestBidPer20kg, false)}/20kg`)
                : (lang === 'gu' ? 'હજી કોઈ બોલી આવી નથી' : 'Awaiting trader bids')}
            </span>
          </div>

          <div className="fd-stat-card">
            <div className="fd-stat-top">
              <span className="fd-stat-icon teal-bg">₹</span>
              <span className="fd-stat-badge teal">{lang === 'gu' ? 'મંડી બેન્ચમાર્ક' : 'Mandi Benchmark'}</span>
            </div>
            <span className="fd-stat-label">{lang === 'gu' ? 'અંદાજિત કુલ સ્ટોક મૂલ્ય' : 'Estimated Stock Value'}</span>
            <div className="fd-stat-main-val">
              {formatShortInr(stats.estimatedValueInr, lang === 'gu')}{' '}
              {stats.marketGainInr > 0 && (
                <span className="fd-stat-gain">▲ +{formatShortInr(stats.marketGainInr, lang === 'gu')}</span>
              )}
            </div>
            <span className="fd-stat-footer-text">
              {lang === 'gu' ? 'APMC દર કરતાં સીધા વેચાણનો અંદાજિત ફાયદો' : 'Direct farm trade estimated value'}
            </span>
          </div>
        </div>

        {/* 3. Main 2-Column Split: Recent Crops (Left) + APMC Rates & Advisor (Right) */}
        <div className="fd-main-grid">

          {/* LEFT: Recent Listed Crops */}
          <div className="fd-crops-col">
            <div className="fd-card">
              <div className="fd-card-header">
                <div className="fd-ch-title-wrap">
                  <h2 className="fd-ch-title">{lang === 'gu' ? 'મારા તાજા લિસ્ટેડ પાક' : 'Recent Listed Crops'}</h2>
                  <span className="fd-active-count-tag">
                    {formatDigits(stats.totalCropsCount, lang === 'gu')} {lang === 'gu' ? 'કુલ' : 'Total'}
                  </span>
                </div>
                <div className="fd-ch-tools">
                  <button type="button" className="fd-tool-btn" onClick={() => setShowFilterBox((s) => !s)}>
                    🔍 {lang === 'gu' ? 'શોધો' : 'Filter'}
                  </button>
                  <button
                    type="button"
                    className="fd-tool-btn"
                    onClick={() => setCropSort((s) => (s === 'newest' ? 'price_high' : 'newest'))}
                  >
                    ⇅ {cropSort === 'newest' ? (lang === 'gu' ? 'ભાવ મુજબ' : 'Sort Price') : (lang === 'gu' ? 'નવા પહેલા' : 'Newest')}
                  </button>
                </div>
              </div>

              {showFilterBox && (
                <div style={{ padding: '0 1rem 0.75rem' }}>
                  <input
                    type="text"
                    value={cropSearch}
                    onChange={(e) => setCropSearch(e.target.value)}
                    placeholder={lang === 'gu' ? 'પાક અથવા લોટ નંબર શોધો...' : 'Search crop name or lot ID...'}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              )}

              {loading ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                  {lang === 'gu' ? 'ડેશબોર્ડ લોડ થઈ રહ્યો છે...' : 'Loading live dashboard from MongoDB...'}
                </div>
              ) : displayedCrops.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center' }}>
                  <p style={{ color: '#64748b', marginBottom: '1rem' }}>
                    {lang === 'gu'
                      ? 'તમે હજી સુધી કોઈ પાક મૂક્યો નથી. નવો પાક ઉમેરો અને સીધા વેપારીઓ પાસેથી ભાવ મેળવો.'
                      : 'You have not listed any crops yet. Add your first crop to receive live offers.'}
                  </p>
                  <Link to="/farmer/add-crop" className="fd-btn-action primary" style={{ display: 'inline-flex' }}>
                    ⊕ {lang === 'gu' ? '+ નવો પાક ઉમેરો' : '+ Add New Crop'}
                  </Link>
                </div>
              ) : (
                <div className="fd-crops-list">
                  {displayedCrops.map((crop) => {
                    const diff20 = (crop.bestOfferPer20kg || 0) - (crop.apmcBenchmarkPer20kg || 0);
                    const imgUrl = resolveMediaUrl(crop.photos?.[0], getCropCategoryFallbackImg(crop.category));
                    return (
                      <div key={crop._id} className="fd-crop-item">
                        <div className="fd-ci-img-wrap">
                          <img
                            src={imgUrl}
                            alt={crop.titleGu || crop.title}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = getCropCategoryFallbackImg(crop.category);
                            }}
                          />
                          <span className="fd-ci-grade">{translateGrade(crop.grade || 'Grade A', lang)}</span>
                        </div>

                        <div className="fd-ci-info">
                          <div className="fd-ci-title-row">
                            <h3 className="fd-ci-name">{lang === 'gu' ? (crop.titleGu || crop.title) : crop.title}</h3>
                            <span className="fd-ci-lot">{crop.lotId}</span>
                          </div>

                          <div className="fd-ci-meta-row">
                            <span>
                              📦 {lang === 'gu' ? 'જથ્થો:' : 'Qty:'}{' '}
                              <strong>
                                {formatDigits(crop.remainingQuantity ?? crop.quantity, lang === 'gu')}{' '}
                                {getWeightUnitLabel(crop.quantityUnit, lang)}
                              </strong>
                            </span>
                            <span className="ci-meta-sep">•</span>
                            <span>
                              📍{' '}
                              <strong>
                                {[
                                  (lang === 'gu' ? (crop.villageGu || crop.village) : crop.village) ||
                                    (crop.taluka ? getTalukaLabel(crop.taluka, crop.district, lang) : ''),
                                  getDistrictLabel(crop.district || 'Rajkot', lang),
                                ]
                                  .filter(Boolean)
                                  .join(', ')}
                              </strong>
                            </span>
                          </div>

                          <div className="fd-ci-price-strip">
                            <div className="fd-ci-offer-box">
                              <span className="ci-ps-label">
                                {crop.hasRealOffer
                                  ? (lang === 'gu' ? 'શ્રેષ્ઠ ઓફર:' : 'Best Offer:')
                                  : (lang === 'gu' ? 'તમારો ભાવ:' : 'Asking Rate:')}
                              </span>
                              <strong className="ci-ps-val">
                                {formatPrice(crop.bestOfferPer20kg, lang === 'gu')}{' '}
                                <span className="ci-unit">{lang === 'gu' ? '/ મણ' : '/ 20kg'}</span>
                              </strong>
                            </div>
                            <div className="fd-ci-apmc-box">
                              <span className="ci-ps-label">{lang === 'gu' ? 'APMC સરખામણી:' : 'APMC Rate:'}</span>
                              <span className="ci-ps-apmc">
                                {formatPrice(crop.apmcBenchmarkPer20kg, lang === 'gu')} (
                                {diff20 >= 0
                                  ? `+${formatPrice(diff20, lang === 'gu')}`
                                  : `-${formatPrice(Math.abs(diff20), lang === 'gu')}`}
                                )
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="fd-ci-actions">
                          <button type="button" className="fd-ci-btn-offer" onClick={() => setSelectedOfferCrop(crop)}>
                            📬 {lang === 'gu' ? `ઓફર્સ (${formatDigits(crop.offersCount || 0, true)})` : `Offers (${crop.offersCount || 0})`}
                          </button>
                          <Link to={`/farmer/edit-crop/${crop._id}`} className="fd-ci-btn-manage">
                            ⚙️ {lang === 'gu' ? 'મેનેજ કરો' : 'Manage'}
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="fd-card-footer">
                <span className="fd-footer-meta">
                  {lang === 'gu'
                    ? `કુલ ${formatDigits(displayedCrops.length, true)} પાક પ્રદર્શિત`
                    : `Showing ${displayedCrops.length} live listings`}
                </span>
                <Link to="/farmer/my-crops" className="fd-footer-link">
                  {lang === 'gu' ? 'તમામ પાક જુઓ →' : 'View All My Crops →'}
                </Link>
              </div>
            </div>
          </div>

          {/* RIGHT: Live APMC Mandi Ticker + Advisor Tip */}
          <div className="fd-sidebar-col">
            <div className="fd-card fd-mandi-card">
              <div className="fd-mandi-header">
                <div className="fd-mh-left">
                  <span className="fd-live-radar">●</span>
                  <span className="fd-mh-title">{lang === 'gu' ? 'નજીકની APMC ના લાઈવ ભાવ' : 'Live Nearby APMC Rates'}</span>
                </div>
                <span className="fd-today-badge">{lang === 'gu' ? 'લાઈવ ડેટા' : 'Live DB'}</span>
              </div>
              <div className="fd-mandi-district">
                {lang === 'gu' ? `તમારા જિલ્લા મુજબ: ${farmerDistrictLabel}` : `District Focus: ${farmerDistrictLabel}`}
              </div>

              {topApmc && (
                <div className="fd-mandi-alert">
                  <span className="alert-star">⭐</span>
                  <span>
                    {getApmcYardLabel(topApmc.apmc, farmerDistrict, lang)} • {translateCropName(topApmc.commodity, lang)}:{' '}
                    {formatPrice(Math.round((topApmc.modalPrice || 0) / 5), lang === 'gu')}/{lang === 'gu' ? 'મણ' : '20kg'}{' '}
                    ({topApmc.trend === 'up' ? (lang === 'gu' ? '▲ તેજી' : '▲ Up') : (lang === 'gu' ? '● સ્થિર' : '● Steady')})
                  </span>
                </div>
              )}

              <div className="fd-mandi-table">
                <div className="fd-mt-head">
                  <span>{lang === 'gu' ? 'પાક / યાર્ડ' : 'Commodity / APMC'}</span>
                  <span>{lang === 'gu' ? 'ભાવ (૨૦ કિલો / મણ)' : 'Min-Max (20kg)'}</span>
                </div>

                {apmcRates.slice(0, 5).map((rate, i) => {
                  const min20 = Math.round((rate.minPrice || rate.modalPrice || 0) / 5);
                  const max20 = Math.round((rate.maxPrice || rate.modalPrice || 0) / 5);
                  const dots = ['green', 'orange', 'yellow', 'purple'];
                  return (
                    <div key={rate._id || i} className="fd-mt-row">
                      <div className="fd-mt-item">
                        <span className={`crop-dot ${dots[i % dots.length]}`}></span>
                        <div>
                          <strong>{translateCropName(rate.commodity, lang)}</strong>
                          <span className="crop-mandi-sub">{getApmcYardLabel(rate.apmc, farmerDistrict, lang)}</span>
                        </div>
                      </div>
                      <div className="fd-mt-price">
                        <strong>{formatPrice(min20, lang === 'gu')} - {formatPrice(max20, lang === 'gu')}</strong>
                        <span className={rate.trend === 'down' ? 'rate-down' : rate.trend === 'up' ? 'rate-up' : 'rate-steady'}>
                          {rate.trend === 'up'
                            ? `▲ +${formatDigits(rate.trendPercent || 1.5, lang === 'gu')}%`
                            : rate.trend === 'down'
                            ? `▼ -${formatDigits(rate.trendPercent || 1, lang === 'gu')}%`
                            : (lang === 'gu' ? 'સ્થિર' : 'Steady')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Link to="/prices" className="fd-mandi-more-link">
                📈 {lang === 'gu' ? 'તમામ ૩૩ જિલ્લાના ભાવ પત્રક જુઓ →' : 'View Full APMC Daily Sheet →'}
              </Link>
            </div>

            {/* Dynamic Advisor Tip Card */}
            <div className="fd-card fd-advisor-card">
              <div className="fd-advisor-top">
                <span className="adv-icon">💡</span>
                <span className="adv-title">{lang === 'gu' ? 'કિસાન સલાહકાર ટિપ' : 'Agri Advisor Tip'}</span>
              </div>
              <p className="fd-advisor-body">
                {recentCrops[0] && stats.highestBidPer20kg > 0
                  ? (lang === 'gu'
                      ? `તમારા પાક પર હાલમાં ${formatPrice(stats.highestBidPer20kg, true)}/મણ સુધીની બોલી મળી છે. ચકાસાયેલ વેપારીઓ સાથે RTGS એસ્ક્રો દ્વારા સુરક્ષિત સોદો કરી શકો છો.`
                      : `You have active trader bids up to ${formatPrice(stats.highestBidPer20kg, false)}/20kg. Review offers and finalize safely via 24-hour RTGS escrow.`)
                  : (lang === 'gu'
                      ? 'વધુ વેપારીઓ સુધી પહોંચવા પાકના ઓછામાં ઓછા ૩-૪ સ્પષ્ટ ફોટા અપલોડ કરો અને નજીકના APMC ભાવ મુજબ દર રાખો.'
                      : 'Upload 3-4 clear crop photos and benchmark rates with nearby APMC yards to receive faster trader bids.')}
              </p>
              <a href="tel:1800543388" className="fd-advisor-cta">
                📞 {lang === 'gu' ? 'કૃષિ નિષ્ણાત સાથે વાત કરો (૧૮૦૦-૫૪૩-૩૮૮)' : 'Talk to Agri Specialist (1800-543-388)'}
              </a>
            </div>
          </div>
        </div>

        {/* 4. Bottom Full-Width Section: Real Pending Offers & Inquiries */}
        <div className="fd-card fd-deals-card">
          <div className="fd-deals-header">
            <div className="fd-dh-left">
              <span className="fd-dh-icon">🤝</span>
              <div>
                <div className="fd-dh-title-row">
                  <h2 className="fd-dh-title">{lang === 'gu' ? 'તાજેતરની વેપારી ઓફર્સ અને ડીલ્સ' : 'Recent Trader Offers & Deals'}</h2>
                  <span className="fd-dh-badge orange">
                    {formatDigits(stats.pendingOffersCount, lang === 'gu')} {lang === 'gu' ? 'નિર્ણયાધીન' : 'Pending'}
                  </span>
                </div>
                <p className="fd-dh-sub">
                  {lang === 'gu'
                    ? 'ચકાસાયેલ વેપારીઓ તરફથી મળેલી ઓફર્સ પર સીધો સ્વીકાર, કાઉન્ટર અથવા ડીલ રૂમમાં ચેટ કરો.'
                    : 'Accept, counter or negotiate directly on real buyer offers stored in MongoDB.'}
                </p>
              </div>
            </div>
          </div>

          {deals.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
              <p style={{ marginBottom: '1rem' }}>
                {lang === 'gu'
                  ? 'હજી સુધી કોઈ ઑફર આવી નથી. તમે નજીકના વેપારીઓને સીધી ડીલ પ્રપોઝલ પણ મોકલી શકો છો.'
                  : 'No trader offers yet. You can directly propose deals to verified traders in the directory.'}
              </p>
              <Link to="/farmer/traders" className="deal-btn-accept" style={{ textDecoration: 'none', display: 'inline-block' }}>
                🏭 {lang === 'gu' ? 'વેપારીઓ જુઓ' : 'Browse Verified Traders'}
              </Link>
            </div>
          ) : (
            <div className="fd-deals-grid">
              {deals.map((deal) => {
                const traderFirm = lang === 'gu'
                  ? (deal.trader?.companyName || deal.trader?.name || 'વેપારી')
                  : (deal.trader?.companyNameEn || deal.trader?.nameEn || deal.trader?.name || 'Trader');
                const tag = traderFirm.slice(0, 2).toUpperCase();
                const isAccepted = deal.status === 'Accepted' || deal.status === 'Completed';
                const isRejected = deal.status === 'Rejected';

                return (
                  <div key={deal._id} className={`fd-deal-box ${isAccepted ? 'accepted' : ''}`}>
                    <div className="deal-box-header">
                      <div className="deal-trader-meta">
                        <span className="trader-avatar-tag">{tag}</span>
                        <div>
                          <strong className="trader-name">
                            {traderFirm} <span className="v-tick">✓</span>
                          </strong>
                          <span className="trader-addr">
                            {getDistrictLabel(deal.trader?.district || 'Gujarat', lang)} • {deal.trader?.apmcLicense || 'APMC'}
                          </span>
                        </div>
                      </div>
                      <span className="deal-time">
                        {formatDigits(new Date(deal.createdAt).toLocaleDateString(lang === 'gu' ? 'gu-IN' : 'en-IN'), lang === 'gu')}
                      </span>
                    </div>

                    <div className="deal-metrics-block">
                      <div className="dm-row">
                        <span className="dm-label">{lang === 'gu' ? 'લક્ષિત પાક:' : 'Crop & Qty:'}</span>
                        <strong className="dm-val">
                          {lang === 'gu' ? (deal.cropNameGu || translateCropName(deal.cropName, 'gu')) : translateCropName(deal.cropName, 'en')} (
                          {formatDigits(deal.quantity, lang === 'gu')} {getWeightUnitLabel(deal.quantityUnit || 'quintal', lang)})
                        </strong>
                      </div>
                      <div className="dm-row">
                        <span className="dm-label">{lang === 'gu' ? 'વેપારીની ઓફર:' : 'Offer Rate:'}</span>
                        <strong className="dm-val text-green-bold">
                          {formatPrice(deal.counterPricePer20kg || deal.bidPer20kg, lang === 'gu')} / {lang === 'gu' ? 'મણ' : '20kg'}
                        </strong>
                      </div>
                      <div className="dm-row">
                        <span className="dm-label">{lang === 'gu' ? 'કુલ રકમ:' : 'Total Amount:'}</span>
                        <strong className="dm-val">{formatPrice(deal.totalAmount || 0, lang === 'gu')}</strong>
                      </div>
                    </div>

                    {deal.message && (
                      <div className="deal-msg-box">
                        <span className="quote-sym">💬</span>
                        <p className="deal-msg-text">"{deal.message}"</p>
                      </div>
                    )}

                    <div className="deal-actions-row">
                      {isAccepted ? (
                        <div className="deal-accepted-pill">
                          ✓ {lang === 'gu' ? 'ડીલ સ્વીકારાઈ • કોન્ટ્રાક્ટ સક્રિય' : 'Deal Accepted • In Progress'}
                        </div>
                      ) : isRejected ? (
                        <div className="deal-accepted-pill" style={{ background: '#fee2e2', color: '#991b1b' }}>
                          ✕ {lang === 'gu' ? 'નામંજૂર કરાયેલ' : 'Declined'}
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="deal-btn-accept"
                            disabled={respondingId === deal._id}
                            onClick={() => handleAcceptDeal(deal)}
                          >
                            {respondingId === deal._id ? '...' : `✓ ${lang === 'gu' ? 'સ્વીકારો' : 'Accept Deal'}`}
                          </button>
                          <button
                            type="button"
                            className="deal-btn-counter"
                            onClick={() => navigate(deal.conversation ? `/farmer/messages?conv=${deal.conversation}` : '/farmer/messages')}
                          >
                            ⇄ {lang === 'gu' ? 'કાઉન્ટર' : 'Counter'}
                          </button>
                          <button
                            type="button"
                            className="deal-btn-chat"
                            onClick={() => navigate(deal.conversation ? `/farmer/messages?conv=${deal.conversation}` : '/farmer/messages')}
                            title="Open Deal Room"
                          >
                            💬
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="fd-deals-footer">
            <span className="df-secure-text">
              🛡️ {lang === 'gu' ? 'તમામ વ્યવહાર ગુજરાત APMC કાયદા હેઠળ સુરક્ષિત છે.' : 'All deals protected under Gujarat APMC escrow guidelines.'}
            </span>
            <Link to="/farmer/messages" className="df-all-deals-link">
              {lang === 'gu' ? 'ડીલ રૂમમાં બધી ચેટ્સ જુઓ →' : 'Open Full Deal Room →'}
            </Link>
          </div>
        </div>

      </div>

      {/* Real Offers Modal Drawer for Selected Crop */}
      {selectedOfferCrop && (
        <div className="fd-modal-overlay" onClick={() => setSelectedOfferCrop(null)}>
          <div className="fd-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="fd-mc-header">
              <h3>{lang === 'gu' ? `${selectedOfferCrop.titleGu || selectedOfferCrop.title} - મળેલી ઑફર્સ` : `Offers for ${selectedOfferCrop.title}`}</h3>
              <button type="button" className="fd-mc-close" onClick={() => setSelectedOfferCrop(null)}>✕</button>
            </div>
            <div className="fd-mc-body">
              {(selectedOfferCrop.offersList || []).length === 0 ? (
                <p style={{ color: '#64748b' }}>
                  {lang === 'gu'
                    ? 'આ પાક પર હજી સુધી કોઈ વેપારીની બોલી આવી નથી. નજીકના વેપારીઓને સીધી ઑફર મોકલી શકો છો.'
                    : 'No trader bids received on this crop yet. You can propose a deal directly to verified traders.'}
                </p>
              ) : (
                selectedOfferCrop.offersList.map((o) => {
                  const tName = lang === 'gu'
                    ? (o.trader?.companyName || o.trader?.name || 'વેપારી')
                    : (o.trader?.companyNameEn || o.trader?.nameEn || o.trader?.name || 'Trader');
                  return (
                    <div key={o._id} className="fd-modal-offer-item" style={{ marginBottom: '10px' }}>
                      <div>
                        <strong>{tName} ({getDistrictLabel(o.trader?.district || 'Gujarat', lang)})</strong>
                        <div>
                          {formatPrice(o.counterPricePer20kg || o.bidPer20kg, lang === 'gu')}/{lang === 'gu' ? 'મણ' : '20kg'} •{' '}
                          {formatDigits(o.quantity, lang === 'gu')} {getWeightUnitLabel(o.quantityUnit || 'quintal', lang)} •{' '}
                          <strong>{translateStatus(o.status, lang)}</strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="deal-btn-accept"
                        onClick={() => {
                          setSelectedOfferCrop(null);
                          navigate(o.conversation ? `/farmer/messages?conv=${o.conversation}` : '/farmer/messages');
                        }}
                      >
                        {lang === 'gu' ? 'ડીલ રૂમ ખોલો' : 'Open Deal Room'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FarmerDashboard;
