import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { getTraders, createConversation } from '../../services/api';
import { formatDigits, formatNumber } from '../../utils/numberUtils';
import { GUJARAT_DISTRICTS, getDistrictLabel, getTalukaLabel, getApmcYardLabel } from '../../data/gujaratLocations';
import { formatShortInr, translateCropName } from '../../utils/cropConstants';
import toast from 'react-hot-toast';
import './NearbyTradersPage.css';

const NearbyTradersPage = () => {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [traders, setTraders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [districtFilter, setDistrictFilter] = useState('all');
  const [cropFilter, setCropFilter] = useState('all'); // all, Cotton, Cumin, Groundnut, Wheat
  const [sortBy, setSortBy] = useState('rating'); // rating, deals, capacity
  const [rtgsOnly, setRtgsOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTraderId, setSelectedTraderId] = useState(null);

  useEffect(() => {
    let active = true;
    getTraders({
      district: districtFilter,
      crop: cropFilter,
      rtgsOnly: rtgsOnly ? 'true' : undefined,
      sort: sortBy,
      search: searchTerm.trim() || undefined,
    })
      .then((res) => {
        if (!active) return;
        const list = res.data?.traders || [];
        setTraders(list);
        setSelectedTraderId((prev) => prev || list[0]?._id || null);
      })
      .catch((err) => {
        if (active) {
          toast.error(err.response?.data?.message || (lang === 'gu' ? 'વેપારીઓની યાદી લોડ થઈ શકી નથી' : 'Failed to load traders'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [districtFilter, cropFilter, rtgsOnly, sortBy, searchTerm, lang]);

  const handleStartChat = async (trader) => {
    try {
      const res = await createConversation({ recipientId: trader._id });
      const convId = res.data?.conversation?._id;
      navigate(convId ? `/farmer/messages?conv=${convId}` : '/farmer/messages');
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'ચેટ શરૂ થઈ શકી નહીં' : 'Unable to start chat'));
    }
  };

  const farmLocText =
    [
      user?.village,
      user?.taluka ? getTalukaLabel(user.taluka, user?.district, lang) : '',
      getDistrictLabel(user?.district || 'Gujarat', lang),
    ]
      .filter(Boolean)
      .join(', ') || getDistrictLabel('Gujarat', lang);
  const topPins = traders.slice(0, 3);

  return (
    <div className="nearby-traders-page">
      <div className="nt-container">

        {/* Top Farm Location & Trust Bar */}
        <div className="nt-top-location-bar">
          <div className="nt-tlb-left">
            <span className="farm-pin-icon">📍</span>
            <span>
              {lang === 'gu' ? 'તમારું ફાર્મ લોકેશન: ' : 'Your Farm Location: '}
              <strong>{farmLocText}</strong>
            </span>
            {user?.surveyNo && (
              <>
                <span className="tlb-sep">|</span>
                <span>{lang === 'gu' ? `૭/૧૨ ખાતા/સર્વે: ${formatDigits(user.surveyNo, true)}` : `7/12 Survey: ${user.surveyNo}`}</span>
              </>
            )}
          </div>

          <div className="nt-tlb-right">
            <span className="tlb-shield">🛡️ {lang === 'gu' ? 'ચકાસાયેલા APMC લાયસન્સ વેપારીઓ' : 'Verified APMC Traders'}</span>
            <span className="tlb-sep">|</span>
            <a href="tel:1800543388" className="tlb-help">📞 {lang === 'gu' ? 'હેલ્પલાઇન: ૧૮૦૦-૫૪૩-૩૮૮' : 'Helpline: 1800-543-388'}</a>
          </div>
        </div>

        {/* Header Hero */}
        <div className="nt-header-hero">
          <div className="nt-hh-left">
            <div className="nt-dir-badge">
              {lang === 'gu' ? 'ડિરેક્ટરી સેવા • લાઈવ ચકાસાયેલ યાદી' : 'DIRECTORY SERVICE • Live Verified Registry'}
            </div>
            <h1 className="nt-page-title">
              {lang === 'gu' ? 'પ્રમાણિત વેપારીઓ અને જીનર્સ ડિરેક્ટરી' : 'Verified Traders & Ginners Directory'}
            </h1>
            <p className="nt-page-sub">
              {lang === 'gu'
                ? 'ગુજરાતના APMC લાયસન્સ ધરાવતા વેપારીઓ શોધો, સુવિધાઓ તપાસો અને સીધી ડીલ પ્રપોઝલ મોકલો.'
                : 'Discover licensed APMC millers & buyers across Gujarat and send direct crop proposals.'}
            </p>
          </div>

          <div className="nt-hh-right">
            <div className="nt-trader-count-box">
              <span className="tc-icon">🏭</span>
              <div className="tc-text">
                <span className="tc-num">{formatDigits(traders.length, lang === 'gu')}</span>
                <span className="tc-label">{lang === 'gu' ? 'સક્રિય વેપારીઓ ઉપલબ્ધ' : 'Active Verified Buyers'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Filters Toolbar */}
        <div className="nt-filter-card">
          <div className="nt-filter-row" style={{ flexWrap: 'wrap', gap: '12px' }}>

            {/* District Select (All 33 Gujarat Districts) */}
            <div className="filter-group">
              <span className="fg-label">📍 {lang === 'gu' ? 'જિલ્લો:' : 'District:'}</span>
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600 }}
              >
                <option value="all">{lang === 'gu' ? 'બધા જિલ્લા (૩૩ જિલ્લા)' : 'All Gujarat (33 Districts)'}</option>
                {GUJARAT_DISTRICTS.map((d) => (
                  <option key={d.district} value={d.district}>
                    {lang === 'gu' ? d.gu : d.district}
                  </option>
                ))}
              </select>
            </div>

            {/* Crop Buyer Filter */}
            <div className="filter-group">
              <span className="fg-label">🌾 {lang === 'gu' ? 'ખરીદનાર પાક:' : 'Buying Crop:'}</span>
              <div className="pill-btn-group">
                {[
                  { val: 'all', gu: 'તમામ', en: 'All' },
                  { val: 'Cotton', gu: 'કપાસ', en: 'Cotton' },
                  { val: 'Cumin', gu: 'જીરૂ', en: 'Cumin' },
                  { val: 'Groundnut', gu: 'મગફળી', en: 'Groundnut' },
                  { val: 'Wheat', gu: 'ઘઉં', en: 'Wheat' },
                ].map((c) => (
                  <button
                    key={c.val}
                    type="button"
                    className={`pill-btn ${cropFilter === c.val ? 'active' : ''}`}
                    onClick={() => setCropFilter(c.val)}
                  >
                    {lang === 'gu' ? c.gu : c.en}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Search */}
            <div className="filter-group nt-search-group">
              <input
                type="text"
                className="nt-search-input"
                placeholder={lang === 'gu' ? 'પેઢી / શહેર / લાઇસન્સ શોધો...' : 'Search firm / city / license...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

          </div>

          {/* Sort & Verified Toggle */}
          <div className="nt-filter-sub-row">
            <div className="sort-group">
              <span className="fg-label">⇅ {lang === 'gu' ? 'ક્રમ મુજબ:' : 'Sort by:'}</span>
              <button type="button" className={`sort-chip ${sortBy === 'rating' ? 'active' : ''}`} onClick={() => setSortBy('rating')}>
                ⭐ {lang === 'gu' ? 'ટોપ રેટિંગ' : 'Top Rated'}
              </button>
              <button type="button" className={`sort-chip ${sortBy === 'deals' ? 'active' : ''}`} onClick={() => setSortBy('deals')}>
                🤝 {lang === 'gu' ? 'સૌથી વધુ સોદા' : 'Most Active'}
              </button>
              <button type="button" className={`sort-chip ${sortBy === 'capacity' ? 'active' : ''}`} onClick={() => setSortBy('capacity')}>
                📦 {lang === 'gu' ? 'મોટી ખરીદ ક્ષમતા' : 'High Intake Capacity'}
              </button>
            </div>

            <div className="rtgs-group">
              <label className="rtgs-label">
                <input type="checkbox" checked={rtgsOnly} onChange={(e) => setRtgsOnly(e.target.checked)} />
                <span>✓ {lang === 'gu' ? 'માત્ર APMC વેરિફાઇડ વેપારીઓ' : 'APMC Verified Only'}</span>
              </label>
              <span className="results-count-text">
                {lang === 'gu' ? `કુલ પરિણામો: ${formatDigits(traders.length, true)}` : `Results: ${traders.length}`}
              </span>
            </div>
          </div>
        </div>

        {/* 2-Column Split: Hub Map + Profiles */}
        <div className="nt-content-grid">

          {/* LEFT: APMC Hub Visual Map */}
          <div className="nt-map-col">
            <div className="nt-map-card">
              <div className="nt-map-header">
                <div className="mh-left">
                  <span className="map-icon">🗺️</span>
                  <div>
                    <h3 className="mh-title">{lang === 'gu' ? 'ગુજરાત APMC હબ મેપ' : 'Gujarat APMC Hub Map'}</h3>
                    <span className="mh-sub">{farmLocText}</span>
                  </div>
                </div>
              </div>

              <div className="nt-map-canvas-wrap">
                <svg className="nt-map-svg" viewBox="0 0 400 440">
                  <defs>
                    <pattern id="mapGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.8" />
                    </pattern>
                  </defs>
                  <rect width="400" height="440" fill="#f8fafc" />
                  <rect width="400" height="440" fill="url(#mapGrid)" />

                  <path d="M 60 20 Q 120 180 200 240 T 320 420" fill="none" stroke="#cbd5e1" strokeWidth="12" strokeLinecap="round" />
                  <path d="M 60 20 Q 120 180 200 240 T 320 420" fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6,6" />

                  {[
                    { cx: 220, cy: 290, rx: 165, ry: 258, color: '#15803d' },
                    { cx: 105, cy: 140, rx: 50, ry: 112, color: '#0284c7' },
                    { cx: 285, cy: 115, rx: 225, ry: 85, color: '#ea580c' },
                  ].map((pos, idx) => {
                    const tr = topPins[idx];
                    if (!tr) return null;
                    const label = (lang === 'gu' ? (tr.companyName || tr.name) : (tr.companyNameEn || tr.nameEn || tr.name)).slice(0, 18);
                    return (
                      <g key={tr._id}>
                        <line x1="160" y1="210" x2={pos.cx} y2={pos.cy} stroke={pos.color} strokeWidth="2" strokeDasharray="4,4" />
                        <g className="map-pin-group" style={{ cursor: 'pointer' }} onClick={() => navigate(`/farmer/traders/${tr._id}`)}>
                          <circle cx={pos.cx} cy={pos.cy} r="15" fill={pos.color} />
                          <text x={pos.cx} y={pos.cy + 4} fill="#ffffff" fontSize="10" fontWeight="800" textAnchor="middle">
                            {formatDigits(tr.rating || 4.8, lang === 'gu')}★
                          </text>
                          <rect x={pos.rx} y={pos.ry} width="120" height="20" rx="4" fill="#ffffff" stroke={pos.color} strokeWidth="1.5" />
                          <text x={pos.rx + 60} y={pos.ry + 14} fill={pos.color} fontSize="9.5" fontWeight="700" textAnchor="middle">
                            {label}
                          </text>
                        </g>
                      </g>
                    );
                  })}

                  <g className="farm-pin-group">
                    <circle cx="160" cy="210" r="24" fill="rgba(21, 128, 61, 0.2)" />
                    <circle cx="160" cy="210" r="16" fill="#15803d" />
                    <text x="160" y="215" fill="#ffffff" fontSize="12" fontWeight="800" textAnchor="middle">🌾</text>
                    <rect x="105" y="180" width="110" height="20" rx="4" fill="#0f172a" />
                    <text x="160" y="194" fill="#ffffff" fontSize="10" fontWeight="800" textAnchor="middle">
                      {lang === 'gu' ? 'તમારું ખેતર' : 'Your Farmland'}
                    </text>
                  </g>
                </svg>
              </div>

              <div className="nt-map-legend">
                <div className="leg-item"><span className="leg-dot farm"></span><span>{lang === 'gu' ? 'તમારું ખેતર' : 'Your Farm'}</span></div>
                <div className="leg-item"><span className="leg-dot trader"></span><span>{lang === 'gu' ? 'વેરિફાઇડ વેપારીઓ' : 'Verified Traders'}</span></div>
                <span className="gis-tag">{lang === 'gu' ? 'ગુજરાત APMC નેટવર્ક' : 'Gujarat APMC Network'}</span>
              </div>
            </div>
          </div>

          {/* RIGHT: Verified Trader Profiles List from MongoDB */}
          <div className="nt-profiles-col">
            <div className="nt-profiles-header">
              <span className="ph-title">{lang === 'gu' ? 'પ્રમાણિત વેપારીઓની યાદી' : 'VERIFIED TRADER PROFILES'}</span>
              <span className="ph-gov-tag">🛡️ {lang === 'gu' ? 'સરકારી APMC નોંધણી' : 'APMC Registered'}</span>
            </div>

            {loading ? (
              <div className="nt-trader-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
                {lang === 'gu' ? 'વેપારીઓની યાદી લોડ થાય છે...' : 'Loading verified traders from MongoDB...'}
              </div>
            ) : traders.length === 0 ? (
              <div className="nt-trader-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
                <p>{lang === 'gu' ? 'પસંદ કરેલા ફિલ્ટર મુજબ કોઈ વેપારી મળ્યા નથી.' : 'No traders match the selected filters.'}</p>
              </div>
            ) : (
              <div className="nt-cards-list">
                {traders.map((trader) => {
                  const title = lang === 'gu'
                    ? (trader.companyName || trader.name)
                    : (trader.companyNameEn || trader.nameEn || trader.name);
                  const owner = lang === 'gu'
                    ? (trader.proprietor || trader.name)
                    : (trader.proprietorEn || trader.nameEn || trader.name);
                  const locText =
                    [
                      getTalukaLabel(trader.taluka, trader.district, lang),
                      getDistrictLabel(trader.district || 'Gujarat', lang),
                    ]
                      .filter(Boolean)
                      .join(', ') || getDistrictLabel('Gujarat', lang);
                  const cropsLabel = lang === 'gu'
                    ? (trader.commodities?.length
                        ? trader.commodities.map((c) => translateCropName(c, 'gu')).join(', ')
                        : 'કપાસ, મગફળી, જીરૂ')
                    : (trader.commoditiesEn?.length
                        ? trader.commoditiesEn.map((c) => translateCropName(c, 'en')).join(', ')
                        : 'Cotton, Groundnut, Cumin');

                  return (
                    <div
                      key={trader._id}
                      className="nt-trader-card"
                      style={selectedTraderId === trader._id ? { borderColor: '#15803d' } : undefined}
                    >
                      <div className="nt-tc-badges-strip">
                        {trader.isVerified && (
                          <span className="badge-712">🛡️ {lang === 'gu' ? 'APMC પ્રમાણિત વેપારી' : 'APMC Verified Trader'}</span>
                        )}
                        {trader.apmcLicense && (
                          <span className="badge-lic">{lang === 'gu' ? `લાઇસન્સ: ${trader.apmcLicense}` : `License: ${trader.apmcLicense}`}</span>
                        )}
                        <span className="badge-dist">📍 {locText}</span>
                      </div>

                      <div className="nt-tc-main-row">
                        <div className="nt-tc-info">
                          <h2 className="nt-tc-name">{title}</h2>
                          <div className="nt-tc-owner-row">
                            <span>{lang === 'gu' ? `સંચાલક: ${owner}` : `Proprietor: ${owner}`}</span>
                            <span className="nt-sep">•</span>
                            <span className="star-rating">
                              ⭐ {formatDigits(trader.rating || 4.8, lang === 'gu')} ★ ({formatDigits(trader.dealsCount || 0, lang === 'gu')} {lang === 'gu' ? 'સોદા' : 'deals'})
                            </span>
                            {trader.escrowBalance > 0 && (
                              <>
                                <span className="nt-sep">•</span>
                                <span className="tier-tag">
                                  🛡️ {lang === 'gu' ? 'એસ્ક્રો સુરક્ષા' : 'Escrow'} {formatShortInr(trader.escrowBalance, lang === 'gu')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="nt-tc-grade-box">
                          <span className="tc-grade-main">
                            {trader.blueTick ? (lang === 'gu' ? 'પ્રીમિયમ બાયર' : 'PREMIUM BUYER') : (lang === 'gu' ? 'નોંધાયેલ બાયર' : 'VERIFIED BUYER')}
                          </span>
                          <span className="tc-grade-sub">
                            {trader.infrastructure?.weighbridge50T
                              ? (lang === 'gu' ? '૫૦ ટન કાંટા સુવિધા' : '50T Weighbridge')
                              : (lang === 'gu' ? 'APMC યાર્ડ તોલ' : 'APMC Weighment')}
                          </span>
                        </div>
                      </div>

                      <div className="nt-tc-specs-grid">
                        <div className="spec-box">
                          <span className="spec-label">🌾 {lang === 'gu' ? 'ખરીદી પાક:' : 'Crops Buying:'}</span>
                          <strong className="spec-val">{cropsLabel}</strong>
                          <span className="spec-sub">
                            {lang === 'gu'
                              ? `દૈનિક ક્ષમતા: ${formatNumber(trader.dailyCapacityQtl || 1000, true)} ક્વિન્ટલ`
                              : `Daily Intake: ${formatNumber(trader.dailyCapacityQtl || 1000, false)} Quintals`}
                          </span>
                        </div>

                        <div className="spec-box">
                          <span className="spec-label">💳 {lang === 'gu' ? 'ચુકવણી અને સુવિધા:' : 'Payout & Facilities:'}</span>
                          <strong className="spec-val text-green-bold">
                            {lang === 'gu' ? '૨૪ કલાકમાં RTGS / NEFT બેંક ટ્રાન્સફર' : '24-Hour RTGS / NEFT Bank Transfer'}
                          </strong>
                          <span className="spec-sub">
                            {getApmcYardLabel(trader.licensedMandis, trader.district || 'Gujarat', lang)}
                          </span>
                        </div>
                      </div>

                      <div className="nt-tc-actions-row">
                        <div className="nt-actions-left">
                          {trader.mobile && (
                            <a href={`tel:${trader.mobile}`} className="nt-btn-call">
                              📞 {lang === 'gu' ? 'સીધો કોલ' : 'Direct Call'}
                            </a>
                          )}
                          <button type="button" className="nt-btn-chat" onClick={() => handleStartChat(trader)}>
                            💬 {lang === 'gu' ? 'ચેટ / ભાવતાલ' : 'Chat & Bid'}
                          </button>
                        </div>

                        <Link to={`/farmer/traders/${trader._id}`} className="nt-btn-profile">
                          {lang === 'gu' ? 'પ્રોફાઇલ જુઓ & સોદો મોકલો →' : 'View Profile & Send Deal →'}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="nt-help-banner">
              <div className="hb-left">
                <span className="hb-icon">💡</span>
                <span className="hb-text">
                  {lang === 'gu'
                    ? 'વેપારી સાથે ભાવતાલ કરવામાં મદદ જોઈએ? અમારા APMC સલાહકાર સાથે વાત કરો.'
                    : 'Need guidance negotiating with millers? Speak to our APMC counselor free.'}
                </span>
              </div>
              <a href="tel:1800543388" className="hb-btn-call">
                📞 {lang === 'gu' ? '૧૮૦૦-૫૪૩-૩૮૮ પર કૉલ કરો' : 'Call 1800-543-388'}
              </a>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default NearbyTradersPage;
