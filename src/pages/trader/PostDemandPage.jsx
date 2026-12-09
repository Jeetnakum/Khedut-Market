import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { traderService } from '../../services/traderService';
import { GUJARAT_DISTRICTS } from '../../data/gujaratLocations';
import { formatNumber, formatPrice, formatDigits } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import './PostDemandPage.css';

export default function PostDemandPage() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isGu = lang === 'gu';

  // Form State
  const [commodity, setCommodity] = useState('groundnut');
  const [variety, setVariety] = useState(
    isGu ? 'જામનગરી જી-૨૦ બોલ્ડ (ગ્રેડ A)' : 'Jamnagari G-20 Bold (Grade A)'
  );
  const [quantityQtl, setQuantityQtl] = useState(500);
  const [allowSmallLots, setAllowSmallLots] = useState(true);
  const [targetPrice, setTargetPrice] = useState(1400);
  const [selectedLocations, setSelectedLocations] = useState([
    'junagadh',
    'rajkot',
    'jamnagar',
  ]);
  const [logisticsType, setLogisticsType] = useState('mill_delivery');
  const [paymentTerm, setPaymentTerm] = useState(
    isGu
      ? 'ડિજિટલ કાંટા વજન બાદ ૨૪ કલાકમાં સીધા બેંક ખાતામાં RTGS'
      : 'Direct RTGS bank transfer within 24 hours of digital weighbridge slip'
  );
  const [validityDays, setValidityDays] = useState('5');

  // Demands list
  const [demands, setDemands] = useState([]);

  useEffect(() => {
    loadDemands();
  }, []);

  const loadDemands = () => {
    const list = traderService.getDemands();
    setDemands(list);
  };

  // Location presets across all 33 Gujarat districts with estimated farmer reach
  const FARMER_REACH_ESTIMATES = {
    junagadh: 920, rajkot: 1140, jamnagar: 740, amreli: 650, morbi: 520,
    mehsana: 890, banaskantha: 960, bhavnagar: 780, ahmedabad: 610, surendranagar: 640,
  };
  const locationOptions = GUJARAT_DISTRICTS.map((d) => {
    const id = d.district.toLowerCase();
    return {
      id,
      nameGu: d.gu,
      nameEn: d.district,
      count: FARMER_REACH_ESTIMATES[id] || (d.talukas?.length || 5) * 85,
    };
  });

  const handleLocationToggle = (id) => {
    if (selectedLocations.includes(id)) {
      if (selectedLocations.length === 1) {
        toast.error(isGu ? 'ઓછામાં ઓછો એક જિલ્લો પસંદ કરવો જરૂરી છે' : 'At least one district must be selected');
        return;
      }
      setSelectedLocations(selectedLocations.filter((loc) => loc !== id));
    } else {
      setSelectedLocations([...selectedLocations, id]);
    }
  };

  const totalReachCount = selectedLocations.reduce((sum, id) => {
    const found = locationOptions.find((l) => l.id === id);
    return sum + (found ? found.count : 0);
  }, 0);

  // Commodity variety presets
  const handleCommodityChange = (val) => {
    setCommodity(val);
    if (val === 'groundnut') {
      setVariety(isGu ? 'જામનગરી જી-૨૦ બોલ્ડ (ગ્રેડ A)' : 'Jamnagari G-20 Bold (Grade A)');
      setTargetPrice(1400);
    } else if (val === 'cotton') {
      setVariety(isGu ? 'સૌરાષ્ટ્ર શંકર-૬ (ગ્રેડ A)' : 'Saurashtra Shankar-6 (Grade A)');
      setTargetPrice(1720);
    } else if (val === 'cumin') {
      setVariety(isGu ? 'ઊંઝા દેશી મશીન ક્લીન (ગ્રેડ A+)' : 'Unjha Desi Machine Clean (Grade A+)');
      setTargetPrice(5600);
    } else if (val === 'wheat') {
      setVariety(isGu ? 'દેશી ટુકડા / લોકવન (ગ્રેડ A)' : 'Desi Tukda / Lokwan (Grade A)');
      setTargetPrice(620);
    } else if (val === 'sesame') {
      setVariety(isGu ? 'ઝેડ-બ્લેક કાળા તલ (સોર્ટેક્સ)' : 'Z-Black Sesame Sortex (Export Grade)');
      setTargetPrice(2950);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!quantityQtl || !targetPrice) {
      toast.error(isGu ? 'કૃપા કરીને જથ્થો અને ઓફર કિંમત દાખલ કરો' : 'Please enter quantity and target price');
      return;
    }

    const commodityNameGu =
      commodity === 'groundnut'
        ? 'મગફળી'
        : commodity === 'cotton'
        ? 'શંકર કપાસ'
        : commodity === 'cumin'
        ? 'જીરૂ'
        : commodity === 'wheat'
        ? 'ઘઉં'
        : 'તલ';

    traderService.createDemand({
      cropGu: commodityNameGu,
      cropEn: commodity,
      variety,
      qtyQtl: Number(quantityQtl),
      priceMan: Number(targetPrice),
      locations: selectedLocations,
      reachCount: totalReachCount,
      logistics:
        logisticsType === 'mill_delivery'
          ? (isGu ? 'ગોંડલ મિલ/ગોડાઉન પર ડિલિવરી' : 'Delivered to Gondal Mill')
          : (isGu ? 'ખેતરેથી સીધો ઉપાડ' : 'Farm Gate Pickup'),
      validity: `${validityDays} ${isGu ? 'દિવસ' : 'Days'}`,
      offersCount: 0,
      status: 'active',
    });

    toast.success(
      isGu
        ? 'તમારી ખરીદ જરૂરિયાત સફળતાપૂર્વક ખેડૂતોને બ્રોડકાસ્ટ થઈ ગઈ છે!'
        : 'Buying requirement successfully broadcast to farmers!',
      { icon: '📢', duration: 4000 }
    );
    loadDemands();
  };

  return (
    <div className="post-demand-page">
      {/* Top Breadcrumb Strip */}
      <div className="demand-breadcrumb-strip">
        <div className="demand-breadcrumb-container">
          <span className="demand-breadcrumb-text">
            {isGu
              ? 'મુખ્ય પેજ / વેપારી પોર્ટલ / ખરીદ જરૂરિયાત મૂકો'
              : 'Home / Buyer Portal / Post Buying Requirement'}
          </span>
          <span className="demand-miller-badge">
            {isGu
              ? '🛡️ વેરિફાઇડ મિલર / વેપારી ID: #GUJ-V-9932 • ક્રેડિટ રેટિંગ: A+ (99.4%)'
              : '🛡️ Verified Miller / Trader ID: #GUJ-V-9932 • Credit Rating: A+ (99.4%)'}
          </span>
        </div>
      </div>

      <div className="demand-main-container">
        {/* Header Hero Banner */}
        <div className="demand-hero-card">
          <div className="demand-hero-badge">
            <span className="broadcast-icon">📢</span>
            <span>{isGu ? 'ત્વરિત ખેડૂત બ્રોડકાસ્ટ' : 'Direct Farmer Broadcast System'}</span>
          </div>
          <h1 className="demand-hero-title">
            {isGu ? 'ખરીદ જરૂરિયાત મૂકો' : 'Post Buying Requirement'}
          </h1>
          <p className="demand-hero-subtitle">
            {isGu
              ? 'તમારી માંગણી પોસ્ટ કરો - પસંદ કરેલા જિલ્લાના ૨,૫૦૦+ વેરિફાઇડ ખેડૂતોને સીધો SMS અને WhatsApp એલર્ટ જશે.'
              : 'Broadcast your procurement demand — 2,500+ verified farmers in selected districts receive direct SMS and WhatsApp alerts.'}
          </p>

          <div className="demand-hero-benefits-row">
            <div className="benefit-pill">
              <span className="benefit-icon">⚡</span>
              <span>{isGu ? 'ત્વરિત SMS સુવિધા' : 'Instant SMS Alerts'}</span>
            </div>
            <div className="benefit-pill">
              <span className="benefit-icon">💬</span>
              <span>{isGu ? 'WhatsApp ડાયરેક્ટ મેસેજ' : 'WhatsApp Direct Msg'}</span>
            </div>
            <div className="benefit-pill">
              <span className="benefit-icon">📄</span>
              <span>{isGu ? '૭/૧૨ પ્રમાણિત ખેડૂતો' : '7/12 Verified Farmers'}</span>
            </div>
            <div className="benefit-pill">
              <span className="benefit-icon">₹</span>
              <span>{isGu ? 'શૂન્ય કમિશન બ્રોડકાસ્ટ' : 'Zero Commission'}</span>
            </div>
          </div>
        </div>

        {/* Two-Column Main Content */}
        <div className="demand-grid-layout">
          {/* Left Column: Form */}
          <div className="demand-form-column">
            <div className="form-card">
              <div className="form-card-header">
                <div className="form-card-title">
                  <span className="form-icon">📝</span>
                  <h3>{isGu ? 'માંગણી વિગતો' : 'Requirement Form'}</h3>
                </div>
                <span className="mandatory-note">
                  {isGu ? '* તમામ વિગતો ફરજિયાત છે' : '* All fields are required'}
                </span>
              </div>

              <form onSubmit={handleSubmit} className="post-requirement-form">
                {/* 1. Commodity Selection */}
                <div className="form-field-group">
                  <label className="field-label">
                    {isGu ? '૧. પાક પસંદ કરો *' : '1. Select Commodity *'}
                  </label>
                  <select
                    className="demand-select"
                    value={commodity}
                    onChange={(e) => handleCommodityChange(e.target.value)}
                  >
                    <option value="groundnut">🥜 {isGu ? 'મગફળી' : 'Groundnut / Peanuts'}</option>
                    <option value="cotton">🌿 {isGu ? 'કપાસ' : 'Cotton / Kapas'}</option>
                    <option value="cumin">🌱 {isGu ? 'જીરૂ' : 'Cumin Seed / Jeera'}</option>
                    <option value="wheat">🌾 {isGu ? 'ઘઉં' : 'Wheat / Tukda'}</option>
                    <option value="sesame">✨ {isGu ? 'તલ' : 'Sesame / Tal'}</option>
                  </select>
                  <span className="field-meta-info">
                    {isGu
                      ? 'ℹ️ સૌરાષ્ટ્ર અને ઉત્તર ગુજરાતના APMC રેટ્સ સાથે સંકલિત'
                      : 'ℹ️ Integrated with Saurashtra & North Gujarat Mandi benchmarks'}
                  </span>
                </div>

                {/* 2. Variety & Grade */}
                <div className="form-field-group">
                  <div className="field-label-row">
                    <label className="field-label">
                      {isGu ? '૨. વિશિષ્ટ જાત અને ગુણવત્તા ગ્રેડ *' : '2. Variety & Quality Grade *'}
                    </label>
                    <span className="quality-grade-tag">
                      {isGu ? 'ગ્રેડ A (ઉત્તમ ક્વોલિટી) ✓' : 'Grade A (Premium Quality) ✓'}
                    </span>
                  </div>
                  <input
                    type="text"
                    className="demand-input"
                    value={variety}
                    onChange={(e) => setVariety(e.target.value)}
                  />
                  <span className="variety-specs-text">
                    {isGu
                      ? 'ઓઇલ ટકાવારી: ૪૮%+, મોઇશ્ચર (ભેજ): ૭% થી ઓછો, દાણાનું કદ: બોલ્ડ ૧૦૦-દાણા વજન ૫૫+ ગ્રામ'
                      : 'Oil Content: 48%+, Moisture: < 7%, Seed Size: Bold 100-grain weight 55g+'}
                  </span>
                </div>

                {/* 3. Required Quantity */}
                <div className="form-field-group">
                  <label className="field-label">
                    {isGu ? '૩. જરૂરી જથ્થો *' : '3. Required Quantity *'}
                  </label>
                  <div className="qty-input-wrapper">
                    <input
                      type="number"
                      className="demand-input qty-input"
                      value={quantityQtl}
                      onChange={(e) => setQuantityQtl(Number(e.target.value))}
                      placeholder={isGu ? 'દા.ત. 500' : 'e.g. 500'}
                      min="10"
                      required
                    />
                    <span className="qty-unit-pill">{isGu ? 'ક્વિન્ટલ' : 'Quintal'}</span>
                    <div className="man-calc-badge">
                      {isGu ? 'અંદાજે' : 'Approx.'} {formatNumber(quantityQtl * 5, isGu)} {isGu ? 'મણ' : 'Man'}
                    </div>
                  </div>
                  <label className="small-lot-checkbox">
                    <input
                      type="checkbox"
                      checked={allowSmallLots}
                      onChange={(e) => setAllowSmallLots(e.target.checked)}
                    />
                    <span>
                      {isGu ? 'નાના ખેડૂતોના ૧૦-૫૦ મણના લૉટ સ્વીકાર્ય' : 'Accept smaller lots (10-50 Man) from small farmers'}
                    </span>
                  </label>
                </div>

                {/* 4. Target Buying Price */}
                <div className="form-field-group">
                  <div className="field-label-row">
                    <label className="field-label">
                      {isGu ? '૪. તમારી ઓફર કિંમત (૨૦ કિગ્રા પ્રતિ મણ) *' : '4. Target Buying Price (per 20kg Man) *'}
                    </label>
                    <span className="premium-offer-tag">
                      {isGu ? '📈 પ્રીમિયમ ઓફર' : '📈 Premium Offer'}
                    </span>
                  </div>
                  <div className="price-input-wrapper">
                    <span className="price-currency">₹</span>
                    <input
                      type="number"
                      className="demand-input price-input"
                      value={targetPrice}
                      onChange={(e) => setTargetPrice(Number(e.target.value))}
                      placeholder={isGu ? 'દા.ત. 1400' : 'e.g. 1400'}
                      required
                    />
                    <span className="price-unit-pill">{isGu ? '/ મણ (૨૦ કિગ્રા)' : '/ 20 kg (Man)'}</span>
                  </div>
                  <span className="field-meta-info green-info">
                    {isGu
                      ? `ℹ️ રાજકોટ યાર્ડ મોડલ ભાવ કરતાં +${formatPrice(targetPrice - 1340 > 0 ? targetPrice - 1340 : 0, true)} વધુ (ખેડૂતો તરફથી ૮૦% વધુ ઝડપી પ્રતિસાદ મળશે)`
                      : `ℹ️ +${formatPrice(targetPrice - 1340 > 0 ? targetPrice - 1340 : 0, false)} above Mandi modal rate (Receives 80% faster farmer response)`}
                  </span>
                </div>

                {/* 5. Target Locations */}
                <div className="form-field-group">
                  <label className="field-label">
                    {isGu ? '૫. લક્ષિત જિલ્લો અને તાલુકો *' : '5. Target Districts for Notification *'}
                  </label>
                  <p className="field-instruction">
                    {isGu
                      ? 'તમે પસંદ કરેલા જિલ્લાના રજિસ્ટર્ડ ખેડૂતોને સીધા એલર્ટ જશે:'
                      : 'Registered farmers in selected districts will receive direct notification:'}
                  </p>
                  <div className="location-chips-grid">
                    {locationOptions.map((loc) => {
                      const isSelected = selectedLocations.includes(loc.id);
                      return (
                        <button
                          key={loc.id}
                          type="button"
                          className={`location-chip ${isSelected ? 'selected' : ''}`}
                          onClick={() => handleLocationToggle(loc.id)}
                        >
                          {isSelected ? '✓' : '+'} {isGu ? loc.nameGu : loc.nameEn}{' '}
                          {isSelected && `(${formatNumber(loc.count, isGu)} ${isGu ? 'ખેડૂત' : 'farmers'})`}
                        </button>
                      );
                    })}
                  </div>
                  <span className="reach-summary-text">
                    📢 {isGu
                      ? `કુલ ${formatNumber(totalReachCount, true)}+ પ્રમાણિત ખેડૂતો સુધી તમારા ભાવની માહિતી પહોંચશે.`
                      : `Your requirement will reach ${formatNumber(totalReachCount, false)}+ verified farmers.`}
                  </span>
                </div>

                {/* 6. Logistics Type */}
                <div className="form-field-group">
                  <label className="field-label">
                    {isGu ? '૬. ડિલિવરી પ્રકાર અને સુવિધા *' : '6. Delivery Terms & Logistics *'}
                  </label>
                  <div className="logistics-radios-grid">
                    <label
                      className={`logistics-radio-box ${logisticsType === 'farm_gate' ? 'selected' : ''}`}
                      onClick={() => setLogisticsType('farm_gate')}
                    >
                      <input
                        type="radio"
                        name="logistics"
                        value="farm_gate"
                        checked={logisticsType === 'farm_gate'}
                        onChange={() => setLogisticsType('farm_gate')}
                      />
                      <div className="radio-text">
                        <strong>{isGu ? 'ખેતરેથી સીધો ઉપાડ (Farm Gate Pickup)' : 'Direct Farm Gate Pickup'}</strong>
                        <span>{isGu ? 'ટ્રાન્સપોર્ટ ખર્ચ ખરીદનાર ભોગવશે' : 'Transport arranged & paid by buyer'}</span>
                      </div>
                    </label>

                    <label
                      className={`logistics-radio-box ${logisticsType === 'mill_delivery' ? 'selected' : ''}`}
                      onClick={() => setLogisticsType('mill_delivery')}
                    >
                      <input
                        type="radio"
                        name="logistics"
                        value="mill_delivery"
                        checked={logisticsType === 'mill_delivery'}
                        onChange={() => setLogisticsType('mill_delivery')}
                      />
                      <div className="radio-text">
                        <strong>{isGu ? 'ગોંડલ મિલ/ગોડાઉન પર ડિલિવરી' : 'Delivered to Mill / Warehouse'}</strong>
                        <span>{isGu ? 'શ્રી રામ ઓઇલ મિલ, ગોંડલ હાઇવે' : 'Shree Ram Oil Mill, Gondal Highway'}</span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* 7. Payment Terms */}
                <div className="form-field-group">
                  <label className="field-label">
                    {isGu ? '૭. ચૂકવણી શરત *' : '7. Payment Terms *'}
                  </label>
                  <div className="payment-term-box">
                    <span className="bank-icon">🏛️</span>
                    <input
                      type="text"
                      className="demand-input"
                      value={paymentTerm}
                      onChange={(e) => setPaymentTerm(e.target.value)}
                    />
                  </div>
                  <span className="field-meta-info">
                    {isGu
                      ? 'APMC નિયમ મુજબ ડિજિટલ સ્લિપ બન્યા પછી સીધા ખેડૂતના ખાતામાં જમા.'
                      : 'As per APMC rules, funds transferred directly to farmer account upon digital weighbridge slip.'}
                  </span>
                </div>

                {/* 8. Demand Validity */}
                <div className="form-field-group">
                  <label className="field-label">
                    {isGu ? '૮. સમય મર્યાદા *' : '8. Demand Validity *'}
                  </label>
                  <div className="validity-pills-row">
                    <button
                      type="button"
                      className={`validity-pill ${validityDays === '2' ? 'active' : ''}`}
                      onClick={() => setValidityDays('2')}
                    >
                      {isGu ? '૪૮ કલાક (૨ દિવસ)' : '48 Hours (2 Days)'}
                    </button>
                    <button
                      type="button"
                      className={`validity-pill ${validityDays === '5' ? 'active' : ''}`}
                      onClick={() => setValidityDays('5')}
                    >
                      {isGu ? 'આગામી ૫ દિવસ માટે સક્રિય' : 'Active for 5 Days'}
                    </button>
                    <button
                      type="button"
                      className={`validity-pill ${validityDays === '10' ? 'active' : ''}`}
                      onClick={() => setValidityDays('10')}
                    >
                      {isGu ? '૧૦ દિવસ' : '10 Days'}
                    </button>
                  </div>
                </div>

                {/* Submit Action */}
                <button type="submit" className="demand-submit-btn">
                  {isGu
                    ? '▷ ખરીદ જરૂરિયાત લાઈવ કરો અને ખેડૂતોને એલર્ટ મોકલો'
                    : '▷ Broadcast Buying Demand to Farmers'}
                </button>
                <div className="submit-security-note">
                  🔒 {isGu
                    ? 'આ જરૂરિયાત APMC નિયમો અનુસાર ઇ-માર્કેટમાં તુરંત પ્રસારિત થશે.'
                    : 'This requirement will be broadcast to e-Mandi network under APMC guidelines.'}
                </div>
              </form>
            </div>
          </div>

          {/* Right Column: Phone Mockup & Active Demands */}
          <div className="demand-preview-column">
            {/* Top Phone Mockup Box */}
            <div className="preview-card">
              <div className="preview-card-header">
                <div className="preview-title-row">
                  <span className="live-dot">●</span>
                  <h4>{isGu ? 'ખેડૂતોને આવો WhatsApp એલર્ટ મળશે' : 'Farmers Receive this WhatsApp Alert'}</h4>
                </div>
                <span className="preview-pill">{isGu ? 'લાઈવ પ્રિવ્યૂ' : 'Live Preview'}</span>
              </div>
              <p className="preview-desc">
                {isGu
                  ? `પસંદ કરેલા ${formatNumber(totalReachCount, true)}+ ખેડૂતોના મોબાઇલ પર નીચે મુજબ સીધો મેસેજ મળશે:`
                  : `${formatNumber(totalReachCount, false)}+ verified farmers will see this notification:`}
              </p>

              {/* Realistic Smartphone Frame */}
              <div className="smartphone-mockup">
                <div className="phone-notch"></div>
                <div className="phone-screen">
                  {/* WhatsApp Header */}
                  <div className="wa-header">
                    <span className="wa-back">←</span>
                    <div className="wa-avatar">KB</div>
                    <div className="wa-header-info">
                      <strong>{isGu ? 'કિસાન બજાર ઓફિશિયલ' : 'KisanBazaar Official'}</strong>
                      <span>{isGu ? 'વેરિફાઇડ વેપારી એલર્ટ' : 'Verified Buyer Alert'}</span>
                    </div>
                    <span className="wa-menu">⋮</span>
                  </div>

                  {/* WhatsApp Chat Body */}
                  <div className="wa-chat-body">
                    <div className="wa-message-bubble">
                      <div className="wa-bubble-badge">
                        <span>📢 {isGu ? 'ખરીદ જરૂરિયાત' : 'New Buying Demand'}</span>
                        <span className="wa-tag-now">{isGu ? 'હમણાં જ' : 'Just now'}</span>
                      </div>

                      <p className="wa-greeting">{isGu ? 'નમસ્તે ખેડૂત મિત્રો! 🙏' : 'Hello Kisan Friends! 🙏'}</p>
                      <p className="wa-intro">
                        {isGu
                          ? 'તમારા વિસ્તારના રજિસ્ટર્ડ ખરીદદાર દ્વારા મોટી ખરીદ ડિમાન્ડ મૂકવામાં આવી છે:'
                          : 'A registered trader in your area posted a large buying requirement:'}
                      </p>

                      <div className="wa-details-box">
                        <div className="wa-detail-row">
                          <span>🌾 {isGu ? 'પાક/જાત:' : 'Crop/Variety:'}</span>
                          <strong>{variety.split('(')[0]}</strong>
                        </div>
                        <div className="wa-detail-row">
                          <span>📦 {isGu ? 'જથ્થો:' : 'Quantity:'}</span>
                          <strong>
                            {formatNumber(quantityQtl, isGu)} {isGu ? 'ક્વિન્ટલ' : 'Qtl'} ({formatNumber(quantityQtl * 5, isGu)} {isGu ? 'મણ' : 'Man'})
                          </strong>
                        </div>
                        <div className="wa-detail-row">
                          <span>💰 {isGu ? 'ભાવ ઓફર:' : 'Price Offer:'}</span>
                          <strong className="wa-price-gold">
                            {formatPrice(targetPrice, isGu)} / {isGu ? 'મણ' : '20kg'}
                          </strong>
                        </div>
                        <div className="wa-detail-row">
                          <span>📍 {isGu ? 'ડિલિવરી:' : 'Delivery:'}</span>
                          <span>
                            {logisticsType === 'mill_delivery'
                              ? (isGu ? 'ગોંડલ મિલ પહોંચ' : 'Delivered to Mill')
                              : (isGu ? 'ખેતરેથી સીધો ઉપાડ' : 'Farm Gate Pickup')}
                          </span>
                        </div>
                        <div className="wa-detail-row">
                          <span>💳 {isGu ? 'પેમેન્ટ:' : 'Payment:'}</span>
                          <span>{isGu ? 'વજન પછી ૨૪ કલાકમાં RTGS બેંક ખાતામાં' : 'RTGS to bank account within 24 hrs'}</span>
                        </div>
                      </div>

                      <p className="wa-validity-note">
                        {isGu ? `આ ઓફર આગામી ${validityDays} દિવસ સુધી માન્ય છે.` : `Valid for the next ${validityDays} days.`}
                      </p>

                      {/* Dynamic action buttons in WhatsApp */}
                      <div className="wa-action-buttons">
                        <button
                          type="button"
                          className="wa-btn"
                          onClick={() => toast.success(isGu ? 'વેપારી નંબર: +91 98254 12345' : 'Trader Number: +91 98254 12345')}
                        >
                          📞 {isGu ? 'વેપારી સાથે સીધો સંપર્ક કરો' : 'Call Trader Directly'}
                        </button>
                        <button
                          type="button"
                          className="wa-btn"
                          onClick={() => toast.success(isGu ? 'સ્ટોક વેચવા માટે ખેડૂત ફોર્મ ખુલશે' : 'Opening offer form...')}
                        >
                          📋 {isGu ? 'તમારો સ્ટોક વેચવા ઓફર આપો' : 'Offer Your Stock'}
                        </button>
                      </div>

                      <div className="wa-time-tick">
                        <span>10:42 AM</span>
                        <span className="blue-ticks">✓✓</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <p className="phone-footer-caption">
                {isGu
                  ? `SMS અને WhatsApp બંને દ્વારા ${totalReachCount.toLocaleString('en-IN')}+ ખેડૂતોને ડિલિવર થશે.`
                  : `Delivered via SMS and WhatsApp to ${totalReachCount.toLocaleString('en-IN')}+ farmers.`}
              </p>
            </div>

            {/* Bottom Active Demands Card */}
            <div className="active-demands-card">
              <div className="active-demands-header">
                <div className="active-demands-title-group">
                  <span className="demands-icon">📋</span>
                  <h4>{isGu ? 'અગાઉ મૂકેલી સક્રિય માંગણીઓ' : 'Active Buying Demands'}</h4>
                </div>
                <span className="active-count-pill">{isGu ? '૨ લાઈવ' : '2 Live'}</span>
              </div>

              <div className="demands-list">
                {/* Demand 1 */}
                <div className="demand-item-card">
                  <div className="demand-item-header">
                    <span className="demand-crop-title">{isGu ? 'શંકર કપાસ' : 'Shankar Cotton'}</span>
                    <div className="demand-status-group">
                      <span className="demand-status-badge">{isGu ? 'સક્રિય' : 'ACTIVE'}</span>
                      <span className="demand-days-left">{isGu ? '૨ દિવસ બાકી' : '2 days left'}</span>
                    </div>
                  </div>
                  <div className="demand-item-details">
                    <span>{isGu ? 'જથ્થો: ૧,૦૦૦ ક્વિન્ટલ' : 'Qty: 1,000 Quintals'}</span>
                    <span className="item-sep">|</span>
                    <span>{isGu ? 'ભાવ: ₹૧,૭૨૦/મણ' : 'Price: ₹1,720/man'}</span>
                  </div>
                  <div className="demand-item-actions">
                    <span className="offers-received-text">
                      👥 {isGu ? '૮ ખેડૂતોએ ઓફર આપી' : '8 Farmers Offered'}
                    </span>
                    <button
                      className="view-offers-btn"
                      onClick={() => navigate('/buyer/messages')}
                    >
                      {isGu ? 'ઓફર જુઓ ▷' : 'View Offers ▷'}
                    </button>
                  </div>
                </div>

                {/* Demand 2 */}
                <div className="demand-item-card">
                  <div className="demand-item-header">
                    <span className="demand-crop-title">{isGu ? 'જીરૂ (ઊંઝા દેશી)' : 'Cumin (Unjha Desi)'}</span>
                    <div className="demand-status-group">
                      <span className="demand-status-badge">{isGu ? 'સક્રિય' : 'ACTIVE'}</span>
                      <span className="demand-days-left">{isGu ? '૩ દિવસ બાકી' : '3 days left'}</span>
                    </div>
                  </div>
                  <div className="demand-item-details">
                    <span>{isGu ? 'જથ્થો: ૨૦૦ ક્વિન્ટલ' : 'Qty: 200 Quintals'}</span>
                    <span className="item-sep">|</span>
                    <span>{isGu ? 'ભાવ: ₹૫,૬૦૦/મણ' : 'Price: ₹5,600/man'}</span>
                  </div>
                  <div className="demand-item-actions">
                    <span className="offers-received-text">
                      💬 {isGu ? '૫ ખેડૂતો સંપર્કમાં' : '5 Farmers Connected'}
                    </span>
                    <button
                      className="view-offers-btn"
                      onClick={() => navigate('/buyer/messages')}
                    >
                      {isGu ? 'વાતચીત જુઓ ▷' : 'View Chat ▷'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="active-demands-footer">
                <span className="procurement-stat-pill">
                  📈 {isGu ? 'કુલ સફળ ખરીદી: ૧,૨૪૦ ટન' : 'Total Procured: 1,240 Tons'}
                </span>
                <button
                  className="all-demands-link"
                  onClick={() => toast.info(isGu ? 'બધી ૬ સક્રિય ખરીદ માંગણીઓ લોડ થઈ રહી છે...' : 'Loading all 6 active demands...')}
                >
                  {isGu ? 'બધી માંગણીઓ જુઓ ->' : 'View All Demands ->'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
