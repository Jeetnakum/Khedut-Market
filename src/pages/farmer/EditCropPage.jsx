import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { formatDigits, formatPrice } from '../../utils/numberUtils';
import { getCropById, updateCrop, deleteCrop, uploadMultipleFiles, getPrices } from '../../services/api';
import {
  WEIGHT_UNITS,
  PACKAGING_GROUPS,
  getWeightUnitLabel,
  formatEquivalentWeights,
  formatPackageCountHint,
  resolveMediaUrl,
  getCropCategoryFallbackImg,
  translateCropName,
  translateStatus,
} from '../../utils/cropConstants';
import { getApmcYardLabel } from '../../data/gujaratLocations';
import toast from 'react-hot-toast';
import './EditCropPage.css';

const EditCropPage = () => {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const { id } = useParams();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  const [lotId, setLotId] = useState('');
  const [category, setCategory] = useState('Cotton');
  const [cropName, setCropName] = useState('');
  const [cropNameGu, setCropNameGu] = useState('');
  const [pricePer20kg, setPricePer20kg] = useState(1720);
  const [remainingQty, setRemainingQty] = useState(100);
  const [quantityUnit, setQuantityUnit] = useState('quintal');
  const [packagingType, setPackagingType] = useState('50kg_bag');
  const [minOrderQty, setMinOrderQty] = useState(10);
  const [qualityGrade, setQualityGrade] = useState('Grade A');
  const [stapleLength, setStapleLength] = useState('');
  const [moisture, setMoisture] = useState('7.5%');
  const [stockReadiness, setStockReadiness] = useState('');
  const [loadingTerms, setLoadingTerms] = useState('');
  const [moistureClean, setMoistureClean] = useState(true);
  const [truckAccess, setTruckAccess] = useState(true);
  const [listingStatus, setListingStatus] = useState('Active');
  const [photos, setPhotos] = useState([]);
  const [apmcRates, setApmcRates] = useState([]);
  const [updatedAt, setUpdatedAt] = useState('');

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    const loadCrop = async () => {
      try {
        setLoading(true);
        const res = await getCropById(id);
        const c = res.data?.crop;
        if (!active || !c) return;
        setLotId(c.lotId || '');
        setCategory(c.category || 'Cotton');
        setCropName(c.title || '');
        setCropNameGu(c.titleGu || c.title || '');
        setPricePer20kg(c.pricePer20kg || Math.round((c.pricePerQuintal || 0) / 5) || 1500);
        setRemainingQty(c.remainingQuantity ?? c.quantity ?? 100);
        setQuantityUnit(c.quantityUnit || 'quintal');
        setPackagingType(c.packagingType || '50kg_bag');
        setMinOrderQty(c.minOrderQuantity ?? 10);
        setQualityGrade(c.grade || 'Grade A');
        setStapleLength(c.stapleLength || '');
        setMoisture(c.moisture || '7.5%');
        setStockReadiness(c.stockReadiness || c.stockLocation || '');
        setLoadingTerms(c.deliveryTerms || '');
        setTruckAccess(c.truckAccess ?? true);
        setListingStatus(c.status || 'Active');
        setUpdatedAt(c.updatedAt || c.createdAt || '');
        const existingPhotos = (c.photos || []).map((url, idx) => ({ id: `${idx}_${url}`, img: url }));
        setPhotos(existingPhotos);

        try {
          const pRes = await getPrices({ commodity: c.category });
          if (active) setApmcRates(pRes.data?.prices || []);
        } catch {
          /* ignore */
        }
      } catch (err) {
        toast.error(err.response?.data?.message || (lang === 'gu' ? 'પાકની વિગતો મળી નથી' : 'Crop listing not found'));
        navigate('/farmer/my-crops');
      } finally {
        if (active) setLoading(false);
      }
    };
    if (id) loadCrop();
    return () => { active = false; };
  }, [id, lang, navigate]);

  const pricePerQuintal = Number(pricePer20kg || 0) * 5;
  const apmcBenchmark = apmcRates[0]
    ? Math.round(apmcRates[0].modalPrice / 5)
    : pricePer20kg;

  const handlePriceQuickAdj = (delta) => {
    setPricePer20kg((prev) => Math.max(100, Number(prev || 0) + delta));
  };

  const handlePhotoUpload = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    if (photos.length + files.length > 5) {
      toast.error(lang === 'gu' ? 'મહત્તમ ૫ ફોટા રાખી શકાય' : 'Maximum 5 photos allowed');
      return;
    }
    try {
      setUploadingPhotos(true);
      const res = await uploadMultipleFiles(files, 'crops');
      const added = (res.data?.files || []).map((f, i) => ({
        id: `${Date.now()}_${i}`,
        img: f.url,
      }));
      setPhotos((prev) => [...prev, ...added]);
      toast.success(lang === 'gu' ? 'નવો ફોટો અપલોડ થયો! 📸' : 'Photo uploaded! 📸');
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'ફોટો અપલોડ નિષ્ફળ' : 'Upload failed'));
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleDeletePhoto = (photoId) => {
    if (photos.length <= 1) {
      toast.error(lang === 'gu' ? 'ઓછામાં ઓછો ૧ ફોટો હોવો જરૂરી છે' : 'At least 1 photo is required');
      return;
    }
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
    toast.success(lang === 'gu' ? 'ફોટો દૂર કર્યો' : 'Photo removed');
  };

  const handleSaveChanges = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await updateCrop(id, {
        title: cropName.trim(),
        titleGu: cropNameGu.trim() || cropName.trim(),
        pricePer20kg: Number(pricePer20kg),
        pricePerQuintal: Number(pricePer20kg) * 5,
        quantity: Number(remainingQty),
        remainingQuantity: Number(remainingQty),
        quantityUnit,
        packagingType,
        minOrderQuantity: Number(minOrderQty),
        grade: qualityGrade,
        stapleLength,
        moisture: moistureClean ? (moisture || '7.5%') : moisture,
        stockReadiness,
        stockLocation: stockReadiness,
        deliveryTerms: loadingTerms,
        truckAccess,
        status: listingStatus,
        photos: photos.map((p) => p.img),
      });
      toast.success(lang === 'gu' ? 'પાકની વિગતો MongoDB માં અપડેટ થઈ ગઈ! 🎉' : 'Listing updated in MongoDB! 🎉');
      navigate('/farmer/my-crops');
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'સેવ કરવામાં ભૂલ થઈ' : 'Update failed'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteListing = async () => {
    if (!window.confirm(lang === 'gu' ? 'શું તમે ખરેખર આ લિસ્ટિંગ ડિલીટ કરવા માંગો છો?' : 'Are you sure you want to delete this listing?')) {
      return;
    }
    try {
      await deleteCrop(id);
      toast.success(lang === 'gu' ? 'લિસ્ટિંગ ડિલીટ કરવામાં આવી છે' : 'Listing deleted');
      navigate('/farmer/my-crops');
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'ડિલીટ નિષ્ફળ' : 'Delete failed'));
    }
  };

  if (loading) {
    return (
      <div className="edit-crop-page">
        <div className="ec-container" style={{ textAlign: 'center', padding: '4rem' }}>
          {lang === 'gu' ? 'પાકની વિગતો લોડ થઈ રહી છે...' : 'Loading crop details from MongoDB...'}
        </div>
      </div>
    );
  }

  return (
    <div className="edit-crop-page">
      <div className="ec-container">

        {/* Back Link */}
        <div className="ec-back-row">
          <Link to="/farmer/my-crops" className="ec-back-link">
            ← {lang === 'gu' ? `મારા પાક સ્ટોક પર પાછા જાઓ (${cropNameGu || cropName} ${lotId})` : 'Back to My Crops'}
          </Link>
        </div>

        {/* Header Title Bar */}
        <div className="ec-header-bar">
          <div className="ec-hb-left">
            <h1 className="ec-hb-title">
              {lang === 'gu' ? `${cropNameGu || cropName} વિગત સુધારો` : `Edit ${cropName}`}
            </h1>
            <span className="ec-verified-lot-pill">
              🛡️ {lotId || '#GJ-CROP'}
            </span>
          </div>

          <div className="ec-hb-right">
            <span className="ec-last-update-time">
              ⏱️ {lang === 'gu' ? 'છેલ્લે અપડેટ:' : 'Last Updated:'}{' '}
              {updatedAt
                ? formatDigits(new Date(updatedAt).toLocaleString(lang === 'gu' ? 'gu-IN' : 'en-IN'), lang === 'gu')
                : (lang === 'gu' ? 'આજનું' : 'Today')}
            </span>
          </div>
        </div>

        {/* Live Notification Banner */}
        <div className="ec-live-broadcast-banner">
          <div className="lbb-left">
            <span className="lbb-icon">📡</span>
            <div>
              <div className="lbb-title-row">
                <strong>{lang === 'gu' ? 'લાઈવ લિસ્ટિંગ અપડેટ સિસ્ટમ' : 'Live Listing Update System'}</strong>
                <span className="lbb-tag">{translateStatus(listingStatus, lang)}</span>
              </div>
              <p className="lbb-desc">
                {lang === 'gu'
                  ? 'ભાવ કે જથ્થામાં ફેરફાર કરતા જ બજારમાં બધા વેપારીઓને નવો દર દેખાશે.'
                  : 'Price or quantity adjustments sync directly to the live marketplace.'}
              </p>
            </div>
          </div>
        </div>

        {/* 2-Column Layout */}
        <div className="ec-grid">

          {/* LEFT COLUMN: Main ID, Price, Quantity & Quality Specs */}
          <div className="ec-col-left">

            {/* Card 1: Main ID & Price */}
            <div className="ec-card">
              <div className="ec-card-header">
                <span className="ec-ch-title">📋 {lang === 'gu' ? 'પાકની મુખ્ય ઓળખ અને ભાવ' : 'Crop Identification & Rate'}</span>
                <span className="ec-ch-unit">{lang === 'gu' ? '૧ મણ = ૨૦ કિગ્રા' : '1 Mound = 20kg'}</span>
              </div>

              <div className="ec-card-body">
                {/* Crop Name */}
                <div className="ec-form-group">
                  <div className="ec-label-row">
                    <label>{lang === 'gu' ? 'પાકનું નામ *' : 'Crop Name & Variety *'}</label>
                    <span className="ec-label-badge">{translateCropName(category, lang)}</span>
                  </div>
                  <div className="ec-input-verified-wrap">
                    <input
                      type="text"
                      value={lang === 'gu' ? cropNameGu : cropName}
                      onChange={(e) => (lang === 'gu' ? setCropNameGu(e.target.value) : setCropName(e.target.value))}
                      className="ec-input"
                    />
                    <span className="verified-check">✓</span>
                  </div>
                </div>

                {/* Price per 20kg */}
                <div className="ec-form-group mt-18">
                  <div className="ec-label-row">
                    <label>{lang === 'gu' ? 'ભાવ ફેરફાર (પ્રતિ ૨૦ કિગ્રા / મણ)' : 'Update Rate per 20kg (Mound)'}</label>
                    <span className="ec-qtl-equiv-badge">
                      {lang === 'gu'
                        ? `ક્વિન્ટલ સમકક્ષ ${formatPrice(pricePerQuintal, true)} / ક્વિન્ટલ`
                        : `Equivalent: ${formatPrice(pricePerQuintal, false)} / Qtl`}
                    </span>
                  </div>

                  <div className="ec-price-stepper-wrap">
                    <div className="price-input-box">
                      <span className="rupee-char">₹</span>
                      <input
                        type="number"
                        value={pricePer20kg}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '') {
                            setPricePer20kg('');
                            return;
                          }
                          const cleaned = raw.replace(/^0+(?=\d)/, '');
                          if (cleaned !== raw) e.target.value = cleaned;
                          setPricePer20kg(Number(cleaned));
                        }}
                        placeholder="1800"
                        min="1"
                        className="price-num-input"
                      />
                      <span className="per-20kg-text">{lang === 'gu' ? '/ ૨૦ કિગ્રા' : '/ 20kg'}</span>
                    </div>

                    {/* Quick Adjustment Chips */}
                    <div className="ec-quick-adj-chips">
                      <span className="adj-label">{lang === 'gu' ? 'ઝડપી ફેરફાર:' : 'Quick adjust:'}</span>
                      <button type="button" className="adj-chip red" onClick={() => handlePriceQuickAdj(-20)}>-{formatPrice(20, lang === 'gu')}</button>
                      <button type="button" className="adj-chip red" onClick={() => handlePriceQuickAdj(-10)}>-{formatPrice(10, lang === 'gu')}</button>
                      <button type="button" className="adj-chip green" onClick={() => handlePriceQuickAdj(10)}>+{formatPrice(10, lang === 'gu')}</button>
                      <button type="button" className="adj-chip green" onClick={() => handlePriceQuickAdj(20)}>+{formatPrice(20, lang === 'gu')}</button>
                    </div>
                  </div>

                  {/* APMC Callout Box */}
                  <div className="ec-apmc-eval-box">
                    <span className="eval-icon">📈</span>
                    <span className="eval-text">
                      <strong>{lang === 'gu' ? 'APMC લાઈવ સરખામણી:' : 'APMC Benchmark:'}</strong>{' '}
                      {apmcRates[0]
                        ? `${getApmcYardLabel(apmcRates[0].apmc, '', lang)} ${lang === 'gu' ? 'મોડલ ભાવ:' : 'Modal Rate:'} ${formatPrice(apmcBenchmark, lang === 'gu')}/${lang === 'gu' ? 'મણ' : '20kg'}`
                        : (lang === 'gu' ? `તમારો વર્તમાન ભાવ: ${formatPrice(pricePer20kg, true)}/મણ` : `Your current rate: ${formatPrice(pricePer20kg, false)}/20kg`)}
                    </span>
                  </div>
                </div>

                {/* Remaining Quantity & Min Order */}
                <div className="ec-grid-2 mt-18">
                  <div className="ec-form-group">
                    <label>{lang === 'gu' ? 'ઉપલબ્ધ જથ્થો *' : 'Remaining Quantity *'}</label>
                    <div className="ec-qty-unit-wrap">
                      <input
                        type="number"
                        value={remainingQty}
                        onChange={(e) => setRemainingQty(e.target.value === '' ? '' : Number(e.target.value))}
                        className="ec-input"
                        min="0.1"
                        step="any"
                      />
                      <select
                        value={quantityUnit}
                        onChange={(e) => setQuantityUnit(e.target.value)}
                        className="ec-unit-select"
                        aria-label={lang === 'gu' ? 'વજન એકમ પસંદ કરો' : 'Select weight unit'}
                      >
                        {WEIGHT_UNITS.map((u) => (
                          <option key={u.value} value={u.value}>
                            {lang === 'gu' ? u.labelGu : u.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>
                    <span className="ec-field-hint" style={{ color: '#0f766e', fontWeight: 600 }}>
                      ⚖️ {formatEquivalentWeights(remainingQty, quantityUnit, lang === 'gu')}
                    </span>
                  </div>

                  <div className="ec-form-group">
                    <label>{lang === 'gu' ? 'ન્યૂનતમ ઓર્ડર જથ્થો *' : 'Minimum Order Quantity *'}</label>
                    <div className="ec-qty-unit-wrap">
                      <input
                        type="number"
                        value={minOrderQty}
                        onChange={(e) => setMinOrderQty(e.target.value === '' ? '' : Number(e.target.value))}
                        className="ec-input"
                        min="0.1"
                        step="any"
                      />
                      <span className="qty-unit-tag">{getWeightUnitLabel(quantityUnit, lang)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Quality Parameters & Logistics */}
            <div className="ec-card">
              <div className="ec-card-header">
                <span className="ec-ch-title">⚙️ {lang === 'gu' ? 'ગુણવત્તા પરિમાણો અને શરતો' : 'Quality Specs & Logistics'}</span>
              </div>

              <div className="ec-card-body">
                <div className="ec-grid-2">
                  <div className="ec-form-group">
                    <label>{lang === 'gu' ? 'ગુણવત્તા ગ્રેડ' : 'Quality Grade'}</label>
                    <select value={qualityGrade} onChange={(e) => setQualityGrade(e.target.value)} className="ec-select">
                      <option value="Grade A">{lang === 'gu' ? 'ગ્રેડ A (ઉત્તમ)' : 'Grade A (Premium)'}</option>
                      <option value="Grade A+">{lang === 'gu' ? 'ગ્રેડ A+ (સુપર પ્રીમિયમ)' : 'Grade A+ (Super Premium)'}</option>
                      <option value="Grade B">{lang === 'gu' ? 'ગ્રેડ B (મધ્યમ)' : 'Grade B (Standard)'}</option>
                    </select>
                  </div>

                  <div className="ec-form-group">
                    <label>{lang === 'gu' ? 'સ્ટેપલ / ખાસ ગુણવત્તા' : 'Staple / Spec'}</label>
                    <input type="text" value={stapleLength} onChange={(e) => setStapleLength(e.target.value)} className="ec-input" placeholder={lang === 'gu' ? 'દા.ત. ૨૯mm+' : 'e.g. 29mm+'} />
                  </div>
                </div>

                <div className="ec-form-group mt-14">
                  <label>{lang === 'gu' ? 'પેકિંગ પ્રકાર' : 'Packaging Type'}</label>
                  <select value={packagingType} onChange={(e) => setPackagingType(e.target.value)} className="ec-select">
                    {PACKAGING_GROUPS.map((grp) => (
                      <optgroup key={grp.key} label={`${grp.icon} ${lang === 'gu' ? grp.gu : grp.en} (${formatDigits(grp.options.length, lang === 'gu')})`}>
                        {grp.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {lang === 'gu' ? opt.labelGu : opt.labelEn}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <span className="ec-field-hint" style={{ color: '#0f766e', fontWeight: 600 }}>
                    {formatPackageCountHint(remainingQty, quantityUnit, packagingType, lang === 'gu')}
                  </span>
                </div>

                <div className="ec-form-group mt-14">
                  <label>{lang === 'gu' ? 'પાકની સ્થિતિ અને સ્થળ' : 'Stock Location & Readiness'}</label>
                  <input type="text" value={stockReadiness} onChange={(e) => setStockReadiness(e.target.value)} className="ec-input" />
                </div>

                <div className="ec-form-group mt-14">
                  <label>{lang === 'gu' ? 'લોડિંગ / ટ્રાન્સપોર્ટ શરતો' : 'Loading & Delivery Terms'}</label>
                  <input type="text" value={loadingTerms} onChange={(e) => setLoadingTerms(e.target.value)} className="ec-input" />
                </div>

                <div className="ec-checkbox-pills-row mt-14">
                  <label className={`ec-pill-checkbox ${moistureClean ? 'checked' : ''}`}>
                    <input type="checkbox" checked={moistureClean} onChange={(e) => setMoistureClean(e.target.checked)} />
                    <span>✓ {lang === 'gu' ? 'સૂકો અને સાફ માલ (ભેજ < ૮%)' : 'Dry & Clean Stock (Moisture < 8%)'}</span>
                  </label>

                  <label className={`ec-pill-checkbox ${truckAccess ? 'checked' : ''}`}>
                    <input type="checkbox" checked={truckAccess} onChange={(e) => setTruckAccess(e.target.checked)} />
                    <span>✓ {lang === 'gu' ? 'ટ્રેક્ટર/ટ્રક સીધો ગોડાઉન સુધી પહોંચ' : 'Direct Truck Access to Warehouse'}</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Real Photo Management & Listing Status */}
          <div className="ec-col-right">

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => { handlePhotoUpload(e.target.files); e.target.value = ''; }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={(e) => { handlePhotoUpload(e.target.files); e.target.value = ''; }}
            />

            {/* Photo Management Card */}
            <div className="ec-card">
              <div className="ec-card-header">
                <span className="ec-ch-title">📷 {lang === 'gu' ? 'ફોટો મેનેજમેન્ટ' : 'Photo Management'}</span>
                <span className="ec-photo-count">{formatDigits(photos.length, lang === 'gu')}/{formatDigits(5, lang === 'gu')} {lang === 'gu' ? 'અપલોડ' : 'Uploaded'}</span>
              </div>

              <div className="ec-card-body">
                <div className="ec-photo-matrix">
                  {photos.map((item, idx) => (
                    <div key={item.id} className="ec-pm-tile">
                      <img src={resolveMediaUrl(item.img, getCropCategoryFallbackImg(category))} alt={`Crop ${idx + 1}`} />
                      {idx === 0 && <span className="main-photo-tag">{lang === 'gu' ? 'મુખ્ય' : 'Main'}</span>}
                      <button type="button" className="pm-del-btn" onClick={() => handleDeletePhoto(item.id)} title="Delete photo">
                        🗑️
                      </button>
                    </div>
                  ))}

                  {photos.length < 5 && (
                    <div className="ec-pm-add-tile" onClick={() => !uploadingPhotos && fileInputRef.current?.click()}>
                      <span className="pm-add-cam">{uploadingPhotos ? '⏳' : '📷'}</span>
                      <span className="pm-add-txt">
                        {uploadingPhotos ? (lang === 'gu' ? 'અપલોડ...' : 'Uploading...') : (lang === 'gu' ? '+ નવો ફોટો ઉમેરો' : '+ Add Photo')}
                      </span>
                    </div>
                  )}
                </div>

                <div className="ec-photo-meta-bar">
                  <span>{lang === 'gu' ? 'મહત્તમ સાઇઝ: ૧૦ MB' : 'Max size: 10MB'}</span>
                  <button type="button" className="btn-open-cam" disabled={uploadingPhotos} onClick={() => cameraInputRef.current?.click()}>
                    📷 {lang === 'gu' ? 'મોબાઇલ કેમેરા ખોલો' : 'Open Camera'}
                  </button>
                </div>
              </div>
            </div>

            {/* Listing Status Control Card */}
            <div className="ec-card">
              <div className="ec-card-header">
                <span className="ec-ch-title">⚙️ {lang === 'gu' ? 'લિસ્ટિંગ સ્ટેટસ કંટ્રોલ' : 'Listing Status Control'}</span>
                <span className="status-indicator-dot green">{translateStatus(listingStatus, lang)}</span>
              </div>

              <div className="ec-card-body">
                <div className="ec-status-options-list">
                  {[
                    { val: 'Active', cls: 'green', titleGu: 'સક્રિય', titleEn: 'Active', tagGu: 'લાઈવ બજારમાં', tagEn: 'Live' },
                    { val: 'Paused', cls: 'orange', titleGu: 'અસ્થાયી બંધ', titleEn: 'Pause Listing', tagGu: 'હોલ્ડ પર', tagEn: 'On Hold' },
                    { val: 'Sold', cls: 'gray', titleGu: 'વેચાઈ ગયેલ માર્ક કરો', titleEn: 'Mark as Sold', tagGu: 'પૂર્ણ', tagEn: 'Sold Out' },
                  ].map((opt) => (
                    <label key={opt.val} className={`ec-status-radio-card ${listingStatus === opt.val ? `selected ${opt.cls}` : ''}`}>
                      <div className="radio-card-top">
                        <div className="rc-left">
                          <input
                            type="radio"
                            name="listingStatus"
                            value={opt.val}
                            checked={listingStatus === opt.val}
                            onChange={() => setListingStatus(opt.val)}
                          />
                          <strong className="rc-title">{lang === 'gu' ? opt.titleGu : opt.titleEn}</strong>
                        </div>
                        <span className={`rc-tag ${opt.cls}`}>{lang === 'gu' ? opt.tagGu : opt.tagEn}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Bottom Sticky Action Bar */}
        <div className="ec-sticky-footer-bar">
          <button type="button" className="ec-btn-delete-listing" onClick={handleDeleteListing}>
            🗑️ {lang === 'gu' ? 'લિસ્ટિંગ ડિલીટ કરો' : 'Delete Listing'}
          </button>

          <div className="ec-footer-right-buttons">
            <button type="button" className="ec-btn-cancel" onClick={() => navigate('/farmer/my-crops')}>
              {lang === 'gu' ? 'રદ કરો' : 'Cancel'}
            </button>
            <button type="button" className="ec-btn-save-changes" disabled={saving} onClick={handleSaveChanges}>
              💾 {saving ? (lang === 'gu' ? 'સેવ થાય છે...' : 'Saving...') : (lang === 'gu' ? 'ફેરફારો સેવ કરો' : 'Save Changes & Update')}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default EditCropPage;
