import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { getTraderById, getMyCrops, createOffer, createConversation } from '../../services/api';
import { formatDigits, formatNumber } from '../../utils/numberUtils';
import { formatShortInr, WEIGHT_UNITS, getWeightUnitLabel, translateCropName } from '../../utils/cropConstants';
import { getDistrictLabel, getTalukaLabel, getApmcYardLabel } from '../../data/gujaratLocations';
import toast from 'react-hot-toast';
import './TraderProfilePage.css';

const TraderProfilePage = () => {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();

  const [trader, setTrader] = useState(null);
  const [myCrops, setMyCrops] = useState([]);
  const [loading, setLoading] = useState(true);

  // Direct Deal Form State
  const [selectedCropId, setSelectedCropId] = useState('');
  const [customCropName, setCustomCropName] = useState('Shankar-6 Cotton');
  const [dealQty, setDealQty] = useState('');
  const [dealUnit, setDealUnit] = useState('quintal');
  const [expectedRate20kg, setExpectedRate20kg] = useState('1720');
  const [villageTaluka, setVillageTaluka] = useState(
    [user?.village, user?.taluka, user?.district].filter(Boolean).join(', ') || 'Rajkot'
  );
  const [mobileNum, setMobileNum] = useState(user?.mobile || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        setLoading(true);
        const [tRes, cRes] = await Promise.all([
          getTraderById(id),
          getMyCrops({ status: 'active' }).catch(() => ({ data: { crops: [] } })),
        ]);
        if (!active) return;
        setTrader(tRes.data?.trader || null);

        const activeCrops = cRes.data?.crops || [];
        setMyCrops(activeCrops);
        if (activeCrops.length > 0) {
          setSelectedCropId(activeCrops[0]._id);
          setDealQty(String(activeCrops[0].remainingQuantity ?? activeCrops[0].quantity ?? 50));
          setDealUnit(activeCrops[0].quantityUnit || 'quintal');
          setExpectedRate20kg(String(activeCrops[0].pricePer20kg || Math.round((activeCrops[0].pricePerQuintal || 0) / 5) || 1720));
        }
      } catch (err) {
        toast.error(err.response?.data?.message || (lang === 'gu' ? 'વેપારીની વિગત મળી નથી' : 'Trader not found'));
        navigate('/farmer/traders');
      } finally {
        if (active) setLoading(false);
      }
    };
    if (id) loadData();
    return () => { active = false; };
  }, [id, lang, navigate]);

  const handleCropSelectChange = (val) => {
    setSelectedCropId(val);
    const chosen = myCrops.find((c) => c._id === val);
    if (chosen) {
      setDealQty(String(chosen.remainingQuantity ?? chosen.quantity ?? 50));
      setDealUnit(chosen.quantityUnit || 'quintal');
      setExpectedRate20kg(String(chosen.pricePer20kg || Math.round((chosen.pricePerQuintal || 0) / 5) || 1720));
    }
  };

  const handleOpenChatOnly = async () => {
    if (!trader) return;
    try {
      const res = await createConversation({ recipientId: trader._id });
      const convId = res.data?.conversation?._id;
      navigate(convId ? `/farmer/messages?conv=${convId}` : '/farmer/messages');
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'ચેટ શરૂ થઈ શકી નહીં' : 'Unable to start chat'));
    }
  };

  const handleSubmitDeal = async (e) => {
    e.preventDefault();
    if (!dealQty || Number(dealQty) <= 0 || !expectedRate20kg || Number(expectedRate20kg) <= 0) {
      toast.error(lang === 'gu' ? 'કૃપા કરીને જથ્થો અને અપેક્ષિત ભાવ દાખલ કરો' : 'Please enter valid quantity and rate');
      return;
    }
    try {
      setIsSubmitting(true);
      const chosenCrop = myCrops.find((c) => c._id === selectedCropId);
      const cropLabel = chosenCrop ? chosenCrop.title : customCropName;
      const unitLabel = getWeightUnitLabel(dealUnit, 'en');
      const res = await createOffer({
        ...(chosenCrop ? { cropId: chosenCrop._id } : {}),
        traderId: trader._id,
        cropName: cropLabel,
        cropNameGu: chosenCrop?.titleGu || cropLabel,
        quantity: Number(dealQty),
        quantityUnit: dealUnit,
        bidPer20kg: Number(expectedRate20kg),
        deliveryTerms: `From ${villageTaluka} • Contact: ${mobileNum}`,
        paymentTerms: '24-Hour RTGS / Escrow',
        message: `Direct farmer deal proposal from ${villageTaluka} (Mobile: ${mobileNum}): ${dealQty} ${unitLabel} ${cropLabel} @ ₹${expectedRate20kg}/20kg.`,
      });
      toast.success(lang === 'gu' ? 'ડીલ પ્રપોઝલ વેપારીને મોકલવામાં આવી! ડીલ રૂમ ખુલ્યો. 🎉' : 'Deal proposal sent to MongoDB! Deal Room opened. 🎉');
      const convId = res.data?.conversation?._id;
      navigate(convId ? `/farmer/messages?conv=${convId}` : '/farmer/messages');
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'પ્રપોઝલ મોકલવામાં ભૂલ થઈ' : 'Failed to send deal proposal'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading || !trader) {
    return (
      <div className="farmer-trader-profile-page">
        <div className="tp-container" style={{ textAlign: 'center', padding: '4rem' }}>
          {lang === 'gu' ? 'વેપારીની પ્રોફાઇલ લોડ થઈ રહી છે...' : 'Loading trader profile from MongoDB...'}
        </div>
      </div>
    );
  }

  const firmName = lang === 'gu' ? (trader.companyName || trader.name) : (trader.companyNameEn || trader.nameEn || trader.name);
  const proprietorName = lang === 'gu' ? (trader.proprietor || trader.name) : (trader.proprietorEn || trader.nameEn || trader.name);
  const fallbackLoc = [
    trader.village,
    getTalukaLabel(trader.taluka, trader.district, lang),
    getDistrictLabel(trader.district, lang),
  ]
    .filter(Boolean)
    .join(', ');
  const fullAddr = lang === 'gu' ? (trader.address || fallbackLoc) : (trader.addressEn || fallbackLoc);
  const rawBuying = (lang === 'gu' ? trader.commodities : trader.commoditiesEn) || ['Cotton', 'Groundnut', 'Cumin'];
  const buyingList = rawBuying.map((item) => translateCropName(item, lang));

  return (
    <div className="farmer-trader-profile-page">
      <div className="tp-container">

        {/* Top Breadcrumb & Portal Zone */}
        <div className="tp-top-nav-bar">
          <Link to="/farmer/traders" className="tp-back-link">
            ← {lang === 'gu' ? 'વેપારીઓની યાદી પર પાછા જાઓ' : 'Back to Traders Directory'}
          </Link>
          <span className="tp-zone-pill">
            <span className="tp-zone-dot">●</span>
            {getApmcYardLabel(trader.licensedMandis, trader.district || 'Gujarat', lang)}
          </span>
        </div>

        {/* Trader Main Profile Header Card */}
        <div className="tp-header-card">
          <div className="tp-hc-top-row">
            <div className="tp-hc-identity">
              <div className="tp-factory-avatar">
                <span className="fa-icon">🏭</span>
                <span className="fa-online-dot" title="Verified"></span>
              </div>

              <div className="tp-hc-titles">
                <div className="tp-title-row">
                  <h1 className="tp-trader-name">{firmName}</h1>
                  {trader.isVerified && (
                    <span className="tp-live-verified-badge">
                      <span className="live-dot-pulse"></span>
                      {lang === 'gu' ? 'વેરિફાઇડ વેપારી' : 'Verified Trader'}
                    </span>
                  )}
                </div>
                <span className="tp-trader-sub">
                  {getDistrictLabel(trader.district || 'Gujarat', lang)} •{' '}
                  {trader.apmcLicense
                    ? `APMC: ${trader.apmcLicense}`
                    : (lang === 'gu' ? 'APMC નોંધાયેલ' : 'APMC Registered')}
                </span>

                <div className="tp-owner-strip">
                  <span>👤 {lang === 'gu' ? `પ્રોપરાઈટર: ${proprietorName}` : `Proprietor: ${proprietorName}`}</span>
                  {trader.gstNumber && (
                    <>
                      <span className="tp-dot-sep">•</span>
                      <span>🧾 GST: {trader.gstNumber}</span>
                    </>
                  )}
                </div>

                <div className="tp-cert-badges-row">
                  {trader.apmcLicense && (
                    <span className="cert-badge govt">
                      🛡️ {lang === 'gu' ? `APMC લાઇસન્સ (${trader.apmcLicense})` : `APMC License (${trader.apmcLicense})`}
                    </span>
                  )}
                  {trader.escrowBalance > 0 && (
                    <span className="cert-badge protect">
                      🌾 {lang === 'gu'
                        ? `એસ્ક્રો ગેરંટી: ${formatShortInr(trader.escrowBalance, true)}`
                        : `Escrow Pool: ${formatShortInr(trader.escrowBalance, false)}`}
                    </span>
                  )}
                </div>

                <div className="tp-rating-line">
                  <span className="stars-val">{formatDigits(trader.rating || 4.8, lang === 'gu')} ★★★★★</span>
                  <span className="review-count">
                    ({formatDigits(trader.dealsCount || 0, lang === 'gu')} {lang === 'gu' ? 'સફળ સોદા' : 'Completed Deals'})
                  </span>
                </div>
              </div>
            </div>

            {/* Top Right Direct CTA Buttons */}
            <div className="tp-hc-actions">
              {trader.mobile && (
                <a href={`tel:${trader.mobile}`} className="tp-btn-direct-call">
                  <span className="btn-call-icon">📞</span>
                  <div className="btn-call-text">
                    <span className="btn-call-label">{lang === 'gu' ? 'સીધો ફોન કરો' : 'Direct Call'}</span>
                    <strong className="btn-call-num">
                      {lang === 'gu' ? '+૯૧' : '+91'} {formatDigits(trader.mobile, lang === 'gu')}
                    </strong>
                  </div>
                </a>
              )}
              <button type="button" className="tp-btn-send-deal" onClick={handleOpenChatOnly}>
                💬 {lang === 'gu' ? 'સીધી ચેટ શરૂ કરો' : 'Start Direct Chat'}
              </button>
            </div>
          </div>

          {/* 4 Real Stats Metrics Row */}
          <div className="tp-stats-metrics-grid">
            <div className="tp-metric-box">
              <span className="m-icon green">🤝</span>
              <div className="m-text">
                <strong className="m-num">{formatDigits(trader.dealsCount || 0, lang === 'gu')}</strong>
                <span className="m-lbl">{lang === 'gu' ? 'સફળ સોદા' : 'Completed Deals'}</span>
              </div>
            </div>
            <div className="tp-metric-box">
              <span className="m-icon blue">📦</span>
              <div className="m-text">
                <strong className="m-num">
                  {formatNumber(trader.dailyCapacityQtl || 1000, lang === 'gu')} {lang === 'gu' ? 'ક્વિન્ટલ' : 'Qtl'}
                </strong>
                <span className="m-lbl">{lang === 'gu' ? 'દૈનિક ખરીદ ક્ષમતા' : 'Daily Intake Capacity'}</span>
              </div>
            </div>
            <div className="tp-metric-box">
              <span className="m-icon purple">🛡️</span>
              <div className="m-text">
                <strong className="m-num">{formatShortInr(trader.escrowBalance || 0, lang === 'gu')}</strong>
                <span className="m-lbl">{lang === 'gu' ? 'APMC એસ્ક્રો બેલેન્સ' : 'Verified Escrow Balance'}</span>
              </div>
            </div>
            <div className="tp-metric-box">
              <span className="m-icon orange">⚡</span>
              <div className="m-text">
                <strong className="m-num">{lang === 'gu' ? '૨૪ કલાક' : '24 Hours'}</strong>
                <span className="m-lbl">{lang === 'gu' ? 'સરેરાશ RTGS ચુકવણી' : 'Avg. RTGS Payout'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2-Column Grid Layout */}
        <div className="tp-content-grid">

          {/* LEFT COLUMN: Locations, Facilities, Buying Commodities */}
          <div className="tp-col-main">

            <div className="tp-card">
              <div className="tp-card-header">
                <div className="ch-left">
                  <span className="ch-icon">📍</span>
                  <h2 className="ch-title">{lang === 'gu' ? 'વેપારનું સરનામું અને યાર્ડ ફેસિલિટી' : 'Locations & Yard Facilities'}</h2>
                </div>
                <span className="tp-sector-tag">{getDistrictLabel(trader.district || 'Gujarat', lang)} APMC</span>
              </div>

              <div className="tp-card-body">
                <div className="tp-office-address-banner">
                  <span className="oa-icon">🏢</span>
                  <div className="oa-info">
                    <strong>{lang === 'gu' ? 'મુખ્ય એકમ અને ઓફિસ:' : 'Head Office & Yard:'}</strong>
                    <p className="oa-text">{fullAddr}</p>
                    <span className="oa-landmark">{getApmcYardLabel(trader.licensedMandis, trader.district || 'Gujarat', lang)}</span>
                  </div>
                </div>

                <div className="tp-facilities-grid">
                  <div className="tp-fac-tile">
                    <span className="fac-icon">⚖️</span>
                    <strong className="fac-title">{lang === 'gu' ? '૫૦ ટન ડિજિટલ કાંટો' : '50-Ton Digital Weighbridge'}</strong>
                    <span className="fac-tag">
                      {trader.infrastructure?.weighbridge50T
                        ? (lang === 'gu' ? '✓ ઉપલબ્ધ' : '✓ Available')
                        : (lang === 'gu' ? 'APMC યાર્ડ કાંટો' : 'APMC Yard Weighbridge')}
                    </span>
                  </div>
                  <div className="tp-fac-tile">
                    <span className="fac-icon">🧪</span>
                    <strong className="fac-title">{lang === 'gu' ? 'મોઇશ્ચર ટેસ્ટિંગ લેબ' : 'Instant Moisture Lab'}</strong>
                    <span className="fac-tag">
                      {trader.infrastructure?.moistureLab
                        ? (lang === 'gu' ? '✓ સ્થળ પર લેબ' : '✓ On-site Lab')
                        : (lang === 'gu' ? 'APMC ગુણવત્તા ડેસ્ક' : 'APMC Quality Desk')}
                    </span>
                  </div>
                  <div className="tp-fac-tile">
                    <span className="fac-icon">🛋️</span>
                    <strong className="fac-title">{lang === 'gu' ? 'ખેડૂત વિશ્રામ સુવિધા' : 'Farmer Lounge'}</strong>
                    <span className="fac-tag">
                      {trader.infrastructure?.restLounge
                        ? (lang === 'gu' ? '✓ AC વિશ્રામ ગૃહ ઉપલબ્ધ' : '✓ AC Lounge Available')
                        : (lang === 'gu' ? 'યાર્ડ સુવિધાઓ' : 'Yard Amenities')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="tp-card">
              <div className="tp-card-header">
                <div className="ch-left">
                  <span className="ch-icon">🌾</span>
                  <h2 className="ch-title">{lang === 'gu' ? 'ખરીદી પાક' : 'Commodities Buying'}</h2>
                </div>
                <span className="tp-live-buying-pill">● {lang === 'gu' ? 'સક્રિય ખરીદી ચાલુ' : 'Active Procurement'}</span>
              </div>

              <div className="tp-card-body">
                <div className="tp-commodities-list">
                  {buyingList.map((item, idx) => (
                    <div key={idx} className="tp-comm-card">
                      <div className="comm-left">
                        <div className="comm-icon-box">🌾</div>
                        <div className="comm-info">
                          <h3 className="comm-name">{item}</h3>
                          <div className="comm-payment-hint">✓ {lang === 'gu' ? 'તાત્કાલિક RTGS / એસ્ક્રો ચુકવણી' : 'Instant RTGS / Escrow Payout'}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-offer-commodity"
                        onClick={() => {
                          setCustomCropName(item);
                          toast.success(lang === 'gu' ? `${item} પસંદ થયો — જમણી બાજુ ફોર્મ ભરો` : `Selected ${item} — fill proposal form`);
                        }}
                      >
                        {lang === 'gu' ? 'ઓફર મોકલો →' : 'Propose Deal →'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Escrow & Farmer Direct Deal Proposal Form */}
          <div className="tp-col-side">

            <div className="tp-card tp-escrow-card">
              <div className="tp-escrow-head">
                <span className="esc-shield-icon">🛡️</span>
                <div>
                  <h3 className="esc-title">{lang === 'gu' ? 'પેમેન્ટ સુરક્ષા ગેરેંટી' : 'Escrow Guarantee'}</h3>
                  <span className="esc-sub">{trader.apmcLicense || 'Gujarat APMC'}</span>
                </div>
                <span className="esc-gov-tag">{lang === 'gu' ? 'ચકાસાયેલ' : 'VERIFIED'}</span>
              </div>
              <div className="tp-escrow-body">
                <div className="esc-point">
                  <span className="ep-tick">✓</span>
                  <span>{lang === 'gu' ? 'તોલમાપ પછી ૨૪ કલાકમાં સીધા બેંક ખાતામાં ચુકવણી.' : 'Direct bank settlement within 24 hrs of weighment.'}</span>
                </div>
              </div>
            </div>

            {/* Farmer Direct Deal Proposal Form */}
            <div className="tp-card tp-deal-form-card">
              <div className="tp-deal-form-header">
                <h3 className="df-title">{lang === 'gu' ? 'ખેડૂત સીધો સોદો ફોર્મ' : 'Send Direct Deal Proposal'}</h3>
                <p className="df-sub">
                  {lang === 'gu'
                    ? `${firmName} ને સીધો તમારા પાકનો પ્રસ્તાવ મોકલો.`
                    : `Send your crop quote directly to ${firmName}.`}
                </p>
              </div>

              <form onSubmit={handleSubmitDeal} className="tp-deal-form-body">
                {myCrops.length > 0 ? (
                  <div className="df-group">
                    <label>{lang === 'gu' ? 'તમારો પાક પસંદ કરો *' : 'Select Your Listed Crop *'}</label>
                    <select value={selectedCropId} onChange={(e) => handleCropSelectChange(e.target.value)} className="df-select">
                      {myCrops.map((c) => (
                        <option key={c._id} value={c._id}>
                          {(lang === 'gu' ? c.titleGu : c.title) || c.title} ({formatDigits(c.remainingQuantity ?? c.quantity, lang === 'gu')}{' '}
                          {getWeightUnitLabel(c.quantityUnit, lang)})
                        </option>
                      ))}
                      <option value="">{lang === 'gu' ? 'અન્ય પાક લખો' : 'Other Crop'}</option>
                    </select>
                  </div>
                ) : null}

                {(!myCrops.length || !selectedCropId) && (
                  <div className="df-group">
                    <label>{lang === 'gu' ? 'પાકનું નામ *' : 'Crop Name *'}</label>
                    <input type="text" value={customCropName} onChange={(e) => setCustomCropName(e.target.value)} className="df-input" required />
                  </div>
                )}

                <div className="df-group">
                  <label>{lang === 'gu' ? 'જથ્થો અને વજન એકમ *' : 'Quantity & Weight Unit *'}</label>
                  <div className="tp-qty-unit-row">
                    <input
                      type="number"
                      placeholder="50"
                      value={dealQty}
                      onChange={(e) => setDealQty(e.target.value)}
                      className="df-input"
                      style={{ flex: 1, minWidth: 0 }}
                      min="0.1"
                      step="any"
                      required
                    />
                    <select
                      value={dealUnit}
                      onChange={(e) => setDealUnit(e.target.value)}
                      className="df-select tp-unit-select"
                    >
                      {WEIGHT_UNITS.map((u) => (
                        <option key={u.value} value={u.value}>
                          {lang === 'gu' ? u.labelGu : u.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="df-group">
                  <label>{lang === 'gu' ? 'અપેક્ષિત ભાવ (પ્રતિ ૨૦ કિગ્રા / મણ) *' : 'Expected Rate (₹ / 20kg) *'}</label>
                  <input type="number" value={expectedRate20kg} onChange={(e) => setExpectedRate20kg(e.target.value)} className="df-input" min="100" required />
                </div>

                <div className="df-group">
                  <label>{lang === 'gu' ? 'તમારું ગામ અને તાલુકો *' : 'Village / Taluka *'}</label>
                  <input type="text" value={villageTaluka} onChange={(e) => setVillageTaluka(e.target.value)} className="df-input" required />
                </div>

                <div className="df-group">
                  <label>{lang === 'gu' ? 'મોબાઇલ નંબર *' : 'Mobile Number *'}</label>
                  <input type="text" value={mobileNum} onChange={(e) => setMobileNum(e.target.value)} className="df-input" required />
                </div>

                <button type="submit" className="df-btn-submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? (lang === 'gu' ? 'મોકલાઈ રહ્યું છે...' : 'Submitting...')
                    : (lang === 'gu' ? '▶ ડીલ પ્રપોઝલ મોકલો & ચેટ ખોલો' : '▶ Send Proposal & Open Deal Room')}
                </button>
              </form>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default TraderProfilePage;
