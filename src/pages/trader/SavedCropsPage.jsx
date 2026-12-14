import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  getSavedCrops,
  removeSavedCrop,
  toggleSavedAlert,
  createOffer,
  createConversation,
} from '../../services/api';
import { getDistrictLabel, getTalukaLabel } from '../../data/gujaratLocations';
import {
  translateCropName,
  translateGrade,
  translateStatus,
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
import './SavedCropsPage.css';

export default function SavedCropsPage() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isGu = lang === 'gu';

  const [savedItems, setSavedItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [showOnlyDrops, setShowOnlyDrops] = useState(false);

  // Offer Modal & Call Modal
  const [offerModalItem, setOfferModalItem] = useState(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerQty, setOfferQty] = useState('');
  const [offerUnit, setOfferUnit] = useState('quintal');
  const [submittingOffer, setSubmittingOffer] = useState(false);
  const [callModalItem, setCallModalItem] = useState(null);

  const loadWatchlist = useCallback(async (showSpinner = false) => {
    try {
      if (showSpinner) setLoading(true);
      const res = await getSavedCrops();
      const list = Array.isArray(res.data?.savedCrops) ? res.data.savedCrops : [];
      setSavedItems(list.filter((s) => s.crop));
    } catch {
      toast.error(isGu ? 'વોચલિસ્ટ લોડ કરવામાં ભૂલ થઈ' : 'Failed to load saved crops');
    } finally {
      setLoading(false);
    }
  }, [isGu]);

  useEffect(() => {
    Promise.resolve().then(() => loadWatchlist(false));
  }, [loadWatchlist]);

  const handleRemove = async (saved) => {
    try {
      await removeSavedCrop(saved._id);
      setSavedItems((prev) => prev.filter((item) => item._id !== saved._id));
      const c = saved.crop;
      const title = isGu
        ? c?.titleGu || translateCropName(c?.category || c?.title, 'gu')
        : c?.title || translateCropName(c?.category || c?.titleGu, 'en');
      toast.success(
        isGu ? `${title} વોચલિસ્ટમાંથી દૂર કરવામાં આવ્યો` : `${title} removed from Watchlist`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'દૂર કરવામાં ભૂલ થઈ' : 'Failed to remove'));
    }
  };

  const handleToggleAlert = async (saved) => {
    try {
      const nextVal = !saved.alertOnPriceChange;
      await toggleSavedAlert(saved._id, nextVal);
      setSavedItems((prev) =>
        prev.map((item) =>
          item._id === saved._id ? { ...item, alertOnPriceChange: nextVal } : item
        )
      );
      toast.success(
        nextVal
          ? isGu
            ? '🔔 ભાવ ઘટાડા એલર્ટ ચાલુ કરાયું'
            : '🔔 Price drop alert enabled'
          : isGu
          ? '🔕 ભાવ એલર્ટ બંધ કરાયું'
          : '🔕 Price alert muted'
      );
    } catch {
      toast.error(isGu ? 'એલર્ટ અપડેટ નિષ્ફળ' : 'Failed to update alert');
    }
  };

  const handleOpenOfferModal = (saved) => {
    const c = saved.crop;
    const rate = saved.currentPer20 || c?.pricePer20kg || Math.round((c?.pricePerQuintal || 0) / 5) || 1000;
    const rawQty = Number(c?.remainingQuantity ?? c?.quantity ?? 10);
    const rawUnit = c?.quantityUnit || 'quintal';
    setOfferModalItem(saved);
    setOfferPrice(String(rate));
    setOfferQty(String(rawQty));
    setOfferUnit(rawUnit);
  };

  const handleSubmitOffer = async (e) => {
    e.preventDefault();
    if (!offerModalItem?.crop || Number(offerPrice) <= 0 || Number(offerQty) <= 0) {
      toast.error(isGu ? 'કૃપા કરીને માન્ય ભાવ અને જથ્થો દાખલ કરો' : 'Please enter valid price and quantity');
      return;
    }
    const c = offerModalItem.crop;
    try {
      setSubmittingOffer(true);
      const unitLblGu = getWeightUnitLabel(offerUnit, 'gu');
      const unitLblEn = getWeightUnitLabel(offerUnit, 'en');
      const res = await createOffer({
        cropId: c._id,
        cropName: c.title || translateCropName(c.category, 'en'),
        cropNameGu: c.titleGu || translateCropName(c.category, 'gu'),
        quantity: Number(offerQty),
        quantityUnit: offerUnit,
        bidPer20kg: Number(offerPrice),
        message: isGu
          ? `વોચલિસ્ટ પરથી ઓફર: ${formatNumber(offerQty, true)} ${unitLblGu} @ ${formatPrice(offerPrice, true)}/મણ`
          : `Offer from Watchlist: ${offerQty} ${unitLblEn} @ ${formatPrice(offerPrice, false)}/20kg`,
      });

      toast.success(
        isGu
          ? '✅ તમારી સત્તાવાર ઓફર ખેડૂતને મોકલાઈ ગઈ છે!'
          : '✅ Your formal offer has been sent to the farmer!'
      );
      setOfferModalItem(null);
      const convId = res.data?.conversation?._id || res.data?.offer?.conversation;
      navigate(convId ? `/buyer/messages?conv=${convId}` : '/buyer/messages');
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'ઓફર મોકલવામાં ભૂલ થઈ' : 'Offer failed'));
    } finally {
      setSubmittingOffer(false);
    }
  };

  const handleOpenChat = async (crop) => {
    if (!crop?.farmer?._id) {
      navigate('/buyer/messages');
      return;
    }
    try {
      const res = await createConversation({ recipientId: crop.farmer._id, cropId: crop._id });
      const convId = res.data?.conversation?._id;
      navigate(convId ? `/buyer/messages?conv=${convId}` : '/buyer/messages');
    } catch {
      navigate('/buyer/messages');
    }
  };

  const handleExport = () => {
    if (savedItems.length === 0) {
      toast.error(isGu ? 'એક્સપોર્ટ કરવા માટે કોઈ સેવ કરેલ પાક નથી' : 'No saved crops to export');
      return;
    }
    const headers = 'Lot ID,Crop,Farmer,Location,Price(Rs/20kg),Quantity,Unit,Status\n';
    const rows = savedItems
      .map((saved) => {
        const c = saved.crop;
        const cropName = isGu
          ? c.titleGu || translateCropName(c.category, 'gu')
          : c.title || translateCropName(c.category, 'en');
        const farmerName = isGu ? c.farmer?.name || '' : c.farmer?.nameEn || c.farmer?.name || '';
        const loc = [isGu ? c.villageGu || c.village : c.village, getDistrictLabel(c.district, lang)]
          .filter(Boolean)
          .join(' ');
        return `"${c.lotId || c._id}","${cropName}","${farmerName}","${loc}","${saved.currentPer20 || c.pricePer20kg || 0}","${c.quantity}","${c.quantityUnit || 'quintal'}","${c.status}"`;
      })
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Watchlist_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(isGu ? 'વોચલિસ્ટ CSV ફાઇલ ડાઉનલોડ થઈ!' : 'Watchlist exported to CSV!');
  };

  // Dynamic category tabs built from actual saved crops
  const categoryStats = useMemo(() => {
    const map = {};
    savedItems.forEach((s) => {
      const cat = String(s.crop?.category || 'Other');
      map[cat] = (map[cat] || 0) + 1;
    });
    return Object.entries(map);
  }, [savedItems]);

  const priceDropsCount = useMemo(
    () => savedItems.filter((s) => Number(s.priceDiff20 || 0) < 0).length,
    [savedItems]
  );

  // Filter & sort
  const filtered = useMemo(() => {
    const list = savedItems.filter((saved) => {
      const c = saved.crop;
      if (!c) return false;
      if (showOnlyDrops && Number(saved.priceDiff20 || 0) >= 0) return false;
      if (selectedCategory !== 'all' && String(c.category || 'Other') !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const text = [
          c.title,
          c.titleGu,
          c.category,
          c.lotId,
          c.farmer?.name,
          c.farmer?.nameEn,
          c.district,
          c.village,
          c.villageGu,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price_changes') {
      sorted.sort((a, b) => Number(a.priceDiff20 || 0) - Number(b.priceDiff20 || 0));
    } else if (sortBy === 'price_asc') {
      sorted.sort((a, b) => Number(a.currentPer20 || 0) - Number(b.currentPer20 || 0));
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => Number(b.currentPer20 || 0) - Number(a.currentPer20 || 0));
    } else {
      sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }
    return sorted;
  }, [savedItems, showOnlyDrops, selectedCategory, searchQuery, sortBy]);

  // Portfolio summary over real saved items
  const portfolioSummary = useMemo(() => {
    let totalQtl = 0;
    let totalVal = 0;
    savedItems.forEach((s) => {
      const c = s.crop;
      if (!c || c.status === 'Sold') return;
      const q = convertToQuintals(c.remainingQuantity ?? c.quantity ?? 0, c.quantityUnit || 'quintal');
      const r20 = s.currentPer20 || c.pricePer20kg || Math.round((c.pricePerQuintal || 0) / 5);
      totalQtl += q;
      totalVal += q * 5 * r20;
    });
    return { totalQtl: Math.round(totalQtl), totalVal: Math.round(totalVal) };
  }, [savedItems]);

  const firmTitle = formatDigits(
    isGu
      ? user?.companyName || user?.name || 'વેપારી એકાઉન્ટ'
      : user?.companyNameEn || user?.nameEn || user?.companyName || user?.name || 'Trader Account',
    isGu
  );

  return (
    <div className="saved-crops-page">
      {/* Top Breadcrumb */}
      <div className="saved-breadcrumb-strip">
        <div className="saved-breadcrumb-container">
          <span className="saved-breadcrumb-text">
            {isGu ? '🏷️ વેપારી પ્રાયોરિટી વૉચલિસ્ટ' : '🏷️ Trader Priority Watchlist'}
          </span>
          <span className="saved-trader-id">
            ● {firmTitle}
            {user?.apmcLicense ? ` (${formatDigits(user.apmcLicense, isGu)})` : ''}
          </span>
        </div>
      </div>

      <div className="saved-main-container">
        {/* Page Title & Top Actions */}
        <div className="saved-title-bar">
          <div className="saved-title-left">
            <h1 className="saved-main-title">
              {isGu ? 'સેવ કરેલા પાકની યાદી (વોચલિસ્ટ)' : 'Saved Crops Watchlist'}
            </h1>
            <p className="saved-main-subtitle">
              {isGu
                ? 'તમે પછીથી ખરીદવા અથવા ભાવ સરખામણી માટે સાચવેલા લાઇવ ખેડૂત લોટ્સ'
                : 'Live farmer lots you bookmarked for rate tracking and quick bidding'}
            </p>
          </div>
          <div className="saved-title-actions">
            <button type="button" className="saved-action-btn export-btn" onClick={handleExport}>
              📥 {isGu ? 'CSV એક્સપોર્ટ' : 'Export CSV'}
            </button>
            <Link to="/buyer/browse" className="saved-action-btn bulk-bid-btn" style={{ textDecoration: 'none' }}>
              🔍 {isGu ? 'વધુ પાક શોધો' : 'Browse More Lots'}
            </Link>
          </div>
        </div>

        {/* Dynamic Price Drop Banner (only highlighted when drops exist, or clean status summary) */}
        <div className="saved-price-drop-banner">
          <div className="saved-banner-left">
            <div className="saved-banner-badge">
              <span className="drop-arrow-icon">📉</span>
              <strong>{isGu ? 'ભાવ મોનિટરિંગ અને એલર્ટ' : 'LIVE RATE TRACKER'}</strong>
            </div>
            <h3 className="saved-banner-headline">
              {priceDropsCount > 0
                ? isGu
                  ? `તમારા ${formatNumber(priceDropsCount, true)} સેવ કરેલા પાકના ભાવમાં ખેડૂતે ઘટાડો કર્યો છે!`
                  : `Farmers reduced asking prices on ${priceDropsCount} of your saved lots!`
                : isGu
                ? 'તમારા બધા સેવ કરેલા પાકના લાઇવ ભાવ અને સ્ટોક સ્ટેટસ અહીં ટ્રેક થાય છે.'
                : 'Live asking price changes and stock status across your saved lots are tracked here.'}
            </h3>
          </div>
          {priceDropsCount > 0 && (
            <div className="saved-banner-right">
              <button
                type="button"
                className={`view-drops-btn ${showOnlyDrops ? 'active-filter' : ''}`}
                onClick={() => setShowOnlyDrops(!showOnlyDrops)}
              >
                {showOnlyDrops
                  ? isGu
                    ? 'બધા પાક જુઓ'
                    : 'View All Crops'
                  : isGu
                  ? 'ઘટાડેલા પાક જુઓ'
                  : 'View Price Drops'}
              </button>
            </div>
          )}
        </div>

        {/* Filter Chips Bar & Search/Sort */}
        <div className="saved-controls-bar">
          <div className="saved-filter-chips">
            <button
              type="button"
              className={`filter-chip ${selectedCategory === 'all' && !showOnlyDrops ? 'active' : ''}`}
              onClick={() => {
                setSelectedCategory('all');
                setShowOnlyDrops(false);
              }}
            >
              {isGu
                ? `બધા સેવ કરેલા (${formatNumber(savedItems.length, true)})`
                : `All Saved (${savedItems.length})`}
            </button>
            {categoryStats.map(([cat, count]) => (
              <button
                type="button"
                key={cat}
                className={`filter-chip ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {translateCropName(cat, lang)} ({formatNumber(count, isGu)})
              </button>
            ))}
          </div>

          <div className="saved-search-sort-group">
            <div className="saved-search-box">
              <span className="search-icon">🔍</span>
              <input
                type="text"
                placeholder={isGu ? 'પાક, ખેડૂત અથવા ગામ શોધો...' : 'Search crop, farmer or village...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="saved-sort-dropdown">
              <label>{isGu ? 'સોર્ટ:' : 'Sort:'}</label>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="latest">{isGu ? 'તાજેતરમાં સેવ કરેલ' : 'Recently Saved'}</option>
                <option value="price_changes">{isGu ? 'ભાવમાં ઘટાડો પ્રથમ' : 'Price Drops First'}</option>
                <option value="price_asc">{isGu ? 'સૌથી ઓછો ભાવ' : 'Price: Low to High'}</option>
                <option value="price_desc">{isGu ? 'સૌથી વધુ ભાવ' : 'Price: High to Low'}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Watchlist Cards List */}
        <div className="saved-cards-list">
          {loading ? (
            <div className="saved-empty-state">
              <p>{isGu ? 'સેવ કરેલા પાક લોડ થઈ રહ્યા છે...' : 'Loading your watchlist...'}</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="saved-empty-state">
              <div className="empty-icon">🔖</div>
              <h3>{isGu ? 'વોચલિસ્ટમાં કોઈ પાક મળ્યો નથી' : 'No saved crops in watchlist'}</h3>
              <p>
                {isGu
                  ? 'બલ્ક માર્કેટપ્લેસમાંથી તમને ગમતા પાક લોટ્સ "સેવ કરો" બટનથી અહીં ઉમેરો.'
                  : 'Bookmark crops from the Bulk Marketplace to monitor prices and bid fast.'}
              </p>
              <Link
                to="/buyer/browse"
                className="saved-action-btn bulk-bid-btn"
                style={{ display: 'inline-block', textDecoration: 'none', marginTop: 10 }}
              >
                {isGu ? '🌾 બલ્ક માર્કેટપ્લેસ જુઓ' : '🌾 Browse Bulk Marketplace'}
              </Link>
            </div>
          ) : (
            filtered.map((saved) => {
              const crop = saved.crop;
              const isSold = crop.status === 'Sold';
              const isNegotiation = crop.status === 'In Negotiation';
              const diff20 = Number(saved.priceDiff20 || 0);
              const isPriceDrop = diff20 < 0;
              const current20 =
                saved.currentPer20 || crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5);
              const cropTitle = getCropDisplayTitle(crop, lang);
              const farmerName = getPersonDisplayName(crop.farmer, lang, 'Farmer', 'ખેડૂત');
              const villageText = isGu ? crop.villageGu || crop.village : crop.village;
              const talukaText = getTalukaLabel(crop.taluka, crop.district, lang);
              const districtText = getDistrictLabel(crop.district, lang);
              const locationLine = [villageText, talukaText, districtText].filter(Boolean).join(', ');
              const rawQty = crop.remainingQuantity ?? crop.quantity ?? 0;
              const qtlVal = Math.round(convertToQuintals(rawQty, crop.quantityUnit || 'quintal'));
              const manVal = Math.round(convertToMaunds(rawQty, crop.quantityUnit || 'quintal'));
              const estTotalVal = manVal * current20;
              const fallbackImg = getCropCategoryFallbackImg(crop.category);

              return (
                <div
                  key={saved._id}
                  className={`saved-crop-card ${isSold ? 'sold-out-card' : ''} ${
                    isPriceDrop ? 'price-dropped-card' : ''
                  }`}
                >
                  {isPriceDrop && (
                    <div className="card-top-alert-strip">
                      <span>
                        📉{' '}
                        {isGu
                          ? `ભાવ ઘટાડો: ${formatPrice(Math.abs(diff20), true)}/મણ (સેવ કરતી વખતે: ${formatPrice(saved.savedPer20, true)})`
                          : `Price Dropped: -${formatPrice(Math.abs(diff20), false)}/20kg (Was ${formatPrice(saved.savedPer20, false)})`}
                      </span>
                    </div>
                  )}

                  <div className="saved-card-body">
                    {/* Left: Thumbnail & Badges */}
                    <div className="saved-card-thumbnail-col">
                      <div className="thumbnail-wrapper">
                        <img
                          src={resolveMediaUrl(crop.photos?.[0], fallbackImg)}
                          alt={cropTitle}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = fallbackImg;
                          }}
                        />
                        {isSold && (
                          <span className="sold-overlay-pill">{isGu ? 'વેચાઈ ગયો' : 'Sold Out'}</span>
                        )}
                        {!isSold && (
                          <span className="card-grade-badge">
                            {translateGrade(crop.grade || 'Grade A', lang)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Middle: Details & Metrics */}
                    <div className="saved-card-details-col">
                      <div className="card-meta-row">
                        <span className={`badge-tag ${isSold ? 'red-tag' : isNegotiation ? 'orange-tag' : 'teal-tag'}`}>
                          ● {translateStatus(crop.status || 'Active', lang)}
                        </span>
                        {(crop.farmer?.verified712 || crop.farmer?.isVerified) && (
                          <span className="badge-tag green-tag">
                            {isGu ? '🛡️ વેરિફાઇડ ૭/૧૨' : '🛡️ Verified 7/12'}
                          </span>
                        )}
                        <button
                          type="button"
                          className="badge-tag info-tag"
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleToggleAlert(saved)}
                        >
                          {saved.alertOnPriceChange
                            ? isGu
                              ? '🔔 ભાવ એલર્ટ ચાલુ'
                              : '🔔 Price Alert On'
                            : isGu
                            ? '🔕 એલર્ટ બંધ'
                            : '🔕 Alert Off'}
                        </button>
                      </div>

                      <div className="card-title-row">
                        <Link to={`/buyer/crop/${crop._id}`} style={{ textDecoration: 'none' }}>
                          <h2 className={`card-crop-name ${isSold ? 'strikethrough-title' : ''}`}>
                            {cropTitle}
                          </h2>
                        </Link>
                      </div>

                      <div className="card-farmer-info-row">
                        <span className="farmer-name">👤 {farmerName}</span>
                        <span className="farmer-location">📍 {locationLine}</span>
                      </div>

                      <div className="card-lot-info-row">
                        <span className="lot-id">
                          {isGu ? 'લૉટ ID:' : 'Lot ID:'}{' '}
                          {formatDigits(crop.lotId || crop._id.slice(-6), isGu)}
                        </span>
                        {crop.variety && <span className="quick-spec">{formatDigits(crop.variety, isGu)}</span>}
                      </div>

                      <div className="card-metrics-grid">
                        <div className="metric-box">
                          <span className="metric-label">
                            {isGu ? 'ઉપલબ્ધ જથ્થો' : 'Available Volume'}
                          </span>
                          <span className="metric-value-primary">
                            {formatNumber(rawQty, isGu)} {getWeightUnitLabel(crop.quantityUnit || 'quintal', lang)}
                          </span>
                          <span className="metric-subtext">
                            ≈ {formatNumber(qtlVal, isGu)} {isGu ? 'ક્વિન્ટલ' : 'Qtl'} ({formatNumber(manVal, isGu)}{' '}
                            {isGu ? 'મણ' : 'Man'})
                          </span>
                        </div>

                        <div className="metric-box highlight-price">
                          <span className="metric-label">
                            {isGu ? 'વર્તમાન ભાવ' : 'Current Asking Rate'}
                          </span>
                          <div className="price-display-wrapper">
                            <span className="metric-value-primary price-val">
                              {formatPrice(current20, isGu)}{' '}
                              <span className="price-unit">{isGu ? '/મણ' : '/20kg'}</span>
                            </span>
                            {diff20 > 0 && (
                              <span className="price-rise-pill">
                                +{formatPrice(diff20, isGu)} {isGu ? '(વધારો)' : '(Up)'}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="metric-box">
                          <span className="metric-label">{isGu ? 'અંદાજિત કુલ મૂલ્ય' : 'Est. Lot Value'}</span>
                          <span className="metric-value-primary total-val">
                            {formatPrice(estTotalVal, isGu)}
                          </span>
                          <span className="metric-subtext green-sub">
                            {crop.isOrganic
                              ? isGu
                                ? '🌿 ઓર્ગેનિક લોટ'
                                : '🌿 Organic Produce'
                              : isGu
                              ? '🚛 સીધો ખેડૂત સોદો'
                              : '🚛 Direct Farm Deal'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Action Buttons */}
                    <div className="saved-card-actions-col">
                      {isSold ? (
                        <button
                          type="button"
                          className="card-btn secondary-btn"
                          onClick={() => navigate('/buyer/browse')}
                        >
                          🔍 {isGu ? 'સમાન અન્ય લોટ શોધો' : 'Find Similar Lots'}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="card-btn make-offer-btn"
                            onClick={() => handleOpenOfferModal(saved)}
                          >
                            ▷ {isGu ? 'ઓફર મોકલો' : 'Make Offer'}
                          </button>
                          <button
                            type="button"
                            className="card-btn chat-btn"
                            onClick={() => handleOpenChat(crop)}
                          >
                            💬 {isGu ? 'ખેડૂત ચેટ' : 'Chat'}
                          </button>
                          {crop.farmer?.mobile && (
                            <button
                              type="button"
                              className="card-btn call-farmer-btn"
                              onClick={() => setCallModalItem(saved)}
                            >
                              📞 {isGu ? 'કોલ કરો' : 'Call'}
                            </button>
                          )}
                        </>
                      )}

                      <button
                        type="button"
                        className="card-remove-btn"
                        onClick={() => handleRemove(saved)}
                      >
                        🗑️ {isGu ? 'દૂર કરો' : 'Remove'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Dynamic Portfolio Summary Bar */}
        <div className="watchlist-portfolio-summary-bar">
          <div className="summary-bar-icon-box">
            <span className="summary-icon">📊</span>
          </div>
          <div className="summary-bar-text-content">
            <span className="summary-section-label">
              {isGu ? 'વોચલિસ્ટ કુલ સારાંશ' : 'WATCHLIST PORTFOLIO SUMMARY'}
            </span>
            <h2 className="summary-headline">
              {isGu
                ? `સક્રિય વોચલિસ્ટ જથ્થો: ${formatNumber(portfolioSummary.totalQtl, true)} ક્વિન્ટલ | અંદાજિત કિંમત: ${formatPrice(portfolioSummary.totalVal, true)}`
                : `Active Watchlist Volume: ${formatNumber(portfolioSummary.totalQtl, false)} Quintals | Est. Value: ${formatPrice(portfolioSummary.totalVal, false)}`}
            </h2>
          </div>
          <Link
            to="/buyer/browse"
            className="summary-plan-btn"
            style={{ textDecoration: 'none' }}
          >
            {isGu ? '+ નવો પાક ઉમેરો' : '+ Add More Lots'}
          </Link>
        </div>
      </div>

      {/* --- MAKE OFFER MODAL --- */}
      {offerModalItem?.crop && (
        <div className="modal-backdrop" onClick={() => setOfferModalItem(null)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                📩{' '}
                {isGu
                  ? `${getCropDisplayTitle(offerModalItem.crop, 'gu')} માટે ઓફર`
                  : `Send Offer for ${getCropDisplayTitle(offerModalItem.crop, 'en')}`}
              </h3>
              <button type="button" className="modal-close-btn" onClick={() => setOfferModalItem(null)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmitOffer} className="modal-form">
              <div className="modal-lot-summary">
                <p>
                  <strong>{isGu ? 'ખેડૂત:' : 'Farmer:'}</strong>{' '}
                  {getPersonDisplayName(offerModalItem.crop.farmer, lang, 'Farmer', 'ખેડૂત')}{' '}
                  | <strong>{isGu ? 'વર્તમાન ભાવ:' : 'Current Ask:'}</strong>{' '}
                  {formatPrice(offerModalItem.currentPer20 || offerModalItem.crop.pricePer20kg || 0, isGu)}/
                  {isGu ? 'મણ' : '20kg'}
                </p>
              </div>

              <div className="form-group">
                <label>{isGu ? 'તમારો ઓફર ભાવ (₹ / ૨૦ કિગ્રા મણ) *' : 'Your Offer Price (₹ / 20kg) *'}</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={formatDigits(offerPrice, isGu)}
                  onChange={(e) => setOfferPrice(cleanNumericInput(e.target.value, true))}
                  placeholder={isGu ? 'દા.ત. ૧૦૦૦' : 'e.g. 1000'}
                  required
                />
              </div>

              <div className="form-group">
                <label>{isGu ? 'જરૂરી જથ્થો અને એકમ *' : 'Required Quantity & Weight Unit *'}</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={formatDigits(offerQty, isGu)}
                    onChange={(e) => setOfferQty(cleanNumericInput(e.target.value, true))}
                    placeholder={isGu ? 'દા.ત. ૫૦' : 'e.g. 50'}
                    style={{ flex: 1 }}
                    required
                  />
                  <select
                    value={offerUnit}
                    onChange={(e) => setOfferUnit(e.target.value)}
                    className="modal-select"
                    style={{ flex: 1 }}
                  >
                    {WEIGHT_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>
                        {isGu ? u.labelGu : u.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="field-hint">
                  ⚖️ {formatEquivalentWeights(offerQty || 0, offerUnit, isGu)}
                </span>
              </div>

              <div className="modal-calc-preview">
                <span>{isGu ? 'અંદાજિત કુલ સોદા રકમ:' : 'Est. Total Deal Value:'}</span>
                <strong>
                  {formatPrice(Math.round((Number(offerPrice) || 0) * convertToMaunds(offerQty || 0, offerUnit)), isGu)}
                </strong>
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setOfferModalItem(null)}
                >
                  {isGu ? 'રદ કરો' : 'Cancel'}
                </button>
                <button type="submit" className="modal-submit-btn" disabled={submittingOffer}>
                  {submittingOffer
                    ? isGu
                      ? 'મોકલાઈ રહ્યું છે...'
                      : 'Sending...'
                    : isGu
                    ? 'ઓફર ખેડૂતને મોકલો ▷'
                    : 'Send Offer ▷'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- CALL FARMER MODAL --- */}
      {callModalItem?.crop && (
        <div className="modal-backdrop" onClick={() => setCallModalItem(null)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📞 {isGu ? 'ખેડૂત સાથે સીધો સંપર્ક' : 'Direct Farmer Contact'}</h3>
              <button type="button" className="modal-close-btn" onClick={() => setCallModalItem(null)}>
                ✕
              </button>
            </div>
            <div className="modal-call-body">
              <div className="farmer-badge-card">
                <div className="farmer-avatar-circle">
                  {(callModalItem.crop.farmer?.name || 'F').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h4>{getPersonDisplayName(callModalItem.crop.farmer, lang, 'Farmer', 'ખેડૂત')}</h4>
                  <p>{getDistrictLabel(callModalItem.crop.district, lang)}</p>
                </div>
              </div>
              <div className="phone-display-box">
                <span className="phone-label">{isGu ? 'મોબાઇલ નંબર:' : 'Registered Mobile:'}</span>
                <span className="phone-number">{formatDigits(callModalItem.crop.farmer?.mobile || '', isGu)}</span>
              </div>
              <div className="modal-call-actions">
                <a href={`tel:${callModalItem.crop.farmer?.mobile}`} className="modal-submit-btn">
                  📞 {isGu ? 'ડાયરેક્ટ કોલ કરો' : 'Call Now'}
                </a>
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => {
                    const c = callModalItem.crop;
                    setCallModalItem(null);
                    handleOpenChat(c);
                  }}
                >
                  💬 {isGu ? 'ચેટ ખોલો' : 'Open Deal Chat'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
