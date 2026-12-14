import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import {
  getCropById,
  getSavedCrops,
  toggleSavedCrop,
  createOffer,
  createConversation,
} from '../../services/api';
import { getDistrictLabel, getTalukaLabel, getApmcYardLabel } from '../../data/gujaratLocations';
import {
  translateCropName,
  translateGrade,
  WEIGHT_UNITS,
  getWeightUnitLabel,
  getPackagingLabel,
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
import './CropOfferPage.css';

const CropOfferPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const isGu = lang === 'gu';

  const [crop, setCrop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Calculator & Offer states
  const [volumeQty, setVolumeQty] = useState(50);
  const [volumeUnit, setVolumeUnit] = useState('quintal');
  const [offerPriceMan, setOfferPriceMan] = useState(1000);
  const [deliveryDate, setDeliveryDate] = useState(() => {
    const d = new Date(Date.now() + 3 * 86400000);
    return d.toISOString().split('T')[0];
  });
  const [deliveryTerm, setDeliveryTerm] = useState('farm_gate');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchDetail = async () => {
      try {
        setLoading(true);
        setErrorMsg('');
        const [cropRes, savedRes] = await Promise.all([
          getCropById(id),
          getSavedCrops().catch(() => ({ data: { savedCrops: [] } })),
        ]);
        const c = cropRes.data?.crop;
        if (!active) return;
        if (!c) {
          setErrorMsg(isGu ? 'પાક લોટ મળ્યો નથી' : 'Crop lot not found');
          return;
        }
        setCrop(c);
        const rawQty = Number(c.remainingQuantity ?? c.quantity ?? 10);
        const rawUnit = c.quantityUnit || 'quintal';
        const ask20 = c.pricePer20kg || Math.round((c.pricePerQuintal || 0) / 5) || 1000;
        setVolumeQty(rawQty);
        setVolumeUnit(rawUnit);
        setOfferPriceMan(ask20);

        const sList = Array.isArray(savedRes.data?.savedCrops) ? savedRes.data.savedCrops : [];
        setIsSaved(sList.some((s) => String(s.crop?._id || s.crop) === String(c._id)));
      } catch (err) {
        if (active) {
          setErrorMsg(
            err.response?.data?.message || (isGu ? 'પાકની વિગતો લોડ કરવામાં ભૂલ થઈ' : 'Failed to load crop details')
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    if (id) fetchDetail();
    return () => {
      active = false;
    };
  }, [id, isGu]);

  if (loading) {
    return (
      <div className="cop-page" style={{ textAlign: 'center', padding: '64px 16px' }}>
        <p style={{ fontSize: 16, fontWeight: 700, color: '#15803d' }}>
          {isGu ? 'પાક લોટની સંપૂર્ણ વિગતો લોડ થઈ રહી છે...' : 'Loading crop lot specifications...'}
        </p>
      </div>
    );
  }

  if (errorMsg || !crop) {
    return (
      <div className="cop-page" style={{ textAlign: 'center', padding: '64px 16px' }}>
        <div className="cop-card" style={{ maxWidth: 520, margin: '0 auto', padding: 32 }}>
          <p style={{ fontSize: 18, fontWeight: 700, color: '#dc2626', marginBottom: 12 }}>
            ⚠️ {errorMsg || (isGu ? 'પાક લોટ મળ્યો નથી' : 'Crop lot not found')}
          </p>
          <Link to="/buyer/browse" className="cop-btn-submit-offer" style={{ display: 'inline-block', textDecoration: 'none', padding: '10px 22px' }}>
            {isGu ? '← બધા પાક લોટ્સ પર પાછા જાઓ' : '← Back to Marketplace'}
          </Link>
        </div>
      </div>
    );
  }

  const fallbackImg = getCropCategoryFallbackImg(crop.category);
  const photos = Array.isArray(crop.photos) && crop.photos.length > 0 ? crop.photos : [fallbackImg];
  const ask20 = crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5) || 0;
  const askQtl = crop.pricePerQuintal || ask20 * 5;
  const maxQtl = Math.max(
    1,
    Math.round(convertToQuintals(crop.remainingQuantity ?? crop.quantity ?? 10, crop.quantityUnit || 'quintal'))
  );

  // Landed cost calculation based on trader bid rate, volume & selected weight unit
  const numVol = Number(volumeQty) || 0;
  const numOfferPrice = Number(offerPriceMan) || 0;
  const volumeQtl = convertToQuintals(numVol, volumeUnit);
  const volumeMan = convertToMaunds(numVol, volumeUnit);
  const baseCropCost = Math.round(volumeMan * numOfferPrice);
  const estFreight = deliveryTerm === 'farm_gate' ? Math.round(volumeQtl * 35) : 0;
  const mandiWeighing = Math.round(volumeQtl * 15);
  const platformFee = Math.round(baseCropCost * 0.0015);
  const totalLandedCost = baseCropCost + estFreight + mandiWeighing + platformFee;
  const landedRateMan = volumeMan > 0 ? Math.round(totalLandedCost / volumeMan) : 0;
  const priceDiff = numOfferPrice - ask20;

  const cropTitle = getCropDisplayTitle(crop, lang);
  const farmerName = getPersonDisplayName(crop.farmer, lang, 'Farmer', 'ખેડૂત');
  const farmerVillage = isGu ? crop.villageGu || crop.village || '' : crop.village || '';
  const farmerTaluka = getTalukaLabel(crop.taluka, crop.district, lang);
  const farmerDistrict = getDistrictLabel(crop.district, lang);
  const locationLine = [farmerVillage, farmerTaluka, farmerDistrict].filter(Boolean).join(', ');

  const hasCoords = Boolean(crop.farmLocation?.lat && crop.farmLocation?.lng);
  const mapUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${crop.farmLocation.lat},${crop.farmLocation.lng}`
    : null;

  const handleToggleWatchlist = async () => {
    try {
      const res = await toggleSavedCrop(crop._id);
      const savedNow = Boolean(res.data?.saved);
      setIsSaved(savedNow);
      toast.success(
        savedNow
          ? isGu
            ? '⭐ પાક વોચલિસ્ટમાં સેવ થયો!'
            : '⭐ Crop saved to Watchlist!'
          : isGu
          ? 'વોચલિસ્ટમાંથી દૂર કર્યો'
          : 'Removed from Watchlist'
      );
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'ભૂલ થઈ' : 'Bookmark update failed'));
    }
  };

  const handleOpenChat = async () => {
    if (!crop.farmer?._id) {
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

  const handleSendOffer = async (e) => {
    e.preventDefault();
    if (Number(offerPriceMan) <= 0 || Number(volumeQty) <= 0) {
      toast.error(isGu ? 'કૃપા કરીને માન્ય ભાવ અને જથ્થો દાખલ કરો' : 'Enter valid rate and volume');
      return;
    }

    try {
      setIsSubmitting(true);
      const unitLblGu = getWeightUnitLabel(volumeUnit, 'gu');
      const unitLblEn = getWeightUnitLabel(volumeUnit, 'en');
      const deliveryTxt =
        deliveryTerm === 'farm_gate'
          ? isGu
            ? `ફાર્મ ગેટ ઉપાડ (${deliveryDate})`
            : `Farm Gate Pickup (${deliveryDate})`
          : isGu
          ? `મિલ / યાર્ડ પહોંચ (${deliveryDate})`
          : `Mill / Yard Delivery (${deliveryDate})`;

      const res = await createOffer({
        cropId: crop._id,
        cropName: crop.title || translateCropName(crop.category, 'en'),
        cropNameGu: crop.titleGu || translateCropName(crop.category, 'gu'),
        quantity: Number(volumeQty),
        quantityUnit: volumeUnit,
        bidPer20kg: Number(offerPriceMan),
        deliveryTerms: deliveryTxt,
        message: isGu
          ? `${cropTitle} (${formatNumber(volumeQty, true)} ${unitLblGu}) માટે ${formatPrice(offerPriceMan, true)}/મણ નો ઓફર પ્રસ્તાવ • ${deliveryTxt}`
          : `Formal Offer for ${cropTitle} (${volumeQty} ${unitLblEn}) at ${formatPrice(offerPriceMan, false)}/20kg • ${deliveryTxt}`,
      });

      toast.success(
        isGu
          ? `✅ ઔપચારિક ઑફર ${formatPrice(offerPriceMan, true)}/મણ ખેડૂતને મોકલાઈ!`
          : `✅ Formal Offer of ${formatPrice(offerPriceMan, false)}/20kg sent to farmer!`
      );
      const convId = res.data?.conversation?._id || res.data?.offer?.conversation;
      navigate(convId ? `/buyer/messages?conv=${convId}` : '/buyer/messages');
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'ઓફર મોકલવામાં ભૂલ થઈ' : 'Failed to submit offer'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="cop-page">
      {/* Top Breadcrumb & Status Bar */}
      <div className="cop-topbar">
        <div className="cop-breadcrumb">
          <Link to="/" className="cop-bc-link">
            {isGu ? 'મુખ્ય પેજ' : 'Home'}
          </Link>
          <span className="cop-bc-sep">&gt;</span>
          <Link to="/buyer/browse" className="cop-bc-link">
            {isGu ? 'બલ્ક માર્કેટપ્લેસ' : 'Bulk Marketplace'}
          </Link>
          <span className="cop-bc-sep">&gt;</span>
          <span className="cop-bc-curr">
            {cropTitle} ({formatDigits(crop.lotId || crop._id.slice(-6), isGu)})
          </span>
        </div>
        <div className="cop-top-badges">
          {(crop.farmer?.verified712 || crop.farmer?.isVerified) && (
            <span className="cop-badge-green">
              {isGu ? '✓ ખેડૂત પ્રમાણિત (૭/૧૨ માન્ય)' : '✓ Verified Farmer (7/12 Verified)'}
            </span>
          )}
          {crop.isOrganic && (
            <span className="cop-badge-orange">{isGu ? '🌿 ઓર્ગેનિક પાક' : '🌿 Organic Crop'}</span>
          )}
        </div>
      </div>

      {/* Title & Metadata Header */}
      <div className="cop-header-section">
        <div className="cop-title-row">
          <h1 className="cop-main-title">{cropTitle}</h1>
          <span className="cop-grade-tag">{translateGrade(crop.grade || 'Grade A', lang)}</span>
        </div>
        <p className="cop-sub-meta">
          {isGu ? 'લોટ આઈડી:' : 'Lot ID:'}{' '}
          <strong className="text-white">{formatDigits(crop.lotId || crop._id.slice(-6), isGu)}</strong> •{' '}
          {isGu ? 'સ્થાન:' : 'Location:'} <span className="cop-hl-gold">{locationLine}</span>
        </p>
      </div>

      {/* Main 2-Column Layout */}
      <div className="cop-grid">
        {/* ================= LEFT COLUMN ================= */}
        <div className="cop-left-col">
          {/* Real Crop Photo Gallery */}
          <div className="cop-gallery-card">
            <div className="cop-main-image-wrap">
              <img
                src={resolveMediaUrl(photos[activeImageIdx] || photos[0], fallbackImg)}
                alt={cropTitle}
                className="cop-main-img"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = fallbackImg;
                }}
              />
              <span className="cop-img-label">
                📷 {cropTitle}
              </span>
              <span className="cop-img-count">
                {isGu
                  ? `${formatNumber(photos.length, true)} ફોટા ઉપલબ્ધ`
                  : `${photos.length} Photo${photos.length > 1 ? 's' : ''} Available`}
              </span>
            </div>

            {photos.length > 1 && (
              <div className="cop-thumbs-row">
                {photos.map((photoUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`cop-thumb-btn ${activeImageIdx === idx ? 'active' : ''}`}
                    onClick={() => setActiveImageIdx(idx)}
                  >
                    <img
                      src={resolveMediaUrl(photoUrl, fallbackImg)}
                      alt={`${cropTitle} ${idx + 1}`}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = fallbackImg;
                      }}
                    />
                    <span>
                      {isGu ? `ફોટો ${formatNumber(idx + 1, true)}` : `Photo ${idx + 1}`}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Lot Technical Details */}
          <div className="cop-card cop-quality-card">
            <div className="cop-card-head">
              <div className="cop-card-title">
                <span className="cop-head-icon">🔬</span>
                <h2>{isGu ? 'પાકની ગુણવત્તા અને લોટ વિગતો' : 'Crop Quality & Lot Specifications'}</h2>
              </div>
              <button type="button" className="cop-btn-pdf" onClick={() => window.print()}>
                {isGu ? '🖨️ સ્પેક શીટ પ્રિન્ટ કરો' : '🖨️ Print Spec Sheet'}
              </button>
            </div>

            <div className="cop-specs-grid">
              <div className="cop-spec-box">
                <span className="cop-spec-lbl">{isGu ? 'કુલ ઉપલબ્ધ જથ્થો' : 'Available Quantity'}</span>
                <strong className="cop-spec-val text-green">
                  {formatNumber(crop.remainingQuantity ?? crop.quantity ?? 0, isGu)}{' '}
                  {getWeightUnitLabel(crop.quantityUnit || 'quintal', lang)}
                </strong>
                <span className="cop-spec-sub">
                  ≈ {formatNumber(maxQtl, isGu)} {isGu ? 'ક્વિન્ટલ' : 'Quintals'}
                </span>
              </div>

              <div className="cop-spec-box">
                <span className="cop-spec-lbl">{isGu ? 'પાકની જાત' : 'Variety'}</span>
                <strong className="cop-spec-val">
                  {crop.variety ? formatDigits(crop.variety, isGu) : isGu ? 'પ્રમાણિત જાત' : 'Standard Variety'}
                </strong>
                <span className="cop-spec-sub">{translateCropName(crop.category, lang)}</span>
              </div>

              <div className="cop-spec-box">
                <span className="cop-spec-lbl">{isGu ? 'ગ્રેડ' : 'Quality Grade'}</span>
                <strong className="cop-spec-val text-green">
                  {translateGrade(crop.grade || 'Grade A', lang)}
                </strong>
                <span className="cop-spec-sub">
                  {crop.isOrganic ? (isGu ? 'ઓર્ગેનિક' : 'Organic') : isGu ? 'ફાર્મ સોર્ટેડ' : 'Farm Sorted'}
                </span>
              </div>

              <div className="cop-spec-box">
                <span className="cop-spec-lbl">{isGu ? 'ભેજ પ્રમાણ' : 'Moisture Content'}</span>
                <strong className="cop-spec-val text-green">
                  {crop.moisturePercent
                    ? `${formatDigits(crop.moisturePercent, isGu)}%`
                    : isGu
                    ? 'માનક સ્તર'
                    : 'Standard Level'}
                </strong>
                <span className="cop-spec-sub">{isGu ? 'ખેડૂત જાહેરાત મુજબ' : 'As declared by farmer'}</span>
              </div>

              <div className="cop-spec-box">
                <span className="cop-spec-lbl">{isGu ? 'પેકેજિંગ પ્રકાર' : 'Packaging Type'}</span>
                <strong className="cop-spec-val">
                  {getPackagingLabel(crop.packaging || '50kg_bag', lang, true)}
                </strong>
                <span className="cop-spec-sub">{isGu ? 'લોડિંગ માટે તૈયાર' : 'Ready for Dispatch'}</span>
              </div>

              <div className="cop-spec-box">
                <span className="cop-spec-lbl">{isGu ? 'નજીકનું APMC યાર્ડ' : 'Nearest APMC Yard'}</span>
                <strong className="cop-spec-val">
                  {getApmcYardLabel(crop.apmcNearest, crop.district, lang)}
                </strong>
                <span className="cop-spec-sub">{farmerTaluka}</span>
              </div>
            </div>

            {crop.description && (
              <div className="cop-lab-banner">
                <div className="cop-lab-badge">{isGu ? '📝 ખેડૂત નોંધ' : '📝 Farmer Note'}</div>
                <p className="cop-lab-text">{formatDigits(crop.description, isGu)}</p>
              </div>
            )}
          </div>

          {/* Farmer Info, 7/12 Survey & Farm Location */}
          <div className="cop-card cop-farmer-card">
            <div className="cop-card-head">
              <div className="cop-card-title">
                <span className="cop-head-icon">👨‍🌾</span>
                <h2>{isGu ? 'ખેડૂત માહિતી અને ફાર્મ લોકેશન' : 'Farmer Info & Farm Location'}</h2>
              </div>
              {crop.farmer?.verified712 && (
                <span className="cop-link-verified">
                  {isGu ? '✓ ૭/૧૨ પ્રમાણિત ખેડૂત' : '✓ 7/12 Verified Farmer'}
                </span>
              )}
            </div>

            <div className="cop-farmer-layout">
              <div className="cop-farmer-avatar">{farmerName.charAt(0).toUpperCase()}</div>
              <div className="cop-farmer-details">
                <div className="cop-farmer-name-row">
                  <h3 className="cop-farmer-name">{farmerName}</h3>
                  {crop.surveyNo && (
                    <span className="cop-tag-land">
                      📜 {isGu ? 'સર્વે નં:' : 'Survey No:'} {formatDigits(crop.surveyNo, isGu)}
                    </span>
                  )}
                </div>
                <div className="cop-farmer-info-list">
                  <p className="cop-f-info">
                    📍 <strong>{isGu ? 'સરનામું:' : 'Location:'}</strong> {locationLine}
                  </p>
                  {crop.farmer?.mobile && (
                    <p className="cop-f-info">
                      📞 <strong>{isGu ? 'સંપર્ક:' : 'Mobile:'}</strong>{' '}
                      <a href={`tel:${crop.farmer.mobile}`} style={{ color: '#15803d', fontWeight: 700 }}>
                        {formatDigits(crop.farmer.mobile, isGu)}
                      </a>
                    </p>
                  )}
                  <p className="cop-f-info">
                    🤝 <strong>{isGu ? 'પૂર્ણ કરેલા સોદા:' : 'Completed Deals:'}</strong>{' '}
                    {formatNumber(crop.farmer?.dealsCount || 0, isGu)}
                  </p>
                </div>
              </div>
            </div>

            <div className="cop-access-strip">
              <div className="cop-access-icon">🛰️</div>
              <div className="cop-access-text" style={{ flex: 1 }}>
                <strong>{isGu ? 'ફાર્મ પિકઅપ લોકેશન:' : 'Farm Pickup GPS:'}</strong>{' '}
                {formatDigits(crop.farmLocation?.label || locationLine, isGu)}
              </div>
              {mapUrl && (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="cop-btn-pdf"
                  style={{ textDecoration: 'none', whiteSpace: 'nowrap' }}
                >
                  🗺️ {isGu ? 'Google Maps માં જુઓ ↗' : 'Open in Google Maps ↗'}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN ================= */}
        <div className="cop-right-col">
          {/* 1. Transport & Landed Cost Calculator */}
          <div className="cop-card cop-calc-card">
            <div className="cop-card-head">
              <div className="cop-card-title">
                <span className="cop-head-icon">🧮</span>
                <h2>{isGu ? 'ટ્રાન્સપોર્ટ અને કુલ ખર્ચ કેલ્ક્યુલેટર' : 'Freight & Landed Cost Calculator'}</h2>
              </div>
              <span className="cop-tag-calc">{isGu ? 'લાઈવ ગણતરી' : 'Live Calc'}</span>
            </div>

            <div className="cop-rates-row">
              <div className="cop-rate-item">
                <span className="cop-rate-lbl">{isGu ? 'ખેડૂતનો માંગેલ ભાવ' : 'Farmer Asking Rate'}</span>
                <span className="cop-rate-val text-green">
                  {formatPrice(ask20, isGu)} <small>{isGu ? '/ મણ (૨૦ કિગ્રા)' : '/ 20kg'}</small>
                </span>
              </div>
              <div className="cop-rate-item text-right">
                <span className="cop-rate-lbl">{isGu ? 'ક્વિન્ટલ ભાવ' : 'Quintal Rate'}</span>
                <span className="cop-rate-val">
                  {formatPrice(askQtl, isGu)} <small>{isGu ? '/ ક્વિન્ટલ' : '/ Quintal'}</small>
                </span>
              </div>
            </div>

            <div className="cop-vol-section">
              <label className="cop-vol-label">
                {isGu ? 'ખરીદ જથ્થો અને એકમ:' : 'Purchase Volume & Unit:'}
                <div className="cop-vol-input-wrap" style={{ flexWrap: 'wrap', gap: 6 }}>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={formatDigits(volumeQty, isGu)}
                    onChange={(e) => setVolumeQty(cleanNumericInput(e.target.value, true))}
                    placeholder={isGu ? 'દા.ત. ૫૦' : 'e.g. 50'}
                    className="cop-vol-input"
                  />
                  <select
                    value={volumeUnit}
                    onChange={(e) => setVolumeUnit(e.target.value)}
                    className="cop-vol-unit"
                    style={{ border: '1px solid #cbd5e1', borderRadius: 6, padding: '6px 10px', background: '#ffffff', color: '#0f172a', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {WEIGHT_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>
                        {isGu ? u.labelGu : u.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              </label>
              <p style={{ fontSize: 12, color: '#15803d', fontWeight: 600, margin: '4px 0 8px' }}>
                ⚖️ {formatEquivalentWeights(volumeQty, volumeUnit, isGu)}
              </p>

              <div className="cop-preset-btns">
                {[Math.min(25, maxQtl), Math.min(100, maxQtl), maxQtl]
                  .filter((v, i, a) => v > 0 && a.indexOf(v) === i)
                  .map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`cop-preset-btn ${volumeUnit === 'quintal' && volumeQty === preset ? 'active' : ''}`}
                      onClick={() => {
                        setVolumeQty(preset);
                        setVolumeUnit('quintal');
                      }}
                    >
                      {formatNumber(preset, isGu)} {isGu ? 'ક્વિ.' : 'Qtl'} ({formatNumber(preset * 5, isGu)}{' '}
                      {isGu ? 'મણ' : 'Man'})
                    </button>
                  ))}
              </div>
            </div>

            <div className="cop-breakdown-table">
              <div className="cop-bd-row">
                <span className="cop-bd-lbl">{isGu ? 'તમારી બોલી મુજબ માલ કિંમત:' : 'Crop Value at Your Bid:'}</span>
                <span className="cop-bd-val">{formatPrice(baseCropCost, isGu)}</span>
              </div>
              <div className="cop-bd-row">
                <span className="cop-bd-lbl">
                  {isGu
                    ? `અંદાજિત ટ્રક ભાડું (${deliveryTerm === 'farm_gate' ? 'ખેતરેથી ઉપાડ' : 'મિલ પહોંચ'}):`
                    : `Est. Freight (${deliveryTerm === 'farm_gate' ? 'Farm Pickup' : 'Farmer Delivery'}):`}
                </span>
                <span className="cop-bd-val">{formatPrice(estFreight, isGu)}</span>
              </div>
              <div className="cop-bd-row">
                <span className="cop-bd-lbl">{isGu ? 'તોલમાપ અને લોડિંગ ચાર્જ:' : 'Weighbridge & Loading:'}</span>
                <span className="cop-bd-val">{formatPrice(mandiWeighing, isGu)}</span>
              </div>
              <div className="cop-bd-row">
                <span className="cop-bd-lbl">{isGu ? 'એસ્ક્રો પ્લેટફોર્મ ફી (0.15%):' : 'Escrow Fee (0.15%):'}</span>
                <span className="cop-bd-val">{formatPrice(platformFee, isGu)}</span>
              </div>

              <div className="cop-total-box">
                <div className="cop-total-left">
                  <span className="cop-total-lbl">{isGu ? 'કુલ લેન્ડેડ ખર્ચ' : 'TOTAL LANDED COST'}</span>
                  <span className="cop-total-num">{formatPrice(totalLandedCost, isGu)}</span>
                </div>
                <div className="cop-total-right">
                  <span className="cop-per-man-lbl">{isGu ? 'અંદાજિત પડતર ભાવ' : 'Est. Landed Rate'}</span>
                  <span className="cop-per-man-val text-green">
                    {formatPrice(landedRateMan, isGu)} {isGu ? '/ મણ' : '/ 20kg'}
                  </span>
                </div>
              </div>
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
                {isGu ? 'ખેડૂત સીધો તમારા પ્રસ્તાવનો જવાબ આપશે' : 'Farmer receives live offer & chat alert'}
              </span>
            </div>

            <form onSubmit={handleSendOffer} className="cop-offer-form">
              <div className="cop-form-group">
                <label className="cop-form-label">
                  {isGu ? 'તમારો ઑફર ભાવ દાખલ કરો:' : 'Enter Your Offer Price:'}
                </label>
                <div className="cop-price-input-row">
                  <div className="cop-cur-wrap">
                    <span className="cop-cur-sym">₹</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={formatDigits(offerPriceMan, isGu)}
                      onChange={(e) => setOfferPriceMan(cleanNumericInput(e.target.value, true))}
                      placeholder={isGu ? 'દા.ત. ૧૦૦૦' : 'e.g. 1000'}
                      className="cop-price-input"
                      required
                    />
                    <span className="cop-cur-unit">{isGu ? '/ મણ (૨૦ કિગ્રા)' : '/ 20kg'}</span>
                  </div>
                  <div className="cop-diff-badge">
                    <span className="cop-diff-ask">
                      {isGu ? `ખેડૂત દર: ${formatPrice(ask20, true)}` : `Farmer Ask: ${formatPrice(ask20, false)}`}
                    </span>
                    <span className={`cop-diff-val ${priceDiff >= 0 ? 'text-green' : 'text-red'}`}>
                      {isGu ? 'તફાવત:' : 'Diff:'}{' '}
                      {priceDiff >= 0 ? `+${formatPrice(priceDiff, isGu)}` : `-${formatPrice(Math.abs(priceDiff), isGu)}`}
                    </span>
                  </div>
                </div>
              </div>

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

              <div className="cop-form-group">
                <label className="cop-form-label">{isGu ? 'ડિલિવરી શરત:' : 'Delivery Terms:'}</label>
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
                      <strong>{isGu ? 'ફાર્મ ગેટ' : 'Farm Gate'}</strong>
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
                      <strong>{isGu ? 'મિલ / યાર્ડ ગેટ' : 'Mill Gate'}</strong>
                      <span>{isGu ? 'જીનિંગ મિલ પર પહોંચ' : 'Delivered to Mill'}</span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="cop-escrow-box">
                <span className="cop-escrow-title">
                  {isGu ? 'ચુકવણી શરત (એસ્ક્રો ગેરંટી):' : 'Payment Condition (Escrow Protected):'}
                </span>
                <p className="cop-escrow-text">
                  🛡️{' '}
                  {isGu
                    ? 'ડિજિટલ વજન સ્લિપ બાદ ૨૪ કલાકમાં RTGS બેંક ટ્રાન્સફર'
                    : 'Direct RTGS Bank Transfer within 24 hours of Digital Weighbridge Slip'}
                </p>
              </div>

              <button type="submit" disabled={isSubmitting} className="cop-btn-submit-offer">
                {isSubmitting
                  ? isGu
                    ? 'ઓફર મોકલાઈ રહી છે...'
                    : 'Submitting Offer...'
                  : isGu
                  ? '▶ ઔપચારિક ઑફર સબમિટ કરો'
                  : '▶ Submit Formal Offer'}
              </button>

              <div className="cop-action-dual">
                <button type="button" className="cop-btn-chat" onClick={handleOpenChat}>
                  💬 {isGu ? 'ખેડૂત સાથે ચેટ' : 'Chat with Farmer'}
                </button>
                <button
                  type="button"
                  className={`cop-btn-save ${isSaved ? 'saved' : ''}`}
                  onClick={handleToggleWatchlist}
                >
                  {isSaved
                    ? isGu
                      ? '✓ વોચલિસ્ટમાં સેવ કરેલ'
                      : '✓ Saved in Watchlist'
                    : isGu
                    ? '🔖 વોચલિસ્ટમાં સેવ'
                    : '🔖 Save to Watchlist'}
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
            <h4>{isGu ? 'કિસાનબજાર વેપારી સુરક્ષા કવચ' : 'Khedut Market Trader Protection'}</h4>
            <p>
              {isGu
                ? 'દરેક સોદાની ડિજિટલ APMC ચિઠ્ઠી, વેઇટ સ્લિપ અને સુરક્ષિત RTGS ટ્રેકિંગ સુવિધા.'
                : 'Every deal includes digital APMC record, weighbridge slip upload, and verified RTGS tracking.'}
            </p>
          </div>
        </div>
        <div className="cop-prot-right">
          <span>
            {isGu ? 'સહાયતા હેલ્પલાઇન:' : 'Helpline:'} <strong>{formatDigits('1800-543-388', isGu)}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};

export default CropOfferPage;
