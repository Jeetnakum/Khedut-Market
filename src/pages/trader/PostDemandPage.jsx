import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { getMyDemands, createDemand, updateDemand, deleteDemand } from '../../services/api';
import { GUJARAT_DISTRICTS, getDistrictLabel } from '../../data/gujaratLocations';
import {
  CROP_GROUPS,
  CROP_OPTIONS,
  WEIGHT_UNITS,
  getWeightUnitLabel,
  convertToMaunds,
  formatEquivalentWeights,
  translateCropName,
  translateStatus,
} from '../../utils/cropConstants';
import { formatNumber, formatPrice, formatDigits, cleanNumericInput } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import './PostDemandPage.css';

export default function PostDemandPage() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isGu = lang === 'gu';

  const defaultCrop = CROP_OPTIONS[1] || CROP_OPTIONS[0]; // Groundnut
  const [selectedCropId, setSelectedCropId] = useState(defaultCrop?.id || '');
  const [variety, setVariety] = useState('');
  const [quantityQtl, setQuantityQtl] = useState(250);
  const [quantityUnit, setQuantityUnit] = useState('quintal');
  const [allowSmallLots, setAllowSmallLots] = useState(true);
  const [targetPrice, setTargetPrice] = useState(defaultCrop?.defaultPrice20kg || 1440);
  const [selectedDistricts, setSelectedDistricts] = useState(() => {
    const uDist = (user?.district || 'Rajkot').split('(')[0].trim();
    const exists = GUJARAT_DISTRICTS.some((d) => d.district.toLowerCase() === uDist.toLowerCase());
    return [exists ? uDist : 'Rajkot'];
  });
  const [districtFilter, setDistrictFilter] = useState('');
  const [logisticsType, setLogisticsType] = useState('farm_gate');
  const [paymentTerm, setPaymentTerm] = useState(
    isGu
      ? 'ડિજિટલ કાંટા વજન બાદ ૨૪ કલાકમાં RTGS બેંક ટ્રાન્સફર'
      : 'Direct RTGS bank transfer within 24 hours of weighbridge slip'
  );
  const [validityDays, setValidityDays] = useState('7');
  const [submitting, setSubmitting] = useState(false);

  const [demands, setDemands] = useState([]);
  const [loadingDemands, setLoadingDemands] = useState(true);

  const loadDemands = useCallback(async (showSpinner = false) => {
    try {
      if (showSpinner) setLoadingDemands(true);
      const res = await getMyDemands();
      setDemands(Array.isArray(res.data?.demands) ? res.data.demands : []);
    } catch {
      toast.error(isGu ? 'માંગણીઓ લોડ કરવામાં ભૂલ થઈ' : 'Failed to load buying demands');
    } finally {
      setLoadingDemands(false);
    }
  }, [isGu]);

  useEffect(() => {
    Promise.resolve().then(() => loadDemands(false));
  }, [loadDemands]);

  const activeCropObj = CROP_OPTIONS.find((c) => c.id === selectedCropId) || defaultCrop;

  const handleCropChange = (cropId) => {
    setSelectedCropId(cropId);
    const found = CROP_OPTIONS.find((c) => c.id === cropId);
    if (found) {
      setTargetPrice(found.defaultPrice20kg || 1000);
      setVariety(isGu ? found.variety : found.varietyEn);
    }
  };

  const handleDistrictToggle = (distName) => {
    if (selectedDistricts.includes(distName)) {
      if (selectedDistricts.length === 1) {
        toast.error(isGu ? 'ઓછામાં ઓછો એક જિલ્લો પસંદ કરવો જરૂરી છે' : 'Select at least one district');
        return;
      }
      setSelectedDistricts((prev) => prev.filter((d) => d !== distName));
    } else {
      setSelectedDistricts((prev) => [...prev, distName]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!quantityQtl || Number(quantityQtl) <= 0 || !targetPrice || Number(targetPrice) <= 0) {
      toast.error(isGu ? 'કૃપા કરીને માન્ય જથ્થો અને ભાવ દાખલ કરો' : 'Enter valid quantity and price');
      return;
    }

    try {
      setSubmitting(true);
      await createDemand({
        cropId: activeCropObj.id,
        cropType: activeCropObj.nameEn,
        cropTypeGu: activeCropObj.nameGu,
        variety: variety.trim() || activeCropObj.varietyEn,
        varietyGu: variety.trim() || activeCropObj.variety,
        quantity: Number(quantityQtl),
        quantityUnit,
        allowSmallLots,
        targetPricePer20kg: Number(targetPrice),
        targetLocations: selectedDistricts,
        logisticsType: logisticsType === 'farm_gate' ? 'farm_pickup' : logisticsType,
        paymentType: paymentTerm.trim(),
        validityDays: Number(validityDays) || 7,
      });

      toast.success(
        isGu
          ? '📢 તમારી ખરીદ જરૂરિયાત MongoDB માં લાઈવ થઈ ગઈ છે!'
          : '📢 Your buying requirement is now live for Gujarat farmers!'
      );
      await loadDemands();
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'પોસ્ટ કરવામાં ભૂલ થઈ' : 'Failed to post demand'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleDemandStatus = async (demand) => {
    try {
      const nextActive = !demand.isActive;
      await updateDemand(demand._id, { isActive: nextActive });
      toast.success(
        nextActive
          ? isGu
            ? 'માંગણી ફરી સક્રિય કરાઈ'
            : 'Demand resumed'
          : isGu
          ? 'માંગણી અસ્થાયી બંધ કરાઈ'
          : 'Demand paused'
      );
      await loadDemands();
    } catch {
      toast.error(isGu ? 'અપડેટ નિષ્ફળ ગયું' : 'Update failed');
    }
  };

  const handleDeleteDemand = async (demandId) => {
    try {
      await deleteDemand(demandId);
      setDemands((prev) => prev.filter((d) => d._id !== demandId));
      toast.success(isGu ? 'ખરીદ જરૂરિયાત દૂર કરાઈ' : 'Demand removed');
    } catch {
      toast.error(isGu ? 'દૂર કરવામાં ભૂલ થઈ' : 'Failed to delete');
    }
  };

  const firmTitle = isGu
    ? user?.companyName || user?.name || 'વેપારી પેઢી'
    : user?.companyNameEn || user?.nameEn || user?.companyName || user?.name || 'Trading Firm';

  const traderDistLabel = getDistrictLabel(user?.district || 'Rajkot', lang);
  const activeCount = demands.filter((d) => d.isActive !== false).length;

  return (
    <div className="post-demand-page">
      {/* Top Breadcrumb Strip */}
      <div className="demand-breadcrumb-strip">
        <div className="demand-breadcrumb-container">
          <span className="demand-breadcrumb-text">
            {isGu
              ? 'મુખ્ય પેજ / વેપારી પોર્ટલ / ખરીદ જરૂરિયાત મૂકો'
              : 'Home / Trader Portal / Post Buying Requirement'}
          </span>
          <span className="demand-miller-badge">
            🛡️ {firmTitle}
            {user?.apmcLicense ? ` • ${formatDigits(user.apmcLicense, isGu)}` : ''}
          </span>
        </div>
      </div>

      <div className="demand-main-container">
        {/* Header Hero Banner */}
        <div className="demand-hero-card">
          <div className="demand-hero-badge">
            <span className="broadcast-icon">📢</span>
            <span>{isGu ? 'સીધું ખેડૂત માંગણી બોર્ડ' : 'Direct Farmer Requirement Board'}</span>
          </div>
          <h1 className="demand-hero-title">
            {isGu ? 'ખરીદ જરૂરિયાત મૂકો' : 'Post Buying Requirement'}
          </h1>
          <p className="demand-hero-subtitle">
            {isGu
              ? 'તમારો જરૂરી પાક, જથ્થો અને ટાર્ગેટ ભાવ પોસ્ટ કરો — પસંદ કરેલા જિલ્લાના ખેડૂતો તમારા સોદા માટે સીધો સંપર્ક કરી શકશે.'
              : 'Publish your crop requirement, target rate, and preferred districts so matching farmers can connect with you directly.'}
          </p>

          <div className="demand-hero-benefits-row">
            <div className="benefit-pill">
              <span className="benefit-icon">🌾</span>
              <span>{isGu ? '૨૨૫+ પાક ઉપલબ્ધ' : '225+ Gujarat Crops'}</span>
            </div>
            <div className="benefit-pill">
              <span className="benefit-icon">📍</span>
              <span>{isGu ? 'ગુજરાતના ૩૩ જિલ્લા' : 'All 33 Gujarat Districts'}</span>
            </div>
            <div className="benefit-pill">
              <span className="benefit-icon">📄</span>
              <span>{isGu ? '૭/૧૨ પ્રમાણિત ખેડૂતો' : '7/12 Verified Farmers'}</span>
            </div>
            <div className="benefit-pill">
              <span className="benefit-icon">₹</span>
              <span>{isGu ? 'શૂન્ય કમિશન' : 'Zero Middleman Fee'}</span>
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
                  {isGu ? '* જરૂરી વિગતો' : '* Required fields'}
                </span>
              </div>

              <form onSubmit={handleSubmit} className="post-requirement-form">
                {/* 1. Commodity Selection across full 225+ crop catalog */}
                <div className="form-field-group">
                  <label className="field-label">
                    {isGu ? '૧. પાક પસંદ કરો (૨૨૫+ પાક) *' : '1. Select Crop (225+ Catalog) *'}
                  </label>
                  <select
                    className="demand-select"
                    value={selectedCropId}
                    onChange={(e) => handleCropChange(e.target.value)}
                  >
                    {CROP_GROUPS.map((grp) => (
                      <optgroup key={grp.key} label={isGu ? grp.gu : grp.en}>
                        {grp.crops.map((c) => (
                          <option key={c.id} value={c.id}>
                            {isGu ? c.nameGu : c.nameEn}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                {/* 2. Variety & Grade */}
                <div className="form-field-group">
                  <div className="field-label-row">
                    <label className="field-label">
                      {isGu ? '૨. જાત અને ગુણવત્તા વિગત' : '2. Variety & Quality Requirement'}
                    </label>
                    <span className="quality-grade-tag">{isGu ? 'ગ્રેડ A / પ્રીમિયમ' : 'Grade A'}</span>
                  </div>
                  <input
                    type="text"
                    className="demand-input"
                    value={variety}
                    onChange={(e) => setVariety(e.target.value)}
                    placeholder={isGu ? activeCropObj?.variety : activeCropObj?.varietyEn}
                  />
                </div>

                {/* 3. Required Quantity */}
                <div className="form-field-group">
                  <label className="field-label">{isGu ? '૩. જરૂરી જથ્થો *' : '3. Required Quantity *'}</label>
                  <div className="qty-input-wrapper">
                    <input
                      type="text"
                      inputMode="decimal"
                      className="demand-input qty-input"
                      value={formatDigits(quantityQtl, isGu)}
                      onChange={(e) => setQuantityQtl(cleanNumericInput(e.target.value, true))}
                      placeholder={isGu ? 'દા.ત. ૨૫૦' : 'e.g. 250'}
                      required
                    />
                    <select
                      className="demand-select"
                      style={{ maxWidth: 195 }}
                      value={quantityUnit}
                      onChange={(e) => setQuantityUnit(e.target.value)}
                    >
                      {WEIGHT_UNITS.map((u) => (
                        <option key={u.value} value={u.value}>
                          {isGu ? u.labelGu : u.labelEn}
                        </option>
                      ))}
                    </select>
                    <div className="man-calc-badge">
                      ≈ {formatNumber(Math.round(convertToMaunds(quantityQtl || 0, quantityUnit)), isGu)}{' '}
                      {isGu ? 'મણ' : 'Man'}
                    </div>
                  </div>
                  <span className="field-meta-info">
                    ⚖️ {formatEquivalentWeights(quantityQtl || 0, quantityUnit, isGu)}
                  </span>
                  <label className="small-lot-checkbox">
                    <input
                      type="checkbox"
                      checked={allowSmallLots}
                      onChange={(e) => setAllowSmallLots(e.target.checked)}
                    />
                    <span>
                      {isGu
                        ? 'નાના ખેડૂતોના ૧૦-૫૦ મણના લોટ પણ સ્વીકાર્ય છે'
                        : 'Also accept smaller lots (10-50 Man) from farmers'}
                    </span>
                  </label>
                </div>

                {/* 4. Target Buying Price */}
                <div className="form-field-group">
                  <div className="field-label-row">
                    <label className="field-label">
                      {isGu ? '૪. તમારો ટાર્ગેટ ભાવ (₹ / મણ - ૨૦ કિગ્રા) *' : '4. Target Buying Rate (₹ / 20kg) *'}
                    </label>
                    <span className="premium-offer-tag">
                      {formatPrice((Number(targetPrice) || 0) * 5, isGu)}/{isGu ? 'ક્વિ.' : 'Qtl'}
                    </span>
                  </div>
                  <div className="price-input-wrapper">
                    <span className="price-currency">₹</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      className="demand-input price-input"
                      value={formatDigits(targetPrice, isGu)}
                      onChange={(e) => setTargetPrice(cleanNumericInput(e.target.value, true))}
                      placeholder={isGu ? 'દા.ત. ૧૪૪૦' : 'e.g. 1440'}
                      required
                    />
                    <span className="price-unit-pill">{isGu ? '/ મણ (૨૦ કિગ્રા)' : '/ 20 kg'}</span>
                  </div>
                </div>

                {/* 5. Target Districts */}
                <div className="form-field-group">
                  <label className="field-label">
                    {isGu ? '૫. લક્ષિત જિલ્લા પસંદ કરો (૩૩ જિલ્લા) *' : '5. Select Target Districts (33) *'}
                  </label>
                  <input
                    type="text"
                    className="demand-input"
                    style={{ marginBottom: 10 }}
                    value={districtFilter}
                    onChange={(e) => setDistrictFilter(e.target.value)}
                    placeholder={isGu ? 'જિલ્લો શોધો...' : 'Filter districts...'}
                  />
                  <div className="location-chips-grid" style={{ maxHeight: 200, overflowY: 'auto' }}>
                    {GUJARAT_DISTRICTS.filter((d) => {
                      if (!districtFilter.trim()) return true;
                      const q = districtFilter.toLowerCase();
                      return d.district.toLowerCase().includes(q) || d.gu.includes(q);
                    }).map((d) => {
                      const isSelected = selectedDistricts.includes(d.district);
                      return (
                        <button
                          key={d.district}
                          type="button"
                          className={`location-chip ${isSelected ? 'selected' : ''}`}
                          onClick={() => handleDistrictToggle(d.district)}
                        >
                          {isSelected ? '✓' : '+'} {isGu ? d.gu : d.district}
                        </button>
                      );
                    })}
                  </div>
                  <span className="reach-summary-text">
                    📍 {isGu ? 'પસંદ કરેલ જિલ્લા:' : 'Selected:'}{' '}
                    {selectedDistricts.map((d) => getDistrictLabel(d, lang)).join(', ')}
                  </span>
                </div>

                {/* 6. Logistics Type */}
                <div className="form-field-group">
                  <label className="field-label">
                    {isGu ? '૬. ડિલિવરી અને ઉપાડની રીત *' : '6. Delivery & Pickup Logistics *'}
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
                        <strong>{isGu ? 'ખેતરેથી સીધો ઉપાડ' : 'Direct Farm Gate Pickup'}</strong>
                        <span>{isGu ? 'વાહન વ્યવસ્થા વેપારી તરફથી' : 'Transport arranged by buyer'}</span>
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
                        <strong>{isGu ? 'મિલ / યાર્ડ પર ડિલિવરી' : 'Mill / APMC Yard Delivery'}</strong>
                        <span>
                          {firmTitle} ({traderDistLabel})
                        </span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* 7. Payment Terms */}
                <div className="form-field-group">
                  <label className="field-label">{isGu ? '૭. ચૂકવણી શરત *' : '7. Payment Terms *'}</label>
                  <div className="payment-term-box">
                    <span className="bank-icon">🏛️</span>
                    <input
                      type="text"
                      className="demand-input"
                      value={paymentTerm}
                      onChange={(e) => setPaymentTerm(e.target.value)}
                    />
                  </div>
                </div>

                {/* 8. Demand Validity */}
                <div className="form-field-group">
                  <label className="field-label">{isGu ? '૮. સમય મર્યાદા *' : '8. Validity Period *'}</label>
                  <div className="validity-pills-row">
                    {[
                      { v: '2', gu: '૪૮ કલાક (૨ દિવસ)', en: '48 Hours (2 Days)' },
                      { v: '7', gu: '૭ દિવસ માટે સક્રિય', en: 'Active for 7 Days' },
                      { v: '15', gu: '૧૫ દિવસ', en: '15 Days' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        className={`validity-pill ${validityDays === opt.v ? 'active' : ''}`}
                        onClick={() => setValidityDays(opt.v)}
                      >
                        {isGu ? opt.gu : opt.en}
                      </button>
                    ))}
                  </div>
                </div>

                <button type="submit" className="demand-submit-btn" disabled={submitting}>
                  {submitting
                    ? isGu
                      ? 'પોસ્ટ થઈ રહ્યું છે...'
                      : 'Publishing...'
                    : isGu
                    ? '▷ ખરીદ જરૂરિયાત લાઈવ કરો'
                    : '▷ Publish Buying Requirement'}
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Live Farmer Preview & Real Saved Demands */}
          <div className="demand-preview-column">
            {/* Live Preview Box */}
            <div className="preview-card">
              <div className="preview-card-header">
                <div className="preview-title-row">
                  <span className="live-dot">●</span>
                  <h4>{isGu ? 'ખેડૂતોને આ રીતે માંગણી દેખાશે' : 'Live Farmer Card Preview'}</h4>
                </div>
                <span className="preview-pill">{isGu ? 'લાઈવ પ્રિવ્યૂ' : 'Live Preview'}</span>
              </div>

              <div className="smartphone-mockup">
                <div className="phone-notch"></div>
                <div className="phone-screen">
                  <div className="wa-header">
                    <span className="wa-back">←</span>
                    <div className="wa-avatar">KM</div>
                    <div className="wa-header-info">
                      <strong>{firmTitle}</strong>
                      <span>{traderDistLabel}</span>
                    </div>
                  </div>

                  <div className="wa-chat-body">
                    <div className="wa-message-bubble">
                      <div className="wa-bubble-badge">
                        <span>📢 {isGu ? 'ખરીદ જરૂરિયાત' : 'Buying Demand'}</span>
                        <span className="wa-tag-now">{isGu ? 'લાઈવ' : 'Live'}</span>
                      </div>

                      <div className="wa-details-box">
                        <div className="wa-detail-row">
                          <span>🌾 {isGu ? 'પાક:' : 'Crop:'}</span>
                          <strong>
                            {isGu ? activeCropObj?.nameGu : activeCropObj?.nameEn}
                          </strong>
                        </div>
                        <div className="wa-detail-row">
                          <span>📦 {isGu ? 'જથ્થો:' : 'Quantity:'}</span>
                          <strong>
                            {formatNumber(quantityQtl || 0, isGu)} {getWeightUnitLabel(quantityUnit, lang)}
                          </strong>
                        </div>
                        <div className="wa-detail-row">
                          <span>💰 {isGu ? 'ટાર્ગેટ ભાવ:' : 'Target Price:'}</span>
                          <strong className="wa-price-gold">
                            {formatPrice(targetPrice || 0, isGu)} / {isGu ? 'મણ' : '20kg'}
                          </strong>
                        </div>
                        <div className="wa-detail-row">
                          <span>📍 {isGu ? 'જિલ્લા:' : 'Districts:'}</span>
                          <span>{selectedDistricts.map((d) => getDistrictLabel(d, lang)).join(', ')}</span>
                        </div>
                        <div className="wa-detail-row">
                          <span>🚛 {isGu ? 'ડિલિવરી:' : 'Logistics:'}</span>
                          <span>
                            {logisticsType === 'mill_delivery'
                              ? isGu
                                ? 'મિલ / યાર્ડ પહોંચ'
                                : 'Mill Delivery'
                              : isGu
                              ? 'ખેતરેથી સીધો ઉપાડ'
                              : 'Farm Gate Pickup'}
                          </span>
                        </div>
                      </div>

                      <p className="wa-validity-note">
                        {isGu
                          ? `આ જરૂરિયાત ${formatNumber(validityDays, true)} દિવસ સુધી સક્રિય રહેશે.`
                          : `Valid for ${validityDays} days.`}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Real Active & Paused Demands from MongoDB */}
            <div className="active-demands-card">
              <div className="active-demands-header">
                <div className="active-demands-title-group">
                  <span className="demands-icon">📋</span>
                  <h4>{isGu ? 'તમારી પોસ્ટ કરેલી માંગણીઓ' : 'Your Posted Buying Demands'}</h4>
                </div>
                <span className="active-count-pill">
                  {formatNumber(activeCount, isGu)} {isGu ? 'સક્રિય' : 'Active'}
                </span>
              </div>

              {loadingDemands ? (
                <p style={{ padding: 16, textAlign: 'center', color: '#64748b' }}>
                  {isGu ? 'લોડ થઈ રહ્યું છે...' : 'Loading demands...'}
                </p>
              ) : demands.length === 0 ? (
                <p style={{ padding: 16, textAlign: 'center', color: '#64748b' }}>
                  {isGu
                    ? 'હજી સુધી કોઈ ખરીદ જરૂરિયાત પોસ્ટ કરી નથી.'
                    : 'No buying requirements posted yet.'}
                </p>
              ) : (
                <div className="demands-list">
                  {demands.map((d) => {
                    const cropLabel = isGu
                      ? d.cropTypeGu || translateCropName(d.cropType, 'gu')
                      : translateCropName(d.cropType, 'en');
                    const rate20 =
                      d.targetPricePer20kg || Math.round((d.targetPricePerQuintal || 0) / 5);
                    return (
                      <div key={d._id} className="demand-item-card">
                        <div className="demand-item-header">
                          <span className="demand-crop-title">{cropLabel}</span>
                          <div className="demand-status-group">
                            <span
                              className="demand-status-badge"
                              style={{
                                background: d.isActive !== false ? '#dcfce7' : '#f1f5f9',
                                color: d.isActive !== false ? '#15803d' : '#64748b',
                              }}
                            >
                              {translateStatus(d.isActive !== false ? 'Active' : 'Paused', lang)}
                            </span>
                            <span className="demand-days-left">
                              {formatNumber(d.validityDays || 7, isGu)} {isGu ? 'દિવસ' : 'days'}
                            </span>
                          </div>
                        </div>

                        <div className="demand-item-details">
                          <span>
                            {isGu ? 'જથ્થો:' : 'Qty:'} {formatNumber(d.quantity ?? d.quantityRequired ?? 0, isGu)}{' '}
                            {getWeightUnitLabel(d.quantityUnit || 'quintal', lang)}
                          </span>
                          <span className="item-sep">|</span>
                          <span>
                            {isGu ? 'ભાવ:' : 'Rate:'} {formatPrice(rate20, isGu)}/{isGu ? 'મણ' : '20kg'}
                          </span>
                        </div>
                        <p style={{ fontSize: 12, color: '#64748b', margin: '4px 0 8px' }}>
                          📍 {(d.targetLocations || d.preferredDistricts || []).map((dist) => getDistrictLabel(dist, lang)).join(', ')}
                        </p>

                        <div className="demand-item-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
                          <span className="offers-received-text">
                            🌾{' '}
                            {isGu
                              ? `${formatNumber(d.matchingCropsCount || 0, true)} મેચિંગ લોટ્સ ઉપલબ્ધ`
                              : `${d.matchingCropsCount || 0} matching lots available`}
                          </span>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="view-offers-btn"
                              onClick={() => navigate('/buyer/browse')}
                            >
                              {isGu ? 'લોટ્સ જુઓ' : 'View Lots'}
                            </button>
                            <button
                              type="button"
                              className="view-offers-btn"
                              style={{ background: '#f1f5f9', color: '#334155' }}
                              onClick={() => handleToggleDemandStatus(d)}
                            >
                              {d.isActive !== false
                                ? isGu
                                  ? '⏸ બંધ'
                                  : '⏸ Pause'
                                : isGu
                                ? '▶ ચાલુ'
                                : '▶ Resume'}
                            </button>
                            <button
                              type="button"
                              className="view-offers-btn"
                              style={{ background: '#fef2f2', color: '#dc2626' }}
                              onClick={() => handleDeleteDemand(d._id)}
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
