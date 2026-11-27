import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { formatNumber, formatPrice, formatDigits } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import traderService from '../../services/traderService';
import './CropOfferPage.css';

const CropOfferPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const { user } = useAuth();
  const isGu = lang === 'gu';

  // Load crop from service
  const [crop, setCrop] = useState(() => traderService.getCropById(id || 'LOT-KB-9042'));
  const [isSaved, setIsSaved] = useState(() => traderService.isInWatchlist(id || 'LOT-KB-9042'));
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Calculator states
  const [volumeQtl, setVolumeQtl] = useState(350);
  const [offerPriceMan, setOfferPriceMan] = useState(1700);
  const [deliveryDate, setDeliveryDate] = useState('2025-02-16');
  const [deliveryTerm, setDeliveryTerm] = useState('farm_gate');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loaded = traderService.getCropById(id || 'LOT-KB-9042');
    setCrop(loaded);
    setIsSaved(traderService.isInWatchlist(loaded.id));
    if (loaded.farmerAskMan) {
      setOfferPriceMan(loaded.farmerAskMan - 20);
    }
  }, [id]);

  // Dynamic calculations
  const volumeMan = volumeQtl * 5;
  const baseCropCost = volumeMan * (crop.farmerAskMan || 1720);
  const estFreight = Math.round(volumeQtl * 35.7); // ~12,500 for 350
  const mandiWeighing = Math.round(volumeQtl * 15); // ~5,250 for 350
  const platformFee = Math.round(baseCropCost * 0.0015); // 0.15% = ~4,515
  const totalLandedCost = baseCropCost + estFreight + mandiWeighing + platformFee;
  const landedRateMan = volumeMan > 0 ? Math.round(totalLandedCost / volumeMan) : 0;

  // Price Difference
  const priceDiff = offerPriceMan - (crop.farmerAskMan || 1720);

  const handleToggleWatchlist = () => {
    if (isSaved) {
      traderService.removeFromWatchlist(crop.id);
      setIsSaved(false);
      toast.success(isGu ? 'વોચલિસ્ટમાંથી દૂર કર્યો' : 'Removed from Watchlist');
    } else {
      traderService.addToWatchlist(crop);
      setIsSaved(true);
      toast.success(isGu ? '⭐ પાક વોચલિસ્ટમાં સેવ થયો!' : '⭐ Crop saved to Watchlist!');
    }
  };

  const handleSendOffer = (e) => {
    e.preventDefault();
    if (!offerPriceMan || offerPriceMan <= 0) {
      toast.error(isGu ? 'કૃપા કરીને માન્ય ઓફર ભાવ દાખલ કરો' : 'Please enter a valid offer price');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      traderService.createDealOffer({
        cropId: crop.id,
        lotId: `#${crop.id}`,
        cropGu: crop.nameGu,
        cropEn: crop.nameEn,
        commodity: crop.commodity,
        grade: crop.grade,
        volumeQtl,
        offerPriceMan,
        farmerAskMan: crop.farmerAskMan,
        deliveryTerms: deliveryTerm,
        expectedDeliveryDate: deliveryDate,
        farmer: crop.farmer,
      });

      setIsSubmitting(false);
      toast.success(
        isGu
          ? `✅ ઔપચારિક ઑફર ${formatPrice(offerPriceMan, isGu)}/મણ ખેડૂતને મોકલી દેવાઈ!`
          : `✅ Formal Offer of ${formatPrice(offerPriceMan, isGu)}/20kg sent to farmer!`
      );
      navigate('/buyer/messages');
    }, 600);
  };

  const handleDownloadLabPDF = () => {
    toast.success(
      isGu
        ? '📄 APMC સત્તાવાર લેબ રિપોર્ટ (#GND-LAB-2025-8841) ડાઉનલોડ થઈ રહ્યો છે...'
        : '📄 Downloading Official APMC Lab Report PDF (#GND-LAB-2025-8841)...'
    );
  };

  const cropTitle = isGu ? crop.nameGu : (crop.nameEn || crop.nameGu);
  const farmerName = isGu ? (crop.farmer?.name || 'રમેશભાઈ કાનજીભાઈ પટેલ') : (crop.farmer?.nameEn || crop.farmer?.name || 'Rameshbhai K. Patel');
  const farmerVillage = crop.farmer?.village || (isGu ? 'નવાગઢ' : 'Navagadh');
  const farmerTaluka = crop.farmer?.taluka || (isGu ? 'જેતપુર' : 'Jetpur');
  const farmerDistrict = crop.farmer?.district || (isGu ? 'રાજકોટ' : 'Rajkot');

  return (
    <div className="cop-page">
      {/* Top Breadcrumb & Status Bar */}
      <div className="cop-topbar">
        <div className="cop-breadcrumb">
          <Link to="/" className="cop-bc-link">{isGu ? 'મુખ્ય પેજ' : 'Home'}</Link>
          <span className="cop-bc-sep">&gt;</span>
          <Link to="/buyer/browse" className="cop-bc-link">{isGu ? 'બલ્ક માર્કેટપ્લેસ' : 'Bulk Marketplace'}</Link>
          <span className="cop-bc-sep">&gt;</span>
          <span className="cop-bc-curr">{cropTitle} (#{crop.id})</span>
        </div>
        <div className="cop-top-badges">
          <span className="cop-badge-green">
            {isGu ? '✓ ખેડૂત પ્રમાણિત (7/12 અને 8-અ માન્ય)' : '✓ Verified Farmer (7/12 & 8-A Verified)'}
          </span>
          <span className="cop-badge-orange">
            {isGu ? '⚡ તાત્કાલિક લોડિંગ ઉપલબ્ધ' : '⚡ Instant Loading Available'}
          </span>
        </div>
      </div>

      {/* Title & Metadata Header */}
      <div className="cop-header-section">
        <div className="cop-title-row">
          <h1 className="cop-main-title">{cropTitle}</h1>
          <span className="cop-grade-tag">
            {crop.grade || (isGu ? 'ગ્રેડ A સુપર પ્રીમિયમ' : 'Grade A Super Premium')}
          </span>
        </div>
        <p className="cop-sub-meta">
          {isGu ? 'લોટ આઈડી:' : 'Lot ID:'} <strong className="text-white">#{crop.id}</strong> • {isGu ? 'નમૂનો સંગ્રહ:' : 'Sample Location:'}{' '}
          <span className="cop-hl-gold">{isGu ? crop.sampleLocation : (crop.sampleLocationEn || 'Gondal APMC Yard')}</span>
        </p>
      </div>

      {/* Main 2-Column Layout */}
      <div className="cop-grid">
        {/* ================= LEFT COLUMN ================= */}
        <div className="cop-left-col">
          {/* Image Gallery */}
          <div className="cop-gallery-card">
            <div className="cop-main-image-wrap">
              <img
                src={crop.images?.[activeImageIdx] || '/crops/cotton.jpg'}
                alt={cropTitle}
                className="cop-main-img"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/crops/cotton.jpg';
                }}
              />
              <span className="cop-img-label">
                📷 {activeImageIdx === 0
                  ? (isGu ? '૧. કપાસનો ઢગલો • 1080p HD' : '1. Raw Cotton Heap • 1080p HD')
                  : (isGu ? `ફોટો ${activeImageIdx + 1} • ઉચ્ચ ગુણવત્તા` : `Photo ${activeImageIdx + 1} • High Quality`)}
              </span>
              <span className="cop-img-count">
                {isGu ? '૫/૫ ફોટા ઉપલબ્ધ' : '5/5 Photos Available'}
              </span>
            </div>

            {/* Thumbnails */}
            <div className="cop-thumbs-row">
              <button
                type="button"
                className={`cop-thumb-btn ${activeImageIdx === 0 ? 'active' : ''}`}
                onClick={() => setActiveImageIdx(0)}
              >
                <img src="/crops/cotton.jpg" alt="Thumb 1" />
                <span>{isGu ? 'કાચો કપાસ' : 'Raw Crop'}</span>
              </button>
              <button
                type="button"
                className={`cop-thumb-btn ${activeImageIdx === 1 ? 'active' : ''}`}
                onClick={() => setActiveImageIdx(1)}
              >
                <img src="/crops/cotton.jpg" alt="Thumb 2" />
                <span>{isGu ? 'લેબ સેમ્પલ' : 'Lab Sample'}</span>
              </button>
              <button
                type="button"
                className={`cop-thumb-btn ${activeImageIdx === 2 ? 'active' : ''}`}
                onClick={() => setActiveImageIdx(2)}
              >
                <img src="/crops/cotton.jpg" alt="Thumb 3" />
                <span>{isGu ? 'APMC કાંટો' : 'Mandi Scale'}</span>
              </button>
              <button
                type="button"
                className={`cop-thumb-btn ${activeImageIdx === 3 ? 'active' : ''}`}
                onClick={() => setActiveImageIdx(3)}
              >
                <img src="/crops/cotton.jpg" alt="Thumb 4" />
                <span>{isGu ? 'ખેડૂત ગોડાઉન' : 'Warehouse'}</span>
              </button>
            </div>
          </div>

          {/* Technical Specifications & Lab Report */}
          <div className="cop-card cop-quality-card">
            <div className="cop-card-head">
              <div className="cop-card-title">
                <span className="cop-head-icon">🔬</span>
                <h2>{isGu ? 'ટેકનિકલ સ્પષ્ટીકરણો (લેબ રિપોર્ટ)' : 'Technical Specifications (Lab Report)'}</h2>
              </div>
              <button
                type="button"
                className="cop-btn-pdf"
                onClick={handleDownloadLabPDF}
              >
                {isGu ? '📥 લેબ રિપોર્ટ PDF' : '📥 Lab Report PDF'}
              </button>
            </div>

            {/* 6-Grid Parameters */}
            <div className="cop-specs-grid">
              <div className="cop-spec-box">
                <span className="cop-spec-lbl">{isGu ? 'ગ્રેડ રેટિંગ' : 'Grade Rating'}</span>
                <strong className="cop-spec-val text-green">
                  {isGu ? (crop.quality?.grade || 'Grade A પ્રીમિયમ') : 'Grade A Premium'}
                </strong>
                <span className="cop-spec-sub">
                  {isGu ? (crop.quality?.gradeSub || 'સુપર વ્હાઇટ કલર') : 'Super White Color'}
                </span>
              </div>
              <div className="cop-spec-box">
                <span className="cop-spec-lbl">{isGu ? 'સ્ટેપલ લંબાઈ' : 'Staple Length'}</span>
                <strong className="cop-spec-val">{crop.quality?.stapleLength || '29.5 mm'}</strong>
                <span className="cop-spec-sub">
                  {isGu ? (crop.quality?.stapleSub || 'સ્પિનિંગ માટે ઉત્તમ') : 'Ideal for Spinning'}
                </span>
              </div>
              <div className="cop-spec-box">
                <span className="cop-spec-lbl">{isGu ? 'માઇક્રોનેયર' : 'Micronaire'}</span>
                <strong className="cop-spec-val">{formatDigits(crop.quality?.micronaire || '3.8 MIC', isGu)}</strong>
                <span className="cop-spec-sub">
                  {isGu ? (crop.quality?.micronaireSub || 'પરફેક્ટ ફાઇબર પરિપક્વતા') : 'Perfect Fiber Maturity'}
                </span>
              </div>
              <div className="cop-spec-box">
                <span className="cop-spec-lbl">{isGu ? 'ભેજ પ્રમાણ' : 'Moisture Content'}</span>
                <strong className="cop-spec-val text-green">{formatDigits(crop.quality?.moisture || '7.2%', isGu)}</strong>
                <span className="cop-spec-sub">
                  {isGu ? (crop.quality?.moistureSub ? formatDigits(crop.quality.moistureSub, true) : 'સ્ટાન્ડર્ડ (< ૮.૫% થી ઓછું)') : 'Standard (< 8.5%)'}
                </span>
              </div>
              <div className="cop-spec-box">
                <span className="cop-spec-lbl">{isGu ? 'કચરો (ટ્રેશ)' : 'Trash Content'}</span>
                <strong className="cop-spec-val">{formatDigits(crop.quality?.trash || '< 2.0%', isGu)}</strong>
                <span className="cop-spec-sub">
                  {isGu ? (crop.quality?.trashSub || 'નહિવત પાન-ડાખળી') : 'Negligible Twigs / Leaf'}
                </span>
              </div>
              <div className="cop-spec-box">
                <span className="cop-spec-lbl">{isGu ? 'રેશા તાકાત' : 'Strength (GPT)'}</span>
                <strong className="cop-spec-val">{formatDigits(crop.quality?.strength || '29.2 g/tex', isGu)}</strong>
                <span className="cop-spec-sub">
                  {isGu ? (crop.quality?.strengthSub || 'હાઇ ટેન્સાઇલ ક્ષમતા') : 'High Tensile Strength'}
                </span>
              </div>
            </div>

            {/* Lab Verification Certificate Banner */}
            <div className="cop-lab-banner">
              <div className="cop-lab-badge">
                {isGu ? '✓ APMC પ્રમાણિત' : '✓ APMC Certified'}
              </div>
              <p className="cop-lab-text">
                {isGu
                  ? `ગોંડલ APMC ટેસ્ટિંગ લેબ રિપોર્ટ જોડવામાં આવેલ: નમૂનો તા. ${crop.quality?.labDate || '૧૨ ફેબ્રુઆરી ૨૦૨૫'} ના રોજ માન્ય APMC લેબોરેટરી નિરીક્ષક શ્રી ભાવેશભાઈ દ્વારા પ્રમાણિત કરાયેલ છે. ટેસ્ટ સ્લિપ સીરિયલ: ${crop.quality?.labReportNo || '#GND-LAB-2025-8841'}.`
                  : `Gondal APMC Testing Lab Report Attached: Sample tested and certified by authorized APMC Laboratory Inspector on ${crop.quality?.labDateEn || '12 Feb 2025'}. Test Slip Serial: ${crop.quality?.labReportNo || '#GND-LAB-2025-8841'}.`}
              </p>
            </div>
          </div>

          {/* Farmer Info & Logistics */}
          <div className="cop-card cop-farmer-card">
            <div className="cop-card-head">
              <div className="cop-card-title">
                <span className="cop-head-icon">👨‍🌾</span>
                <h2>{isGu ? 'ખેડૂત માહિતી અને લોજિસ્ટિક્સ' : 'Farmer Information & Logistics'}</h2>
              </div>
              <Link to="/farmer/traders" className="cop-link-verified">
                {isGu ? '✓ વેરિફાઇડ પ્રોફાઇલ' : '✓ Verified Profile'}
              </Link>
            </div>

            <div className="cop-farmer-layout">
              <div className="cop-farmer-avatar">{crop.farmer?.avatar || (isGu ? 'રપ' : 'RP')}</div>
              <div className="cop-farmer-details">
                <div className="cop-farmer-name-row">
                  <h3 className="cop-farmer-name">{farmerName}</h3>
                  <span className="cop-tag-land">
                    {isGu ? `✓ ${crop.farmer?.landVerified || '૭/૧૨ પ્રમાણિત'}` : '✓ 7/12 Land Record Verified'}
                  </span>
                </div>
                <div className="cop-farmer-info-list">
                  <p className="cop-f-info">
                    📍 <strong>{isGu ? 'ગામ:' : 'Village:'}</strong> {farmerVillage}, <strong>{isGu ? 'તાલુકો:' : 'Taluka:'}</strong> {farmerTaluka} ({farmerDistrict} {isGu ? 'જિલ્લો' : 'District'})
                  </p>
                  <p className="cop-f-info">
                    🛣️ <strong>{isGu ? 'ગોડાઉનથી હાઇવે અંતર:' : 'Distance to Highway:'}</strong> {isGu ? (crop.farmer?.highwayDist || '૨.૫ કિમી પાકો રોડ') : '2.5 km paved road (Accessible to 16-wheelers)'}
                  </p>
                  <p className="cop-f-info">
                    🤝 <strong>{isGu ? 'પ્લેટફોર્મ સાથે જોડાયેલ:' : 'Member Since:'}</strong> {isGu ? (crop.farmer?.memberSince || 'છેલ્લા ૩ વર્ષથી (૪૯ સફળ સોદા)') : '3+ Years (49 completed deals)'}
                  </p>
                </div>
              </div>
            </div>

            {/* Transport Photo Access */}
            <div className="cop-access-strip">
              <div className="cop-access-icon">🚛</div>
              <div className="cop-access-text">
                <strong>{isGu ? 'ટ્રાન્સપોર્ટ સુવિધા:' : 'Transport Access:'}</strong>{' '}
                {isGu
                  ? `${farmerTaluka}-${farmerDistrict} નેશનલ હાઇવે નજીક, સીધા ખેતરે ૧૬-વ્હીલર ડામર રોડ ઉપલબ્ધ.`
                  : `Located near National Highway, direct paved all-weather road access for up to 16-wheeler heavy trucks.`}
              </div>
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN ================= */}
        <div className="cop-right-col">
          {/* 1. Transport & Total Landed Cost Calculator */}
          <div className="cop-card cop-calc-card">
            <div className="cop-card-head">
              <div className="cop-card-title">
                <span className="cop-head-icon">🧮</span>
                <h2>{isGu ? 'ટ્રાન્સપોર્ટ અને કુલ ખર્ચ કેલ્ક્યુલેટર' : 'Freight & Landed Cost Calculator'}</h2>
              </div>
              <span className="cop-tag-calc">{isGu ? 'લાઈવ ગણતરી' : 'Live Calculation'}</span>
            </div>

            {/* Farmer Ask Rates Banner */}
            <div className="cop-rates-row">
              <div className="cop-rate-item">
                <span className="cop-rate-lbl">{isGu ? 'ખેડૂતનો માંગેલ ભાવ' : 'Farmer Asking Rate'}</span>
                <span className="cop-rate-val text-green">
                  {formatPrice(crop.farmerAskMan || 1720, isGu)}{' '}
                  <small>{isGu ? '/ મણ (૨૦ કિગ્રા)' : '/ 20 kg (Man)'}</small>
                </span>
              </div>
              <div className="cop-rate-item text-right">
                <span className="cop-rate-lbl">{isGu ? 'ક્વિન્ટલ ભાવ' : 'Quintal Rate'}</span>
                <span className="cop-rate-val">
                  {formatPrice(crop.farmerAskQtl || 8600, isGu)}{' '}
                  <small>{isGu ? '/ ક્વિન્ટલ' : '/ Quintal'}</small>
                </span>
              </div>
            </div>

            {/* Purchase Volume Selector */}
            <div className="cop-vol-section">
              <label className="cop-vol-label">
                {isGu ? 'ખરીદ જથ્થો:' : 'Purchase Volume:'}
                <div className="cop-vol-input-wrap">
                  <input
                    type="number"
                    min="10"
                    step="10"
                    value={volumeQtl}
                    onChange={(e) => setVolumeQtl(Math.max(1, Number(e.target.value) || 0))}
                    className="cop-vol-input"
                  />
                  <span className="cop-vol-unit">{isGu ? 'ક્વિન્ટલ' : 'Quintal'}</span>
                </div>
              </label>

              {/* Quick Preset Buttons */}
              <div className="cop-preset-btns">
                <button
                  type="button"
                  className={`cop-preset-btn ${volumeQtl === 50 ? 'active' : ''}`}
                  onClick={() => setVolumeQtl(50)}
                >
                  {isGu ? '૫૦ ક્વિન્ટલ (૨૫૦ મણ)' : '50 Qtl (250 Man)'}
                </button>
                <button
                  type="button"
                  className={`cop-preset-btn ${volumeQtl === 350 ? 'active' : ''}`}
                  onClick={() => setVolumeQtl(350)}
                >
                  {isGu ? '૩૫૦ ક્વિ. (૧,૭૫૦ મણ)' : '350 Qtl (1,750 Man)'}
                </button>
                <button
                  type="button"
                  className={`cop-preset-btn ${volumeQtl === 1000 ? 'active' : ''}`}
                  onClick={() => setVolumeQtl(1000)}
                >
                  {isGu ? '૧,૦૦૦ ક્વિ. (૫,૦૦૦ મણ)' : '1,000 Qtl (5,000 Man)'}
                </button>
              </div>
            </div>

            {/* Itemized Calculation Breakdown Table */}
            <div className="cop-breakdown-table">
              <div className="cop-bd-row">
                <span className="cop-bd-lbl">{isGu ? 'માલની મૂળ કિંમત:' : 'Base Crop Cost:'}</span>
                <span className="cop-bd-val">{formatPrice(baseCropCost, isGu)}</span>
              </div>
              <div className="cop-bd-row">
                <span className="cop-bd-lbl">
                  {isGu
                    ? `અંદાજિત ટ્રક ભાડું (${farmerTaluka} થી મંડી): ⓘ`
                    : `Estimated Freight (${farmerTaluka} to Mandi): ⓘ`}
                </span>
                <span className="cop-bd-val">{formatPrice(estFreight, isGu)}</span>
              </div>
              <div className="cop-bd-row">
                <span className="cop-bd-lbl">{isGu ? 'તોલમાપ અને લોડિંગ ચાર્જ:' : 'Weighbridge & Loading Charges:'}</span>
                <span className="cop-bd-val">{formatPrice(mandiWeighing, isGu)}</span>
              </div>
              <div className="cop-bd-row">
                <span className="cop-bd-lbl">{isGu ? 'કિસાનબજાર એસ્ક્રો પ્લેટફોર્મ ફી (0.15%):' : 'KisanBazaar Escrow Fee (0.15%):'}</span>
                <span className="cop-bd-val">{formatPrice(platformFee, isGu)}</span>
              </div>

              {/* Total Landed Cost Row */}
              <div className="cop-total-box">
                <div className="cop-total-left">
                  <span className="cop-total-lbl">{isGu ? 'કુલ લેન્ડેડ ખર્ચ' : 'TOTAL LANDED COST'}</span>
                  <span className="cop-total-num">{formatPrice(totalLandedCost, isGu)}</span>
                </div>
                <div className="cop-total-right">
                  <span className="cop-per-man-lbl">{isGu ? 'અંદાજિત પડતર ભાવ' : 'Est. Landed Rate'}</span>
                  <span className="cop-per-man-val text-green">
                    {formatPrice(landedRateMan, isGu)} {isGu ? '/ મણ' : '/ 20 kg'}
                  </span>
                </div>
              </div>

              <p className="cop-calc-disclaimer">
                {isGu
                  ? '* ડિલિવરી સ્થળ અને વાસ્તવિક વજન અનુસાર આખરી રકમમાં નજીવો ફેરફાર થઈ શકે છે.'
                  : '* Final landed cost may slightly vary based on exact destination distance and weighbridge slip.'}
              </p>
            </div>
          </div>

          {/* 2. Send Formal Offer Form */}
          <div className="cop-card cop-offer-card">
            <div className="cop-offer-head">
              <div className="cop-offer-head-left">
                <span className="cop-head-icon">🤝</span>
                <h3>{isGu ? 'ભાવ પ્રસ્તાવ મોકલો' : 'Send Formal Offer'}</h3>
              </div>
              <span className="cop-resp-sub">
                {isGu ? 'ખેડૂત સીધો તમારા પ્રસ્તાવનો રિસ્પોન્સ આપશે' : 'Farmer responds directly to your formal bid'}
              </span>
            </div>

            <form onSubmit={handleSendOffer} className="cop-offer-form">
              {/* Offer Price Input */}
              <div className="cop-form-group">
                <label className="cop-form-label">
                  {isGu ? 'તમારો ઑફર ભાવ દાખલ કરો:' : 'Enter Your Offer Price:'}
                </label>
                <div className="cop-price-input-row">
                  <div className="cop-cur-wrap">
                    <span className="cop-cur-sym">₹</span>
                    <input
                      type="number"
                      value={offerPriceMan}
                      onChange={(e) => setOfferPriceMan(Number(e.target.value) || 0)}
                      className="cop-price-input"
                    />
                    <span className="cop-cur-unit">{isGu ? '/ મણ (૨૦ કિગ્રા)' : '/ 20 kg (Man)'}</span>
                  </div>
                  <div className="cop-diff-badge">
                    <span className="cop-diff-ask">
                      {isGu ? `ખેડૂત દર: ${formatPrice(crop.farmerAskMan || 1720, isGu)}` : `Farmer Ask: ${formatPrice(crop.farmerAskMan || 1720, isGu)}`}
                    </span>
                    <span className={`cop-diff-val ${priceDiff >= 0 ? 'text-green' : 'text-red'}`}>
                      {isGu ? 'તફાવત:' : 'Diff:'} {priceDiff > 0 ? `+${formatPrice(priceDiff, isGu)}` : `-${formatPrice(Math.abs(priceDiff), isGu)}`} {isGu ? '/ મણ' : '/ man'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Expected Delivery Date */}
              <div className="cop-form-group">
                <label className="cop-form-label">
                  {isGu ? 'અપેક્ષિત ડિલિવરી તારીખ:' : 'Expected Delivery Date:'}
                </label>
                <input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="cop-date-input"
                />
              </div>

              {/* Delivery Terms Radios */}
              <div className="cop-form-group">
                <label className="cop-form-label">
                  {isGu ? 'ડિલિવરી શરત:' : 'Delivery Terms:'}
                </label>
                <div className="cop-delivery-radios">
                  <label className={`cop-radio-chip ${deliveryTerm === 'farm_gate' ? 'active' : ''}`}>
                    <input
                      type="radio"
                      name="deliveryTerm"
                      value="farm_gate"
                      checked={deliveryTerm === 'farm_gate'}
                      onChange={() => setDeliveryTerm('farm_gate')}
                    />
                    <span className="cop-rc-dot"></span>
                    <div>
                      <strong>Farm Gate</strong>
                      <span>{isGu ? 'ખેતરેથી સીધો ઉપાડ' : 'Direct Farm Pickup'}</span>
                    </div>
                  </label>
                  <label className={`cop-radio-chip ${deliveryTerm === 'mill_gate' ? 'active' : ''}`}>
                    <input
                      type="radio"
                      name="deliveryTerm"
                      value="mill_gate"
                      checked={deliveryTerm === 'mill_gate'}
                      onChange={() => setDeliveryTerm('mill_gate')}
                    />
                    <span className="cop-rc-dot"></span>
                    <div>
                      <strong>Mill Gate</strong>
                      <span>{isGu ? 'જીનિંગ મિલ પર પહોંચ' : 'Delivered to Mill'}</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Escrow Payment Condition Box */}
              <div className="cop-escrow-box">
                <span className="cop-escrow-title">
                  {isGu ? 'ચુકવણી શરત (એસ્ક્રો ગેરંટી):' : 'Payment Condition (Escrow Protected):'}
                </span>
                <p className="cop-escrow-text">
                  🛡️ {isGu ? 'ડિજિટલ વજન સ્લિપ બાદ ૨૪ કલાકમાં RTGS બેંક ટ્રાન્સફર' : 'Direct RTGS Bank Transfer within 24 hours of Digital Weighbridge Slip'}
                </p>
              </div>

              {/* Primary Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="cop-btn-submit-offer"
              >
                {isSubmitting
                  ? (isGu ? 'પ્રક્રિયા ચાલુ છે...' : 'Submitting Offer...')
                  : (isGu ? '▶ ઔપચારિક ઑફર સબમિટ કરો' : '▶ Submit Formal Offer')}
              </button>

              {/* Dual Action Buttons */}
              <div className="cop-action-dual">
                <button
                  type="button"
                  className="cop-btn-chat"
                  onClick={() => navigate('/buyer/messages')}
                >
                  💬 {isGu ? 'ખેડૂત સાથે ચેટ' : 'Chat with Farmer'}
                </button>
                <button
                  type="button"
                  className={`cop-btn-save ${isSaved ? 'saved' : ''}`}
                  onClick={handleToggleWatchlist}
                >
                  {isSaved
                    ? (isGu ? '✓ વોચલિસ્ટમાં સેવ કરેલ' : '✓ Saved in Watchlist')
                    : (isGu ? '🔖 વોચલિસ્ટમાં સેવ' : '🔖 Save to Watchlist')}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Bottom Trader Buyer Protection Banner */}
      <div className="cop-protection-banner">
        <div className="cop-prot-left">
          <span className="cop-prot-shield">🛡️</span>
          <div>
            <h4>{isGu ? 'કિસાનબજાર વેપારી સુરક્ષા કવચ' : 'KisanBazaar Trader Protection Cover'}</h4>
            <p>
              {isGu
                ? 'ગુણવત્તા મેળ ખાતી ન હોય તો ૧૦૦% એસ્ક્રો રિફંડ ગેરંટી અને તુરંત મધ્યસ્થી સેવા.'
                : '100% Escrow refund guarantee and immediate APMC dispute resolution if lot quality differs from lab report.'}
            </p>
          </div>
        </div>
        <div className="cop-prot-right">
          <span>{isGu ? 'સહાયતા હેલ્પલાઇન:' : 'Helpline Support:'} <strong>1800-543-388</strong></span>
          <a href="#terms" className="cop-prot-link">{isGu ? 'નિયમો વાંચો' : 'Read Terms'}</a>
        </div>
      </div>
    </div>
  );
};

export default CropOfferPage;
