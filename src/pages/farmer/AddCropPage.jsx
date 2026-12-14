import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { formatDigits, formatPrice } from '../../utils/numberUtils';
import { useGujaratLocation } from '../../hooks/useGujaratLocation';
import { getDistrictLabel, getApmcYardLabel } from '../../data/gujaratLocations';
import {
  createCrop,
  getPrices,
  uploadMultipleFiles,
  locateFarmBySurvey,
  saveFarmParcel,
  reverseGeocodeFarm,
} from '../../services/api';
import FarmSurveyMap from '../../components/FarmSurveyMap';
import {
  CROP_OPTIONS,
  CROP_GROUPS,
  TOTAL_CROPS_COUNT,
  WEIGHT_UNITS,
  PACKAGING_GROUPS,
  getWeightUnitLabel,
  getPackagingLabel,
  getDefaultPackagingForCrop,
  formatEquivalentWeights,
  formatPackageCountHint,
  resolveMediaUrl,
  translateGrade,
} from '../../utils/cropConstants';
import toast from 'react-hot-toast';
import './AddCropPage.css';

const AddCropPage = () => {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Wizard Step: 1, 2, 3, 4
  const [currentStep, setCurrentStep] = useState(1);

  // Form State
  const [selectedCropId, setSelectedCropId] = useState('cotton');
  const [cropSearch, setCropSearch] = useState('');
  const [quantity, setQuantity] = useState(100);
  const [quantityUnit, setQuantityUnit] = useState('quintal');
  const [packagingType, setPackagingType] = useState('cotton_bhar_40kg');
  const [qualityGrade, setQualityGrade] = useState('Grade A');
  const [isOrganic, setIsOrganic] = useState(true);
  const [expectedPrice, setExpectedPrice] = useState(1720);
  const [moisture, setMoisture] = useState('7.5%');
  const [description, setDescription] = useState('');

  // Live APMC prices fetched from MongoDB
  const [apmcRates, setApmcRates] = useState([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [photos, setPhotos] = useState([]);
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  // Step 4 Location (All 33 Gujarat Districts -> Talukas -> Villages)
  const {
    district,
    setDistrict,
    taluka,
    setTaluka,
    village,
    setVillage,
    syncLocation,
    handleVillageSelect,
    villages,
    villageOptions,
    loadingVillages,
    isManualVillage,
    setIsManualVillage,
    districtOptions,
    talukaOptions,
  } = useGujaratLocation({
    initialDistrict: (user?.district || 'Rajkot').split('(')[0].trim(),
    initialTaluka: (user?.taluka || 'Jetpur').split('(')[0].trim(),
    initialVillage: user?.village || '',
  });
  const [surveyNo, setSurveyNo] = useState('');
  const [parcelNote, setParcelNote] = useState('');
  const [farmLandmark, setFarmLandmark] = useState('');
  const [coordinates, setCoordinates] = useState(null);
  const [farmLocInfo, setFarmLocInfo] = useState(null);
  const [locatingFarm, setLocatingFarm] = useState(false);
  const [savingParcel, setSavingParcel] = useState(false);
  const [gpsLocked, setGpsLocked] = useState(false);
  const [declarationChecked, setDeclarationChecked] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);
  const skipNextAutoLocateRef = useRef(false);

  const selectedCrop = CROP_OPTIONS.find(c => c.id === selectedCropId) || CROP_OPTIONS[0];

  // Grouped + searchable crop list (selected crop always stays visible)
  const visibleCropGroups = CROP_GROUPS.map((g) => {
    const q = cropSearch.trim().toLowerCase();
    const crops = q
      ? g.crops.filter(
          (c) =>
            c.id === selectedCropId ||
            c.nameEn.toLowerCase().includes(q) ||
            c.nameGu.includes(cropSearch.trim()) ||
            c.category.toLowerCase().includes(q) ||
            (c.aliases || '').toLowerCase().includes(q)
        )
      : g.crops;
    return { ...g, crops };
  }).filter((g) => g.crops.length > 0);

  // Fetch real APMC benchmark rates whenever commodity changes
  useEffect(() => {
    let active = true;
    getPrices({ commodity: selectedCrop.category })
      .then((res) => {
        if (active && Array.isArray(res.data?.prices)) {
          setApmcRates(res.data.prices);
        }
      })
      .catch(() => {
        if (active) setApmcRates([]);
      });
    return () => { active = false; };
  }, [selectedCrop.category]);

  const handleCropSelection = (cropId) => {
    setSelectedCropId(cropId);
    const found = CROP_OPTIONS.find((c) => c.id === cropId);
    if (found) {
      setExpectedPrice(found.defaultPrice20kg);
      setPackagingType(getDefaultPackagingForCrop(found));
    }
  };

  const handleCropSearchChange = (val) => {
    setCropSearch(val);
    const q = val.trim().toLowerCase();
    if (!q) return;
    const matches = CROP_OPTIONS.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(q) ||
        c.nameGu.includes(val.trim()) ||
        c.category.toLowerCase().includes(q) ||
        (c.aliases || '').toLowerCase().includes(q)
    );
    if (matches.length > 0 && !matches.some((m) => m.id === selectedCropId)) {
      handleCropSelection(matches[0].id);
    }
  };

  // Real modal rate per 20kg from MongoDB (or category baseline if none for district)
  const liveModal20kg = apmcRates[0]?.modalPrice
    ? Math.round(apmcRates[0].modalPrice / 5)
    : selectedCrop.fallbackApmc20kg;

  const handlePhotoUpload = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    if (photos.length + files.length > 5) {
      toast.error(lang === 'gu' ? 'મહત્તમ ૫ ફોટા અપલોડ કરી શકાય' : 'Maximum 5 photos allowed');
      return;
    }
    try {
      setUploadingPhotos(true);
      const res = await uploadMultipleFiles(files, 'crops');
      const uploaded = (res.data?.files || []).map((f, i) => ({
        id: `${Date.now()}_${i}`,
        labelGu: f.filename || 'ખેતર ફોટો',
        labelEn: f.filename || 'Crop Photo',
        sizeGu: `${formatDigits((f.size / (1024 * 1024)).toFixed(1), true)} MB`,
        sizeEn: `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
        tagGu: photos.length + i === 0 ? 'મુખ્ય ઢગલો' : `ફોટો ${formatDigits(photos.length + i + 1, true)}`,
        tagEn: photos.length + i === 0 ? 'Main Photo' : `Photo ${photos.length + i + 1}`,
        img: f.url,
      }));
      setPhotos((prev) => [...prev, ...uploaded]);
      toast.success(
        lang === 'gu'
          ? `${formatDigits(uploaded.length, true)} ફોટા અપલોડ થયા! 📸`
          : `${uploaded.length} photo(s) uploaded! 📸`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'ફોટો અપલોડ નિષ્ફળ' : 'Photo upload failed'));
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleRemovePhoto = (photoId) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const submitCrop = async (statusType) => {
    if (!quantity || Number(quantity) <= 0) {
      toast.error(lang === 'gu' ? 'કૃપા કરીને સાચો જથ્થો દાખલ કરો' : 'Please enter valid quantity');
      setCurrentStep(1);
      return;
    }
    if (!expectedPrice || Number(expectedPrice) <= 0) {
      toast.error(lang === 'gu' ? 'કૃપા કરીને અપેક્ષિત ભાવ દાખલ કરો' : 'Please enter expected price');
      setCurrentStep(2);
      return;
    }
    if (statusType === 'Active' && !declarationChecked) {
      toast.error(lang === 'gu' ? 'કૃપા કરીને પુષ્ટિ ચેકબોક્સ સ્વીકારો' : 'Please accept the declaration');
      return;
    }

    try {
      setIsPublishing(true);
      const photoUrls = photos.length > 0 ? photos.map((p) => p.img) : [selectedCrop.img];
      const cleanSurvey = surveyNo.trim();
      const formattedSurvey = cleanSurvey
        ? /^(સર્વે|બ્લોક|survey|block)/i.test(cleanSurvey)
          ? cleanSurvey
          : `સર્વે નં. ${cleanSurvey}`
        : '';
      const payload = {
        title: selectedCrop.nameEn,
        titleGu: selectedCrop.nameGu,
        variety: selectedCrop.varietyEn || selectedCrop.variety,
        category: selectedCrop.category,
        cropGroup: selectedCrop.group,
        description:
          description.trim() ||
          `${qualityGrade} ${selectedCrop.nameEn}, moisture ${moisture}, ready for APMC/farm-gate trade.`,
        descriptionGu:
          description.trim() ||
          `${qualityGrade} ${selectedCrop.nameGu}, ભેજ ${moisture}, ખેતરેથી સીધું વેચાણ માટે તૈયાર.`,
        grade: qualityGrade,
        isOrganic,
        quantity: Number(quantity),
        remainingQuantity: Number(quantity),
        quantityUnit,
        packagingType,
        pricePer20kg: Number(expectedPrice),
        pricePerQuintal: Number(expectedPrice) * 5,
        apmcSuggestedPrice: liveModal20kg * 5,
        moisture,
        photos: photoUrls,
        surveyNo: cleanSurvey,
        farmLandmark: farmLandmark.trim(),
        stockLocation: [formattedSurvey, farmLandmark.trim(), village || taluka, district].filter(Boolean).join(', '),
        district,
        taluka,
        village: village || taluka,
        ...(coordinates ? { coordinates } : {}),
        status: statusType,
      };

      await createCrop(payload);
      toast.success(
        statusType === 'Draft'
          ? (lang === 'gu' ? 'ડ્રાફ્ટ MongoDB માં સેવ થઈ ગયો! 💾' : 'Crop saved as Draft in MongoDB! 💾')
          : (lang === 'gu' ? 'પાક સફળતાપૂર્વક પબ્લિશ થયો! વેપારીઓને હવે દેખાશે. 🎉' : 'Crop published live! Visible to APMC buyers now. 🎉')
      );
      navigate('/farmer/my-crops');
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'પાક સેવ કરવામાં ભૂલ થઈ' : 'Failed to save crop'));
    } finally {
      setIsPublishing(false);
    }
  };

  const handlePublish = (e) => {
    e.preventDefault();
    submitCrop('Active');
  };

  const handleSaveDraft = () => {
    submitCrop('Draft');
  };

  // Auto-locate farm whenever District/Taluka/Village or Survey Number changes (so Map is always ready even without 7/12)
  useEffect(() => {
    if (skipNextAutoLocateRef.current) {
      skipNextAutoLocateRef.current = false;
      return undefined;
    }
    const cleanSurvey = surveyNo.trim();
    if (!cleanSurvey && !district && !taluka && !village) return undefined;

    let active = true;
    const timer = setTimeout(() => {
      setLocatingFarm(true);
      locateFarmBySurvey({
        district,
        taluka,
        village,
        surveyNo: cleanSurvey,
        landmark: farmLandmark.trim(),
      })
        .then((res) => {
          if (!active || !res.data?.success) return;
          setCoordinates({ lat: res.data.lat, lng: res.data.lng });
          setFarmLocInfo(res.data);
          if (res.data.exactParcel) {
            setGpsLocked(true);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLocatingFarm(false);
        });
    }, 550);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [surveyNo, district, taluka, village, farmLandmark]);

  const handleLocateBySurvey = async () => {
    const cleanSurvey = surveyNo.trim();
    if (!cleanSurvey && !village) {
      toast.error(
        lang === 'gu'
          ? 'કૃપા કરીને પહેલા ગામ પસંદ કરો અથવા ૭/૧૨ સર્વે નંબર દાખલ કરો'
          : 'Please select village or enter 7/12 Survey Number first'
      );
      return;
    }
    try {
      setLocatingFarm(true);
      const res = await locateFarmBySurvey({
        district,
        taluka,
        village,
        surveyNo: cleanSurvey,
        landmark: farmLandmark.trim(),
      });
      if (res.data?.success) {
        setCoordinates({ lat: res.data.lat, lng: res.data.lng });
        setFarmLocInfo(res.data);
        setGpsLocked(Boolean(res.data.exactParcel));
        toast.success(
          res.data.exactParcel
            ? lang === 'gu'
              ? `✓ સેવ થયેલ ખેતર પ્લોટ મળી ગયો: ${res.data.mojeGu}`
              : `✓ Verified Farm Plot Found: ${res.data.mojeEn}`
            : lang === 'gu'
            ? `🛰️ ${res.data.mojeGu} નકશા પર લોકેટ થયું!`
            : `🛰️ Located ${res.data.mojeEn} on satellite map!`
        );
      }
    } catch {
      toast.error(lang === 'gu' ? 'ખેતરનું સ્થાન શોધવામાં ભૂલ થઈ' : 'Unable to locate farm');
    } finally {
      setLocatingFarm(false);
    }
  };

  const handlePinMove = async ({ lat, lng }) => {
    skipNextAutoLocateRef.current = true;
    setCoordinates({ lat, lng });
    setGpsLocked(true);
    try {
      const rev = await reverseGeocodeFarm({
        lat,
        lng,
        district,
        taluka,
        village,
        surveyNo: surveyNo.trim(),
      });
      if (rev.data?.success) {
        const d = rev.data;
        const nextDist = d.district || district;
        const nextTal = d.taluka || taluka;
        const nextVil = d.village || village;

        if (nextDist !== district || nextTal !== taluka || nextVil !== village) {
          skipNextAutoLocateRef.current = true;
          syncLocation(nextDist, nextTal, nextVil);
        }

        const resolvedSurvey = surveyNo.trim() || d.nearbyParcel?.surveyNoRaw || '';
        if (!surveyNo.trim() && d.nearbyParcel?.surveyNoRaw) {
          skipNextAutoLocateRef.current = true;
          setSurveyNo(d.nearbyParcel.surveyNoRaw);
          setParcelNote('matched_registered');
        } else if (!resolvedSurvey) {
          setParcelNote('no_cadastral_api');
        } else {
          setParcelNote('');
        }

        // Auto-save confirmed pin in MongoDB FarmParcel if a survey number is set
        if (resolvedSurvey && nextDist && (nextVil || nextTal)) {
          saveFarmParcel({
            district: nextDist,
            taluka: nextTal,
            village: nextVil || nextTal,
            surveyNo: resolvedSurvey,
            landmark: farmLandmark.trim(),
            lat,
            lng,
            source: 'pin_confirmed',
          }).catch(() => {});
        }

        setFarmLocInfo((prev) => ({
          ...(prev || {}),
          ...d,
          lat,
          lng,
          zoom: 17,
          exactParcel: true,
          source: 'pin_confirmed',
          mojeGu:
            d.mojeGu ||
            [
              resolvedSurvey ? `સર્વે નં. ${resolvedSurvey}` : '',
              d.villageGu ? `મોજે ${d.villageGu} સીમ` : '',
              d.talukaGu ? `તા. ${d.talukaGu}` : '',
              d.districtGu ? `જિ. ${d.districtGu}` : '',
            ]
              .filter(Boolean)
              .join(', '),
          mojeEn:
            d.mojeEn ||
            [
              resolvedSurvey ? `Survey No. ${resolvedSurvey}` : '',
              nextVil ? `Moje ${nextVil} Sim` : '',
              nextTal ? `Ta. ${nextTal}` : '',
              `Dist. ${nextDist}`,
            ]
              .filter(Boolean)
              .join(', '),
        }));

        toast.success(
          lang === 'gu'
            ? `✓ નકશા પિન મુજબ ૭/૧૨ લોકેશન સુધરીને વેરિફાઇડ થઈ ગયું (${d.villageGu || nextVil || nextTal}, ${d.districtGu || nextDist})!`
            : `✓ 7/12 & Farm Location verified by map pin (${nextVil || nextTal}, ${nextDist})!`
        );
      }
    } catch {
      setFarmLocInfo((prev) => ({
        ...(prev || {}),
        lat,
        lng,
        exactParcel: true,
        source: 'pin_confirmed',
      }));
    }
  };

  const handleConfirmFarmParcel = async () => {
    if (!coordinates?.lat || !coordinates?.lng) return;
    if (!surveyNo.trim()) {
      toast.error(
        lang === 'gu'
          ? 'પિન સેવ કરવા માટે કૃપા કરીને સર્વે નંબર લખો'
          : 'Please enter Survey Number to save this farm plot'
      );
      return;
    }
    try {
      setSavingParcel(true);
      const res = await saveFarmParcel({
        district,
        taluka,
        village: village || taluka,
        surveyNo: surveyNo.trim(),
        landmark: farmLandmark.trim(),
        lat: coordinates.lat,
        lng: coordinates.lng,
        source: 'pin_confirmed',
      });
      if (res.data?.success) {
        setGpsLocked(true);
        setFarmLocInfo((prev) => ({
          ...(prev || {}),
          exactParcel: true,
          source: 'saved_parcel',
          googleMapsUrl: res.data.googleMapsUrl,
        }));
        toast.success(
          lang === 'gu'
            ? `✓ સર્વે નં. ${surveyNo.trim()} નું સચોટ ખેતર લોકેશન MongoDB માં સેવ થઈ ગયું!`
            : `✓ Exact farm location for Survey No. ${surveyNo.trim()} saved!`
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'લોકેશન સેવ કરવામાં ભૂલ' : 'Failed to save plot'));
    } finally {
      setSavingParcel(false);
    }
  };

  const handleGpsToggle = () => {
    if (!navigator.geolocation) {
      handleLocateBySurvey();
      return;
    }
    setLocatingFarm(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        skipNextAutoLocateRef.current = true;
        setCoordinates({ lat, lng });
        setGpsLocked(true);
        try {
          const rev = await reverseGeocodeFarm({
            lat,
            lng,
            district,
            taluka,
            village,
            surveyNo: surveyNo.trim(),
          });
          const d = rev.data || {};
          const nextDist = d.district || district;
          const nextTal = d.taluka || taluka;
          const nextVil = d.village || village;
          if (nextDist !== district || nextTal !== taluka || nextVil !== village) {
            skipNextAutoLocateRef.current = true;
            syncLocation(nextDist, nextTal, nextVil);
          }
          setFarmLocInfo((prev) => ({
            ...(prev || {}),
            ...d,
            lat,
            lng,
            zoom: 18,
            exactParcel: true,
            source: 'gps_verified',
            googleMapsUrl: `https://www.google.com/maps?q=${lat},${lng}`,
          }));
          if (surveyNo.trim()) {
            await saveFarmParcel({
              district: nextDist,
              taluka: nextTal,
              village: nextVil || nextTal,
              surveyNo: surveyNo.trim(),
              landmark: farmLandmark.trim(),
              lat,
              lng,
              source: 'gps_verified',
            }).catch(() => {});
          }
        } catch {
          // ignore reverse lookup failure
        } finally {
          setLocatingFarm(false);
        }
        toast.success(
          lang === 'gu'
            ? `📡 લાઈવ GPS ખેતર સ્થાન લૉક થયું (${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E)`
            : `📡 Live Farm GPS Locked (${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E)`
        );
      },
      () => {
        setLocatingFarm(false);
        handleLocateBySurvey();
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  return (
    <div className="add-crop-page">
      {/* Top Breadcrumb & Status Bar */}
      <div className="ac-top-bar">
        <div className="ac-top-bar__inner">
          <div className="ac-breadcrumbs">
            <Link to="/farmer/dashboard">🏠 {lang === 'gu' ? 'મુખ્ય ડેશબોર્ડ' : 'Dashboard'}</Link>
            <span className="crumb-sep">›</span>
            <Link to="/farmer/my-crops">{lang === 'gu' ? 'મારા પાક સ્ટોક' : 'My Crops'}</Link>
            <span className="crumb-sep">›</span>
            <span className="crumb-current">{lang === 'gu' ? 'નવો પાક લિસ્ટિંગ' : 'Add Crop Listing'}</span>
          </div>

          <div className="ac-top-badges">
            <span className="ac-badge-verified">
              🛡️ {lang === 'gu' ? '૭/૧૨ & ૮-અ વેરિફાઇડ ખેડૂત' : '7/12 & 8-A Verified Farmer'}
            </span>
            <button type="button" className="ac-btn-draft" onClick={handleSaveDraft}>
              💾 {lang === 'gu' ? 'ડ્રાફ્ટ સાચવો' : 'Save Draft'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="ac-main-container">
        
        {/* Header Hero Banner */}
        <div className="ac-header-hero">
          <div className="ac-header-left">
            <div className="ac-auto-id-pill">
              {lang === 'gu' ? `લિસ્ટિંગ આઈડી: #APMC-GJ-${formatDigits('2025', true)}-${formatDigits('084', true)} (ઓટો જનરેટ)` : 'Listing ID: #APMC-GJ-2025-084 (Auto Generated)'}
            </div>
            <h1 className="ac-hero-title">
              {lang === 'gu' ? 'નવો પાક વેચાણ માટે મૂકો' : 'List New Crop for Sale'}
            </h1>
            <p className="ac-hero-subtitle">
              {lang === 'gu'
                ? 'આ વિગતો ગુજરાતના ૨૨૦+ માર્કેટ યાર્ડના વેપારીઓ અને નોંધાયેલ ખરીદદારોને તાત્કાલિક દર્શાવવામાં આવશે.'
                : 'These details will be instantly broadcast to 220+ APMC buyers and verified millers across Gujarat.'}
            </p>
          </div>
          <div className="ac-header-right">
            <div className="ac-avg-time-box">
              <span className="avg-clock">⏱️</span>
              <div className="avg-text">
                <span className="avg-label">{lang === 'gu' ? 'સરેરાશ વેચાણ સમય' : 'Avg Sell Time'}</span>
                <span className="avg-value">{lang === 'gu' ? '૪ થી ૬ કલાક' : '4 to 6 Hours'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Step Wizard Navigation */}
        <div className="ac-wizard-nav">
          <div className={`ac-step-node ${currentStep > 1 ? 'completed' : currentStep === 1 ? 'active' : ''}`} onClick={() => setCurrentStep(1)}>
            <div className="step-num-circle">{currentStep > 1 ? '✓' : (lang === 'gu' ? '૧' : '1')}</div>
            <div className="step-label-group">
              <span className="step-tag">{lang === 'gu' ? 'પગલું ૧' : 'Step 1'} {currentStep > 1 && <span className="step-status-tag">{lang === 'gu' ? 'પૂર્ણ' : 'Done'}</span>}</span>
              <span className="step-name">{lang === 'gu' ? 'પાકની મૂળભૂત વિગતો' : 'Crop Basic Details'}</span>
            </div>
          </div>

          <div className="step-connector"></div>

          <div className={`ac-step-node ${currentStep > 2 ? 'completed' : currentStep === 2 ? 'active' : ''}`} onClick={() => setCurrentStep(2)}>
            <div className="step-num-circle">{currentStep > 2 ? '✓' : (lang === 'gu' ? '૨' : '2')}</div>
            <div className="step-label-group">
              <span className="step-tag">{lang === 'gu' ? 'પગલું ૨' : 'Step 2'} {currentStep > 2 && <span className="step-status-tag">{lang === 'gu' ? 'પૂર્ણ' : 'Done'}</span>}</span>
              <span className="step-name">{lang === 'gu' ? 'ક્વોલિટી & અપેક્ષિત ભાવ' : 'Quality & Price'}</span>
            </div>
          </div>

          <div className="step-connector"></div>

          <div className={`ac-step-node ${currentStep === 3 ? 'active current' : currentStep > 3 ? 'completed' : ''}`} onClick={() => setCurrentStep(3)}>
            <div className="step-num-circle">{currentStep > 3 ? '✓' : (lang === 'gu' ? '૩' : '3')}</div>
            <div className="step-label-group">
              <span className="step-tag">{lang === 'gu' ? 'પગલું ૩' : 'Step 3'} <span className="step-status-tag live">{lang === 'gu' ? 'ચાલુ' : 'Active'}</span></span>
              <span className="step-name">{lang === 'gu' ? 'પાકના ફોટા અપલોડ' : 'Photos & Proofs'}</span>
            </div>
          </div>

          <div className="step-connector"></div>

          <div className={`ac-step-node ${currentStep === 4 ? 'active' : ''}`} onClick={() => setCurrentStep(4)}>
            <div className="step-num-circle">{lang === 'gu' ? '૪' : '4'}</div>
            <div className="step-label-group">
              <span className="step-tag">{lang === 'gu' ? 'પગલું ૪' : 'Step 4'}</span>
              <span className="step-name">{lang === 'gu' ? 'સ્થાન & ઇન્સ્ટન્ટ પબ્લિશ' : 'Location & Publish'}</span>
            </div>
          </div>
        </div>

        {/* 2-Column Content Grid: Form + Sticky Buyer Preview */}
        <div className="ac-content-grid">
          
          {/* LEFT: 4 Steps Form Cards */}
          <div className="ac-form-steps-col">

            {/* STEP 1: Basic Details Card */}
            <div className="ac-card ac-step-card">
              <div className="ac-step-header">
                <div className="ac-sh-left">
                  <span className="ac-sh-num green">{lang === 'gu' ? '૧' : '1'}</span>
                  <div className="ac-sh-titles">
                    <h2 className="ac-sh-main">{lang === 'gu' ? 'પગલું ૧: પાકની મૂળભૂત વિગતો' : 'Step 1: Crop Basic Details'}</h2>
                    <span className="ac-sh-sub">{lang === 'gu' ? 'પાક પસંદ કરો અને અંદાજિત જથ્થો નોંધાવો' : 'Select crop & declare available stock'}</span>
                  </div>
                </div>
                <button type="button" className="ac-btn-edit-step" onClick={() => setCurrentStep(1)}>
                  ✏️ {lang === 'gu' ? 'સુધારો' : 'Edit'}
                </button>
              </div>

              {currentStep === 1 ? (
                <div className="ac-step-body open">
                  <div className="ac-grid-3">
                    <div className="ac-input-group">
                      <label>{lang === 'gu' ? 'પસંદ કરેલ પાક *' : 'Selected Crop *'}</label>
                      <input
                        type="text"
                        value={cropSearch}
                        onChange={(e) => handleCropSearchChange(e.target.value)}
                        placeholder={
                          lang === 'gu'
                            ? `🔍 ${formatDigits(TOTAL_CROPS_COUNT, true)} પાકોમાંથી શોધો (દા.ત. મગફળી)...`
                            : `🔍 Search ${TOTAL_CROPS_COUNT} crops (e.g. Groundnut)...`
                        }
                        className="ac-input"
                        style={{ marginBottom: '6px' }}
                      />
                      <select value={selectedCropId} onChange={(e) => handleCropSelection(e.target.value)} className="ac-select">
                        {visibleCropGroups.map((g) => (
                          <optgroup key={g.key} label={`${g.icon} ${lang === 'gu' ? g.gu : g.en} (${formatDigits(g.crops.length, lang === 'gu')})`}>
                            {g.crops.map((c) => (
                              <option key={c.id} value={c.id}>{lang === 'gu' ? c.nameGu : c.nameEn}</option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      <div className="ac-unit-quick-pills">
                        {[
                          { id: 'cotton', gu: 'કપાસ', en: 'Cotton' },
                          { id: 'groundnut', gu: 'મગફળી', en: 'Groundnut' },
                          { id: 'mandvo', gu: 'માંડવો', en: 'Mandvo' },
                          { id: 'cumin', gu: 'જીરૂ', en: 'Cumin' },
                          { id: 'wheat', gu: 'ઘઉં', en: 'Wheat' },
                          { id: 'sesame', gu: 'તલ', en: 'Sesame' },
                          { id: 'vegetables-onion', gu: 'ડુંગળી', en: 'Onion' },
                        ].map((qCrop) => (
                          <button
                            key={qCrop.id}
                            type="button"
                            className={`ac-unit-pill ${selectedCropId === qCrop.id ? 'active' : ''}`}
                            onClick={() => handleCropSelection(qCrop.id)}
                          >
                            {lang === 'gu' ? qCrop.gu : qCrop.en}
                          </button>
                        ))}
                      </div>
                      <span className="ac-input-hint">
                        {lang === 'gu' ? selectedCrop.variety : (selectedCrop.varietyEn || selectedCrop.variety)}
                      </span>
                    </div>

                    <div className="ac-input-group">
                      <label>{lang === 'gu' ? 'કુલ ઉપલબ્ધ જથ્થો *' : 'Total Quantity *'}</label>
                      <div className="ac-qty-input-wrap">
                        <input
                          type="number"
                          value={quantity}
                          onChange={(e) => {
                            const raw = e.target.value;
                            if (raw === '') {
                              setQuantity('');
                              return;
                            }
                            const cleaned = raw.replace(/^0+(?=\d)/, '');
                            if (cleaned !== raw) e.target.value = cleaned;
                            setQuantity(Number(cleaned));
                          }}
                          className="ac-input"
                          min="0.1"
                          step="any"
                          placeholder="100"
                        />
                        <select
                          value={quantityUnit}
                          onChange={(e) => setQuantityUnit(e.target.value)}
                          className="ac-unit-select"
                          aria-label={lang === 'gu' ? 'વજન એકમ પસંદ કરો' : 'Select weight unit'}
                        >
                          {WEIGHT_UNITS.map((u) => (
                            <option key={u.value} value={u.value}>
                              {lang === 'gu' ? u.labelGu : u.labelEn}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="ac-unit-quick-pills">
                        {WEIGHT_UNITS.slice(0, 6).map((u) => (
                          <button
                            key={u.value}
                            type="button"
                            className={`ac-unit-pill ${quantityUnit === u.value ? 'active' : ''}`}
                            onClick={() => setQuantityUnit(u.value)}
                          >
                            {lang === 'gu' ? u.shortGu : u.shortEn}
                          </button>
                        ))}
                      </div>
                      <span className="ac-input-hint ac-weight-equiv">
                        ⚖️ {formatEquivalentWeights(quantity, quantityUnit, lang === 'gu')}
                      </span>
                    </div>

                    <div className="ac-input-group">
                      <label>{lang === 'gu' ? 'પેકિંગ પ્રકાર' : 'Packaging Type'}</label>
                      <select value={packagingType} onChange={(e) => setPackagingType(e.target.value)} className="ac-select">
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
                      <div className="ac-unit-quick-pills">
                        {[
                          { v: '20kg_bag', gu: '૨૦ કિગ્રા બોરી', en: '20kg Bag' },
                          { v: '50kg_bag', gu: '૫૦ કિગ્રા ગુણી', en: '50kg Bag' },
                          { v: 'crate_20kg', gu: '૨૦ કિગ્રા કેરેટ', en: '20kg Crate' },
                          { v: 'box_10kg', gu: '૧૦ કિગ્રા બોક્સ', en: '10kg Box' },
                          { v: 'cotton_bhar_40kg', gu: '૪૦ કિગ્રા ભારી', en: '40kg Bhar' },
                          { v: 'loose_tractor', gu: 'લુઝ ટ્રોલી', en: 'Loose Trolley' },
                        ].map((p) => (
                          <button
                            key={p.v}
                            type="button"
                            className={`ac-unit-pill ${packagingType === p.v ? 'active' : ''}`}
                            onClick={() => setPackagingType(p.v)}
                          >
                            {lang === 'gu' ? p.gu : p.en}
                          </button>
                        ))}
                      </div>
                      <span className="ac-input-hint ac-weight-equiv">
                        {formatPackageCountHint(quantity, quantityUnit, packagingType, lang === 'gu')}
                      </span>
                    </div>
                  </div>
                  <div className="ac-step-action-row">
                    <button type="button" className="ac-btn-proceed" onClick={() => setCurrentStep(2)}>
                      {lang === 'gu' ? 'ક્વોલિટી & ભાવ પર આગળ વધો →' : 'Proceed to Quality & Price →'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="ac-step-summary-row">
                  <div className="sum-col">
                    <span className="sum-label">{lang === 'gu' ? 'પસંદ કરેલ પાક' : 'Crop Name'}</span>
                    <strong className="sum-val">{lang === 'gu' ? selectedCrop.nameGu : selectedCrop.nameEn}</strong>
                    <span className="sum-sub">{lang === 'gu' ? selectedCrop.variety : (selectedCrop.varietyEn || selectedCrop.variety)}</span>
                  </div>
                  <div className="sum-col">
                    <span className="sum-label">{lang === 'gu' ? 'કુલ ઉપલબ્ધ જથ્થો' : 'Total Quantity'}</span>
                    <strong className="sum-val">
                      {formatDigits(quantity || 0, lang === 'gu')} {getWeightUnitLabel(quantityUnit, lang, true)}
                    </strong>
                    <span className="sum-sub">{formatEquivalentWeights(quantity, quantityUnit, lang === 'gu')}</span>
                  </div>
                  <div className="sum-col">
                    <span className="sum-label">{lang === 'gu' ? 'પેકિંગ પ્રકાર' : 'Packaging Type'}</span>
                    <strong className="sum-val">{getPackagingLabel(packagingType, lang, true)}</strong>
                    <span className="sum-sub">{formatPackageCountHint(quantity, quantityUnit, packagingType, lang === 'gu')}</span>
                  </div>
                </div>
              )}
            </div>

            {/* STEP 2: Quality & Expected Price Card */}
            <div className="ac-card ac-step-card">
              <div className="ac-step-header">
                <div className="ac-sh-left">
                  <span className="ac-sh-num green">{lang === 'gu' ? '૨' : '2'}</span>
                  <div className="ac-sh-titles">
                    <h2 className="ac-sh-main">{lang === 'gu' ? 'પગલું ૨: ક્વોલિટી અને અપેક્ષિત ભાવ' : 'Step 2: Quality & Expected Price'}</h2>
                    <span className="ac-sh-sub">{lang === 'gu' ? 'ગુણવત્તા માપદંડ, ઓર્ગેનિક પ્રમાણપત્ર અને પ્રતિ મણ ભાવ' : 'Quality parameters, organic certification & price per 20kg'}</span>
                  </div>
                </div>
                <button type="button" className="ac-btn-edit-step" onClick={() => setCurrentStep(2)}>
                  ✏️ {lang === 'gu' ? 'સુધારો' : 'Edit'}
                </button>
              </div>

              {currentStep === 2 ? (
                <div className="ac-step-body open">
                  <div className="ac-quality-cards-grid">
                    <div
                      className={`ac-q-box ${qualityGrade === 'Grade A' ? 'selected' : ''}`}
                      onClick={() => setQualityGrade('Grade A')}
                    >
                      <div className="q-badge-header">
                        <span className="q-title">{lang === 'gu' ? 'ગ્રેડ A (ઉત્તમ)' : 'Grade A (Premium)'}</span>
                        {qualityGrade === 'Grade A' && <span className="q-check">✓</span>}
                      </div>
                      <p className="q-desc">{lang === 'gu' ? 'સ્વચ્છ, સૂકી, સફેદ રંગ, મિશ્ર માત્રા < ૨%' : 'Clean, dry, white fiber, impurity < 2%'}</p>
                    </div>

                    <div
                      className={`ac-q-box ${qualityGrade === 'Grade B' ? 'selected' : ''}`}
                      onClick={() => setQualityGrade('Grade B')}
                    >
                      <div className="q-badge-header">
                        <span className="q-title">{lang === 'gu' ? 'ગ્રેડ B (મધ્યમ)' : 'Grade B (Medium)'}</span>
                        {qualityGrade === 'Grade B' && <span className="q-check">✓</span>}
                      </div>
                      <p className="q-desc">{lang === 'gu' ? 'હળવો પીળો છાંટો, ભેજ ૮% થી ૧૦%' : 'Slight cream tint, moisture 8% to 10%'}</p>
                    </div>

                    <div
                      className={`ac-q-box organic-box ${isOrganic ? 'selected' : ''}`}
                      onClick={() => setIsOrganic(!isOrganic)}
                    >
                      <div className="q-badge-header">
                        <span className="q-title">🌱 {lang === 'gu' ? 'ઓર્ગેનિક પ્રમાણિત' : 'Certified Organic'}</span>
                        <input type="checkbox" checked={isOrganic} readOnly />
                      </div>
                      <p className="q-desc">{lang === 'gu' ? 'NPOP સર્ટિફાઇડ ઓર્ગેનિક ખેત પેદાશ' : 'NPOP Certified organic crop produce'}</p>
                      <span className="org-pill-active">● {lang === 'gu' ? 'સક્રિય પ્રમાણપત્ર' : 'Active Certified'}</span>
                    </div>
                  </div>

                  {/* Dynamic Price Benchmarking */}
                  <div className="ac-price-bench-card">
                    <div className="apmc-ref-row">
                      <div className="apmc-ref-info">
                        <span className="ref-dot">📈</span>
                        <span className="ref-text">
                          {lang === 'gu'
                            ? `${getApmcYardLabel(apmcRates[0]?.apmc, district, 'gu')} આજનો મોડલ ભાવ: `
                            : `${getApmcYardLabel(apmcRates[0]?.apmc, district, 'en')} Modal Rate: `}
                          <strong>{formatPrice(liveModal20kg, lang === 'gu')} / {lang === 'gu' ? '૨૦ કિગ્રા (મણ)' : '20kg (Mound)'}</strong>
                        </span>
                      </div>
                      <span className="apmc-benchmark-tag">{lang === 'gu' ? 'લાઈવ ડેટાબેઝ ભાવ' : 'Live APMC DB Rate'}</span>
                    </div>

                    <div className="ac-price-input-row">
                      <label>{lang === 'gu' ? 'તમારો અપેક્ષિત ભાવ (પ્રતિ ૨૦ કિગ્રા / મણ) *' : 'Your Expected Price per 20kg (Mound) *'}</label>
                      <div className="price-big-input-wrap">
                        <span className="rupee-sym">₹</span>
                        <input
                          type="number"
                          value={expectedPrice}
                          onChange={(e) => {
                            const raw = e.target.value;
                            if (raw === '') {
                              setExpectedPrice('');
                              return;
                            }
                            const cleaned = raw.replace(/^0+(?=\d)/, '');
                            if (cleaned !== raw) e.target.value = cleaned;
                            setExpectedPrice(Number(cleaned));
                          }}
                          placeholder="1800"
                          min="1"
                          className="price-big-input"
                        />
                        <span className="per-mound-txt">{lang === 'gu' ? '/ ૨૦ કિગ્રા (મણ)' : '/ 20kg (Mound)'}</span>
                      </div>
                      <div className="price-diff-hint">
                        {Number(expectedPrice || 0) > liveModal20kg ? (
                          <span className="diff-higher">
                            ▲ {lang === 'gu' ? `તમારો ભાવ બજાર ભાવથી +${formatPrice(Number(expectedPrice || 0) - liveModal20kg, true)} વધુ છે (ઉચ્ચ ગુણવત્તા આધારિત)` : `Your rate is +₹${Number(expectedPrice || 0) - liveModal20kg} higher than APMC modal`}
                          </span>
                        ) : (
                          <span className="diff-fair">
                            ✓ {lang === 'gu' ? `તમારો ભાવ બજાર ભાવ સમકક્ષ છે - ઝડપી વેચાણ શક્ય` : `Your rate matches current market - fast deal likely`}
                          </span>
                        )}
                      </div>

                    <div className="ac-moisture-notes-grid">
                      <div className="ac-input-group">
                        <label>{lang === 'gu' ? 'ભેજની માત્રા (%)' : 'Moisture Content'}</label>
                        <input type="text" value={moisture} onChange={(e) => setMoisture(e.target.value)} className="ac-input" placeholder={lang === 'gu' ? '૭.૫%' : '7.5%'} />
                      </div>
                      <div className="ac-input-group">
                        <label>{lang === 'gu' ? 'ખાસ નોંધ / ક્વોલિટી વિગત (વૈકલ્પિક)' : 'Quality Notes (Optional)'}</label>
                        <input
                          type="text"
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          className="ac-input"
                          placeholder={lang === 'gu' ? 'દા.ત. સૂકો અને મશીન ક્લીન માલ' : 'e.g. Clean, sortex dry stock'}
                        />
                      </div>
                    </div>
                    </div>
                  </div>

                  <div className="ac-step-action-row">
                    <button type="button" className="ac-btn-proceed" onClick={() => setCurrentStep(3)}>
                      {lang === 'gu' ? 'ફોટા અપલોડ કરવા આગળ વધો →' : 'Proceed to Photo Upload →'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="ac-step-summary-row">
                  <div className="sum-col">
                    <span className="sum-label">{lang === 'gu' ? 'ગુણવત્તા ગ્રેડ' : 'Quality Grade'}</span>
                    <strong className="sum-val">{translateGrade(qualityGrade, lang)}</strong>
                    <span className="sum-sub">{lang === 'gu' ? 'સ્વચ્છ, સૂકી, ભેજ માત્રા < ૮%' : 'Clean, dry, moisture < 8%'}</span>
                  </div>
                  <div className="sum-col">
                    <span className="sum-label">{lang === 'gu' ? 'ઓર્ગેનિક સ્થિતિ' : 'Organic Status'}</span>
                    <strong className="sum-val">{isOrganic ? (lang === 'gu' ? '🌱 ઓર્ગેનિક પ્રમાણિત (NPOP)' : '🌱 NPOP Certified Organic') : (lang === 'gu' ? 'પરંપરાગત' : 'Conventional')}</strong>
                    <span className="sum-sub">{lang === 'gu' ? 'પ્રમાણપત્ર વેરિફિકેશન સક્રિય' : 'Certificate Active'}</span>
                  </div>
                  <div className="sum-col">
                    <span className="sum-label">{lang === 'gu' ? 'અપેક્ષિત ભાવ' : 'Expected Rate'}</span>
                    <strong className="sum-val text-green-bold">{formatPrice(Number(expectedPrice || 0), lang === 'gu')} {lang === 'gu' ? '/ મણ' : '/ Mound'}</strong>
                    <span className="sum-sub">
                      {lang === 'gu'
                        ? `બજાર ભાવ કરતાં ${Number(expectedPrice || 0) - liveModal20kg >= 0 ? '+' : '-'}${formatPrice(Math.abs(Number(expectedPrice || 0) - liveModal20kg), true)}`
                        : `${Number(expectedPrice || 0) - liveModal20kg >= 0 ? '+' : '-'}₹${Math.abs(Number(expectedPrice || 0) - liveModal20kg)} vs APMC`}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* STEP 3: Crop Photos Upload Card */}
            <div className={`ac-card ac-step-card ${currentStep === 3 ? 'active-step-border' : ''}`}>
              <div className="ac-step-header">
                <div className="ac-sh-left">
                  <span className="ac-sh-num green">{lang === 'gu' ? '૩' : '3'}</span>
                  <div className="ac-sh-titles">
                    <h2 className="ac-sh-main">{lang === 'gu' ? 'પગલું ૩: પાકના ફોટા અપલોડ કરો' : 'Step 3: Crop Photos Upload'}</h2>
                    <span className="ac-sh-sub">{lang === 'gu' ? 'ખરીદદારો અને વ્યાપારીઓનો વિશ્વાસ જીતવા ૫ સ્પષ્ટ ફોટા અપલોડ કરો (મહત્તમ ૫ ફોટા)' : 'Upload up to 5 clear photos for instant buyer confidence'}</span>
                  </div>
                </div>
                <div className="ac-photos-count-badge">
                  {lang === 'gu' ? `${formatDigits(photos.length, true)}/૫ ફોટા અપલોડ થયેલ` : `${photos.length}/5 Photos Uploaded`}
                </div>
              </div>

              <div className="ac-step-body open">
                
                {/* Photo Guide Callout */}
                <div className="ac-photo-guidance-pill">
                  <span className="p-guide-icon">💡</span>
                  <span>{lang === 'gu' ? 'ફોટો માર્ગદર્શન: સૂર્યપ્રકાશમાં લીધેલા ફોટા પસંદ કરો, દાણાનો ક્લોઝ-અપ અને પેકિંગ ભેગા ચોખ્ખી દેખાવી જરૂરી છે.' : 'Photo Guide: Use clear daylight photos, include a close-up of grains/staple, and one photo of weighbridge/packaging.'}</span>
                </div>

                {/* Hidden File Inputs for Camera & Gallery */}
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    handlePhotoUpload(e.target.files);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    handlePhotoUpload(e.target.files);
                    e.target.value = '';
                  }}
                />

                {/* Photo Tiles Grid */}
                <div className="ac-photos-grid">
                  {photos.map((item) => (
                    <div key={item.id} className="ac-photo-tile">
                      <div className="tile-img-box">
                        <img src={resolveMediaUrl(item.img, selectedCrop.img)} alt={item.labelEn} />
                        <span
                          className="tile-check-badge"
                          onClick={() => handleRemovePhoto(item.id)}
                          title={lang === 'gu' ? 'ફોટો દૂર કરો' : 'Remove photo'}
                          style={{ cursor: 'pointer', background: '#dc2626' }}
                        >
                          ✕
                        </span>
                        <div className="tile-header-tag">{lang === 'gu' ? item.tagGu : item.tagEn}</div>
                      </div>
                      <div className="tile-footer">
                        <span className="tile-name">{lang === 'gu' ? item.labelGu : item.labelEn}</span>
                        <span className="tile-size">{lang === 'gu' ? item.sizeGu : item.sizeEn}</span>
                      </div>
                    </div>
                  ))}

                  {/* Upload Tile */}
                  {photos.length < 5 && (
                    <div className="ac-photo-tile add-new-tile">
                      <div className="tile-add-inner">
                        <div className="add-cam-icon">{uploadingPhotos ? '⏳' : '📷'}</div>
                        <span className="add-tile-title">
                          {uploadingPhotos
                            ? (lang === 'gu' ? 'અપલોડ થાય છે...' : 'Uploading...')
                            : (lang === 'gu' ? 'ફોટો અપલોડ કરો' : 'Upload Crop Photos')}
                        </span>
                        <span className="add-tile-sub">{lang === 'gu' ? 'કેમેરાથી ફોટો પાડો અથવા ગેલેરીમાંથી પસંદ કરો' : 'Take photo or select from gallery'}</span>
                        <div className="add-tile-btn-row">
                          <button type="button" className="btn-cam" disabled={uploadingPhotos} onClick={() => cameraInputRef.current?.click()}>
                            📷 {lang === 'gu' ? 'કેમેરા' : 'Camera'}
                          </button>
                          <button type="button" className="btn-gallery" disabled={uploadingPhotos} onClick={() => galleryInputRef.current?.click()}>
                            🖼️ {lang === 'gu' ? 'ગેલેરી' : 'Gallery'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Expert Tip Callout */}
                <div className="ac-expert-tip-box">
                  <span className="expert-star">⭐</span>
                  <div className="expert-text">
                    <strong>{lang === 'gu' ? 'હેપી એગ્રી એક્સપર્ટ ટિપ:' : 'Agri Expert Tip:'}</strong>{' '}
                    {lang === 'gu'
                      ? 'જે ખેડૂતો ૪ કે તેથી વધુ ગુણવત્તાવાળા ફોટા મૂકે છે તેમને વેપારીઓ તરફથી સરેરાશ ૧૫% થી ૨૦% ઝડપી અને બહેતર ભાવ મળે છે.'
                      : 'Farmers who upload 4 or more high-quality photos receive offers 15% to 20% faster at better prices.'}
                  </div>
                  <div className="expert-format-hint">
                    {lang === 'gu' ? 'મહત્તમ સાઇઝ: ૧૦ MB | JPG / PNG' : 'Max size: 10MB | JPG / PNG'}
                  </div>
                </div>

                {/* Step Action Buttons */}
                <div className="ac-step-action-buttons">
                  <button type="button" className="ac-btn-back" onClick={() => setCurrentStep(2)}>
                    ← {lang === 'gu' ? 'પાછળ જાઓ' : 'Back to Step 2'}
                  </button>
                  <button type="button" className="ac-btn-proceed-green" onClick={() => setCurrentStep(4)}>
                    {lang === 'gu' ? 'આગળ વધો →' : 'Proceed to Step 4 →'}
                  </button>
                </div>
              </div>
            </div>

            {/* STEP 4: Location & Instant Publish Card */}
            <div className={`ac-card ac-step-card ${currentStep === 4 ? 'active-step-border' : ''}`}>
              <div className="ac-step-header">
                <div className="ac-sh-left">
                  <span className="ac-sh-num green">{lang === 'gu' ? '૪' : '4'}</span>
                  <div className="ac-sh-titles">
                    <h2 className="ac-sh-main">{lang === 'gu' ? 'પગલું ૪: સ્થાન અને પબ્લિશ' : 'Step 4: Location & Publish'}</h2>
                    <span className="ac-sh-sub">{lang === 'gu' ? 'ખેતરનું સચોટ સરનામું, વ્યાપારી મુલાકાત મંજૂરી અને પબ્લિશ નિયમો' : 'Farm address, inspection readiness & instant live broadcast'}</span>
                  </div>
                </div>
                <button type="button" className="ac-btn-edit-step" onClick={() => setCurrentStep(4)}>
                  ✏️ {lang === 'gu' ? 'સુધારો' : 'Edit'}
                </button>
              </div>

              <div className="ac-step-body open">
                <div className="ac-grid-3">
                  <div className="ac-input-group">
                    <label>{lang === 'gu' ? 'જિલ્લો (૩૩ જિલ્લા)' : 'District (33)'}</label>
                    <select value={district} onChange={(e) => setDistrict(e.target.value)} className="ac-input">
                      {districtOptions.map((d) => (
                        <option key={d.district} value={d.district}>
                          {lang === 'gu' ? d.gu : d.district}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="ac-input-group">
                    <label>{lang === 'gu' ? 'તાલુકો' : 'Taluka'}</label>
                    <select value={taluka} onChange={(e) => setTaluka(e.target.value)} className="ac-input">
                      {talukaOptions.map((t) => (
                        <option key={t.val} value={t.val}>
                          {lang === 'gu' ? (t.shortGu || t.gu.split('(')[0].trim()) : t.en}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="ac-input-group">
                    <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>{lang === 'gu' ? 'ગામ' : 'Village'}</span>
                      {isManualVillage && villages.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setIsManualVillage(false)}
                          style={{ background: 'none', border: 'none', color: '#15803d', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                        >
                          {lang === 'gu' ? '↩ સૂચિ' : '↩ List'}
                        </button>
                      )}
                    </label>
                    {!isManualVillage && (villages.length > 0 || loadingVillages) ? (
                      <select
                        value={village}
                        onChange={(e) => handleVillageSelect(e.target.value)}
                        className="ac-input"
                        disabled={loadingVillages}
                      >
                        <option value="">
                          {loadingVillages
                            ? (lang === 'gu' ? 'લોડ થઈ રહ્યું છે...' : 'Loading villages...')
                            : (lang === 'gu' ? `-- ગામ પસંદ કરો (${formatDigits(villages.length, true)}) --` : `-- Select Village (${villages.length}) --`)}
                        </option>
                        {village && !villages.includes(village) && (
                          <option value={village}>{village}</option>
                        )}
                        {villageOptions.map((v) => (
                          <option key={v.en} value={v.en}>
                            {lang === 'gu' ? (v.gu || v.en) : v.en}
                          </option>
                        ))}
                        <option value="__OTHER__">
                          {lang === 'gu' ? '✍️ અન્ય ગામ લખો' : '✍️ Other / Type Village'}
                        </option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={village}
                        onChange={(e) => setVillage(e.target.value)}
                        placeholder={lang === 'gu' ? 'ગામનું નામ લખો' : 'Enter Village Name'}
                        className="ac-input"
                      />
                    )}
                  </div>
                </div>

                <div className="ac-survey-grid mt-12">
                  <div className="ac-input-group">
                    <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span>
                        {lang === 'gu'
                          ? '૭/૧૨ લેન્ડ સર્વે નંબર (નકશામાં પિન કરવાથી રજિસ્ટર્ડ નંબર આપમેળે આવશે)'
                          : '7/12 Farm Survey No. (Auto-fills from Registered Parcels on Pin)'}
                      </span>
                      {user?.surveyNo && !surveyNo.trim() && (
                        <button
                          type="button"
                          onClick={() => setSurveyNo(user.surveyNo)}
                          style={{
                            background: '#ecfdf5',
                            border: '1px solid #86efac',
                            color: '#15803d',
                            borderRadius: '6px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            cursor: 'pointer',
                          }}
                        >
                          📄 {lang === 'gu' ? 'પ્રોફાઇલ ૭/૧૨ લાવો' : 'Use Profile 7/12'}
                        </button>
                      )}
                    </label>
                    <div className="ac-survey-wrap">
                      <div className="ac-survey-input-box">
                        <span className="ac-survey-prefix">{lang === 'gu' ? '૭/૧૨ સર્વે નં.' : 'Survey No.'}</span>
                        <input
                          type="text"
                          value={surveyNo}
                          onChange={(e) => setSurveyNo(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleLocateBySurvey();
                            }
                          }}
                          placeholder={lang === 'gu' ? 'દા.ત. 142/2 અથવા ૧૪૨/૨ પૈકી' : 'e.g. 142/2 or Block 85'}
                          className="ac-input"
                        />
                      </div>
                      <button
                        type="button"
                        className="ac-locate-btn"
                        disabled={locatingFarm}
                        onClick={handleLocateBySurvey}
                      >
                        {locatingFarm
                          ? (lang === 'gu' ? '⏳ શોધાય છે...' : '⏳ Locating...')
                          : (lang === 'gu' ? '🔍 ખેતર શોધો' : '🔍 Locate Farm')}
                      </button>
                      <button
                        type="button"
                        className={`ac-gps-btn ${gpsLocked ? 'locked' : ''}`}
                        disabled={locatingFarm}
                        onClick={handleGpsToggle}
                      >
                        📍 {gpsLocked ? (lang === 'gu' ? 'લાઈવ GPS ✓' : 'GPS Locked ✓') : (lang === 'gu' ? 'GPS સ્થાન જોડો' : 'Live GPS')}
                      </button>
                    </div>
                    <span className="ac-input-hint">
                      {parcelNote === 'matched_registered' ? (
                        <span style={{ color: '#15803d', fontWeight: 700 }}>
                          ✓{' '}
                          {lang === 'gu'
                            ? 'પિન કરેલ જગ્યાનો રજિસ્ટર્ડ સર્વે નંબર મળી ગયો!'
                            : 'Matched registered Farm Parcel Survey Number from pinned location!'}
                        </span>
                      ) : parcelNote === 'no_cadastral_api' ? (
                        <span>
                          ℹ️{' '}
                          {lang === 'gu'
                            ? 'સરકારી 7/12 સર્વે સીમા NIC AnyROR/Bhu-Naksha પર સુરક્ષિત છે (મેપ પિન પરથી ઓટો-સર્વે ઉપલબ્ધ નથી). '
                            : 'Official 7/12 boundaries are restricted to NIC AnyROR/Bhu-Naksha. '}
                          <a
                            href="https://bhunaksha.gujarat.gov.in/"
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: '#15803d', fontWeight: 700, textDecoration: 'underline' }}
                          >
                            Bhu-Naksha ↗
                          </a>{' '}
                          {lang === 'gu' ? 'અથવા વગર સર્વે નંબરે પણ પિન સાથે પબ્લિશ કરી શકો છો.' : 'or publish using Map Pin directly.'}
                        </span>
                      ) : (
                        lang === 'gu'
                          ? 'સર્વે નંબર ખાલી રાખીને પણ નકશા પર ક્લિક કરીને તમારું ખેતર પિન કરી શકો છો.'
                          : 'Leave blank to pin on map directly, or type Survey No. to locate.'
                      )}
                    </span>
                  </div>

                  <div className="ac-input-group">
                    <label>
                      {lang === 'gu'
                        ? 'ખેતરનું નામ / નજીકની નિશાની'
                        : 'Farm Name / Nearby Road Landmark'}
                    </label>
                    <input
                      type="text"
                      value={farmLandmark}
                      onChange={(e) => setFarmLandmark(e.target.value)}
                      placeholder={
                        lang === 'gu'
                          ? 'દા.ત. કેનાલ રોડ, હનુમાન મંદિર પાસે, ગોડાઉન શેઢે'
                          : 'e.g. Near Canal Road, Hanuman Temple, Main Highway'
                      }
                      className="ac-input"
                    />
                    <span className="ac-input-hint">
                      {lang === 'gu'
                        ? 'વેપારીની ગાડી/ટ્રક સીધી ખેતરના ઝાંપે પહોંચી શકે તે માટે નિશાની લખો.'
                        : 'Helps buyer transport trucks navigate directly to your farm gate.'}
                    </span>
                  </div>
                </div>

                {/* Live Satellite Farm GIS Locator Card */}
                {coordinates && (
                  <div className="ac-farm-gis-card">
                    <div className="fgis-header">
                      <div className="fgis-title-left">
                        <span className={`fgis-status-pill ${farmLocInfo?.exactParcel ? 'verified' : 'live'}`}>
                          {farmLocInfo?.exactParcel
                            ? (lang === 'gu'
                                ? '✓ નકશા પિન / ૭/૧૨ વેરિફાઇડ ખેતર સ્થળ'
                                : '✓ Map Pin / 7/12 Verified Farm Plot')
                            : farmLocInfo?.source === 'gps_verified'
                            ? (lang === 'gu' ? '📡 લાઈવ GPS ખેતર લોકેશન' : '📡 Live Device Farm GPS')
                            : (lang === 'gu' ? '🛰️ મોજે ગામ સીમ સેટેલાઇટ લોકેશન' : '🛰️ Village Sim Satellite Location')}
                        </span>
                        <strong className="fgis-moje-text">
                          {lang === 'gu'
                            ? farmLocInfo?.mojeGu || `${surveyNo ? `સર્વે નં. ${surveyNo}, ` : ''}${village || taluka}, ${district}`
                            : farmLocInfo?.mojeEn || `${surveyNo ? `Survey No. ${surveyNo}, ` : ''}${village || taluka}, ${district}`}
                        </strong>
                      </div>

                      <div className="fgis-header-actions">
                        {surveyNo.trim() && (
                          <button
                            type="button"
                            className="fgis-confirm-btn"
                            disabled={savingParcel}
                            onClick={handleConfirmFarmParcel}
                          >
                            {savingParcel
                              ? (lang === 'gu' ? 'સેવ થાય છે...' : 'Saving...')
                              : farmLocInfo?.exactParcel
                              ? (lang === 'gu' ? '✓ પ્લોટ સેવ થયેલ છે (અપડેટ)' : '✓ Plot Saved (Update)')
                              : (lang === 'gu' ? '📌 આ શેઢો / પિન કન્ફર્મ કરો' : '📌 Confirm Exact Farm Plot')}
                          </button>
                        )}
                        <a
                          href={farmLocInfo?.googleMapsUrl || `https://www.google.com/maps?q=${coordinates.lat},${coordinates.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="fgis-gmaps-link"
                        >
                          ↗ Google Maps
                        </a>
                      </div>
                    </div>

                    <FarmSurveyMap
                      lat={coordinates.lat}
                      lng={coordinates.lng}
                      zoom={farmLocInfo?.zoom || 16}
                      lang={lang}
                      locationLabel={
                        lang === 'gu'
                          ? farmLocInfo?.mojeGu || `${village || taluka}, ${district}`
                          : farmLocInfo?.mojeEn || `${village || taluka}, ${district}`
                      }
                      surveyBadge={
                        surveyNo.trim()
                          ? lang === 'gu'
                            ? `સર્વે નં. ${surveyNo.trim().replace(/^સર્વે\s*નં\.?\s*/i, '')}`
                            : `Survey ${surveyNo.trim()}`
                          : lang === 'gu'
                          ? `મોજે ${village || taluka}`
                          : `${village || taluka} Farm`
                      }
                      onPinMove={handlePinMove}
                    />

                    <div className="fgis-meta-strip">
                      <div className="fgis-meta-item">
                        <span className="fgis-m-lbl">🧭 {lang === 'gu' ? 'અક્ષાંશ / રેખાંશ:' : 'GPS Coordinates:'}</span>
                        <strong>
                          {formatDigits(coordinates.lat.toFixed(5), lang === 'gu')}° N, {formatDigits(coordinates.lng.toFixed(5), lang === 'gu')}° E
                        </strong>
                      </div>

                      {farmLocInfo?.distanceToApmcKm !== undefined && (
                        <div className="fgis-meta-item">
                          <span className="fgis-m-lbl">🏛️ {lang === 'gu' ? 'નજીકનું APMC યાર્ડ:' : 'Nearest APMC Yard:'}</span>
                          <strong>
                            {lang === 'gu' ? farmLocInfo.nearestApmcGu : farmLocInfo.nearestApmcEn} (~
                            {formatDigits(farmLocInfo.distanceToApmcKm, lang === 'gu')} {lang === 'gu' ? 'કિમી' : 'km'})
                          </strong>
                        </div>
                      )}

                      {farmLocInfo?.placeLabel && (
                        <div className="fgis-meta-item">
                          <span className="fgis-m-lbl">🛣️ {lang === 'gu' ? 'નજીકનો રસ્તો / વિસ્તાર:' : 'Detected Area:'}</span>
                          <strong>{farmLocInfo.placeLabel}</strong>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Farmer Declaration Box */}
                <div className="ac-declaration-box">
                  <label className="ac-dec-label">
                    <input
                      type="checkbox"
                      checked={declarationChecked}
                      onChange={(e) => setDeclarationChecked(e.target.checked)}
                      className="ac-checkbox"
                    />
                    <span className="dec-text">
                      <strong>{lang === 'gu' ? 'હું પુષ્ટિ કરું છું કે આ માલ મારા ખેતરમાં ઉપલબ્ધ છે' : 'I confirm that this stock is physically available on my farm'}</strong>{' '}
                      {lang === 'gu'
                        ? 'અને તમામ દર્શાવેલ વિગતો સાચી છે. હું ગુજરાત APMC તથા કિસાન બજારના નિયમો અને શરતોનું પાલન કરવા સહમત છું.'
                        : 'and all declared specifications are genuine. I agree to abide by Gujarat APMC and KisanBazaar trading terms.'}
                    </span>
                  </label>
                </div>

                {/* Final Publish Bar */}
                <div className="ac-publish-action-bar">
                  <div className="ac-pub-notice">
                    <span className="pub-bell">🔔</span>
                    <span>{lang === 'gu' ? 'પબ્લિશ થતાં જ ૨૨૦+ APMC વેપારીઓને SMS & WhatsApp એલર્ટ જશે.' : 'Instant notification will be sent to 220+ mandi buyers via SMS & WhatsApp.'}</span>
                  </div>
                  <button
                    type="button"
                    className="ac-btn-publish-instant"
                    disabled={isPublishing}
                    onClick={handlePublish}
                  >
                    {isPublishing ? (
                      lang === 'gu' ? 'પબ્લિશ થઈ રહ્યું છે...' : 'Publishing...'
                    ) : (
                      <>▶ {lang === 'gu' ? 'પાક તરત જ પબ્લિશ કરો' : 'Publish Crop Listing Instantly'}</>
                    )}
                  </button>
                </div>

              </div>
            </div>

          </div>

          {/* RIGHT: Sticky Live Buyer Preview Card */}
          <div className="ac-preview-col">
            <div className="ac-sticky-preview-card">
              
              <div className="ac-preview-header">
                <span className="pv-header-title">{lang === 'gu' ? 'ખરીદદારને આવું દેખાશે' : 'Buyer Preview'}</span>
                <span className="pv-live-pill">● {lang === 'gu' ? 'લાઈવ પ્રીવ્યૂ' : 'Live Preview'}</span>
              </div>

              {/* Preview Crop Image */}
              <div className="pv-img-wrap">
                <img src={resolveMediaUrl(photos[0]?.img, selectedCrop.img)} alt={lang === 'gu' ? selectedCrop.nameGu : selectedCrop.nameEn} className="pv-crop-img" />
                <span className="pv-grade-badge">{translateGrade(qualityGrade, lang)}</span>
                <span className="pv-verify-tag">🛡️ {lang === 'gu' ? '૭/૧૨ ચકાસાયેલ ખેડૂત' : '7/12 Verified Farmer'}</span>
              </div>

              {/* Crop Main Info */}
              <div className="pv-body">
                <h3 className="pv-crop-title">{lang === 'gu' ? selectedCrop.nameGu : selectedCrop.nameEn}</h3>
                
                <div className="pv-price-stock-grid">
                  <div className="pv-price-box">
                    <span className="pv-sub-label">{lang === 'gu' ? 'અપેક્ષિત ભાવ' : 'Expected Rate'}</span>
                    <strong className="pv-rate-highlight">{formatPrice(Number(expectedPrice || 0), lang === 'gu')} <span className="mound-unit">{lang === 'gu' ? '/ મણ (૨૦ કિગ્રા)' : '/ Mound (20kg)'}</span></strong>
                  </div>
                  <div className="pv-stock-box">
                    <span className="pv-sub-label">{lang === 'gu' ? 'કુલ સ્ટોક' : 'Total Stock'}</span>
                    <strong className="pv-qty-val">
                      {formatDigits(quantity || 0, lang === 'gu')} {getWeightUnitLabel(quantityUnit, lang)}
                    </strong>
                  </div>
                </div>

                <div className="pv-details-list">
                  <div className="pv-detail-item">
                    <span>📍 {lang === 'gu' ? 'સ્થળ:' : 'Location:'}</span>
                    <strong>
                      {[
                        surveyNo.trim()
                          ? /^(સર્વે|survey)/i.test(surveyNo.trim())
                            ? formatDigits(surveyNo.trim(), lang === 'gu')
                            : lang === 'gu'
                            ? `સર્વે નં. ${formatDigits(surveyNo.trim(), true)}`
                            : `Survey ${surveyNo.trim()}`
                          : '',
                        lang === 'gu'
                          ? (villageOptions.find((v) => v.en === village)?.gu || village || talukaOptions.find((t) => t.val === taluka)?.shortGu || taluka)
                          : (village || taluka),
                        lang === 'gu' ? (talukaOptions.find((t) => t.val === taluka)?.shortGu || taluka) : taluka,
                        getDistrictLabel(district, lang),
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </strong>
                  </div>
                  {coordinates && (
                    <div className="pv-detail-item">
                      <span>🛰️ {lang === 'gu' ? 'ખેતર GPS નકશો:' : 'Farm GPS Map:'}</span>
                      <a
                        href={`https://www.google.com/maps?q=${coordinates.lat},${coordinates.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: '#15803d', fontWeight: 700, textDecoration: 'underline' }}
                      >
                        {formatDigits(coordinates.lat.toFixed(4), lang === 'gu')}°N, {formatDigits(coordinates.lng.toFixed(4), lang === 'gu')}°E ↗
                      </a>
                    </div>
                  )}
                  <div className="pv-detail-item">
                    <span>📦 {lang === 'gu' ? 'પેકિંગ:' : 'Packaging:'}</span>
                    <strong>{getPackagingLabel(packagingType, lang, true)}</strong>
                  </div>
                  <div className="pv-detail-item">
                    <span>🌱 {lang === 'gu' ? 'ખેતી પદ્ધતિ:' : 'Farming:'}</span>
                    <strong className="text-green-bold">{isOrganic ? (lang === 'gu' ? 'ઓર્ગેનિક પદ્ધતિ (NPOP)' : 'Organic (NPOP)') : (lang === 'gu' ? 'પરંપરાગત' : 'Standard')}</strong>
                  </div>
                </div>

                {/* Mandi Benchmark Box */}
                <div className="pv-mandi-benchmarks">
                  <div className="bench-title">
                    <span>🏛️ {lang === 'gu' ? 'આજના આસપાસના યાર્ડના ભાવ:' : 'Nearby APMC Rates Today:'}</span>
                    <span>{lang === 'gu' ? 'આજનો દર' : 'Today'}</span>
                  </div>
                  {(apmcRates.length > 0 ? apmcRates.slice(0, 3) : [
                    { apmc: `${district} APMC`, modalPrice: liveModal20kg * 5 },
                  ]).map((rate, i) => (
                    <div key={rate._id || i} className="bench-row">
                      <span>{getApmcYardLabel(rate.apmc, district, lang)}:</span>
                      <strong>{formatPrice(Math.round((rate.modalPrice || 0) / 5), lang === 'gu')}</strong>
                    </div>
                  ))}
                  <div className="pv-mandi-conclusion">
                    ✓ {expectedPrice <= liveModal20kg * 1.15
                      ? (lang === 'gu' ? 'તમારો ભાવ વ્યાજબી અને વ્યાપારીઓ માટે આકર્ષક છે.' : 'Your price is competitive and attractive to buyers.')
                      : (lang === 'gu' ? 'પ્રીમિયમ ગુણવત્તા મુજબ ઊંચો ભાવ રાખ્યો છે.' : 'Premium rate set above current modal price.')}
                  </div>
                </div>

                {/* Farmer Help Box */}
                <div className="pv-help-box">
                  <div className="help-icon">📞</div>
                  <div className="help-text">
                    <span className="help-q">{lang === 'gu' ? 'મદદ જોઈએ છે?' : 'Need Help?'}</span>
                    <span className="help-num">{lang === 'gu' ? `કિસાન મિત્ર હેલ્પલાઇન: ${formatDigits('1800-543-388', true)}` : 'Kisan Helpline: 1800-543-388'}</span>
                  </div>
                </div>

              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default AddCropPage;
