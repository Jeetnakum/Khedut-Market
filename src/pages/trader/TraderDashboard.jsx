import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  getTraderDashboard,
  getMyDemands,
  respondToOffer,
  cancelOffer,
  uploadWeighbridgeSlip,
  uploadSingleFile,
  createConversation,
} from '../../services/api';
import { getSocket } from '../../services/socket';
import { getDistrictLabel, getApmcYardLabel } from '../../data/gujaratLocations';
import {
  translateCropName,
  translateStatus,
  WEIGHT_UNITS,
  getWeightUnitLabel,
  convertToQuintals,
  formatEquivalentWeights,
  resolveMediaUrl,
  getCropCategoryFallbackImg,
  getCropDisplayTitle,
  getPersonDisplayName,
} from '../../utils/cropConstants';
import { formatNumber, formatPrice, formatDigits, cleanNumericInput } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import './TraderDashboard.css';

const OFFER_BADGE_MAP = {
  Pending: 'gold',
  Countered: 'orange',
  Accepted: 'green',
  Completed: 'green',
  Rejected: 'gray',
  Cancelled: 'gray',
};

const TraderDashboard = () => {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const { user } = useAuth();
  const isGu = lang === 'gu';
  const slipFileRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    activeBidsCount: 0,
    counterOffersCount: 0,
    acceptedDealsCount: 0,
    totalDealsCount: 0,
    watchlistCount: 0,
    activeDemandsCount: 0,
    escrowBalance: Number(user?.escrowBalance || 0),
    totalProcuredValue: 0,
  });
  const [deals, setDeals] = useState([]);
  const [demands, setDemands] = useState([]);
  const [apmcRates, setApmcRates] = useState([]);
  const [recentCrops, setRecentCrops] = useState([]);
  const [activeTab, setActiveTab] = useState('all'); // all, counter, pending, accepted
  const [busyId, setBusyId] = useState('');

  // Weighbridge slip modal
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [slipNumber, setSlipNumber] = useState('');
  const [slipWeight, setSlipWeight] = useState('');
  const [slipWeightUnit, setSlipWeightUnit] = useState('quintal');
  const [slipFile, setSlipFile] = useState(null);
  const [uploadingSlip, setUploadingSlip] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [dashRes, demandRes] = await Promise.all([
        getTraderDashboard(),
        getMyDemands().catch(() => ({ data: { demands: [] } })),
      ]);
      if (dashRes.data?.success) {
        setStats(dashRes.data.stats || {});
        setDeals(Array.isArray(dashRes.data.deals) ? dashRes.data.deals : []);
        setApmcRates(Array.isArray(dashRes.data.apmcRates) ? dashRes.data.apmcRates : []);
        setRecentCrops(Array.isArray(dashRes.data.recentCrops) ? dashRes.data.recentCrops : []);
      }
      if (Array.isArray(demandRes.data?.demands)) {
        setDemands(demandRes.data.demands.filter((d) => d.isActive !== false));
      }
    } catch {
      toast.error(isGu ? 'ડેશબોર્ડ ડેટા લોડ કરવામાં ભૂલ થઈ' : 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [isGu]);

  useEffect(() => {
    Promise.resolve().then(() => loadDashboard());
    const socket = getSocket();
    if (!socket) return undefined;
    const onDealUpdate = () => loadDashboard();
    socket.on('dealUpdated', onDealUpdate);
    return () => {
      socket.off('dealUpdated', onDealUpdate);
    };
  }, [loadDashboard]);

  const filteredDeals = deals.filter((deal) => {
    if (activeTab === 'counter') return deal.status === 'Countered';
    if (activeTab === 'pending') return deal.status === 'Pending';
    if (activeTab === 'accepted') return ['Accepted', 'Completed'].includes(deal.status);
    return true;
  });

  const procuredQtl = deals
    .filter((d) => ['Accepted', 'Completed'].includes(d.status))
    .reduce((sum, d) => {
      if (d.weighbridgeSlip?.actualWeightQtl) return sum + Number(d.weighbridgeSlip.actualWeightQtl);
      return sum + convertToQuintals(d.quantity || 0, d.quantityUnit || 'quintal');
    }, 0);

  const handleAcceptCounter = async (offer) => {
    try {
      setBusyId(offer._id);
      const rate = offer.counterPricePer20kg || offer.bidPer20kg;
      await respondToOffer(offer._id, { action: 'accept' });
      toast.success(
        isGu
          ? `✅ કાઉન્ટર ભાવ ${formatPrice(rate, true)}/મણ સ્વીકારાયો! ડીલ કન્ફર્મ થઈ.`
          : `✅ Counter rate ${formatPrice(rate, false)}/20kg accepted! Deal confirmed.`
      );
      await loadDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'પ્રક્રિયા નિષ્ફળ ગઈ' : 'Action failed'));
    } finally {
      setBusyId('');
    }
  };

  const handleCancelOffer = async (offerId) => {
    try {
      setBusyId(offerId);
      await cancelOffer(offerId);
      toast.success(isGu ? 'ઓફર સફળતાપૂર્વક રદ કરવામાં આવી.' : 'Offer cancelled successfully.');
      await loadDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'રદ કરવામાં ભૂલ થઈ' : 'Failed to cancel offer'));
    } finally {
      setBusyId('');
    }
  };

  const handleOpenChat = async (farmerId, cropId) => {
    if (!farmerId) {
      navigate('/buyer/messages');
      return;
    }
    try {
      const res = await createConversation({ recipientId: farmerId, cropId });
      const convId = res.data?.conversation?._id;
      navigate(convId ? `/buyer/messages?conv=${convId}` : '/buyer/messages');
    } catch {
      navigate('/buyer/messages');
    }
  };

  const openSlipModal = (deal) => {
    setSelectedDeal(deal);
    setSlipNumber(deal.weighbridgeSlip?.slipNumber || `WB-${String(deal._id || '').slice(-6).toUpperCase()}`);
    if (deal.weighbridgeSlip?.actualWeightQtl) {
      setSlipWeightUnit('quintal');
      setSlipWeight(String(deal.weighbridgeSlip.actualWeightQtl));
    } else {
      setSlipWeightUnit(deal.quantityUnit || 'quintal');
      setSlipWeight(String(deal.quantity || ''));
    }
    setSlipFile(null);
    setShowSlipModal(true);
  };

  const handleUploadSlip = async (e) => {
    e.preventDefault();
    if (!selectedDeal) return;
    try {
      setUploadingSlip(true);
      let imageUrl = selectedDeal.weighbridgeSlip?.imageUrl || '';
      if (slipFile) {
        const upRes = await uploadSingleFile(slipFile, 'documents');
        imageUrl = upRes.data?.url || upRes.data?.fileUrl || imageUrl;
      }
      const normalizedQtl = convertToQuintals(slipWeight, slipWeightUnit);
      await uploadWeighbridgeSlip(selectedDeal._id, {
        slipNumber: slipNumber.trim(),
        actualWeightQtl: normalizedQtl > 0 ? Number(normalizedQtl.toFixed(2)) : undefined,
        imageUrl,
      });
      setShowSlipModal(false);
      toast.success(
        isGu
          ? `⚖️ ધર્મકાંટા સ્લિપ (${formatDigits(slipNumber, true)}) અપલોડ થઈ!`
          : `⚖️ Weighbridge slip (${slipNumber}) uploaded!`
      );
      await loadDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'અપલોડ નિષ્ફળ' : 'Upload failed'));
    } finally {
      setUploadingSlip(false);
    }
  };

  const firmName = formatDigits(
    isGu
      ? user?.companyName || user?.name || 'વેપારી પેઢી'
      : user?.companyNameEn || user?.nameEn || user?.companyName || user?.name || 'Trading Firm',
    isGu
  );
  const proprietorName = getPersonDisplayName(user, lang, 'Trader', 'વેપારી');
  const districtText = getDistrictLabel(user?.district || 'Rajkot', lang);

  return (
    <div className="td-page">
      {/* 1. Header Profile Banner */}
      <div className="td-company-banner">
        <div className="td-cb-left">
          <div className="td-factory-icon">🏭</div>
          <div className="td-cb-info">
            <div className="td-cb-title-row">
              <h1 className="td-cb-name">{firmName}</h1>
              <span className="td-badge-verified">
                {user?.isVerified
                  ? isGu
                    ? '✓ વેરિફાઇડ APMC વેપારી'
                    : '✓ Verified APMC Trader'
                  : isGu
                  ? '🏛️ APMC વેપારી પોર્ટલ'
                  : '🏛️ APMC Trader Desk'}
              </span>
            </div>
            <p className="td-cb-prop">
              {isGu ? 'સંચાલક:' : 'Proprietor:'} <strong>{proprietorName}</strong> • {districtText}
            </p>
            <div className="td-cb-meta-pills">
              <span className="td-meta-pill">
                📋 {isGu ? 'APMC લાયસન્સ:' : 'APMC License:'}{' '}
                <strong>
                  {user?.apmcLicense
                    ? formatDigits(user.apmcLicense, isGu)
                    : isGu
                    ? 'સેટ કરો'
                    : 'Not Set'}
                </strong>
                {user?.licensedMandis ? ` (${formatDigits(user.licensedMandis, isGu)})` : ''}
              </span>
              <Link to="/buyer/profile" className="td-meta-pill text-green" style={{ textDecoration: 'none' }}>
                ⚙️ {isGu ? 'પ્રોફાઇલ અને બેંક સેટિંગ્સ →' : 'Profile & Escrow Settings →'}
              </Link>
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

      {/* 2. Four Real-Time Metrics / Stats Row */}
      <div className="td-metrics-row">
        <div className="td-metric-card">
          <div className="td-mc-top">
            <span className="td-mc-title">{isGu ? 'કન્ફર્મ ખરીદ જથ્થો' : 'Confirmed Volume'}</span>
            <span className="td-mc-icon">📦</span>
          </div>
          <div className="td-mc-val">
            {formatNumber(Math.round(procuredQtl), isGu)} {isGu ? 'ક્વિન્ટલ' : 'Quintals'}
          </div>
          <div className="td-mc-sub text-green">
            {isGu
              ? `${formatNumber(stats.acceptedDealsCount || 0, true)} સ્વીકારેલ / પૂર્ણ સોદા`
              : `${stats.acceptedDealsCount || 0} accepted / completed deals`}
          </div>
        </div>

        <div className="td-metric-card">
          <div className="td-mc-top">
            <span className="td-mc-title">{isGu ? 'સક્રિય ડીલ ઓફર્સ' : 'Active Deal Offers'}</span>
            <span className="td-mc-icon">🤝</span>
          </div>
          <div className="td-mc-val">
            {formatNumber(stats.activeBidsCount || 0, isGu)} {isGu ? 'ચાલુ બોલી' : 'Active Bids'}
          </div>
          <div className="td-mc-sub text-gold">
            {isGu
              ? `${formatNumber(stats.counterOffersCount || 0, true)} ખેડૂત કાઉન્ટર ઓફર`
              : `${stats.counterOffersCount || 0} farmer counter offers`}
          </div>
        </div>

        <Link to="/buyer/saved" className="td-metric-card" style={{ textDecoration: 'none' }}>
          <div className="td-mc-top">
            <span className="td-mc-title">{isGu ? 'સેવ કરેલા પાક' : 'Bookmarked Crops'}</span>
            <span className="td-mc-icon">🔖</span>
          </div>
          <div className="td-mc-val">
            {formatNumber(stats.watchlistCount || 0, isGu)} {isGu ? 'વોચલિસ્ટમાં' : 'in Watchlist'}
          </div>
          <div className="td-mc-sub text-green">
            {isGu
              ? `${formatNumber(stats.activeDemandsCount || demands.length, true)} સક્રિય ખરીદ માંગ →`
              : `${stats.activeDemandsCount || demands.length} active demands →`}
          </div>
        </Link>

        <Link to="/buyer/profile" className="td-metric-card" style={{ textDecoration: 'none' }}>
          <div className="td-mc-top">
            <span className="td-mc-title">{isGu ? 'કુલ સોદા રકમ અને એસ્કો' : 'Deal Value & Escrow'}</span>
            <span className="td-mc-icon">💳</span>
          </div>
          <div className="td-mc-val">{formatPrice(stats.totalProcuredValue || 0, isGu)}</div>
          <div className="td-mc-sub text-green">
            {isGu
              ? `એસ્કો બેલેન્સ: ${formatPrice(stats.escrowBalance || 0, true)}`
              : `Escrow Balance: ${formatPrice(stats.escrowBalance || 0, false)}`}
          </div>
        </Link>
      </div>

      {/* 3. Main Dashboard Layout */}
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
              <div className="td-deal-tabs">
                <button
                  type="button"
                  className={`td-dtab ${activeTab === 'all' ? 'active' : ''}`}
                  onClick={() => setActiveTab('all')}
                >
                  {isGu
                    ? `તમામ (${formatNumber(deals.length, true)})`
                    : `All (${deals.length})`}
                </button>
                <button
                  type="button"
                  className={`td-dtab ${activeTab === 'counter' ? 'active' : ''}`}
                  onClick={() => setActiveTab('counter')}
                >
                  {isGu
                    ? `કાઉન્ટર (${formatNumber(deals.filter((d) => d.status === 'Countered').length, true)})`
                    : `Counter (${deals.filter((d) => d.status === 'Countered').length})`}
                </button>
                <button
                  type="button"
                  className={`td-dtab ${activeTab === 'pending' ? 'active' : ''}`}
                  onClick={() => setActiveTab('pending')}
                >
                  {isGu
                    ? `પેન્ડિંગ (${formatNumber(deals.filter((d) => d.status === 'Pending').length, true)})`
                    : `Pending (${deals.filter((d) => d.status === 'Pending').length})`}
                </button>
                <button
                  type="button"
                  className={`td-dtab ${activeTab === 'accepted' ? 'active' : ''}`}
                  onClick={() => setActiveTab('accepted')}
                >
                  {isGu
                    ? `કન્ફર્મ (${formatNumber(deals.filter((d) => ['Accepted', 'Completed'].includes(d.status)).length, true)})`
                    : `Confirmed (${deals.filter((d) => ['Accepted', 'Completed'].includes(d.status)).length})`}
                </button>
              </div>
            </div>
            <p className="td-dh-sub">
              {isGu
                ? 'ખેડૂતો સાથે ચાલી રહેલી લાઇવ વાતચીત, રેટ કાઉન્ટર અને વેરિફાઇડ લોટ બિલિંગ'
                : 'Live discussions, counter offers, weighbridge slips, and RTGS lot settlements'}
            </p>

            {loading ? (
              <div className="td-empty-state">
                {isGu ? 'તમારા સોદા લોડ થઈ રહ્યા છે...' : 'Loading your deals...'}
              </div>
            ) : filteredDeals.length === 0 ? (
              <div className="td-empty-state">
                <p>
                  {isGu
                    ? 'આ કેટેગરીમાં હજી કોઈ ડીલ ઓફર નથી.'
                    : 'No deal offers found in this category yet.'}
                </p>
                <Link to="/buyer/browse" className="td-btn-browse" style={{ display: 'inline-block', marginTop: 10 }}>
                  {isGu ? '🌾 ખેડૂતોના પાક જુઓ અને ઓફર મૂકો' : '🌾 Browse Farmer Crops & Place Bid'}
                </Link>
              </div>
            ) : (
              <div className="td-deals-list">
                {filteredDeals.slice(0, 8).map((deal) => {
                  const farmerName = getPersonDisplayName(deal.farmer, lang, 'Farmer', 'ખેડૂત');
                  const farmerVillage = isGu
                    ? deal.farmer?.villageGu || deal.farmer?.village || ''
                    : deal.farmer?.village || '';
                  const farmerDistrict = getDistrictLabel(deal.farmer?.district || '', lang);
                  const cropDisplay = getCropDisplayTitle(deal.crop, lang);
                  const finalRate = deal.counterPricePer20kg || deal.bidPer20kg || 0;
                  const unitLabel = getWeightUnitLabel(deal.quantityUnit || 'quintal', lang);
                  const badgeType = OFFER_BADGE_MAP[deal.status] || 'gold';
                  const isAccepted = ['Accepted', 'Completed'].includes(deal.status);
                  const hasSlip = Boolean(deal.weighbridgeSlip?.slipNumber);
                  const isPaid = deal.status === 'Completed' || deal.rtgsPayment?.status === 'Settled';

                  return (
                    <div key={deal._id} className="td-deal-item-card">
                      <div className="td-di-top">
                        <div className="td-di-farmer">
                          <span className="td-di-avatar">{farmerName.charAt(0).toUpperCase()}</span>
                          <div>
                            <strong className="td-di-name">{farmerName}</strong>
                            <span className="td-di-loc">
                              ({[farmerVillage, farmerDistrict].filter(Boolean).join(', ')})
                            </span>
                          </div>
                        </div>
                        <span className={`td-di-status-badge badge-${badgeType}`}>
                          {translateStatus(deal.status, lang)}
                        </span>
                      </div>

                      <div className="td-di-crop-row">
                        <span className="td-di-crop-name">
                          {cropDisplay} • {formatNumber(deal.quantity || 0, isGu)} {unitLabel} @{' '}
                          <strong>
                            {formatPrice(finalRate, isGu)}/{isGu ? 'મણ' : '20kg'}
                          </strong>
                        </span>
                        {deal.totalAmount > 0 && (
                          <span className="td-di-diff-badge">
                            {isGu ? 'કુલ:' : 'Total:'} {formatPrice(deal.totalAmount, isGu)}
                          </span>
                        )}
                      </div>

                      <div className="td-di-pills">
                        <span className="td-di-pill">
                          📌 {isGu ? 'લોટ ID:' : 'Lot ID:'}{' '}
                          <strong>{formatDigits(deal.crop?.lotId || deal._id.slice(-6), isGu)}</strong>
                        </span>
                        {hasSlip && (
                          <span className="td-di-pill text-green">
                            ⚖️ {isGu ? 'કાંટા સ્લિપ:' : 'Slip:'}{' '}
                            <strong>{formatDigits(deal.weighbridgeSlip.slipNumber, isGu)}</strong>
                            {deal.weighbridgeSlip.actualWeightQtl
                              ? ` (${formatNumber(deal.weighbridgeSlip.actualWeightQtl, isGu)} ${isGu ? 'ક્વિન્ટલ' : 'Qtl'})`
                              : ''}
                          </span>
                        )}
                        {isPaid && deal.rtgsPayment?.utrNumber && (
                          <span className="td-di-pill text-green">
                            🏦 UTR: <strong>{formatDigits(deal.rtgsPayment.utrNumber, isGu)}</strong>
                          </span>
                        )}
                      </div>

                      {deal.status === 'Countered' && (
                        <div className="td-counter-box">
                          <p className="td-cb-text">
                            📢{' '}
                            <strong>
                              {isGu ? 'ખેડૂતે કાઉન્ટર ઓફર મોકલી છે:' : 'Farmer sent a counter offer:'}
                            </strong>{' '}
                            {formatPrice(deal.counterPricePer20kg, isGu)}/{isGu ? 'મણ' : '20kg'} (
                            {isGu ? 'તમારી બોલી:' : 'Your bid:'} {formatPrice(deal.bidPer20kg, isGu)})
                          </p>
                        </div>
                      )}

                      {isAccepted && (
                        <div className="td-progress-track">
                          <div className="td-pt-step done">
                            <span className="td-pt-dot">✓</span>
                            <span className="td-pt-label">{isGu ? 'ભાવ સહમતિ' : 'Price Agreed'}</span>
                          </div>
                          <div className={`td-pt-line ${hasSlip ? 'done' : ''}`}></div>
                          <div className={`td-pt-step ${hasSlip ? 'done' : 'active'}`}>
                            <span className="td-pt-dot">{hasSlip ? '✓' : '●'}</span>
                            <span className="td-pt-label">{isGu ? 'તોલમાપ સ્લિપ' : 'Weighbridge Slip'}</span>
                          </div>
                          <div className={`td-pt-line ${isPaid ? 'done' : ''}`}></div>
                          <div className={`td-pt-step ${isPaid ? 'done' : hasSlip ? 'active' : ''}`}>
                            <span className="td-pt-dot">{isPaid ? '✓' : '○'}</span>
                            <span className="td-pt-label">{isGu ? 'RTGS ચૂકવણી' : 'RTGS Settlement'}</span>
                          </div>
                        </div>
                      )}

                      <div className="td-di-actions">
                        {isAccepted && (
                          <>
                            <button
                              type="button"
                              className="td-btn-upload-slip"
                              onClick={() => openSlipModal(deal)}
                            >
                              📄{' '}
                              {hasSlip
                                ? isGu
                                  ? '✓ સ્લિપ અપડેટ કરો'
                                  : '✓ Update Weigh Slip'
                                : isGu
                                ? 'વેઇટ સ્લિપ અપલોડ'
                                : 'Upload Weigh Slip'}
                            </button>
                            <button
                              type="button"
                              className="td-btn-wa"
                              onClick={() => handleOpenChat(deal.farmer?._id, deal.crop?._id)}
                            >
                              💬 {isGu ? 'ડીલ રૂમ અને RTGS' : 'Deal Room (Chat & RTGS)'}
                            </button>
                          </>
                        )}

                        {deal.status === 'Countered' && (
                          <>
                            <button
                              type="button"
                              className="td-btn-accept"
                              disabled={busyId === deal._id}
                              onClick={() => handleAcceptCounter(deal)}
                            >
                              ✓{' '}
                              {isGu
                                ? `સ્વીકારો (${formatPrice(deal.counterPricePer20kg, true)})`
                                : `Accept (${formatPrice(deal.counterPricePer20kg, false)})`}
                            </button>
                            <button
                              type="button"
                              className="td-btn-counter"
                              onClick={() => handleOpenChat(deal.farmer?._id, deal.crop?._id)}
                            >
                              💬 {isGu ? 'ડીલ રૂમમાં વાતચીત' : 'Negotiate in Deal Room'}
                            </button>
                            {deal.farmer?.mobile && (
                              <a href={`tel:${deal.farmer.mobile}`} className="td-btn-call">
                                📞 {isGu ? 'કૉલ કરો' : 'Call'}
                              </a>
                            )}
                          </>
                        )}

                        {deal.status === 'Pending' && (
                          <>
                            {deal.crop?._id && (
                              <button
                                type="button"
                                className="td-btn-edit"
                                onClick={() => navigate(`/buyer/crop/${deal.crop._id}`)}
                              >
                                👁️ {isGu ? 'લોટ વિગતો જુઓ' : 'View Lot'}
                              </button>
                            )}
                            <button
                              type="button"
                              className="td-btn-wa"
                              onClick={() => handleOpenChat(deal.farmer?._id, deal.crop?._id)}
                            >
                              💬 {isGu ? 'ખેડૂત ચેટ' : 'Chat Farmer'}
                            </button>
                            <button
                              type="button"
                              className="td-btn-cancel"
                              disabled={busyId === deal._id}
                              onClick={() => handleCancelOffer(deal._id)}
                            >
                              ✕ {isGu ? 'રદ કરો' : 'Cancel'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="td-deals-footer">
              <Link to="/buyer/messages" className="td-link-all-deals">
                {isGu
                  ? `તમામ ${formatNumber(deals.length, true)} ડીલ રૂમ હિસ્ટ્રી જુઓ →`
                  : `View All ${deals.length} Deal Room History →`}
              </Link>
            </div>
          </div>

          {/* Active Demands Section */}
          <div className="td-card td-demands-card">
            <div className="td-card-head">
              <div className="td-card-title">
                <span className="td-head-icon">📋</span>
                <h2>{isGu ? 'તમારી ખરીદ માંગણીઓ' : 'Your Active Buying Demands'}</h2>
              </div>
              <span className="td-badge-green">
                {isGu
                  ? `${formatNumber(demands.length, true)} માંગણીઓ સક્રિય`
                  : `${demands.length} Demands Active`}
              </span>
            </div>
            <p className="td-dh-sub">
              {isGu
                ? 'તમે મૂકેલી ખરીદ જરૂરિયાતો જેના પર ખેડૂતો સંપર્ક કરી શકે છે'
                : 'Your posted procurement requirements visible to farmers across Gujarat'}
            </p>

            {demands.length === 0 ? (
              <div className="td-empty-state">
                <p>
                  {isGu
                    ? 'તમે હજી કોઈ ખરીદ જરૂરિયાત પોસ્ટ કરી નથી.'
                    : 'You have not posted any buying requirements yet.'}
                </p>
                <Link to="/buyer/post-demand" className="td-btn-post-demand" style={{ display: 'inline-block', marginTop: 10 }}>
                  {isGu ? '+ નવી ખરીદ જરૂરિયાત મૂકો' : '+ Post Buying Demand'}
                </Link>
              </div>
            ) : (
              <div className="td-demands-grid">
                {demands.slice(0, 4).map((demand) => (
                  <div key={demand._id} className="td-demand-mini-card">
                    <div className="td-dmc-head">
                      <strong className="td-dmc-title">
                        {isGu
                          ? demand.cropTypeGu || translateCropName(demand.cropType, 'gu')
                          : translateCropName(demand.cropType, 'en')}
                      </strong>
                      <span className="td-dmc-tag">
                        {isGu ? 'ખુલ્લી જરૂરિયાત' : 'Open Demand'}
                      </span>
                    </div>
                    <div className="td-dmc-details">
                      <p>
                        📦 <strong>{isGu ? 'જથ્થો:' : 'Qty:'}</strong>{' '}
                        {formatNumber(demand.quantity ?? demand.quantityRequired ?? 0, isGu)}{' '}
                        {getWeightUnitLabel(demand.quantityUnit || 'quintal', lang)}
                      </p>
                      <p>
                        💰 <strong>{isGu ? 'ટાર્ગેટ ભાવ:' : 'Target Rate:'}</strong>{' '}
                        <span className="text-green font-bold">
                          {formatPrice(
                            demand.targetPricePer20kg || Math.round((demand.targetPricePerQuintal || 0) / 5),
                            isGu
                          )}
                          /{isGu ? 'મણ' : '20kg'}
                        </span>
                      </p>
                      <p>
                        📍 <strong>{isGu ? 'જિલ્લા:' : 'Districts:'}</strong>{' '}
                        {(demand.targetLocations || demand.preferredDistricts || [])
                          .map((d) => getDistrictLabel(d, lang))
                          .join(', ') || (isGu ? 'સમગ્ર ગુજરાત' : 'All Gujarat')}
                      </p>
                    </div>
                    <div className="td-dmc-footer">
                      <span className="text-gold font-bold">
                        {isGu
                          ? `${formatNumber(demand.matchingCropsCount || 0, true)} મેચિંગ લોટ્સ ઉપલબ્ધ`
                          : `${demand.matchingCropsCount || 0} matching farmer lots`}
                      </span>
                      <Link to="/buyer/post-demand" className="td-dmc-link">
                        {isGu ? 'મેનેજ કરો →' : 'Manage →'}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ================= RIGHT SIDEBAR ================= */}
        <div className="td-layout-right">
          {/* Live Farmer Crop Listings */}
          <div className="td-card td-alerts-card">
            <div className="td-card-head">
              <div className="td-card-title">
                <span className="td-head-icon">⚡</span>
                <h2>{isGu ? 'તાજા ખેડૂત પાક લોટ્સ' : 'Fresh Farmer Crop Lots'}</h2>
              </div>
            </div>
            <p className="td-dh-sub">
              {isGu ? 'માર્કેટમાં નવા લિસ્ટ થયેલા સીધા ખેડૂત લોટ્સ' : 'Latest active crop lots directly from farmers'}
            </p>

            <div className="td-alerts-list">
              {recentCrops.length === 0 ? (
                <p className="td-empty-state">
                  {isGu ? 'હાલમાં કોઈ સક્રિય પાક લોટ ઉપલબ્ધ નથી.' : 'No active farmer listings right now.'}
                </p>
              ) : (
                recentCrops.slice(0, 4).map((crop) => {
                  const title = getCropDisplayTitle(crop, lang);
                  const farmerName = getPersonDisplayName(crop.farmer, lang, 'Farmer', 'ખેડૂત');
                  const locText = [
                    isGu ? crop.villageGu || crop.village : crop.village,
                    getDistrictLabel(crop.district, lang),
                  ]
                    .filter(Boolean)
                    .join(', ');
                  const imgSrc = resolveMediaUrl(
                    crop.photos?.[0],
                    getCropCategoryFallbackImg(crop.category)
                  );
                  return (
                    <div key={crop._id} className="td-alert-item">
                      <span className="td-ai-hub">
                        📍 {locText} • {crop.farmer?.verified712 ? (isGu ? '7/12 ચકાસાયેલ' : '7/12 Verified') : formatDigits(crop.lotId || '', isGu)}
                      </span>
                      <div className="td-ai-main">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img
                            src={imgSrc}
                            alt={title}
                            style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                          />
                          <div>
                            <strong className="td-ai-crop">{title}</strong>
                            <span className="td-ai-qty">
                              {formatNumber(crop.remainingQuantity ?? crop.quantity ?? 0, isGu)}{' '}
                              {getWeightUnitLabel(crop.quantityUnit || 'quintal', lang)} • {farmerName}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="td-ai-price">
                            {formatPrice(crop.pricePer20kg || 0, isGu)}/{isGu ? 'મણ' : '20kg'}
                          </span>
                          <button
                            type="button"
                            className="td-btn-mini-offer"
                            onClick={() => navigate(`/buyer/crop/${crop._id}`)}
                          >
                            {isGu ? 'ઓફર આપો' : 'Make Offer'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="td-alerts-footer">
              <Link to="/buyer/browse" className="td-link-all-lots">
                {isGu ? 'તમામ બલ્ક પાક લોટ્સ જુઓ →' : 'Browse All Crop Lots →'}
              </Link>
            </div>
          </div>

          {/* Government Mandi Benchmark Table */}
          <div className="td-card td-mandi-card">
            <div className="td-card-head">
              <div className="td-card-title">
                <span className="td-head-icon">📊</span>
                <h2>{isGu ? 'સરકારી મંડી ભાવ બેન્ચમાર્ક' : 'APMC Mandi Price Benchmarks'}</h2>
              </div>
            </div>
            <p className="td-dh-sub">
              {isGu ? 'લાઇવ યાર્ડ રેટ્સ (પ્રતિ ૨૦ કિગ્રા / મણ)' : 'Live APMC Yard Rates (per 20kg)'}
            </p>

            <div className="td-mandi-tables">
              {apmcRates.length === 0 ? (
                <p className="td-empty-state">
                  {isGu ? 'યાર્ડ રેટ્સ ઉપલબ્ધ નથી.' : 'APMC rates unavailable right now.'}
                </p>
              ) : (
                apmcRates.slice(0, 4).map((rate) => {
                  const min20 = Math.round((rate.minPrice || 0) / 5);
                  const max20 = Math.round((rate.maxPrice || 0) / 5);
                  const mod20 = Math.round((rate.modalPrice || 0) / 5);
                  const yardLabel = getApmcYardLabel(
                    isGu ? rate.apmcYardGu || rate.apmcYard : rate.apmcYard,
                    rate.district,
                    lang
                  );
                  const cropLabel = isGu
                    ? rate.cropGu || translateCropName(rate.crop, 'gu')
                    : translateCropName(rate.crop, 'en');
                  return (
                    <div key={rate._id} className="td-mandi-box">
                      <div className="td-mb-head">
                        <strong>
                          {yardLabel} ({cropLabel})
                        </strong>
                        <span className={`td-mb-trend ${rate.change >= 0 ? 'text-green' : 'text-gold'}`}>
                          {rate.change >= 0 ? '▲' : '▼'}{' '}
                          {formatPrice(Math.abs(rate.change || 0), isGu)}
                        </span>
                      </div>
                      <div className="td-mb-range">
                        {isGu ? 'રેન્જ (પ્રતિ મણ):' : 'Range (per 20kg):'}{' '}
                        <strong>
                          {formatPrice(min20, isGu)} - {formatPrice(max20, isGu)}
                        </strong>
                      </div>
                      <div className="td-mb-mini-stats">
                        <span>
                          {isGu ? 'નીચો:' : 'Min:'} {formatPrice(min20, isGu)}
                        </span>
                        <span>
                          {isGu ? 'મોડલ:' : 'Modal:'} <strong>{formatPrice(mod20, isGu)}</strong>
                        </span>
                        <span>
                          {isGu ? 'ઊંચો:' : 'Max:'} {formatPrice(max20, isGu)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="td-mandi-footer-note">
              <span>
                🌾 <strong>{isGu ? 'જીનિંગ ગેટ પાસ સુવિધા:' : 'Digital Gate Pass:'}</strong>{' '}
                {isGu
                  ? 'સોદો કન્ફર્મ થતાં ડિજિટલ APMC ચિઠ્ઠી અને RTGS હિસાબ ઓટોમેટિક જનરેટ થાય છે.'
                  : 'Digital APMC slip and RTGS settlement receipt generate automatically upon deal confirmation.'}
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
                <label>{isGu ? 'સ્લિપ નંબર (Serial #):' : 'Weighbridge Serial Number:'}</label>
                <input
                  type="text"
                  value={slipNumber}
                  onChange={(e) => setSlipNumber(e.target.value)}
                  className="td-mf-input"
                  required
                />
              </div>
              <div className="td-mf-group">
                <label>{isGu ? 'વાસ્તવિક નેટ વજન અને એકમ:' : 'Actual Net Weight & Unit:'}</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={formatDigits(slipWeight, isGu)}
                    onChange={(e) => setSlipWeight(cleanNumericInput(e.target.value, true))}
                    placeholder={isGu ? 'દા.ત. ૫૦.૫' : 'e.g. 50.5'}
                    className="td-mf-input"
                    style={{ flex: 1 }}
                    required
                  />
                  <select
                    value={slipWeightUnit}
                    onChange={(e) => setSlipWeightUnit(e.target.value)}
                    className="td-mf-input"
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
                  ⚖️ {formatEquivalentWeights(slipWeight, slipWeightUnit, isGu)}
                </small>
              </div>
              <div
                className="td-mf-dropzone"
                style={{ cursor: 'pointer' }}
                onClick={() => slipFileRef.current?.click()}
              >
                <span className="td-dz-icon">📷</span>
                <p>
                  {slipFile
                    ? `✓ ${slipFile.name}`
                    : isGu
                    ? 'ધર્મકાંટા સ્લિપનો ફોટો / PDF પસંદ કરવા ક્લિક કરો'
                    : 'Click to upload photo or PDF of weighbridge slip'}
                </p>
                <small>{isGu ? 'માન્ય ફોર્મેટ: JPG, PNG, PDF' : 'Supported: JPG, PNG, PDF'}</small>
                <input
                  ref={slipFileRef}
                  type="file"
                  accept="image/*,.pdf"
                  style={{ display: 'none' }}
                  onChange={(e) => setSlipFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="td-modal-actions">
                <button
                  type="button"
                  className="td-btn-cancel"
                  onClick={() => setShowSlipModal(false)}
                >
                  {isGu ? 'રદ કરો' : 'Cancel'}
                </button>
                <button type="submit" className="td-btn-confirm-upload" disabled={uploadingSlip}>
                  {uploadingSlip
                    ? isGu
                      ? 'અપલોડ થાય છે...'
                      : 'Uploading...'
                    : isGu
                    ? '✓ સ્લિપ સેવ અને કન્ફર્મ કરો'
                    : '✓ Save & Confirm Slip'}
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
