import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { traderService, INITIAL_WATCHLIST } from '../../services/traderService';
import { formatNumber, formatPrice, formatDigits } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import './SavedCropsPage.css';

export default function SavedCropsPage() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isGu = lang === 'gu';

  const [watchlist, setWatchlist] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('price_changes');
  const [showOnlyDrops, setShowOnlyDrops] = useState(false);

  // Modals
  const [offerModalCrop, setOfferModalCrop] = useState(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerQty, setOfferQty] = useState('');
  const [callModalCrop, setCallModalCrop] = useState(null);
  const [showBulkBidModal, setShowBulkBidModal] = useState(false);
  const [showProcurementPlanModal, setShowProcurementPlanModal] = useState(false);

  useEffect(() => {
    loadWatchlist();
  }, [lang]);

  const loadWatchlist = () => {
    const list = traderService.getWatchlist();
    const merged = list.map((item, idx) => {
      const fb = INITIAL_WATCHLIST?.find((f) => f.id === item.id) || INITIAL_WATCHLIST?.[idx];
      return fb
        ? {
            ...fb,
            ...item,
            totalValLakhEn: fb.totalValLakhEn,
            farmerEn: fb.farmerEn,
            locationEn: fb.locationEn,
            quickInfoEn: fb.quickInfoEn,
            statusTagEn: fb.statusTagEn,
          }
        : item;
    });
    setWatchlist(merged);
  };

  const handleRemove = (item) => {
    traderService.removeFromWatchlist(item.id);
    loadWatchlist();
    const title = isGu ? (item.nameGu || item.nameEn) : (item.nameEn || item.nameGu);
    toast.success(
      isGu
        ? `${title} વોચલિસ્ટમાંથી દૂર કરવામાં આવ્યો`
        : `${title} removed from Watchlist`,
      { icon: '🗑️' }
    );
  };

  const handleOpenOfferModal = (item) => {
    setOfferModalCrop(item);
    setOfferPrice(item.currentPrice || item.oldPrice || 1700);
    setOfferQty('100');
  };

  const handleSubmitOffer = (e) => {
    e.preventDefault();
    if (!offerPrice || !offerQty) {
      toast.error(isGu ? 'કૃપા કરીને ભાવ અને જથ્થો દાખલ કરો' : 'Please enter price and quantity');
      return;
    }

    traderService.createDealOffer({
      cropId: offerModalCrop.cropId || offerModalCrop.id,
      lotId: `#${offerModalCrop.id}`,
      cropGu: offerModalCrop.nameGu,
      cropEn: offerModalCrop.nameEn,
      commodity: offerModalCrop.commodity,
      grade: offerModalCrop.statusTag || 'Grade A',
      volumeQtl: Number(offerQty),
      volumeMan: Number(offerQty) * 5,
      agreedPriceMan: Number(offerPrice),
      marketRateMan: offerModalCrop.currentPrice || 1700,
      totalDealValue: Number(offerPrice) * Number(offerQty) * 5,
      farmer: {
        name: offerModalCrop.farmerGu,
        village: offerModalCrop.locationGu,
        phone: offerModalCrop.phone || '+91 98254 XXXXX',
        rating: '4.9 ★',
      },
      status: 'pending',
    });

    toast.success(
      isGu
        ? 'તમારી સત્તાવાર ઓફર ખેડૂતને મોકલાઈ ગઈ છે!'
        : 'Your formal offer has been sent to the farmer!',
      { icon: '✅' }
    );
    setOfferModalCrop(null);
    navigate('/buyer/messages');
  };

  const handleExport = () => {
    const headers = 'Lot ID,Crop,Farmer,Location,Price(Rs/Man),Volume,Status\n';
    const rows = watchlist
      .map(
        (c) =>
          `"${c.id}","${isGu ? c.nameGu : (c.nameEn || c.nameGu)}","${c.farmerGu}","${c.locationGu}","${c.currentPrice}","${c.volumeGu}","${c.statusTag}"`
      )
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Watchlist_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(isGu ? 'વોચલિસ્ટ સફળતાપૂર્વક CSV ફાઇલમાં એક્સપોર્ટ થયું!' : 'Watchlist successfully exported to CSV!');
  };

  // Filter logic
  let filtered = watchlist.filter((crop) => {
    if (showOnlyDrops && (crop.priceDrop >= 0 || !crop.priceDrop)) {
      return false;
    }
    if (selectedCategory !== 'all') {
      if (selectedCategory === 'cotton' && crop.commodity !== 'cotton') return false;
      if (selectedCategory === 'groundnut' && crop.commodity !== 'groundnut') return false;
      if (selectedCategory === 'cumin' && crop.commodity !== 'cumin') return false;
      if (selectedCategory === 'other' && (crop.commodity === 'cotton' || crop.commodity === 'groundnut' || crop.commodity === 'cumin')) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = (crop.nameGu || '').toLowerCase().includes(q) || (crop.nameEn || '').toLowerCase().includes(q);
      const matchFarmer = (crop.farmerGu || '').toLowerCase().includes(q);
      const matchLoc = (crop.locationGu || '').toLowerCase().includes(q);
      const matchLot = (crop.id || '').toLowerCase().includes(q);
      if (!matchName && !matchFarmer && !matchLoc && !matchLot) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (sortBy === 'price_changes') {
      return (a.priceDrop || 0) - (b.priceDrop || 0);
    }
    if (sortBy === 'price_asc') {
      return (a.currentPrice || 0) - (b.currentPrice || 0);
    }
    if (sortBy === 'price_desc') {
      return (b.currentPrice || 0) - (a.currentPrice || 0);
    }
    return 0;
  });

  return (
    <div className="saved-crops-page">
      {/* Top Breadcrumb */}
      <div className="saved-breadcrumb-strip">
        <div className="saved-breadcrumb-container">
          <span className="saved-breadcrumb-text">
            {isGu ? '🏷️ ખરીદદાર પ્રાયોરિટી વૉચલિસ્ટ (/buyer/saved)' : '🏷️ Buyer Priority Watchlist (/buyer/saved)'}
          </span>
          <span className="saved-trader-id">
            ● {isGu ? 'વેપારી ID: BYR-GJ-૯૪૮૨૧ (સૌરાષ્ટ્ર ટ્રેડર્સ)' : 'Trader ID: BYR-GJ-94821 (Saurashtra Traders)'}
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
                ? 'વેપારીએ પાછળથી ખરીદવા અથવા ભાવ સરખામણી માટે સાચવી રાખેલા પાક'
                : 'Crops saved for later procurement or rate negotiation'}
            </p>
          </div>
          <div className="saved-title-actions">
            <button className="saved-action-btn export-btn" onClick={handleExport}>
              {isGu ? '📥 એક્સપોર્ટ (CSV/PDF)' : '📥 Export (CSV/PDF)'}
            </button>
            <button
              className="saved-action-btn bulk-bid-btn"
              onClick={() => setShowBulkBidModal(true)}
            >
              {isGu ? '🌿 સામૂહિક ઓફર (Bulk Bid)' : '🌿 Bulk Bid'}
            </button>
          </div>
        </div>

        {/* Price Drop Alert Banner */}
        <div className="saved-price-drop-banner">
          <div className="saved-banner-left">
            <div className="saved-banner-badge">
              <span className="drop-arrow-icon">📉</span>
              <strong>{isGu ? 'ભાવ ઘટાડા સૂચના (PRICE DROP)' : 'PRICE DROP ALERT'}</strong>
              <span className="banner-update-time">
                {isGu ? 'તાજી અપડેટ: ૧૨ મિનિટ પહેલાં' : 'Updated 12 mins ago'}
              </span>
            </div>
            <h3 className="saved-banner-headline">
              {isGu
                ? 'તમે સેવ કરેલા ૨ પાકના ભાવમાં ખેડૂતે ઘટાડો કર્યો છે! ઝડપથી ઓફર મોકલો.'
                : 'Farmers reduced prices for 2 of your saved crops! Send your offer quickly.'}
            </h3>
            <p className="saved-banner-desc">
              {isGu
                ? 'સૌરાષ્ટ્ર શંકર-૬ કપાસમાં -₹૨૦/મણ અને જી-૨૦ મગફળીમાં ખેડૂત સીધી વાટાઘાટો માટે ઉપલબ્ધ છે.'
                : 'Saurashtra Shankar-6 Cotton reduced by -₹20/man and G-20 Peanuts open for negotiation.'}
            </p>
          </div>
          <div className="saved-banner-right">
            <button
              className={`view-drops-btn ${showOnlyDrops ? 'active-filter' : ''}`}
              onClick={() => setShowOnlyDrops(!showOnlyDrops)}
            >
              {showOnlyDrops
                ? (isGu ? 'બધા પાક જુઓ' : 'View All Crops')
                : (isGu ? 'ઘટાડેલા પાક જુઓ' : 'View Price Drops')}
            </button>
          </div>
        </div>

        {/* Filter Chips Bar & Search/Sort */}
        <div className="saved-controls-bar">
          <div className="saved-filter-chips">
            <button
              className={`filter-chip ${selectedCategory === 'all' && !showOnlyDrops ? 'active' : ''}`}
              onClick={() => {
                setSelectedCategory('all');
                setShowOnlyDrops(false);
              }}
            >
              {isGu ? 'બધા સેવ કરેલા (૧૮)' : 'All Saved (18)'}
            </button>
            <button
              className={`filter-chip ${selectedCategory === 'cotton' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('cotton')}
            >
              {isGu ? 'કપાસ (૮)' : 'Cotton (8)'}
            </button>
            <button
              className={`filter-chip ${selectedCategory === 'groundnut' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('groundnut')}
            >
              {isGu ? 'મગફળી (૫)' : 'Groundnut (5)'}
            </button>
            <button
              className={`filter-chip ${selectedCategory === 'cumin' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('cumin')}
            >
              {isGu ? 'જીરૂ (૩)' : 'Cumin (3)'}
            </button>
            <button
              className={`filter-chip ${selectedCategory === 'other' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('other')}
            >
              {isGu ? 'અન્ય (૨)' : 'Other (2)'}
            </button>
          </div>

          <div className="saved-search-sort-group">
            <div className="saved-search-box">
              <span className="search-icon">🔍</span>
              <input
                type="text"
                placeholder={isGu ? 'પાક અથવા ખેડૂત શોધો...' : 'Search crop or farmer...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <span className="mic-icon" title={isGu ? 'વૉઇસ સર્ચ' : 'Voice Search'}>🎙️</span>
            </div>

            <div className="saved-sort-dropdown">
              <label>{isGu ? 'સોર્ટ:' : 'Sort:'}</label>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="price_changes">{isGu ? 'ભાવમાં ફેરફાર' : 'Price Changes First'}</option>
                <option value="price_asc">{isGu ? 'સૌથી ઓછો ભાવ' : 'Price: Low to High'}</option>
                <option value="price_desc">{isGu ? 'સૌથી વધુ ભાવ' : 'Price: High to Low'}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Status Indicator Sub-Row */}
        <div className="saved-status-subrow">
          <div className="saved-status-tags">
            <span className="status-indicator-tag green-dot">
              <span className="dot">●</span> {isGu ? '૪ સક્રિય લૉટ' : '4 Active Lots'}
            </span>
            <span className="status-indicator-tag orange-dot">
              <span className="dot">●</span> {isGu ? '૧ વાટાઘાટો હેઠળ' : '1 Under Negotiation'}
            </span>
            <span className="status-indicator-tag grey-dot">
              <span className="dot">●</span> {isGu ? '૧ વેચાઈ ગયો' : '1 Sold Out'}
            </span>
          </div>
          <div className="saved-last-updated-text">
            {isGu ? 'છેલ્લી તાજી માહિતી: આજે બપોરે ૦૨:૪૫ વાગ્યે' : 'Last updated: Today at 02:45 PM'}
          </div>
        </div>

        {/* Watchlist Cards List */}
        <div className="saved-cards-list">
          {filtered.length === 0 ? (
            <div className="saved-empty-state">
              <div className="empty-icon">🔖</div>
              <h3>{isGu ? 'કોઈ સાચવેલ પાક મળ્યો નથી' : 'No saved crops found'}</h3>
              <p>{isGu ? 'તમારા ફિલ્ટર અથવા શોધ માપદંડ બદલીને ફરીથી પ્રયાસ કરો.' : 'Try adjusting your search or filters.'}</p>
              <button
                className="saved-action-btn bulk-bid-btn"
                onClick={() => {
                  setSelectedCategory('all');
                  setShowOnlyDrops(false);
                  setSearchQuery('');
                }}
              >
                {isGu ? 'બધા પાક ફરીથી જુઓ' : 'View All Saved Crops'}
              </button>
            </div>
          ) : (
            filtered.map((item) => {
              const isSold = item.statusType === 'sold' || item.id === 'WHT-5501';
              const isPriceDrop = item.priceDrop < 0;
              const isNegotiation = item.statusType === 'negotiation';
              const cropTitle = isGu ? item.nameGu : (item.nameEn || item.nameGu);

              return (
                <div
                  key={item.id}
                  className={`saved-crop-card ${isSold ? 'sold-out-card' : ''} ${
                    isPriceDrop ? 'price-dropped-card' : ''
                  }`}
                >
                  {/* Top Alert if Price Drop */}
                  {isPriceDrop && (
                    <div className="card-top-alert-strip">
                      <span>{isGu ? '📉 ભાવ ઘટાડો: -₹૨૦/મણ (PRICE SLASHED)' : '📉 Price Dropped: -₹20/man (PRICE SLASHED)'}</span>
                    </div>
                  )}

                  <div className="saved-card-body">
                    {/* Left: Thumbnail & Badges */}
                    <div className="saved-card-thumbnail-col">
                      <div className="thumbnail-wrapper">
                        <img
                          src={
                            item.commodity === 'cotton'
                              ? '/crops/cotton.jpg'
                              : item.commodity === 'groundnut'
                              ? '/crops/groundnut.jpg'
                              : item.commodity === 'cumin'
                              ? '/crops/cumin.jpg'
                              : item.commodity === 'wheat'
                              ? '/crops/wheat.jpg'
                              : '/crops/mustard.jpg'
                          }
                          alt={cropTitle}
                          onError={(e) => {
                            e.target.src =
                              'https://images.unsplash.com/photo-1595855759920-86582396756a?w=400&auto=format&fit=crop&q=80';
                          }}
                        />
                        {isSold && <span className="sold-overlay-pill">{isGu ? 'સ્ટોક નથી' : 'Sold Out'}</span>}
                        {!isSold && (
                          <span className="card-grade-badge">
                            {item.grade || (item.commodity === 'groundnut' ? (isGu ? 'ગ્રેડ A+' : 'Grade A+') : (isGu ? 'ગ્રેડ A' : 'Grade A'))}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Middle: Details & 3-Column Metrics */}
                    <div className="saved-card-details-col">
                      {/* Meta Tags Row */}
                      <div className="card-meta-row">
                        {isSold ? (
                          <span className="badge-tag red-tag">{isGu ? '● વેચાઈ ગયો' : '● Sold Out'}</span>
                        ) : (
                          <>
                            <span className="badge-tag green-tag">
                              {isGu ? '🛡️ વેરિફાઇડ ૭/૧૨ & ૮-અ' : '🛡️ Verified 7/12 & 8-A'}
                            </span>
                            <span className="badge-tag teal-tag">
                              {isGu ? '● સક્રિય સ્ટોક' : '● Active Stock'}
                            </span>
                          </>
                        )}
                        {isNegotiation && (
                          <span className="badge-tag orange-tag">
                            {isGu ? '⚠️ ૧ ઓફર અંડર નેગોશિયેશન' : '⚠️ 1 Offer Under Negotiation'}
                          </span>
                        )}
                        {item.statusTag && !isSold && !isPriceDrop && (
                          <span className="badge-tag info-tag">
                            {isGu ? item.statusTag : (item.statusTagEn || item.statusTag)}
                          </span>
                        )}
                      </div>

                      {/* Title & Farmer Info */}
                      <div className="card-title-row">
                        <h2 className={`card-crop-name ${isSold ? 'strikethrough-title' : ''}`}>
                          {cropTitle}
                        </h2>
                        {isSold && (
                          <span className="sold-time-note">
                            {isGu ? 'આજે સવારે ૧૧:૩૦ કલાકે સોદો પૂર્ણ' : 'Deal closed today at 11:30 AM'}
                          </span>
                        )}
                      </div>

                      <div className="card-farmer-info-row">
                        <span className="farmer-name">👤 {isGu ? item.farmerGu : (item.farmerEn || item.farmerGu)}</span>
                        <span className="farmer-location">📍 {isGu ? item.locationGu : (item.locationEn || item.locationGu)}</span>
                      </div>

                      <div className="card-lot-info-row">
                        <span className="lot-id">{isGu ? 'લૉટ ID:' : 'Lot ID:'} #{isGu ? formatDigits(item.id, true) : item.id}</span>
                        <span className="quick-spec">
                          {isGu ? item.quickInfo : (item.quickInfoEn || item.quickInfo)}
                        </span>
                      </div>

                      {/* 3-Column Metrics Box */}
                      <div className="card-metrics-grid">
                        <div className="metric-box">
                          <span className="metric-label">
                            {isSold
                              ? (isGu ? 'જથ્થો (વેચાયેલ)' : 'Quantity Sold')
                              : (isGu ? 'ઉપલબ્ધ જથ્થો' : 'Available Volume')}
                          </span>
                          <span className="metric-value-primary">
                            {isGu ? (item.volumeGu?.split('(')[0] || '૩૫૦ ક્વિન્ટલ') : (item.volumeEn || '350 Quintals')}
                          </span>
                          <span className="metric-subtext">
                            {isGu
                              ? (item.volumeGu?.includes('(') ? `(${item.volumeGu.split('(')[1]}` : 'લગભગ ૧,૭૫૦ મણ')
                              : 'Approx. 1,750 Man'}
                          </span>
                        </div>

                        <div className="metric-box highlight-price">
                          <span className="metric-label">
                            {isSold
                              ? (isGu ? 'અંતિમ ભાવ' : 'Final Price')
                              : isNegotiation
                              ? (isGu ? 'ખેડૂતની માંગણી ભાવ' : 'Farmer Ask Rate')
                              : (isGu ? 'વર્તમાન ભાવ' : 'Current Price')}
                          </span>
                          <div className="price-display-wrapper">
                            <span className="metric-value-primary price-val">
                              {formatPrice(item.currentPrice, isGu)}{' '}
                              <span className="price-unit">{isGu ? '/મણ' : '/man'}</span>
                            </span>
                            {isPriceDrop && (
                              <span className="price-drop-pill">
                                {isGu ? `નવો ઘટાડો: -₹૨૦ (જૂનો: ${formatPrice(item.oldPrice, isGu)})` : `Dropped: -₹20 (Old: ${formatPrice(item.oldPrice, isGu)})`}
                              </span>
                            )}
                            {item.priceDrop > 0 && (
                              <span className="price-rise-pill">
                                +{formatPrice(item.priceDrop, isGu)} {isGu ? '(ભાવ વધારો)' : '(Rate Increased)'}
                              </span>
                            )}
                            {isSold && (
                              <span className="price-locked-pill">
                                {isGu ? 'વેચાણ કિંમત લૉક' : 'Price Locked'}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="metric-box">
                          <span className="metric-label">
                            {isSold
                              ? (isGu ? 'કુલ ડીલ' : 'Total Deal')
                              : (isGu ? 'કુલ ડીલ મૂલ્ય' : 'Est. Deal Value')}
                          </span>
                          <span className="metric-value-primary total-val">
                            {isGu ? (item.totalValLakh || '₹૩૦.૧૦ લાખ') : (item.totalValLakhEn || `₹${(((item.volumeMan || 500) * (item.currentPrice || 1720)) / 100000).toFixed(2)} Lakh`)}
                          </span>
                          <span className="metric-subtext green-sub">
                            {isSold
                              ? (isGu ? 'સમાન નવો સ્ટોક ઉપલબ્ધ છે' : 'Similar stock available')
                              : item.commodity === 'groundnut'
                              ? (isGu ? 'પેમેન્ટ શરત: તાત્કાલિક RTGS' : 'Payment: Instant RTGS')
                              : (isGu ? '🚛 તુરંત ડિલિવરી રેડી' : '🚛 Ready for Dispatch')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Action Buttons */}
                    <div className="saved-card-actions-col">
                      {isSold ? (
                        <>
                          <button className="card-btn disabled-btn" disabled>
                            🔒 {isGu ? 'સોદો પૂર્ણ (ઓફર બંધ)' : 'Deal Closed'}
                          </button>
                          <button
                            className="card-btn secondary-btn"
                            onClick={() => navigate('/buyer/browse')}
                          >
                            🔍 {isGu ? 'આવો અન્ય માલ શોધો' : 'Find Similar Lots'}
                          </button>
                        </>
                      ) : isNegotiation ? (
                        <>
                          <button
                            className="card-btn counter-bid-btn"
                            onClick={() => handleOpenOfferModal(item)}
                          >
                            ⚖️ {isGu ? 'પ્રતિયોગી ઓફર આપો' : 'Counter Offer'}
                          </button>
                          <button
                            className="card-btn chat-btn"
                            onClick={() => navigate('/buyer/messages')}
                          >
                            💬 {isGu ? 'વાતચીત કરો' : 'Chat'}
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="card-btn make-offer-btn"
                            onClick={() => handleOpenOfferModal(item)}
                          >
                            ▷ {isGu ? 'ઓફર મોકલો' : 'Make Offer'}
                          </button>
                          <button
                            className="card-btn call-farmer-btn"
                            onClick={() => setCallModalCrop(item)}
                          >
                            📞 {isGu ? 'ખેડૂતને કોલ કરો' : 'Call Farmer'}
                          </button>
                        </>
                      )}

                      <button
                        className="card-remove-btn"
                        onClick={() => handleRemove(item)}
                        title={isGu ? 'વોચલિસ્ટમાંથી હટાવો' : 'Remove from Watchlist'}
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

        {/* Watchlist Portfolio Summary Box */}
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
                ? 'કુલ વોચલિસ્ટ જથ્થો: ૧,૨૦૦ ક્વિન્ટલ  |  અંદાજિત કિંમત: ₹૧.૧૫ કરોડ'
                : 'Total Watchlist Volume: 1,200 Quintals  |  Est. Value: ₹1.15 Crore'}
            </h2>
            <p className="summary-breakdown-text">
              {isGu
                ? 'રાજકોટ, ગોંડલ, ઊંઝા, ભાવનગર અને ધંધૂકા માર્કેટ યાર્ડ વચ્ચે વિભાજિત કુલ ૧૮ સેવ કરેલા પાક.'
                : '18 saved lots across Rajkot, Gondal, Unjha, Bhavnagar and Dhandhuka Mandi yards.'}
            </p>
          </div>
          <div className="summary-bar-action">
            <button
              className="plan-procurement-btn"
              onClick={() => setShowProcurementPlanModal(true)}
            >
              📋 {isGu ? 'ખરીદી યોજના બનાવો' : 'Plan Procurement'}
            </button>
          </div>
        </div>

        {/* Trust & Guarantee 3-Card Footer */}
        <div className="saved-trust-footer-grid">
          <div className="trust-feature-card">
            <div className="trust-icon-pill">📜</div>
            <div className="trust-text-block">
              <h4 className="trust-card-title">
                {isGu ? '૭/૧૨ સરકારી જમીન ખરાઈ' : 'Government 7/12 Land Verification'}
              </h4>
              <p className="trust-card-desc">
                {isGu
                  ? 'દરેક લૉટ સાથે સાચા ખેડૂતની ખાતરી માટે e-Dhara રેકોર્ડ ચકાસાયેલ છે.'
                  : 'Every lot verified with e-Dhara government land records for genuine farmer assurance.'}
              </p>
            </div>
          </div>

          <div className="trust-feature-card">
            <div className="trust-icon-pill">📲</div>
            <div className="trust-text-block">
              <h4 className="trust-card-title">
                {isGu ? 'ભાવ ઘટાડા એલર્ટ' : 'Instant Price Drop Alerts'}
              </h4>
              <p className="trust-card-desc">
                {isGu
                  ? 'ખેડૂત ભાવ ઘટાડે ત્યારે વેપારીના WhatsApp પર સીધો મેસેજ મળશે.'
                  : 'Get instant WhatsApp notifications the moment farmers reduce asking rates.'}
              </p>
            </div>
          </div>

          <div className="trust-feature-card">
            <div className="trust-icon-pill">🏢</div>
            <div className="trust-text-block">
              <h4 className="trust-card-title">
                {isGu ? 'APMC વેપારી ડેસ્ક' : 'APMC Trader Help Desk'}
              </h4>
              <p className="trust-card-desc">
                {isGu
                  ? 'ટોલ-ફ્રી હેલ્પલાઇન: 1800-543-388 પર સવારે ૮ થી રાત્રે ૮ સહાય ઉપલબ્ધ.'
                  : 'Toll-free helpline: 1800-543-388 available daily 8:00 AM to 8:00 PM.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* --- MODAL 1: MAKE OFFER / COUNTER OFFER --- */}
      {offerModalCrop && (
        <div className="modal-backdrop" onClick={() => setOfferModalCrop(null)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                📩 {isGu
                  ? `${offerModalCrop.nameGu} માટે સત્તાવાર ઓફર આપો`
                  : `Make Formal Offer for ${offerModalCrop.nameEn || offerModalCrop.nameGu}`}
              </h3>
              <button className="modal-close-btn" onClick={() => setOfferModalCrop(null)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmitOffer} className="modal-form">
              <div className="modal-lot-summary">
                <p>
                  <strong>{isGu ? 'ખેડૂત:' : 'Farmer:'}</strong> {offerModalCrop.farmerGu} &nbsp;|&nbsp;{' '}
                  <strong>{isGu ? 'સ્થળ:' : 'Location:'}</strong> {offerModalCrop.locationGu}
                </p>
                <p>
                  <strong>{isGu ? 'હાલનો ભાવ:' : 'Current Rate:'}</strong> ₹{offerModalCrop.currentPrice} {isGu ? '/મણ' : '/man'} &nbsp;|&nbsp;{' '}
                  <strong>{isGu ? 'લૉટ ID:' : 'Lot ID:'}</strong> #{offerModalCrop.id}
                </p>
              </div>

              <div className="form-group">
                <label>
                  {isGu ? 'તમારો ઓફર ભાવ (₹ / ૨૦ કિગ્રા મણ) *' : 'Your Offer Price (₹ / 20kg Man) *'}
                </label>
                <input
                  type="number"
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  placeholder={isGu ? 'દા.ત. 1720' : 'e.g. 1720'}
                  required
                />
              </div>

              <div className="form-group">
                <label>
                  {isGu ? 'જરૂરી જથ્થો (ક્વિન્ટલ) *' : 'Required Quantity (Quintal) *'}
                </label>
                <input
                  type="number"
                  value={offerQty}
                  onChange={(e) => setOfferQty(e.target.value)}
                  placeholder={isGu ? 'દા.ત. 100' : 'e.g. 100'}
                  required
                />
                <span className="field-hint">
                  = {formatNumber(Number(offerQty) * 5 || 0, isGu)} {isGu ? 'મણ' : 'Man'}
                </span>
              </div>

              <div className="modal-calc-preview">
                <span>{isGu ? 'અંદાજિત કુલ સોદા રકમ:' : 'Est. Total Deal Value:'}</span>
                <strong>
                  {formatPrice((Number(offerPrice) || 0) * (Number(offerQty) || 0) * 5, isGu)}
                </strong>
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setOfferModalCrop(null)}
                >
                  {isGu ? 'રદ કરો' : 'Cancel'}
                </button>
                <button type="submit" className="modal-submit-btn">
                  {isGu ? 'ઓફર ખેડૂતને મોકલો ▷' : 'Send Offer to Farmer ▷'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 2: CALL FARMER --- */}
      {callModalCrop && (
        <div className="modal-backdrop" onClick={() => setCallModalCrop(null)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📞 {isGu ? 'ખેડૂત સાથે સીધો સંપર્ક' : 'Direct Farmer Contact'}</h3>
              <button className="modal-close-btn" onClick={() => setCallModalCrop(null)}>
                ✕
              </button>
            </div>
            <div className="modal-call-body">
              <div className="farmer-badge-card">
                <div className="farmer-avatar-circle">
                  {callModalCrop.farmerGu?.slice(0, 2) || (isGu ? 'ખે' : 'F')}
                </div>
                <div>
                  <h4>{callModalCrop.farmerGu}</h4>
                  <p>{callModalCrop.locationGu}</p>
                  <span className="verified-pill">
                    {isGu ? '🛡️ ૭/૧૨ વેરિફાઇડ ખેડૂત' : '🛡️ 7/12 Verified Farmer'}
                  </span>
                </div>
              </div>
              <div className="phone-display-box">
                <span className="phone-label">
                  {isGu ? 'સત્તાવાર રજિસ્ટર્ડ નંબર:' : 'Official Registered Mobile:'}
                </span>
                <span className="phone-number">{callModalCrop.phone || '+91 98254 78210'}</span>
              </div>
              <div className="modal-call-actions">
                <a
                  href={`tel:${callModalCrop.phone || '+919825478210'}`}
                  className="modal-submit-btn"
                  onClick={() => toast.success(isGu ? 'કોલ ડાયલર શરૂ થઈ રહ્યું છે...' : 'Opening dialer...')}
                >
                  📞 {isGu ? 'ડાયરેક્ટ કોલ કરો' : 'Call Directly'}
                </a>
                <a
                  href={`https://wa.me/919825478210?text=${encodeURIComponent(
                    isGu
                      ? `નમસ્તે ${callModalCrop.farmerGu}, મેં કિસાન બજાર પોર્ટલ પર આપનો ${callModalCrop.nameGu} લૉટ જોયો છે.`
                      : `Hello ${callModalCrop.farmerGu}, I viewed your ${callModalCrop.nameEn || callModalCrop.nameGu} lot on KisanBazaar.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="modal-whatsapp-btn"
                >
                  💬 {isGu ? 'WhatsApp મેસેજ' : 'WhatsApp Message'}
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 3: BULK BID MODAL --- */}
      {showBulkBidModal && (
        <div className="modal-backdrop" onClick={() => setShowBulkBidModal(false)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🌿 {isGu ? 'સામૂહિક ઓફર (તમામ સક્રિય પાક)' : 'Bulk Bid (All Active Lots)'}</h3>
              <button className="modal-close-btn" onClick={() => setShowBulkBidModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-form">
              <p>
                {isGu
                  ? 'તમે એકસાથે તમારા વોચલિસ્ટમાં રહેલા તમામ સક્રિય પાક માટે સામૂહિક પ્રપોઝલ મોકલી શકો છો.'
                  : 'Send a collective procurement proposal to all active farmers across your watchlist.'}
              </p>
              <div className="form-group">
                <label>
                  {isGu ? 'સામૂહિક ઓફર ડિસ્કાઉન્ટ / પ્રીમિયમ' : 'Bulk Offer Price Adjustment'}
                </label>
                <select className="modal-select">
                  <option>{isGu ? 'માર્કેટ ભાવ પર સીધી ખરીદી' : 'Market Rate (Exact Ask Price)'}</option>
                  <option>{isGu ? '-૨% રોકડ તુરંત પેમેન્ટ સાથે' : '-2% Discount with Instant RTGS'}</option>
                  <option>{isGu ? '+૧% ઉચ્ચ ગુણવત્તા પ્રીમિયમ' : '+1% Premium for Grade A'}</option>
                </select>
              </div>
              <div className="form-group">
                <label>{isGu ? 'વેપારી ટિપ્પણી / નોંધ' : 'Trader Note / Terms'}</label>
                <textarea
                  rows="3"
                  defaultValue={isGu ? 'અમે ખેતરેથી સીધો ઉપાડ કરી રોકડ RTGS પેમેન્ટ ૨૪ કલાકમાં કરી આપીશું.' : 'Direct farm-gate pickup with RTGS bank settlement within 24 hours.'}
                />
              </div>
              <div className="modal-actions-row">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setShowBulkBidModal(false)}
                >
                  {isGu ? 'બંધ કરો' : 'Close'}
                </button>
                <button
                  type="button"
                  className="modal-submit-btn"
                  onClick={() => {
                    toast.success(isGu ? 'બધા સક્રિય ખેડૂતોને સામૂહિક ઓફર મોકલાઈ ગઈ છે!' : 'Bulk bid broadcast to all active farmers!', { icon: '🌿' });
                    setShowBulkBidModal(false);
                  }}
                >
                  {isGu ? 'સામૂહિક ઓફર લાઈવ કરો ▷' : 'Broadcast Bulk Bid ▷'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 4: PROCUREMENT PLAN MODAL --- */}
      {showProcurementPlanModal && (
        <div className="modal-backdrop" onClick={() => setShowProcurementPlanModal(false)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📋 {isGu ? 'ખરીદી યોજના સારાંશ' : 'Procurement Plan Summary'}</h3>
              <button
                className="modal-close-btn"
                onClick={() => setShowProcurementPlanModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-form">
              <div className="procurement-summary-stats">
                <div className="p-stat">
                  <span>{isGu ? 'કુલ ટાર્ગેટ લૉટ્સ:' : 'Target Lots:'}</span>
                  <strong>{isGu ? '૫ મુખ્ય લૉટ્સ' : '5 Major Lots'}</strong>
                </div>
                <div className="p-stat">
                  <span>{isGu ? 'કુલ અંદાજિત જથ્થો:' : 'Total Volume:'}</span>
                  <strong>{isGu ? '૧,૨૦૦ ક્વિન્ટલ' : '1,200 Quintals'}</strong>
                </div>
                <div className="p-stat">
                  <span>{isGu ? 'જરૂરી મૂડી ભંડોળ:' : 'Capital Required:'}</span>
                  <strong className="green-txt">{isGu ? '₹૧.૧૫ કરોડ' : '₹1.15 Crore'}</strong>
                </div>
              </div>
              <p className="procurement-note">
                {isGu
                  ? 'આ ખરીદી યોજના તમારા વેરહાઉસ અને મિલિંગ પ્રોસેસિંગ માટે નિર્ધારિત થયેલ છે.'
                  : 'This procurement schedule is structured for your warehouse storage and processing cycles.'}
              </p>
              <div className="modal-actions-row">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setShowProcurementPlanModal(false)}
                >
                  {isGu ? 'બંધ કરો' : 'Close'}
                </button>
                <button
                  type="button"
                  className="modal-submit-btn"
                  onClick={() => {
                    toast.success(isGu ? 'ખરીદી યોજના PDF સ્વરૂપે સેવ થઈ ગઈ છે!' : 'Procurement plan saved as PDF!', { icon: '📋' });
                    setShowProcurementPlanModal(false);
                  }}
                >
                  {isGu ? 'પ્લાન મંજૂર કરો અને ડાઉનલોડ કરો ▷' : 'Approve & Download Plan ▷'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
