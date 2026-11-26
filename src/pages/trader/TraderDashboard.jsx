import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { formatNumber, formatPrice, formatDigits } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import traderService from '../../services/traderService';
import './TraderDashboard.css';

const TraderDashboard = () => {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const { user } = useAuth();
  const isGu = lang === 'gu';

  const [profile, setProfile] = useState(() => traderService.getProfile());
  const [deals, setDeals] = useState(() => traderService.getDeals());
  const [demands, setDemands] = useState(() => traderService.getDemands());
  const [watchlistCount, setWatchlistCount] = useState(() => traderService.getWatchlist().length);
  const [activeTab, setActiveTab] = useState('all'); // all, counter, pending

  // Upload weight slip modal state
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [selectedDealId, setSelectedDealId] = useState(null);
  const [slipWeight, setSlipWeight] = useState('348.5');
  const [slipNumber, setSlipNumber] = useState('WB-GND-44102');

  useEffect(() => {
    setProfile(traderService.getProfile());
    setDeals(traderService.getDeals());
    setDemands(traderService.getDemands());
    setWatchlistCount(traderService.getWatchlist().length);
  }, []);

  // Filter deals based on activeTab
  const filteredDeals = deals.filter((deal) => {
    if (activeTab === 'counter') return deal.status === 'counter';
    if (activeTab === 'pending') return deal.status === 'pending';
    return true; // all
  });

  const handleAcceptCounter = (dealId, price) => {
    traderService.updateDealStatus(dealId, {
      status: 'accepted',
      statusGu: 'સ્વીકારેલ (Accepted)',
      agreedPriceMan: price,
      badgeType: 'green',
    });
    setDeals(traderService.getDeals());
    toast.success(
      isGu
        ? `✅ કાઉન્ટર ભાવ ₹${price}/મણ સ્વીકારી લેવાયો છે! ડીલ કન્ફર્મ થઈ.`
        : `✅ Counter price ₹${price}/20kg accepted! Deal confirmed.`
    );
  };

  const handleCancelOffer = (dealId) => {
    traderService.updateDealStatus(dealId, {
      status: 'cancelled',
      statusGu: 'રદ કરેલ (Cancelled)',
      badgeType: 'gray',
    });
    setDeals(traderService.getDeals());
    toast.success(isGu ? 'ઓફર સફળતાપૂર્વક રદ કરવામાં આવી.' : 'Offer cancelled successfully.');
  };

  const handleUploadSlip = (e) => {
    e.preventDefault();
    if (selectedDealId) {
      traderService.updateDealStatus(selectedDealId, {
        weighSlipUploaded: true,
        weighSlipNumber: slipNumber,
        actualWeightQtl: Number(slipWeight),
      });
      setDeals(traderService.getDeals());
      setShowSlipModal(false);
      toast.success(
        isGu
          ? `⚖️ સરકારી ધર્મકાંટા સ્લિપ (${slipNumber}) સફળતાપૂર્વક અપલોડ થઈ!`
          : `⚖️ Official weighbridge slip (${slipNumber}) uploaded successfully!`
      );
    }
  };

  return (
    <div className="td-page">
      {/* 1. Header Profile Banner matching PDF Page 2 */}
      <div className="td-company-banner">
        <div className="td-cb-left">
          <div className="td-factory-icon">🏭</div>
          <div className="td-cb-info">
            <div className="td-cb-title-row">
              <h1 className="td-cb-name">{isGu ? profile.companyNameGu : (profile.companyNameEn || profile.companyNameGu)}</h1>
              <span className="td-badge-verified">
                {isGu ? '✓ વેરિફાઇડ વેપારી/બાયર' : '✓ Verified Trader/Buyer'}
              </span>
            </div>
            <p className="td-cb-prop">
              {isGu ? 'સંચાલક:' : 'Proprietor:'} <strong>{isGu ? (profile.proprietorGu || profile.proprietor) : (profile.proprietorEn || 'Hasmukhbhai Puneetbhai Patel')}</strong>
            </p>
            <div className="td-cb-meta-pills">
              <span className="td-meta-pill">
                📋 {isGu ? 'APMC લાયસન્સ નં:' : 'APMC License #:'} <strong>{profile.tagline?.match(/#[A-Z0-9-]+/)?.[0] || '#RJT-421'}</strong> ({isGu ? 'રાજકોટ & ગોંડલ યાર્ડ માન્ય' : 'Rajkot & Gondal Mandi Approved'})
              </span>
              <span className="td-meta-pill text-green">
                🛡️ {isGu ? '7/12 & 8-A બાયર વેરિફિકેશન પૂર્ણ' : '7/12 & 8-A Buyer Verification Complete'}
              </span>
            </div>
          </div>
        </div>

        {/* 4 Action Buttons on Top Right */}
        <div className="td-cb-actions">
          <Link to="/buyer/post-demand" className="td-btn-post-demand">
            {isGu ? '+ ખરીદ જરૂરિયાત મૂકો' : '+ Post Buying Demand'}
          </Link>
          <Link to="/buyer/browse" className="td-btn-browse">
            {isGu ? 'બલ્ક પાક શોધો' : 'Browse Bulk Crops'}
          </Link>
          <Link to="/prices" className="td-btn-rates">
            📈 {isGu ? 'લાઈવ APMC યાર્ડ રેટ્સ' : 'Live APMC Yard Rates'}
          </Link>
          <Link to="/buyer/messages" className="td-btn-dealroom">
            💬 {isGu ? 'ખેડૂત ડીલ રૂમ' : 'Farmer Deal Room'}
          </Link>
        </div>
      </div>

      {/* 2. Four Metrics / Stats Row */}
      <div className="td-metrics-row">
        <div className="td-metric-card">
          <div className="td-mc-top">
            <span className="td-mc-title">{isGu ? 'કુલ ખરીદેલ જથ્થો' : 'Total Procured Volume'}</span>
            <span className="td-mc-icon">⏳</span>
          </div>
          <div className="td-mc-val">{isGu ? '૧૪,૫૦૦ ક્વિન્ટલ' : '14,500 Quintal'}</div>
          <div className="td-mc-sub text-green">{isGu ? '↑ +૧૨% આ મહિને ગત માસ કરતા વધારે' : '↑ +12% higher than last month'}</div>
        </div>

        <div className="td-metric-card">
          <div className="td-mc-top">
            <span className="td-mc-title">{isGu ? 'સક્રિય ડીલ ઓફર્સ' : 'Active Deal Offers'}</span>
            <span className="td-mc-icon">🤝</span>
          </div>
          <div className="td-mc-val">{isGu ? '૬ ચાલુ સોદા' : '6 Active Deals'}</div>
          <div className="td-mc-sub text-gold">{isGu ? '૩ ખેડૂત પ્રત્યુત્તરની રાહમાં' : '3 awaiting farmer response'}</div>
        </div>

        <div className="td-metric-card">
          <div className="td-mc-top">
            <span className="td-mc-title">{isGu ? 'સેવ કરેલા પાક' : 'Bookmarked Crops'}</span>
            <span className="td-mc-icon">🔖</span>
          </div>
          <div className="td-mc-val">{isGu ? `${watchlistCount} પાક વોચલિસ્ટમાં` : `${watchlistCount} Crops in Watchlist`}</div>
          <div className="td-mc-sub text-green">{isGu ? '૪ નવા લોટ્સ આજે ઉમેરાયા' : '4 new lots added today'}</div>
        </div>

        <div className="td-metric-card">
          <div className="td-mc-top">
            <span className="td-mc-title">{isGu ? 'માસિક ટ્રેડિંગ રકમ' : 'Procurement Spend'}</span>
            <span className="td-mc-icon">💳</span>
          </div>
          <div className="td-mc-val">{isGu ? '₹૧.૮૫ કરોડ' : '₹1.85 Crore'}</div>
          <div className="td-mc-sub text-green">{isGu ? '✓ સરેરાશ ચૂકવણી સમય ૨૪ કલાક' : '✓ Average payment time 24 hrs'}</div>
        </div>
      </div>

      {/* 3. Main Dashboard Layout (Split) */}
      <div className="td-main-layout">
        {/* ================= LEFT MAIN ================= */}
        <div className="td-layout-left">
          {/* Active Negotiations & Offers Section */}
          <div className="td-card td-deals-card">
            <div className="td-deals-head">
              <div className="td-dh-title">
                <span className="td-head-icon">📢</span>
                <h2>{isGu ? 'તાજા ડીલ પ્રપોઝલ્સ અને સ્ટેટસ' : 'Active Negotiations & Status'}</h2>
              </div>
              {/* Filter Tabs matching PDF */}
              <div className="td-deal-tabs">
                <button
                  type="button"
                  className={`td-dtab ${activeTab === 'all' ? 'active' : ''}`}
                  onClick={() => setActiveTab('all')}
                >
                  {isGu ? `તમામ (${deals.length})` : `All (${deals.length})`}
                </button>
                <button
                  type="button"
                  className={`td-dtab ${activeTab === 'counter' ? 'active' : ''}`}
                  onClick={() => setActiveTab('counter')}
                >
                  {isGu ? `કાઉન્ટર ઓફર (${deals.filter((d) => d.status === 'counter').length})` : `Counter Offers (${deals.filter((d) => d.status === 'counter').length})`}
                </button>
                <button
                  type="button"
                  className={`td-dtab ${activeTab === 'pending' ? 'active' : ''}`}
                  onClick={() => setActiveTab('pending')}
                >
                  {isGu ? `પેન્ડિંગ (${deals.filter((d) => d.status === 'pending').length})` : `Pending (${deals.filter((d) => d.status === 'pending').length})`}
                </button>
              </div>
            </div>
            <p className="td-dh-sub">
              {isGu ? 'ખેડૂતો સાથે ચાલી રહેલી લાઇવ વાતચીત, રેટ કાઉન્ટર અને વેરિફાઇડ લોટ બિલિંગ' : 'Live discussions, counter offers, and verified lot settlements with farmers'}
            </p>

            {/* List of Deals */}
            <div className="td-deals-list">
              {filteredDeals.map((deal) => (
                <div key={deal.id} className="td-deal-item-card">
                  {/* Top Bar of Item */}
                  <div className="td-di-top">
                    <div className="td-di-farmer">
                      <span className="td-di-avatar">{isGu ? (deal.farmer?.avatar || 'ખ') : (deal.farmer?.avatarEn || deal.farmer?.nameEn?.[0] || 'F')}</span>
                      <div>
                        <strong className="td-di-name">{isGu ? (deal.farmer?.nameGu || deal.farmer?.name) : (deal.farmer?.nameEn || deal.farmer?.name)}</strong>
                        <span className="td-di-loc">({isGu ? (deal.farmer?.villageGu || deal.farmer?.village || 'ગુજરાત') : (deal.farmer?.villageEn || deal.farmer?.districtEn || 'Gujarat')})</span>
                      </div>
                    </div>
                    <span className={`td-di-status-badge badge-${deal.badgeType}`}>
                      {isGu ? deal.statusGu : (deal.statusEn || (deal.status === 'accepted' ? 'Accepted' : deal.status === 'counter' ? 'Counter Offer' : deal.status === 'cancelled' ? 'Cancelled' : 'Pending'))}
                    </span>
                  </div>

                  {/* Crop details */}
                  <div className="td-di-crop-row">
                    <span className="td-di-crop-name">
                      {isGu ? deal.cropGu : (deal.cropEn || deal.cropGu)} @ <strong>{formatPrice(deal.agreedPriceMan || deal.traderBidMan, isGu)}/{isGu ? 'મણ' : '20kg'}</strong>
                    </span>
                    {deal.counterDiff && (
                      <span className="td-di-diff-badge">{isGu ? deal.counterDiff : (deal.counterDiffEn || deal.counterDiff)}</span>
                    )}
                  </div>

                  {/* Status Pills */}
                  <div className="td-di-pills">
                    <span className="td-di-pill">
                      📌 {isGu ? 'લોટ ID:' : 'Lot ID:'} <strong>{deal.lotId || deal.id}</strong>
                    </span>
                    {deal.status === 'accepted' && (
                      <span className="td-di-pill text-green">
                        {isGu ? '✓ ખેડૂત દ્વારા સ્વીકારાયેલ - વેઇટ સ્લિપ પેન્ડિંગ' : '✓ Accepted by farmer - Weighbridge slip pending'}
                      </span>
                    )}
                    {deal.milestones?.[2]?.time && (
                      <span className="td-di-pill text-gold">
                        ⏰ {isGu ? `ધર્મકાંટા પહોંચ: ${formatDigits(deal.milestones[2].time, true)}` : `Weighbridge arrival: ${deal.milestones[2]?.timeEn || formatDigits(deal.milestones[2].time, false)}`}
                      </span>
                    )}
                  </div>

                  {/* Counter Offer Highlight Box if counter */}
                  {deal.status === 'counter' && (
                    <div className="td-counter-box">
                      <p className="td-cb-text">
                        📢 <strong>{isGu ? 'ખેડૂતે કાઉન્ટર ઓફર મોકલી છે:' : 'Farmer sent a counter offer:'}</strong> {formatPrice(deal.farmerCounterMan, isGu)}/{isGu ? 'મણ' : '20kg'} ({isGu ? 'યાર્ડ ભાવ આધારિત' : 'Based on Mandi benchmark'})
                      </p>
                      <span className="td-cb-expiry">
                        ⏱️ {isGu ? `ઓફર સમાપ્તિ: ${formatDigits(deal.expiryTime || 'આજે સાંજે ૫:૦૦ વાગ્યા સુધી', true)}` : `Offer valid: ${deal.expiryTimeEn || 'Today by 5:00 PM'}`}
                      </span>
                    </div>
                  )}

                  {/* Milestone Progress Bar for Accepted Deal */}
                  {deal.status === 'accepted' && (
                    <div className="td-progress-track">
                      <div className="td-pt-step done">
                        <span className="td-pt-dot">✓</span>
                        <span className="td-pt-label">{isGu ? 'ભાવ સહમતિ' : 'Price Agreed'}</span>
                      </div>
                      <div className="td-pt-line done"></div>
                      <div className="td-pt-step active">
                        <span className="td-pt-dot">●</span>
                        <span className="td-pt-label">{isGu ? 'વાહન રવાના' : 'Vehicle Dispatched'}</span>
                      </div>
                      <div className="td-pt-line"></div>
                      <div className="td-pt-step">
                        <span className="td-pt-dot">○</span>
                        <span className="td-pt-label">{isGu ? 'તોલમાપ (Ginning Entry)' : 'Weighment (Mill Entry)'}</span>
                      </div>
                      <div className="td-pt-line"></div>
                      <div className="td-pt-step">
                        <span className="td-pt-dot">○</span>
                        <span className="td-pt-label">{isGu ? 'RTGS ચૂકવણી' : 'RTGS Payment'}</span>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons Row */}
                  <div className="td-di-actions">
                    {deal.status === 'accepted' && (
                      <>
                        <button
                          type="button"
                          className="td-btn-upload-slip"
                          onClick={() => {
                            setSelectedDealId(deal.id);
                            setShowSlipModal(true);
                          }}
                        >
                          📄 {isGu ? (deal.weighSlipUploaded ? '✓ સ્લિપ અપલોડ થયેલ' : 'વેઇટ સ્લિપ અપલોડ') : (deal.weighSlipUploaded ? '✓ Slip Uploaded' : 'Upload Weigh Slip')}
                        </button>
                        <button
                          type="button"
                          className="td-btn-wa"
                          onClick={() => navigate('/buyer/messages')}
                        >
                          💬 {isGu ? 'ખેડૂત સંપર્ક (ચેટ)' : 'Contact Farmer (Chat)'}
                        </button>
                      </>
                    )}

                    {deal.status === 'counter' && (
                      <>
                        <button
                          type="button"
                          className="td-btn-accept"
                          onClick={() => handleAcceptCounter(deal.id, deal.farmerCounterMan)}
                        >
                          ✓ {isGu ? `સ્વીકારો (${formatPrice(deal.farmerCounterMan, isGu)})` : `Accept (${formatPrice(deal.farmerCounterMan, isGu)})`}
                        </button>
                        <button
                          type="button"
                          className="td-btn-counter"
                          onClick={() => navigate('/buyer/messages')}
                        >
                          ✏️ {isGu ? 'નવો ભાવ આપો' : 'Counter Bid'}
                        </button>
                        <a href={`tel:${deal.farmer?.phone || '9825478210'}`} className="td-btn-call">
                          📞 {isGu ? 'કૉલ કરો' : 'Call'}
                        </a>
                      </>
                    )}

                    {deal.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          className="td-btn-edit"
                          onClick={() => navigate(`/buyer/crop/${deal.cropId}`)}
                        >
                          ✏️ {isGu ? 'ઓફર સંશોધન' : 'Edit Offer'}
                        </button>
                        <button
                          type="button"
                          className="td-btn-cancel"
                          onClick={() => handleCancelOffer(deal.id)}
                        >
                          ✕ {isGu ? 'રદ કરો' : 'Cancel'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Link to Deal Room */}
            <div className="td-deals-footer">
              <Link to="/buyer/messages" className="td-link-all-deals">
                {isGu ? 'તમામ ૬ ડીલ રૂમ હિસ્ટ્રી જુઓ →' : 'View All 6 Deal Room History →'}
              </Link>
            </div>
          </div>

          {/* Active Demands Section matching PDF Page 2 */}
          <div className="td-card td-demands-card">
            <div className="td-card-head">
              <div className="td-card-title">
                <span className="td-head-icon">📋</span>
                <h2>{isGu ? 'તમારી માંગણીઓ' : 'Active Buying Demands'}</h2>
              </div>
              <span className="td-badge-green">
                {isGu ? `${demands.length} માંગણીઓ સક્રિય` : `${demands.length} Demands Active`}
              </span>
            </div>
            <p className="td-dh-sub">
              {isGu ? 'તમે મૂકેલી ખરીદ જરૂરિયાતો જેના પર ખેડૂતો અરજી કરી શકે છે' : 'Your posted procurement requirements where farmers can apply'}
            </p>

            <div className="td-demands-grid">
              {demands.slice(0, 2).map((demand) => (
                <div key={demand.id} className="td-demand-mini-card">
                  <div className="td-dmc-head">
                    <strong className="td-dmc-title">{isGu ? demand.cropGu : (demand.cropEn || demand.cropGu)}</strong>
                    <span className="td-dmc-tag">{isGu ? 'ખુલ્લી જરૂરિયાત' : 'Open Demand'}</span>
                  </div>
                  <div className="td-dmc-details">
                    <p>📦 <strong>{isGu ? 'જથ્થો:' : 'Qty:'}</strong> {formatDigits(demand.qtyQtl, isGu)} {isGu ? 'ક્વિન્ટલ' : 'Qtl'} ({isGu ? 'ન્યૂનતમ:' : 'Min:'} {formatDigits(demand.minLotQtl || 50, isGu)} {isGu ? 'ક્વિન્ટલ' : 'Qtl'})</p>
                    <p>💰 <strong>{isGu ? 'ટાર્ગેટ પ્રાઇસ:' : 'Target Price:'}</strong> <span className="text-green font-bold">{isGu ? demand.targetPriceDisplay : (demand.targetPriceDisplayEn || demand.targetPriceDisplay)}</span></p>
                    <p>📍 <strong>{isGu ? 'સ્થાન:' : 'Location:'}</strong> {isGu ? (demand.districts?.join(', ') || 'રાજકોટ, ગોંડલ') : (demand.districtsEn?.join(', ') || demand.districts?.join(', ') || 'Rajkot, Gondal')}</p>
                  </div>
                  <div className="td-dmc-footer">
                    <span className="text-gold font-bold">{isGu ? demand.responsesNote : (demand.responsesNoteEn || demand.responsesNote)}</span>
                    <Link to="/buyer/post-demand" className="td-dmc-link">
                      {isGu ? 'અરજીઓ જુઓ →' : 'View Applications →'}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ================= RIGHT SIDEBAR ================= */}
        <div className="td-layout-right">
          {/* Quick Crop Availability Alerts (>100 Qtl) */}
          <div className="td-card td-alerts-card">
            <div className="td-card-head">
              <div className="td-card-title">
                <span className="td-head-icon">⚡</span>
                <h2>{isGu ? 'ઝડપી પાક ઉપલબ્ધતા એલર્ટ' : 'Quick Availability Alerts'}</h2>
              </div>
            </div>
            <p className="td-dh-sub">
              {isGu ? 'તમારી પસંદગી મુજબના પાક (>૧૦૦ ક્વિન્ટલ)' : 'Crops Matching Your Interest (>100 Qtl)'}
            </p>

            <div className="td-alerts-list">
              <div className="td-alert-item">
                <span className="td-ai-hub">{isGu ? 'રાજકોટ યાર્ડ નજીક • ૧૦ મિનિટ પહેલાં' : 'Near Rajkot Mandi • 10 min ago'}</span>
                <div className="td-ai-main">
                  <div>
                    <strong className="td-ai-crop">{isGu ? 'શંકર-૬ કપાસ' : 'Shankar-6 Cotton'}</strong>
                    <span className="td-ai-qty">{isGu ? 'જથ્થો: ૨૨૦ ક્વિન્ટલ • વિઠ્ઠલભાઈ' : 'Qty: 220 Quintal • Vithalbhai'}</span>
                  </div>
                  <div className="text-right">
                    <span className="td-ai-price">{isGu ? '₹૧,૭૧૦' : '₹1,710'}/{isGu ? 'મણ' : '20kg'}</span>
                    <button
                      type="button"
                      className="td-btn-mini-offer"
                      onClick={() => navigate('/buyer/crop/LOT-KB-9042')}
                    >
                      {isGu ? 'ઓફર આપો' : 'Make Offer'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="td-alert-item">
                <span className="td-ai-hub">{isGu ? 'ગોંડલ સેન્ટર • ૩૫ મિનિટ પહેલાં' : 'Gondal Center • 35 min ago'}</span>
                <div className="td-ai-main">
                  <div>
                    <strong className="td-ai-crop">{isGu ? 'G-20 મગફળી બોલ્ડ' : 'G-20 Groundnut Bold'}</strong>
                    <span className="td-ai-qty">{isGu ? 'જથ્થો: ૧૬૫ ક્વિન્ટલ • પોપટભાઈ' : 'Qty: 165 Quintal • Popatbhai'}</span>
                  </div>
                  <div className="text-right">
                    <span className="td-ai-price">{isGu ? '₹૧,૩૮૫' : '₹1,385'}/{isGu ? 'મણ' : '20kg'}</span>
                    <button
                      type="button"
                      className="td-btn-mini-offer"
                      onClick={() => navigate('/buyer/crop/GND-4081')}
                    >
                      {isGu ? 'ઓફર આપો' : 'Make Offer'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="td-alert-item">
                <span className="td-ai-hub">{isGu ? 'જામનગર બેલ્ટ • ૧ કલાક પહેલાં' : 'Jamnagar Belt • 1 hr ago'}</span>
                <div className="td-ai-main">
                  <div>
                    <strong className="td-ai-crop">{isGu ? 'જીરૂં શુદ્ધ બલ્ક' : 'Cumin Seed Pure Bulk'}</strong>
                    <span className="td-ai-qty">{isGu ? 'જથ્થો: ૧૪૦ બોરી • ભગવાનભાઈ' : 'Qty: 140 Bags • Bhagwanbhai'}</span>
                  </div>
                  <div className="text-right">
                    <span className="td-ai-price">{isGu ? '₹૫,૩૮૦' : '₹5,380'}/{isGu ? 'મણ' : '20kg'}</span>
                    <button
                      type="button"
                      className="td-btn-mini-offer"
                      onClick={() => navigate('/buyer/crop/UNJ-9124')}
                    >
                      {isGu ? 'ઓફર આપો' : 'Make Offer'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="td-alerts-footer">
              <Link to="/buyer/browse" className="td-link-all-lots">
                {isGu ? 'બધા ૨૪ નવા લોટ્સ જુઓ →' : 'View All 24 New Lots →'}
              </Link>
            </div>
          </div>

          {/* Government Mandi Benchmark Table matching PDF Page 2 */}
          <div className="td-card td-mandi-card">
            <div className="td-card-head">
              <div className="td-card-title">
                <span className="td-head-icon">📊</span>
                <h2>{isGu ? 'સરકારી મંડી કિંમત સરખામણી' : 'Mandi Price Benchmarks'}</h2>
              </div>
            </div>
            <p className="td-dh-sub">
              {isGu ? 'લાઇવ યાર્ડ રેટ્સ vs APMC બેન્ચમાર્ક' : 'Live Yard Rates vs APMC Benchmark'}
            </p>

            <div className="td-mandi-tables">
              {/* Cotton Row */}
              <div className="td-mandi-box">
                <div className="td-mb-head">
                  <strong>{isGu ? 'રાજકોટ યાર્ડ (શંકર-૬ કપાસ)' : 'Rajkot Mandi (Shankar-6 Cotton)'}</strong>
                  <span className="td-mb-trend text-green">▲ {isGu ? 'તેજી (+₹૩૫)' : 'Gain (+₹35)'}</span>
                </div>
                <div className="td-mb-range">
                  {isGu ? 'રેન્જ (પ્રતિ મણ):' : 'Range (per 20kg):'} <strong>{isGu ? '₹૧,૬૮૦ - ₹૧,૭૪૦' : '₹1,680 - ₹1,740'}</strong>
                </div>
                <div className="td-mb-mini-stats">
                  <span>{isGu ? 'નીચો: ₹૧,૬૬૦' : 'Min: ₹1,660'}</span>
                  <span>{isGu ? 'મોડલ:' : 'Modal:'} <strong>{isGu ? '₹૧,૭૧૫' : '₹1,715'}</strong></span>
                  <span>{isGu ? 'ઊંચો: ₹૧,૭૪૦' : 'Max: ₹1,740'}</span>
                </div>
              </div>

              {/* Groundnut Row */}
              <div className="td-mandi-box">
                <div className="td-mb-head">
                  <strong>{isGu ? 'ગોંડલ યાર્ડ (G-20 મગફળી)' : 'Gondal Mandi (G-20 Groundnut)'}</strong>
                  <span className="td-mb-trend text-green">▲ {isGu ? 'સ્થિર (+₹૧૦)' : 'Steady (+₹10)'}</span>
                </div>
                <div className="td-mb-range">
                  {isGu ? 'રેન્જ (પ્રતિ મણ):' : 'Range (per 20kg):'} <strong>{isGu ? '₹૧,૩૨૦ - ₹૧,૪૧૦' : '₹1,320 - ₹1,410'}</strong>
                </div>
                <div className="td-mb-mini-stats">
                  <span>{isGu ? 'નીચો: ₹૧,૩૨૦' : 'Min: ₹1,320'}</span>
                  <span>{isGu ? 'મોડલ:' : 'Modal:'} <strong>{isGu ? '₹૧,૩૭૦' : '₹1,370'}</strong></span>
                  <span>{isGu ? 'ઊંચો: ₹૧,૪૧૦' : 'Max: ₹1,410'}</span>
                </div>
              </div>
            </div>

            {/* Note banner */}
            <div className="td-mandi-footer-note">
              <span>
                🌾 <strong>{isGu ? 'જીનિંગ ગેટ પાસ સુવિધા:' : 'Ginning Gate Pass:'}</strong> {isGu ? 'સોદો થતાં APMC ઇ-પરમિટ અને પરવાના પહોંચ ડિજિટલ રીતે જનરેટ થશે.' : 'Upon deal confirmation, APMC e-permit and delivery receipt are generated digitally.'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Upload Weighbridge Slip */}
      {showSlipModal && (
        <div className="td-modal-overlay" onClick={() => setShowSlipModal(false)}>
          <div className="td-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="td-modal-header">
              <h3>📄 {isGu ? 'સરકારી ધર્મકાંટા વેઇટ સ્લિપ અપલોડ કરો' : 'Upload Official Weighbridge Slip'}</h3>
              <button
                type="button"
                className="td-modal-close"
                onClick={() => setShowSlipModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleUploadSlip} className="td-modal-form">
              <div className="td-mf-group">
                <label>{isGu ? 'સ્લિપ નંબર (Weighbridge Serial #):' : 'Weighbridge Serial Number:'}</label>
                <input
                  type="text"
                  value={slipNumber}
                  onChange={(e) => setSlipNumber(e.target.value)}
                  className="td-mf-input"
                  required
                />
              </div>
              <div className="td-mf-group">
                <label>{isGu ? 'વાસ્તવિક નેટ વજન (ક્વિન્ટલમાં):' : 'Actual Net Weight (Quintals):'}</label>
                <input
                  type="number"
                  step="0.1"
                  value={slipWeight}
                  onChange={(e) => setSlipWeight(e.target.value)}
                  className="td-mf-input"
                  required
                />
              </div>
              <div className="td-mf-dropzone">
                <span className="td-dz-icon">📷</span>
                <p>{isGu ? 'ધર્મકાંટા સ્લિપનો સ્પષ્ટ ફોટો અથવા PDF અહીં અપલોડ કરો' : 'Upload clear photo or PDF of weighbridge slip here'}</p>
                <small>{isGu ? 'માન્ય ફોર્મેટ: JPG, PNG, PDF (મહત્તમ ૫ MB)' : 'Supported formats: JPG, PNG, PDF (Max 5 MB)'}</small>
              </div>
              <div className="td-modal-actions">
                <button
                  type="button"
                  className="td-btn-cancel"
                  onClick={() => setShowSlipModal(false)}
                >
                  {isGu ? 'રદ કરો' : 'Cancel'}
                </button>
                <button type="submit" className="td-btn-confirm-upload">
                  {isGu ? '✓ સ્લિપ સેવ અને કન્ફર્મ કરો' : '✓ Save & Confirm Slip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TraderDashboard;
