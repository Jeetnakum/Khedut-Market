import { useState, useMemo, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  getCropById,
  createOffer,
  toggleSavedCrop,
  createConversation,
  sendOtp,
  verifyOtp,
} from '../../services/api';
import { formatNumber, formatPrice, formatDigits, cleanNumericInput } from '../../utils/numberUtils';
import { getDistrictLabel, getTalukaLabel } from '../../data/gujaratLocations';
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
import toast from 'react-hot-toast';
import './CropDetailPage.css';

const CropDetailPage = () => {
  const { id } = useParams();
  const { lang } = useLanguage();
  const isGu = lang === 'gu';
  const { user, isAuthenticated, login } = useAuth();
  const navigate = useNavigate();

  const [crop, setCrop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  // Calculator & Offer State
  const [volumeQty, setVolumeQty] = useState(50);
  const [volumeUnit, setVolumeUnit] = useState('quintal');
  const [offerPrice, setOfferPrice] = useState(1000);
  const [deliveryDate, setDeliveryDate] = useState(() => {
    const d = new Date(Date.now() + 3 * 86400000);
    return d.toISOString().split('T')[0];
  });
  const [deliveryTerm, setDeliveryTerm] = useState('farm-gate');
  const [submittingOffer, setSubmittingOffer] = useState(false);

  // Real OTP Modal State for guests
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [modalMobile, setModalMobile] = useState('');
  const [modalOtpSent, setModalOtpSent] = useState(false);
  const [modalOtp, setModalOtp] = useState(['', '', '', '', '', '']);
  const [otpBusy, setOtpBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const loadCrop = async () => {
      try {
        setLoading(true);
        setErrorMsg('');
        const res = await getCropById(id);
        const c = res.data?.crop;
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
        setOfferPrice(ask20);
      } catch (err) {
        if (active) {
          setErrorMsg(
            err.response?.data?.message ||
              (isGu ? 'પાકની વિગતો લોડ થઈ શકી નથી' : 'Failed to load crop details')
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    if (id) loadCrop();
    return () => {
      active = false;
    };
  }, [id, isGu]);

  const ratePerMan = crop ? crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5) || 0 : 0;
  const ratePerQtl = crop?.pricePerQuintal || ratePerMan * 5;

  const { volumeQtl, volumeMan, baseCost, truckFreight, mandiWeighing, escrowFee, totalLandedCost, costPerMan } =
    useMemo(() => {
      const qtl = convertToQuintals(volumeQty, volumeUnit);
      const man = convertToMaunds(volumeQty, volumeUnit);
      const base = Math.round(man * (Number(offerPrice) || ratePerMan));
      const freight = deliveryTerm === 'farm-gate' ? Math.round(qtl * 35) : 0;
      const weighing = Math.round(qtl * 15);
      const fee = Math.round(base * 0.0015);
      const total = base + freight + weighing + fee;
      return {
        volumeQtl: qtl,
        volumeMan: man,
        baseCost: base,
        truckFreight: freight,
        mandiWeighing: weighing,
        escrowFee: fee,
        totalLandedCost: total,
        costPerMan: man > 0 ? Math.round(total / man) : 0,
      };
    }, [volumeQty, volumeUnit, offerPrice, ratePerMan, deliveryTerm]);

  if (loading) {
    return (
      <div className="crop-detail-wrapper" style={{ textAlign: 'center', padding: '72px 16px' }}>
        <p style={{ fontSize: 16, fontWeight: 700, color: '#15803d' }}>
          {isGu ? 'પાકની સંપૂર્ણ વિગતો લોડ થઈ રહી છે...' : 'Loading crop specifications from MongoDB...'}
        </p>
      </div>
    );
  }

  if (errorMsg || !crop) {
    return (
      <div className="crop-detail-wrapper" style={{ textAlign: 'center', padding: '72px 16px' }}>
        <div style={{ maxWidth: 480, margin: '0 auto', background: '#fff', padding: 32, borderRadius: 16, border: '1px solid #e2e8f0' }}>
          <p style={{ fontSize: 18, fontWeight: 700, color: '#dc2626', marginBottom: 14 }}>
            ⚠️ {errorMsg || (isGu ? 'પાક મળ્યો નથી' : 'Crop not found')}
          </p>
          <Link to="/listings" className="cd-submit-offer-btn" style={{ display: 'inline-flex', textDecoration: 'none' }}>
            ← {isGu ? 'પાક બજારમાં પાછા જાઓ' : 'Back to Crop Marketplace'}
          </Link>
        </div>
      </div>
    );
  }

  const fallbackImg = getCropCategoryFallbackImg(crop.category);
  const rawPhotos = Array.isArray(crop.photos) && crop.photos.length > 0 ? crop.photos : [fallbackImg];
  const photos = rawPhotos.map((src, i) => ({
    src: resolveMediaUrl(src, fallbackImg),
    label: isGu ? `ફોટો ${formatDigits(i + 1, true)}` : `Photo ${i + 1}`,
  }));

  const cropTitle = getCropDisplayTitle(crop, lang);
  const farmerName = getPersonDisplayName(crop.farmer, lang, 'Farmer', 'ખેડૂત');
  const vil = isGu ? crop.villageGu || crop.village : crop.village;
  const tal = getTalukaLabel(crop.taluka, crop.district, lang);
  const dist = getDistrictLabel(crop.district, lang);
  const locationLine = [vil, tal, dist].filter(Boolean).join(', ') || (isGu ? 'ગુજરાત' : 'Gujarat');
  const unitLabel = getWeightUnitLabel(crop.quantityUnit || 'quintal', lang);

  const handleSendOffer = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setShowLoginModal(true);
      return;
    }
    if (user?.role === 'farmer') {
      toast.error(isGu ? 'ફક્ત વેપારી અથવા ખરીદદાર ખાતાથી ઓફર મોકલી શકાય છે' : 'Switch to a buyer/trader account to make an offer');
      return;
    }
    if (Number(offerPrice) <= 0 || Number(volumeQty) <= 0) {
      toast.error(isGu ? 'કૃપા કરીને માન્ય ભાવ અને જથ્થો દાખલ કરો' : 'Enter valid offer price and quantity');
      return;
    }
    try {
      setSubmittingOffer(true);
      const unitGu = getWeightUnitLabel(volumeUnit, 'gu');
      const unitEn = getWeightUnitLabel(volumeUnit, 'en');
      const deliveryTxt =
        deliveryTerm === 'farm-gate'
          ? isGu
            ? `ફાર્મ ગેટ ઉપાડ (${deliveryDate})`
            : `Farm Gate Pickup (${deliveryDate})`
          : isGu
          ? `મિલ / યાર્ડ પહોંચ (${deliveryDate})`
          : `Mill Gate Delivery (${deliveryDate})`;

      const res = await createOffer({
        cropId: crop._id,
        cropName: crop.title || translateCropName(crop.category, 'en'),
        cropNameGu: crop.titleGu || translateCropName(crop.category, 'gu'),
        quantity: Number(volumeQty),
        quantityUnit: volumeUnit,
        bidPer20kg: Number(offerPrice),
        deliveryTerms: deliveryTxt,
        message: isGu
          ? `${cropTitle} (${formatNumber(volumeQty, true)} ${unitGu}) માટે ${formatPrice(offerPrice, true)}/મણ નો ઓફર પ્રસ્તાવ • ${deliveryTxt}`
          : `Formal Offer for ${cropTitle} (${volumeQty} ${unitEn}) at ${formatPrice(offerPrice, false)}/20kg • ${deliveryTxt}`,
      });
      toast.success(
        isGu
          ? `✅ ${formatPrice(offerPrice, true)}/મણ નો ઓફર પ્રસ્તાવ ખેડૂતને મોકલાઈ ગયો!`
          : `✅ Formal offer of ${formatPrice(offerPrice, false)}/20kg sent to farmer!`
      );
      const convId = res.data?.conversation?._id || res.data?.offer?.conversation;
      if (user?.role === 'trader') {
        navigate(convId ? `/buyer/messages?conv=${convId}` : '/buyer/messages');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'ઓફર મોકલવામાં ભૂલ થઈ' : 'Failed to send offer'));
    } finally {
      setSubmittingOffer(false);
    }
  };

  const handleOpenContact = async () => {
    if (!isAuthenticated) {
      setShowLoginModal(true);
      return;
    }
    if (user?.role === 'trader' && crop.farmer?._id) {
      try {
        const res = await createConversation({ recipientId: crop.farmer._id, cropId: crop._id });
        const convId = res.data?.conversation?._id;
        navigate(convId ? `/buyer/messages?conv=${convId}` : '/buyer/messages');
        return;
      } catch {
        // fallback to mobile toast below
      }
    }
    if (crop.farmer?.mobile) {
      toast.success(
        isGu
          ? `ખેડૂતનો મોબાઇલ નંબર: ${formatDigits(crop.farmer.mobile, true)}`
          : `Farmer Contact: ${crop.farmer.mobile}`
      );
    }
  };

  const handleSaveWatchlist = async () => {
    if (!isAuthenticated) {
      setShowLoginModal(true);
      return;
    }
    try {
      const res = await toggleSavedCrop(crop._id);
      const saved = Boolean(res.data?.saved);
      toast.success(
        saved
          ? isGu
            ? '⭐ પાક વોચલિસ્ટમાં સેવ થયો'
            : '⭐ Saved to Watchlist'
          : isGu
          ? 'વોચલિસ્ટમાંથી દૂર કર્યો'
          : 'Removed from Watchlist'
      );
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'વોચલિસ્ટ અપડેટ નિષ્ફળ' : 'Watchlist update failed'));
    }
  };

  const handleModalSendOtp = async () => {
    if (modalMobile.length !== 10) {
      toast.error(
        isGu ? 'કૃપા કરીને ૧૦ અંકનો સાચો મોબાઇલ નંબર દાખલ કરો' : 'Enter a valid 10-digit mobile number'
      );
      return;
    }
    try {
      setOtpBusy(true);
      await sendOtp(modalMobile);
      setModalOtpSent(true);
      toast.success(isGu ? 'OTP તમારા મોબાઇલ પર મોકલાઈ ગયો છે' : 'OTP sent to your mobile');
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'OTP મોકલવામાં ભૂલ થઈ' : 'Failed to send OTP'));
    } finally {
      setOtpBusy(false);
    }
  };

  const handleModalVerifyOtp = async () => {
    const code = modalOtp.join('');
    if (code.length < 6) {
      toast.error(isGu ? '૬ અંકનો OTP દાખલ કરો' : 'Enter 6-digit OTP');
      return;
    }
    try {
      setOtpBusy(true);
      const res = await verifyOtp(modalMobile, code);
      if (res.data?.isNewUser) {
        setShowLoginModal(false);
        navigate(`/login?mobile=${modalMobile}`);
        return;
      }
      if (res.data?.token && res.data?.user) {
        login(res.data.token, res.data.user);
        setShowLoginModal(false);
        toast.success(isGu ? 'સફળતાપૂર્વક લૉગિન થયું! 🎉' : 'Logged in successfully! 🎉');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'ખોટો OTP' : 'Invalid OTP'));
    } finally {
      setOtpBusy(false);
    }
  };

  const handleShareWhatsApp = () => {
    const url = window.location.href;
    const text = encodeURIComponent(
      isGu
        ? `કિસાન બજાર પર જુઓ: ${cropTitle} (${formatNumber(crop.remainingQuantity ?? crop.quantity, true)} ${unitLabel}) ભાવ ${formatPrice(ratePerMan, true)}/મણ: ${url}`
        : `View on KisanBazaar: ${cropTitle} (${crop.remainingQuantity ?? crop.quantity} ${unitLabel}) at ${formatPrice(ratePerMan, false)}/20kg: ${url}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="crop-detail-wrapper">
      {/* 1. Subheader */}
      <div className="cd-subheader">
        <div className="cd-subheader__inner">
          <div className="cd-breadcrumbs">
            <Link to="/" className="cd-bread-link">
              🏠 {isGu ? 'મુખ્ય પેજ' : 'Home'}
            </Link>
            <span className="cd-sep">›</span>
            <Link to="/listings" className="cd-bread-link">
              {isGu ? 'પાક બજાર' : 'Crop Marketplace'}
            </Link>
            <span className="cd-sep">›</span>
            <span className="cd-current">
              {cropTitle} {crop.lotId ? `(${formatDigits(crop.lotId, isGu)})` : ''}
            </span>
          </div>

          <div className="cd-trust-tags">
            {crop.farmer?.verified712 && (
              <span className="cd-trust-tag green">
                🛡️ {isGu ? '૭/૧૨ ચકાસાયેલ ખેડૂત' : '7/12 Land Record Verified'}
              </span>
            )}
            <span className="cd-trust-tag orange">
              ⚡ {isGu ? 'તાત્કાલિક લોડિંગ ઉપલબ્ધ' : 'Immediate Loading Ready'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Main 2-Column Content */}
      <div className="cd-container">
        {/* LEFT COLUMN */}
        <div className="cd-left-col">
          <div className="cd-title-box">
            <div className="cd-title-row">
              <h1 className="cd-main-title">{cropTitle}</h1>
              <span className="cd-grade-badge">{translateGrade(crop.grade, lang)}</span>
            </div>
            <div className="cd-lot-id">
              {crop.lotId
                ? `${isGu ? 'લોટ નં.' : 'Lot ID:'} ${formatDigits(crop.lotId, isGu)} • `
                : ''}
              📍 {locationLine}
            </div>
          </div>

          {/* Photo Gallery Viewer */}
          <div className="cd-gallery">
            <div className="cd-gallery__main">
              <img
                src={photos[activePhotoIdx]?.src || fallbackImg}
                alt={cropTitle}
                className="cd-gallery__img"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = fallbackImg;
                }}
              />
              <div className="cd-gallery__label">{photos[activePhotoIdx]?.label}</div>
              <span className="cd-gallery__counter">
                {formatDigits(`${activePhotoIdx + 1}/${photos.length}`, isGu)}{' '}
                {isGu ? 'ફોટા' : 'Photos'}
              </span>
            </div>

            {photos.length > 1 && (
              <div className="cd-gallery__thumbs">
                {photos.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`cd-thumb-btn ${activePhotoIdx === idx ? 'active' : ''}`}
                    onClick={() => setActivePhotoIdx(idx)}
                  >
                    <img
                      src={p.src}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = fallbackImg;
                      }}
                    />
                    <span className="thumb-idx">{formatDigits(idx + 1, isGu)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Crop Specifications (Real MongoDB Fields) */}
          <div className="cd-card-section">
            <div className="cd-section-header">
              <div className="cd-section-title">
                🌾 {isGu ? 'પાકની ગુણવત્તા અને સ્ટોક વિગતો' : 'Crop Quality & Lot Details'}
              </div>
            </div>

            <div className="cd-specs-grid">
              <div className="cd-spec-tile">
                <span className="spec-tile-label">{isGu ? 'ગ્રેડ / Grade' : 'Grade'}</span>
                <span className="spec-tile-val text-green">{translateGrade(crop.grade, lang)}</span>
                <span className="spec-tile-sub">
                  {crop.isOrganic
                    ? isGu
                      ? 'ઓર્ગેનિક પદ્ધતિ'
                      : 'Organic Method'
                    : isGu
                    ? 'પ્રમાણિત ગુણવત્તા'
                    : 'Verified Quality'}
                </span>
              </div>

              <div className="cd-spec-tile">
                <span className="spec-tile-label">{isGu ? 'ઉપલબ્ધ જથ્થો' : 'Available Stock'}</span>
                <span className="spec-tile-val">
                  {formatNumber(crop.remainingQuantity ?? crop.quantity ?? 0, isGu)} {unitLabel}
                </span>
                <span className="spec-tile-sub">
                  {formatEquivalentWeights(crop.remainingQuantity ?? crop.quantity ?? 0, crop.quantityUnit || 'quintal', isGu)}
                </span>
              </div>

              <div className="cd-spec-tile">
                <span className="spec-tile-label">{isGu ? 'ભેજ / Moisture' : 'Moisture'}</span>
                <span className="spec-tile-val">{formatDigits(crop.moisture || '8%', isGu)}</span>
                <span className="spec-tile-sub">{isGu ? 'સૂકવણી કરેલ માલ' : 'Field Tested'}</span>
              </div>

              <div className="cd-spec-tile">
                <span className="spec-tile-label">{isGu ? 'પેકિંગ પ્રકાર' : 'Packaging'}</span>
                <span className="spec-tile-val">{getPackagingLabel(crop.packagingType, lang)}</span>
                <span className="spec-tile-sub">{isGu ? 'લોડિંગ માટે તૈયાર' : 'Ready for Dispatch'}</span>
              </div>
            </div>

            {(crop.descriptionGu || crop.description) && (
              <div className="cd-lab-verification-note" style={{ marginTop: 12 }}>
                <span className="check-icon">📝</span>
                <span>{isGu ? crop.descriptionGu || crop.description : crop.description}</span>
              </div>
            )}
          </div>

          {/* Farmer Info & Location */}
          <div className="cd-card-section">
            <div className="cd-section-header">
              <div className="cd-section-title">
                👨‍🌾 {isGu ? 'ખેડૂત માહિતી અને લોકેશન' : 'Farmer & Pickup Location'}
              </div>
              <span className="cd-verified-pill">
                ✓ {crop.farmer?.verified712 ? (isGu ? '૭/૧૨ વેરિફાઇડ' : '7/12 Verified') : isGu ? 'રજિસ્ટર્ડ' : 'Verified'}
              </span>
            </div>

            <div className="cd-farmer-box">
              <div className="cd-farmer-avatar">{farmerName.charAt(0).toUpperCase()}</div>
              <div className="cd-farmer-details">
                <h3 className="farmer-name">{farmerName}</h3>
                <div className="farmer-location-meta">
                  <div>📍 {locationLine}</div>
                  {crop.farmLandmark && (
                    <div>🏁 {isGu ? `નજીકની નિશાની: ${crop.farmLandmark}` : `Landmark: ${crop.farmLandmark}`}</div>
                  )}
                  <div>
                    🤝{' '}
                    {isGu
                      ? `સફળ સોદા: ${formatNumber(crop.farmer?.dealsCount || 0, true)}`
                      : `Completed Deals: ${crop.farmer?.dealsCount || 0}`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Calculator & Offer Form */}
        <div className="cd-right-col">
          {/* Card 1: Calculator */}
          <div className="cd-card-panel">
            <div className="panel-header-row">
              <div className="panel-title">
                🧮 {isGu ? 'ટ્રાન્સપોર્ટ અને કુલ ખર્ચ કેલ્ક્યુલેટર' : 'Transport & Landed Cost Calculator'}
              </div>
              <span className="panel-tag">{isGu ? 'લાઈવ ગણતરી' : 'Live Calculator'}</span>
            </div>

            <div className="panel-rate-box">
              <div>
                <span className="rate-lbl">{isGu ? 'ખેડૂતનો માંગેલ ભાવ:' : 'Farmer Listed Price:'}</span>
                <div className="rate-main">
                  {formatPrice(ratePerMan, isGu)}{' '}
                  <span className="rate-unit">{isGu ? '/ મણ (૨૦ કિગ્રા)' : '/ 20kg'}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="rate-lbl">{isGu ? 'ક્વિન્ટલ ભાવ:' : 'Per Quintal:'}</span>
                <div className="rate-qtl">
                  {formatPrice(ratePerQtl, isGu)} {isGu ? '/ ક્વિન્ટલ' : '/ Qtl'}
                </div>
              </div>
            </div>

            <div className="cd-volume-block">
              <div className="volume-label-row">
                <label>{isGu ? 'ખરીદ જથ્થો & એકમ:' : 'Purchase Quantity & Unit:'}</label>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={formatDigits(volumeQty, isGu)}
                    onChange={(e) => setVolumeQty(cleanNumericInput(e.target.value, true))}
                    style={{ width: 80, padding: '4px 8px', borderRadius: 6, border: '1px solid #cbd5e1', fontWeight: 700 }}
                  />
                  <select
                    value={volumeUnit}
                    onChange={(e) => setVolumeUnit(e.target.value)}
                    style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #cbd5e1', fontWeight: 600 }}
                  >
                    {WEIGHT_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>
                        {isGu ? u.labelGu : u.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="slider-ticks" style={{ marginTop: 6 }}>
                <span className="active">
                  {formatNumber(volumeQtl.toFixed(1), isGu)} {isGu ? 'ક્વિન્ટલ' : 'Qtl'} •{' '}
                  {formatNumber(volumeMan.toFixed(1), isGu)} {isGu ? 'મણ સમકક્ષ' : '20kg Maunds'}
                </span>
              </div>
            </div>

            <div className="cd-calc-breakdown">
              <div className="breakdown-row">
                <span>{isGu ? 'માલની મૂળ કિંમત:' : 'Base Crop Cost:'}</span>
                <strong>{formatPrice(baseCost, isGu)}</strong>
              </div>
              <div className="breakdown-row">
                <span>{isGu ? 'અંદાજિત ટ્રક ભાડું:' : 'Estimated Freight:'}</span>
                <strong>{formatPrice(truckFreight, isGu)}</strong>
              </div>
              <div className="breakdown-row">
                <span>{isGu ? 'તોલમાપ અને લેબર:' : 'Weighbridge & Loading:'}</span>
                <strong>{formatPrice(mandiWeighing, isGu)}</strong>
              </div>
              <div className="breakdown-row">
                <span>{isGu ? `એસ્ક્રો ફી (${formatDigits('0.15', true)}%):` : 'Escrow Fee (0.15%):'}</span>
                <strong>{formatPrice(escrowFee, isGu)}</strong>
              </div>

              <div className="breakdown-total">
                <div>
                  <span className="total-lbl">{isGu ? 'કુલ અંદાજિત રકમ:' : 'TOTAL EST. VALUE:'}</span>
                  <div className="total-num">{formatPrice(totalLandedCost, isGu)}</div>
                </div>
                <div className="text-right">
                  <span className="total-lbl">{isGu ? 'પડતર દર:' : 'Effective Rate:'}</span>
                  <div className="landed-rate">
                    {formatPrice(costPerMan, isGu)} {isGu ? '/ મણ' : '/ 20kg'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Formal Offer Form */}
          <div className="cd-card-panel">
            <div className="panel-title">
              💼 {isGu ? 'ભાવ પ્રસ્તાવ મોકલો' : 'Send Formal Price Offer'}
            </div>
            <p className="panel-subtitle">
              {isGu ? 'ખેડૂત સીધો તમારા ઓફરનો રિસ્પોન્સ આપશે' : 'Farmer will respond directly to your quote'}
            </p>

            <form onSubmit={handleSendOffer} className="cd-offer-form">
              <div className="form-group cd-offer-group">
                <label className="cd-field-label">
                  💰 {isGu ? 'તમારો ઓફર ભાવ (₹ / મણ):' : 'Your Offer Price (₹ / 20kg):'}
                </label>

                <div className="offer-input-box modern-offer-box">
                  <span className="offer-curr-tag">₹</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={formatDigits(offerPrice, isGu)}
                    onChange={(e) => setOfferPrice(cleanNumericInput(e.target.value, true))}
                    className="offer-input modern-offer-input"
                    style={{ border: 'none', outline: 'none', background: 'transparent', boxShadow: 'none' }}
                  />
                  <span className="offer-unit-tag">{isGu ? 'મણ (૨૦ કિગ્રા)' : '20 kg'}</span>
                </div>

                <div className="offer-quick-presets">
                  <button
                    type="button"
                    className="offer-preset-btn"
                    onClick={() => setOfferPrice((p) => Math.max(100, (Number(p) || 0) - 20))}
                  >
                    - {formatPrice(20, isGu)}
                  </button>
                  <button
                    type="button"
                    className="offer-preset-btn"
                    onClick={() => setOfferPrice((p) => Math.max(100, (Number(p) || 0) - 10))}
                  >
                    - {formatPrice(10, isGu)}
                  </button>
                  <button
                    type="button"
                    className="offer-preset-btn reset-ask"
                    onClick={() => setOfferPrice(ratePerMan)}
                  >
                    {isGu ? 'મૂળ ભાવ:' : 'Ask:'} {formatPrice(ratePerMan, isGu)}
                  </button>
                  <button
                    type="button"
                    className="offer-preset-btn"
                    onClick={() => setOfferPrice((p) => (Number(p) || 0) + 10)}
                  >
                    + {formatPrice(10, isGu)}
                  </button>
                  <button
                    type="button"
                    className="offer-preset-btn"
                    onClick={() => setOfferPrice((p) => (Number(p) || 0) + 20)}
                  >
                    + {formatPrice(20, isGu)}
                  </button>
                </div>
              </div>

              <div className="form-group cd-date-group">
                <label className="cd-field-label">
                  📅 {isGu ? 'અપેક્ષિત ડિલિવરી તારીખ:' : 'Expected Delivery Date:'}
                </label>
                <div className="cd-date-wrapper">
                  <input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="cd-date-input"
                    style={{ backgroundColor: '#ffffff', color: '#0F2018', colorScheme: 'light' }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>{isGu ? 'ડિલિવરી શરત:' : 'Delivery Terms:'}</label>
                <div className="delivery-radio-group">
                  <label className={`radio-pill ${deliveryTerm === 'farm-gate' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryTerm === 'farm-gate'}
                      onChange={() => setDeliveryTerm('farm-gate')}
                    />
                    <div>
                      <strong>{isGu ? 'ફાર્મ ગેટ' : 'Farm Gate'}</strong>
                      <span>{isGu ? 'ખેતરથી સીધો ઉપાડ' : 'Pickup from farm'}</span>
                    </div>
                  </label>
                  <label className={`radio-pill ${deliveryTerm === 'mill-gate' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryTerm === 'mill-gate'}
                      onChange={() => setDeliveryTerm('mill-gate')}
                    />
                    <div>
                      <strong>{isGu ? 'મિલ ગેટ' : 'Mill Gate'}</strong>
                      <span>{isGu ? 'મિલ પર પહોંચ' : 'Delivered to mill'}</span>
                    </div>
                  </label>
                </div>
              </div>

              <button type="submit" className="cd-submit-offer-btn" disabled={submittingOffer}>
                <span>
                  {submittingOffer
                    ? isGu
                      ? 'ઓફર મોકલાય છે...'
                      : 'Sending Offer...'
                    : isGu
                    ? 'ભાવ ઓફર મોકલો'
                    : 'Make Offer / Submit Quote'}
                </span>
                <span>→</span>
              </button>

              <div className="cd-secondary-btns">
                <button type="button" className="cd-sec-btn" onClick={handleOpenContact}>
                  💬 {isGu ? 'ખેડૂત સાથે સંપર્ક કરો' : 'Contact Farmer'}
                </button>
                <button type="button" className="cd-sec-btn" onClick={handleSaveWatchlist}>
                  🔖 {isGu ? 'વોચલિસ્ટમાં સેવ' : 'Save Watchlist'}
                </button>
              </div>

              <div className="cd-whatsapp-share-row">
                <span>{isGu ? 'આ પાક શેર કરો:' : 'Share listing:'}</span>
                <button type="button" className="whatsapp-share-btn" onClick={handleShareWhatsApp}>
                  {isGu ? 'WhatsApp શેર' : 'WhatsApp Share'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Real OTP Login Modal for Guests */}
      {showLoginModal && (
        <div className="login-modal-overlay" onClick={() => setShowLoginModal(false)}>
          <div className="login-modal-card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="login-modal-close" onClick={() => setShowLoginModal(false)}>
              ✕
            </button>
            <div className="login-modal-icon">📞</div>
            <h2 className="login-modal-title">
              {isGu ? 'ઓફર મોકલવા / સંપર્ક કરવા લૉગિન કરો' : 'Login to Send Offer & Contact Farmer'}
            </h2>
            <p className="login-modal-desc">
              {isGu
                ? `${farmerName} સાથે સીધો સોદો કરવા તમારો ૧૦ અંકનો મોબાઇલ નંબર દાખલ કરો.`
                : `Enter your 10-digit mobile number to connect directly with ${farmerName}.`}
            </p>
            <div className="login-modal-crop-pill">
              {cropTitle} • <strong>{formatPrice(ratePerMan, isGu)}{isGu ? '/મણ' : '/20kg'}</strong>
            </div>

            <div className="login-modal-form">
              <label className="modal-input-label">{isGu ? 'મોબાઇલ નંબર' : 'Mobile Number'}</label>
              <div className="modal-phone-input-row">
                <span className="country-code">+91</span>
                <input
                  type="tel"
                  maxLength={10}
                  className="modal-phone-input"
                  placeholder={isGu ? '૧૦ અંકનો નંબર' : '10-digit mobile number'}
                  value={modalMobile}
                  onChange={(e) => setModalMobile(e.target.value.replace(/\D/g, ''))}
                />
              </div>

              {!modalOtpSent ? (
                <button
                  type="button"
                  className="modal-otp-btn"
                  disabled={otpBusy}
                  onClick={handleModalSendOtp}
                >
                  🔒 {otpBusy ? '...' : isGu ? 'OTP મેળવો' : 'Get 6-Digit OTP'}
                </button>
              ) : (
                <div className="modal-otp-section">
                  <div className="otp-boxes-row">
                    {modalOtp.map((digit, idx) => (
                      <input
                        key={idx}
                        type="text"
                        maxLength={1}
                        className="modal-otp-box"
                        value={digit}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '');
                          const next = [...modalOtp];
                          next[idx] = val;
                          setModalOtp(next);
                          if (val && idx < 5) e.target.nextElementSibling?.focus();
                        }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    className="modal-otp-btn"
                    disabled={otpBusy}
                    onClick={handleModalVerifyOtp}
                  >
                    ✓ {otpBusy ? '...' : isGu ? 'પ્રવેશ કરો' : 'Verify & Continue'}
                  </button>
                </div>
              )}

              <div className="modal-guest-row">
                <button
                  type="button"
                  className="modal-guest-link"
                  onClick={() => setShowLoginModal(false)}
                >
                  {isGu ? 'બંધ કરો' : 'Continue browsing as guest'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CropDetailPage;
