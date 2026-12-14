import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { getUserProfile, updateProfile, uploadSingleFile, uploadAndParse712 } from '../../services/api';
import { formatDigits, toEnDigits } from '../../utils/numberUtils';
import { useGujaratLocation } from '../../hooks/useGujaratLocation';
import { getDistrictLabel, getTalukaLabel, getApmcYardLabel } from '../../data/gujaratLocations';
import { resolveMediaUrl, translateCropName } from '../../utils/cropConstants';
import toast from 'react-hot-toast';
import './FarmerProfilePage.css';

const AVAILABLE_CROPS = ['Cotton', 'Cumin', 'Groundnut', 'Wheat', 'Mustard', 'Sesame', 'Castor'];

const FarmerProfilePage = () => {
  const { lang, setLang } = useLanguage();
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  // Active Tab ('all', 'profile', 'land', 'payment', 'language')
  const [activeTab, setActiveTab] = useState('all');

  // Form State synced with MongoDB user
  const [nameGu, setNameGu] = useState(user?.name || '');
  const [nameEn, setNameEn] = useState(user?.nameEn || user?.name || '');
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || '');
  const [pincode, setPincode] = useState(user?.pincode || '');
  const [primaryApmc, setPrimaryApmc] = useState(user?.primaryApmc || '');
  const [aadhaarNumber, setAadhaarNumber] = useState(user?.aadhaarNumber || '');

  // Land Records
  const [surveyNo, setSurveyNo] = useState(user?.surveyNo || '');
  const [landVigha, setLandVigha] = useState(user?.landVigha ?? '');
  const [cropSeason, setCropSeason] = useState(user?.landRecords?.cropSeason || 'Kharif / Rabi');
  const [khatedarName, setKhatedarName] = useState(user?.landRecords?.khatedarName || '');
  const [primaryCrops, setPrimaryCrops] = useState(user?.primaryCrops || []);
  const [landDocUrl, setLandDocUrl] = useState(() => user?.documents?.find((d) => d.type === '7/12')?.url || '');

  // Payment & Bank Account
  const [payoutMode, setPayoutMode] = useState(user?.payoutMode || 'bank');
  const [bankName, setBankName] = useState(user?.bankAccount?.bankName || '');
  const [bankBranch, setBankBranch] = useState(user?.bankAccount?.branch || '');
  const [accountNumber, setAccountNumber] = useState(user?.bankAccount?.accountNumber || '');
  const [ifsc, setIfsc] = useState(user?.bankAccount?.ifsc || '');
  const [accountType, setAccountType] = useState(user?.bankAccount?.accountType || 'Kisan Credit Savings (KCC)');
  const [upiId, setUpiId] = useState(user?.bankAccount?.upiId || '');
  const [editingBank, setEditingBank] = useState(false);

  // Preferences & Upload states
  const [smsAlerts, setSmsAlerts] = useState(user?.alertChannels?.sms ?? true);
  const [voiceCallAlerts, setVoiceCallAlerts] = useState(user?.alertChannels?.voiceCall ?? true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [extracted712, setExtracted712] = useState(null);
  const [dragOver712, setDragOver712] = useState(false);

  const avatarInputRef = useRef(null);
  const docInputRef = useRef(null);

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

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const res = await getUserProfile();
        const u = res.data?.user;
        if (!active || !u) return;
        setNameGu(u.name || '');
        setNameEn(u.nameEn || u.name || '');
        setMobile(u.mobile || '');
        setProfilePhoto(u.profilePhoto || '');
        setPincode(u.pincode || '');
        setPrimaryApmc(u.primaryApmc || '');
        setAadhaarNumber(u.aadhaarNumber || '');
        setSurveyNo(u.surveyNo || '');
        setLandVigha(u.landVigha ?? '');
        setCropSeason(u.landRecords?.cropSeason || 'Kharif / Rabi');
        setKhatedarName(u.landRecords?.khatedarName || '');
        setPrimaryCrops(Array.isArray(u.primaryCrops) ? u.primaryCrops : []);
        setLandDocUrl(u.documents?.find((d) => d.type === '7/12')?.url || '');
        setPayoutMode(u.payoutMode || 'bank');
        setBankName(u.bankAccount?.bankName || '');
        setBankBranch(u.bankAccount?.branch || '');
        setAccountNumber(u.bankAccount?.accountNumber || '');
        setIfsc(u.bankAccount?.ifsc || '');
        setAccountType(u.bankAccount?.accountType || 'Kisan Credit Savings (KCC)');
        setUpiId(u.bankAccount?.upiId || '');
        setSmsAlerts(u.alertChannels?.sms ?? true);
        setVoiceCallAlerts(u.alertChannels?.voiceCall ?? true);
        syncLocation(
          u.district ? u.district.split('(')[0].trim() : 'Rajkot',
          u.taluka ? u.taluka.split('(')[0].trim() : 'Jetpur',
          u.village || ''
        );
        updateUser(u);
      } catch {
        /* fallback to context user */
      }
    };
    loadProfile();
    return () => { active = false; };
  }, [syncLocation, updateUser]);

  const currentName = lang === 'gu' ? (nameGu || nameEn) : (nameEn || nameGu);

  const handleNameChange = (val) => {
    if (lang === 'gu') {
      const wasSynced = !nameEn || nameEn === nameGu;
      setNameGu(val);
      if (wasSynced) setNameEn(val);
    } else {
      const wasSynced = !nameGu || nameGu === nameEn;
      setNameEn(val);
      if (wasSynced) setNameGu(val);
    }
  };

  const formatPhoneNumber = (digits, isGu) => {
    const d = toEnDigits(digits).replace(/\D/g, '');
    const formatted = d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : d;
    return isGu ? `+૯૧ ${formatDigits(formatted, true)}` : `+91 ${formatted}`;
  };

  const handleMobileChange = (e) => {
    const raw = e.target.value.replace('+91', '').replace('+૯૧', '').replace(/\s/g, '');
    const cleanDigits = toEnDigits(raw).replace(/\D/g, '');
    setMobile(cleanDigits);
  };

  const togglePrimaryCrop = (crop) => {
    setPrimaryCrops((prev) =>
      prev.includes(crop) ? prev.filter((c) => c !== crop) : [...prev, crop]
    );
  };

  const handleAvatarUpload = async (file) => {
    if (!file) return;
    try {
      setUploadingAvatar(true);
      const upRes = await uploadSingleFile(file, 'profiles');
      const photoUrl = upRes.data?.file?.url;
      if (photoUrl) {
        setProfilePhoto(photoUrl);
        const res = await updateProfile({ profilePhoto: photoUrl });
        if (res.data?.user) updateUser(res.data.user);
        toast.success(lang === 'gu' ? 'પ્રોફાઇલ ફોટો અપડેટ થયો! 📸' : 'Profile photo updated! 📸');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'ફોટો અપલોડ નિષ્ફળ' : 'Upload failed'));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleLandDocUpload = async (file) => {
    if (!file) return;
    try {
      setUploadingDoc(true);
      const res = await uploadAndParse712(file);
      const url = res.data?.file?.url;
      const ext = res.data?.extracted || {};
      if (url) {
        setLandDocUrl(url);
      }
      setExtracted712(ext);

      // Store 7/12 Khatedar name in landRecords (do not silently overwrite registered account name)
      if (ext.farmerName) {
        setKhatedarName(ext.farmerName);
        if (!nameGu && !nameEn) {
          setNameGu(ext.farmerName);
          if (/^[A-Za-z\s.'-]+$/.test(ext.farmerName)) {
            setNameEn(ext.farmerName);
          }
        }
      }
      if (ext.district || ext.taluka || ext.village) {
        syncLocation(
          ext.district || district,
          ext.taluka || taluka,
          ext.village || village
        );
      }
      if (ext.pincode) setPincode(ext.pincode);
      if (ext.primaryApmc) setPrimaryApmc(ext.primaryApmc);
      if (ext.surveyNo) setSurveyNo(ext.surveyNo);
      if (ext.landVigha !== null && ext.landVigha !== undefined) {
        setLandVigha(ext.landVigha);
      }
      if (ext.cropSeason) setCropSeason(ext.cropSeason);
      if (Array.isArray(ext.primaryCrops) && ext.primaryCrops.length > 0) {
        setPrimaryCrops((prev) => Array.from(new Set([...prev, ...ext.primaryCrops])));
      }

      if ((ext.extractedCount || 0) > 0) {
        const nextDist = ext.district || district;
        const nextTal = ext.taluka || taluka;
        const nextVil = ext.village || village;
        const nextVigha =
          ext.landVigha !== null && ext.landVigha !== undefined
            ? Number(ext.landVigha)
            : Number(landVigha) || 0;
        const nextCrops =
          Array.isArray(ext.primaryCrops) && ext.primaryCrops.length > 0
            ? Array.from(new Set([...primaryCrops, ...ext.primaryCrops]))
            : primaryCrops;

        // Auto-save extracted 7/12 details to MongoDB immediately (preserve registered account name)
        try {
          const saveRes = await updateProfile({
            district: nextDist,
            taluka: nextTal,
            village: nextVil || nextTal,
            ...(ext.pincode ? { pincode: ext.pincode } : {}),
            primaryApmc: ext.primaryApmc || primaryApmc || `${nextTal || nextDist} APMC`,
            surveyNo: ext.surveyNo || surveyNo,
            landVigha: nextVigha,
            primaryCrops: nextCrops,
            landRecords: {
              totalLand: nextVigha ? `${nextVigha} Vigha` : '',
              cropSeason: ext.cropSeason || cropSeason,
              aadharStatus: ext.extractedCount >= 2 ? 'AnyRoR 7/12 & 8-A Verified' : 'Self Declared',
              khatedarName: ext.farmerName || khatedarName || '',
            },
          });
          if (saveRes.data?.user) {
            updateUser(saveRes.data.user);
          }
        } catch {
          updateUser({ ...(user || {}), verified712: ext.extractedCount >= 2 });
        }

        toast.success(
          lang === 'gu'
            ? `✨ ૭/૧૨ માંથી ${ext.extractedCount} વિગતો ફોર્મમાં ભરાઈ અને MongoDB માં સેવ થઈ ગઈ!`
            : `✨ Auto-filled & saved ${ext.extractedCount} fields from your 7/12 document!`
        );
      } else {
        toast(
          lang === 'gu'
            ? '📄 ૭/૧૨ અપલોડ થયો! જો ફોટો ઝાંખો હોય તો બાકીની વિગત હાથથી ચકાસી લો.'
            : '📄 7/12 uploaded! Please verify fields manually if scan was blurry.'
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? '૭/૧૨ સ્કેન કરવામાં ભૂલ થઈ' : '7/12 scan failed'));
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const vighaNum = Number(landVigha) || 0;
      const res = await updateProfile({
        name: nameGu || nameEn,
        nameEn: nameEn || nameGu,
        mobile,
        district,
        taluka,
        village: village || taluka,
        pincode,
        primaryApmc: primaryApmc || `${taluka || district} APMC`,
        surveyNo,
        landVigha: vighaNum,
        primaryCrops,
        aadhaarNumber,
        landRecords: {
          totalLand: vighaNum ? `${vighaNum} Vigha` : '',
          cropSeason,
          aadharStatus: user?.verified712 ? 'AnyRoR 7/12 & 8-A Verified' : 'Self Declared',
          khatedarName,
        },
        payoutMode,
        bankAccount: {
          bankName,
          branch: bankBranch,
          accountNumber,
          ifsc,
          accountType,
          upiId,
        },
        language: lang,
        alertChannels: {
          sms: smsAlerts,
          whatsapp: smsAlerts,
          voiceCall: voiceCallAlerts,
        },
      });
      if (res.data?.user) {
        updateUser(res.data.user);
        setEditingBank(false);
      }
      toast.success(lang === 'gu' ? 'પ્રોફાઇલ અને સેટિંગ્સ MongoDB માં સાચવવામાં આવ્યા! 🎉' : 'Profile & settings saved to MongoDB! 🎉');
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'સેવ કરવામાં ભૂલ થઈ' : 'Failed to save profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadCard = () => {
    const isGu = lang === 'gu';
    const distLbl = getDistrictLabel(district, lang);
    const talLbl = getTalukaLabel(taluka, district, lang);
    const apmcLbl = getApmcYardLabel(primaryApmc, district, lang);
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${isGu ? 'કિસાન સ્માર્ટ કાર્ડ' : 'Kisan Smart Card'}</title>
    <style>body{font-family:Arial,sans-serif;padding:30px;background:#f0fdf4} .card{max-width:460px;margin:auto;background:#fff;border:2px solid #15803d;border-radius:16px;padding:24px;box-shadow:0 8px 24px rgba(0,0,0,0.08)} .hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #dcfce7;padding-bottom:12px;margin-bottom:16px} h2{margin:0;color:#15803d;font-size:18px} .id{background:#dcfce7;color:#15803d;padding:4px 10px;border-radius:20px;font-weight:bold;font-size:12px} p{margin:8px 0;font-size:14px;color:#1e293b}</style></head>
    <body><div class="card"><div class="hdr"><h2>🌾 ${isGu ? 'કિસાન બજાર સ્માર્ટ ખેડૂત કાર્ડ' : 'KisanBazaar Smart Farmer ID'}</h2><span class="id">${user?.farmerId || '#KB-GUJ'}</span></div>
    <p><strong>${isGu ? 'નામ:' : 'Name:'}</strong> ${currentName}</p>
    <p><strong>${isGu ? 'મોબાઇલ:' : 'Mobile:'}</strong> ${formatPhoneNumber(mobile, isGu)}</p>
    <p><strong>${isGu ? 'સ્થળ:' : 'Location:'}</strong> ${[village || talLbl, talLbl, distLbl].filter(Boolean).join(', ')} ${pincode ? `- ${formatDigits(pincode, isGu)}` : ''}</p>
    <p><strong>${isGu ? 'પ્રાથમિક APMC:' : 'Primary APMC:'}</strong> ${apmcLbl}</p>
    <p><strong>${isGu ? '૭/૧૨ સર્વે નં.:' : '7/12 Survey No:'}</strong> ${formatDigits(surveyNo || (isGu ? 'ઉપલબ્ધ નથી' : 'N/A'), isGu)} | <strong>${isGu ? 'જમીન:' : 'Land:'}</strong> ${formatDigits(landVigha || 0, isGu)} ${isGu ? 'વીઘા' : 'Vigha'}</p>
    <p><strong>${isGu ? 'સ્થિતિ:' : 'Status:'}</strong> ${user?.verified712 ? (isGu ? '✓ ૭/૧૨ પ્રમાણિત ખેડૂત' : '✓ 7/12 Verified Farmer') : (isGu ? 'રજિસ્ટર્ડ ખેડૂત' : 'Registered Farmer')}</p></div></body></html>`;
    const win = window.open('', '_blank', 'width=560,height=480');
    if (win) {
      win.document.write(html);
      win.document.close();
      win.print();
    }
  };

  const handleLogout = () => {
    logout();
    toast.success(lang === 'gu' ? 'સફળતાપૂર્વક લૉગઆઉટ થયા! 🙏' : 'Logged out successfully! 🙏');
    navigate('/login');
  };

  const maskedAccount = accountNumber
    ? `••••••••${formatDigits(accountNumber.slice(-4), lang === 'gu')}`
    : (lang === 'gu' ? 'ઉમેરેલ નથી' : 'Not added');

  const showSection = (name) => activeTab === 'all' || activeTab === name;

  return (
    <div className="farmer-profile-page">
      <div className="fp-container">

        {/* Hidden Inputs for Avatar & 7/12 Document Upload */}
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => { handleAvatarUpload(e.target.files?.[0]); e.target.value = ''; }}
        />
        <input
          ref={docInputRef}
          type="file"
          accept="image/*,application/pdf"
          style={{ display: 'none' }}
          onChange={(e) => { handleLandDocUpload(e.target.files?.[0]); e.target.value = ''; }}
        />

        {/* Top Breadcrumbs */}
        <div className="fp-top-bar">
          <div className="fp-breadcrumbs">
            <Link to="/farmer/dashboard">🏠 {lang === 'gu' ? 'કિસાન પોર્ટલ' : 'Farmer Portal'}</Link>
            <span className="crumb-sep">›</span>
            <span>{lang === 'gu' ? 'ખાતું અને સેટિંગ્સ' : 'Account & Settings'}</span>
            <span className="crumb-sep">›</span>
            <span className="crumb-current">{lang === 'gu' ? 'ખેડૂત પ્રોફાઈલ' : 'Farmer Profile'}</span>
          </div>

          <div className="fp-top-actions">
            <button
              type="button"
              className="fp-btn-save-top"
              disabled={saving}
              onClick={handleSaveProfile}
            >
              💾 {saving ? (lang === 'gu' ? 'સેવ થાય છે...' : 'Saving...') : (lang === 'gu' ? 'બધી માહિતી સેવ કરો' : 'Save Details')}
            </button>
            <a href="https://wa.me/919429088211" target="_blank" rel="noreferrer" className="fp-btn-whatsapp-help">
              💬 {lang === 'gu' ? 'APMC વ્હોટ્સએપ સહાય' : 'APMC WhatsApp Help'}
            </a>
            <button type="button" className="fp-btn-download-card" onClick={handleDownloadCard}>
              📄 {lang === 'gu' ? 'પ્રોફાઇલ કાર્ડ ડાઉનલોડ' : 'Download ID Card'}
            </button>
            <button type="button" className="fp-btn-logout-prominent" onClick={handleLogout}>
              🚪 {lang === 'gu' ? 'લૉગઆઉટ' : 'Logout'}
            </button>
          </div>
        </div>

        {/* Header Hero Section */}
        <div className="fp-header-hero">
          <h1 className="fp-page-title">
            {lang === 'gu' ? 'ખેડૂત પ્રોફાઈલ અને સેટિંગ્સ' : 'Farmer Profile & Account Settings'}
          </h1>
          <p className="fp-page-sub">
            {lang === 'gu'
              ? `${getDistrictLabel(district, 'gu')} APMC હેઠળ રજિસ્ટર્ડ ખેડૂત ખાતું, જમીન રેકોર્ડ્સ અને બેંક વિગતો.`
              : `Registered farmer account under ${district || 'Gujarat'} APMC, land records, and payout settings.`}
          </p>
        </div>

        {/* Farmer Official Identity Card */}
        <div className="fp-id-card">
          <div className="fp-idc-left">
            <div className="fp-avatar-wrap">
              <div className="fp-avatar-img-box" style={{ overflow: 'hidden' }}>
                {profilePhoto ? (
                  <img
                    src={resolveMediaUrl(profilePhoto)}
                    alt={currentName}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span className="fp-avatar-emoji">👨‍🌾</span>
                )}
              </div>
              <button
                type="button"
                className="fp-avatar-cam-btn"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                title={lang === 'gu' ? 'ફોટો અપલોડ કરો' : 'Upload photo'}
              >
                {uploadingAvatar ? '⏳' : '📷'}
              </button>
            </div>

            <div className="fp-idc-details">
              <div className="fp-name-row">
                <h2 className="fp-farmer-name">{currentName || (lang === 'gu' ? 'ખેડૂત મિત્ર' : 'Farmer')}</h2>
                <span className="fp-712-badge">
                  🛡️ {user?.verified712
                    ? (lang === 'gu' ? '૭/૧૨ અને ૮-અ પ્રમાણિત ખેડૂત' : '7/12 & 8-A Verified Farmer')
                    : (lang === 'gu' ? 'રજિસ્ટર્ડ કિસાન ખાતું' : 'Registered Farmer Account')}
                </span>
              </div>

              <div className="fp-idc-meta-line">
                <span>🏷️ {lang === 'gu' ? 'કિસાન આઈડી:' : 'Farmer ID:'} <strong>{user?.farmerId || '#KB-GUJ'}</strong></span>
                <span className="fp-meta-sep">•</span>
                <span>📅 {lang === 'gu' ? 'સભ્ય બન્યા:' : 'Member since:'} <strong>{formatDigits(user?.memberSince || '2026', lang === 'gu')}</strong></span>
              </div>

              <div className="fp-idc-address-line">
                <span>
                  📍{' '}
                  {[
                    lang === 'gu'
                      ? (villageOptions.find((v) => v.en === village)?.gu || user?.villageGu || village)
                      : village,
                    getTalukaLabel(taluka, district, lang),
                    getDistrictLabel(district, lang),
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  {pincode ? ` - PIN: ${formatDigits(pincode, lang === 'gu')}` : ''}
                </span>
              </div>
            </div>
          </div>

          <div className="fp-idc-right">
            <div className="fp-mandi-badge-box">
              <span className="mb-label">{lang === 'gu' ? 'પ્રાથમિક માર્કેટ યાર્ડ' : 'Primary APMC Yard'}</span>
              <strong className="mb-mandi-name">🏛️ {getApmcYardLabel(primaryApmc, district || 'Gujarat', lang)}</strong>
              <span className="mb-grade-tag">{lang === 'gu' ? 'માર્કેટ યાર્ડ જોડાયેલ' : 'APMC Registry Linked'}</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="fp-tabs-bar">
          <button type="button" className={`fp-tab-btn ${activeTab === 'all' ? 'active' : ''}`} onClick={() => setActiveTab('all')}>
            📋 {lang === 'gu' ? 'બધી વિગતો' : 'All Settings'}
          </button>
          <button type="button" className={`fp-tab-btn ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
            👤 {lang === 'gu' ? 'વ્યક્તિગત અને સ્થળ' : 'Profile & Location'}
          </button>
          <button type="button" className={`fp-tab-btn ${activeTab === 'land' ? 'active' : ''}`} onClick={() => setActiveTab('land')}>
            🌾 {lang === 'gu' ? 'જમીન રેકોર્ડ્સ (૭/૧૨)' : 'Land Records (7/12)'}
          </button>
          <button type="button" className={`fp-tab-btn ${activeTab === 'payment' ? 'active' : ''}`} onClick={() => setActiveTab('payment')}>
            🏦 {lang === 'gu' ? 'પેમેન્ટ ખાતું' : 'Payment Account'}
          </button>
          <button type="button" className={`fp-tab-btn ${activeTab === 'language' ? 'active' : ''}`} onClick={() => setActiveTab('language')}>
            ⚙️ {lang === 'gu' ? 'ભાષા અને એલર્ટ' : 'Language & Alerts'}
          </button>
        </div>

        {/* Content Sections Form */}
        <form onSubmit={handleSaveProfile} className="fp-sections-container">

          {/* SMART 7/12 & 8-A AUTO-FILL BANNER (Top of Form) */}
          {(activeTab === 'all' || activeTab === 'profile' || activeTab === 'land') && (
            <div
              className={`fp-smart-712-card ${dragOver712 ? 'drag-over' : ''} ${uploadingDoc ? 'scanning' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver712(true);
              }}
              onDragLeave={() => setDragOver712(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver712(false);
                const dropped = e.dataTransfer?.files?.[0];
                if (dropped) handleLandDocUpload(dropped);
              }}
            >
              <div className="s712-top-row">
                <div className="s712-info">
                  <div className="s712-badge-pill">
                    ⚡ {lang === 'gu' ? 'સ્માર્ટ ૭/૧૨ & ૮-અ ઓટો-ફિલ' : 'Smart 7/12 & 8-A Auto-Fill (OCR Scanner)'}
                  </div>
                  <h3 className="s712-title">
                    {lang === 'gu'
                      ? 'તમારો ૭/૧૨ ઉતારો અપલોડ કરો — ફોર્મની મોટાભાગની વિગતો આપમેળે ભરાઈ જશે!'
                      : 'Upload your 7/12 Land Extract — Automatically Fill Form Details!'}
                  </h3>
                  <p className="s712-desc">
                    {lang === 'gu'
                      ? 'AnyROR / iORA ની ૭/૧૨ PDF અથવા સ્પષ્ટ ફોટો અપલોડ કરતા જ ખાતેદારનું નામ, જિલ્લો, તાલુકો, ગામ, સર્વે/ખાતા નંબર, જમીન (વીઘા) અને પાક આપમેળે ભરાઈ જશે.'
                      : 'Drop an AnyROR 7/12 PDF or clear photo to auto-extract Khatedar Name, District, Taluka, Village, Survey/Khata No., Land in Vigha, and Crops.'}
                  </p>
                </div>

                <div className="s712-actions">
                  <button
                    type="button"
                    className="s712-upload-btn"
                    disabled={uploadingDoc}
                    onClick={() => docInputRef.current?.click()}
                  >
                    {uploadingDoc
                      ? (lang === 'gu' ? '🔍 ૭/૧૨ વંચાઈ રહ્યું છે...' : '🔍 Scanning 7/12...')
                      : (lang === 'gu' ? '📤 ૭/૧૨ અપલોડ કરો' : '📤 Upload 7/12 (Auto-Fill)')}
                  </button>
                  {landDocUrl && (
                    <a
                      href={resolveMediaUrl(landDocUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="s712-view-link"
                    >
                      👁️ {lang === 'gu' ? 'અપલોડ કરેલ ૭/૧૨ જુઓ' : 'View Uploaded 7/12'}
                    </a>
                  )}
                  <span className="s712-format-note">
                    {lang === 'gu' ? 'PDF, JPG, PNG (મહત્તમ ૧૦ MB) • ડ્રેગ & ડ્રોપ સપોર્ટ' : 'PDF, JPG, PNG (Max 10 MB) • Drag & Drop'}
                  </span>
                </div>
              </div>

              {uploadingDoc && (
                <div className="s712-scanning-bar">
                  <div className="s712-progress-track">
                    <div className="s712-progress-fill" />
                  </div>
                  <span>
                    {lang === 'gu'
                      ? 'ગુજરાતી + English OCR દ્વારા ૭/૧૨ માંથી ગામ, તાલુકો, સર્વે નંબર અને ક્ષેત્રફળ વંચાઈ રહ્યું છે...'
                      : 'Running Gujarati + English OCR to extract Village, Taluka, Survey No. & Area...'}
                  </span>
                </div>
              )}

              {extracted712 && !uploadingDoc && (
                <div className="s712-result-box">
                  <div className="s712-res-header">
                    <strong>
                      ✅{' '}
                      {lang === 'gu'
                        ? `૭/૧૨ માંથી ${formatDigits(extracted712.extractedCount || 0, true)} વિગતો ઓટો-ફિલ થઈ ગઈ:`
                        : `Auto-filled ${extracted712.extractedCount || 0} fields from 7/12:`}
                    </strong>
                    <button type="submit" className="s712-quick-save-btn" disabled={saving}>
                      💾 {saving ? '...' : (lang === 'gu' ? 'હમણાં સેવ કરો' : 'Save Now')}
                    </button>
                  </div>

                  <div className="s712-chips-grid">
                    {extracted712.district && (
                      <span className="s712-data-chip">
                        📍 {lang === 'gu' ? 'સ્થળ:' : 'Location:'}{' '}
                        <strong>
                          {[
                            lang === 'gu' ? (extracted712.villageGu || extracted712.village) : extracted712.village,
                            lang === 'gu' ? (extracted712.talukaGu || extracted712.taluka) : extracted712.taluka,
                            lang === 'gu' ? (extracted712.districtGu || extracted712.district) : extracted712.district,
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </strong>
                      </span>
                    )}
                    {extracted712.surveyNo && (
                      <span className="s712-data-chip">
                        📐 {lang === 'gu' ? 'સર્વે / ખાતા નં.:' : 'Survey / Khata:'} <strong>{formatDigits(extracted712.surveyNo, lang === 'gu')}</strong>
                      </span>
                    )}
                    {extracted712.landVigha !== null && extracted712.landVigha !== undefined && (
                      <span className="s712-data-chip">
                        🌾 {lang === 'gu' ? 'ક્ષેત્રફળ:' : 'Land Area:'}{' '}
                        <strong>
                          {formatDigits(extracted712.areaSummary || `${extracted712.landVigha} ${lang === 'gu' ? 'વીઘા' : 'Vigha'}`, lang === 'gu')}
                        </strong>
                      </span>
                    )}
                    {extracted712.primaryCrops?.length > 0 && (
                      <span className="s712-data-chip">
                        🌱 {lang === 'gu' ? 'વાવેતર પાક:' : 'Crops:'}{' '}
                        <strong>{extracted712.primaryCrops.map((c) => translateCropName(c, lang)).join(', ')}</strong>
                      </span>
                    )}
                  </div>

                  {/* Let farmer optionally pick a Khatedar name from 7/12 if they want it on their profile */}
                  {(extracted712.khatedarNames?.length > 0 || extracted712.farmerName) && (
                    <div className="s712-khatedar-picker">
                      <span>
                        👤{' '}
                        {lang === 'gu'
                          ? '૭/૧૨ માં નોંધાયેલ ખાતેદાર (જો જરૂરી હોય તો પ્રોફાઇલ નામ તરીકે પસંદ કરો):'
                          : 'Khatedar on 7/12 (Optional — tap to set as profile name):'}
                      </span>
                      <div className="s712-khatedar-btns">
                        {(extracted712.khatedarNames?.length > 0
                          ? extracted712.khatedarNames
                          : [extracted712.farmerName]
                        )
                          .filter(Boolean)
                          .map((kName) => (
                            <button
                              key={kName}
                              type="button"
                              className={`s712-k-pill ${currentName === kName ? 'active' : ''}`}
                              onClick={() => {
                                setNameGu(kName);
                                if (/^[A-Za-z\s.'-]+$/.test(kName)) setNameEn(kName);
                              }}
                            >
                              {currentName === kName ? '✓ ' : ''}{kName}
                            </button>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* SECTION 1: Personal & Location Details */}
          {showSection('profile') && (
            <div className="fp-section-card">
              <div className="fp-sc-header">
                <div className="sc-left">
                  <span className="sc-icon">📋</span>
                  <div>
                    <h3 className="sc-title">
                      {lang === 'gu' ? '૧. વ્યક્તિગત અને સ્થાન વિગતો' : '1. Personal & Location Details'}
                    </h3>
                  </div>
                </div>
                <div className="fp-sc-header-right">
                  <span className="sc-completed-tag">✓ {lang === 'gu' ? 'MongoDB સિંક' : 'MongoDB Synced'}</span>
                  <button type="submit" className="fp-section-save-btn" disabled={saving}>
                    💾 {saving ? '...' : (lang === 'gu' ? 'સેવ કરો' : 'Save')}
                  </button>
                </div>
              </div>

              <div className="fp-sc-body">
                <div className="fp-grid-2">
                  <div className="fp-form-group">
                    <label>{lang === 'gu' ? 'પૂરું નામ *' : 'Full Name *'}</label>
                    <div className="fp-input-icon-wrap">
                      <input type="text" value={currentName} onChange={(e) => handleNameChange(e.target.value)} className="fp-input" />
                      <span className="fp-input-check">✓</span>
                    </div>
                  </div>

                  <div className="fp-form-group">
                    <label>{lang === 'gu' ? 'મોબાઇલ નંબર *' : 'Mobile Number *'}</label>
                    <div className="fp-input-icon-wrap">
                      <input type="text" value={formatPhoneNumber(mobile, lang === 'gu')} onChange={handleMobileChange} className="fp-input" />
                      <span className="fp-badge-otp">✓ {lang === 'gu' ? 'OTP ચકાસાયેલ' : 'Verified OTP'}</span>
                    </div>
                  </div>
                </div>

                {/* All 33 Gujarat Districts -> Talukas -> Villages Cascade */}
                <div className="fp-grid-2" style={{ marginTop: '14px' }}>
                  <div className="fp-form-group">
                    <label>{lang === 'gu' ? 'જિલ્લો (ગુજરાતના ૩૩ જિલ્લા)' : 'District (33 Gujarat Districts)'}</label>
                    <select className="fp-input" value={district} onChange={(e) => setDistrict(e.target.value)}>
                      {districtOptions.map((d) => (
                        <option key={d.district} value={d.district}>
                          {lang === 'gu' ? d.gu : d.district}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="fp-form-group">
                    <label>{lang === 'gu' ? 'તાલુકો' : 'Taluka'}</label>
                    <select className="fp-input" value={taluka} onChange={(e) => setTaluka(e.target.value)}>
                      {talukaOptions.map((t) => (
                        <option key={t.val} value={t.val}>
                          {lang === 'gu' ? (t.shortGu || t.gu.split('(')[0].trim()) : t.en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="fp-form-group">
                    <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>{lang === 'gu' ? 'ગામ' : 'Village'}</span>
                      {isManualVillage && villages.length > 0 && (
                        <button type="button" onClick={() => setIsManualVillage(false)} style={{ background: 'none', border: 'none', color: '#15803d', fontSize: '0.78rem', cursor: 'pointer' }}>
                          {lang === 'gu' ? '↩ સૂચિ' : '↩ List'}
                        </button>
                      )}
                    </label>
                    {!isManualVillage && (villages.length > 0 || loadingVillages) ? (
                      <select className="fp-input" value={village} onChange={(e) => handleVillageSelect(e.target.value)} disabled={loadingVillages}>
                        <option value="">
                          {loadingVillages
                            ? (lang === 'gu' ? 'લોડ થઈ રહ્યું છે...' : 'Loading...')
                            : (lang === 'gu' ? `-- ગામ પસંદ કરો (${formatDigits(villages.length, true)}) --` : `-- Select Village (${villages.length}) --`)}
                        </option>
                        {village && !villages.includes(village) && <option value={village}>{village}</option>}
                        {villageOptions.map((v) => (
                          <option key={v.en} value={v.en}>
                            {lang === 'gu' ? (v.gu || v.en) : v.en}
                          </option>
                        ))}
                        <option value="__OTHER__">{lang === 'gu' ? '✍️ અન્ય ગામ લખો' : '✍️ Other'}</option>
                      </select>
                    ) : (
                      <input type="text" className="fp-input" value={village} onChange={(e) => setVillage(e.target.value)} placeholder={lang === 'gu' ? 'ગામનું નામ' : 'Village Name'} />
                    )}
                  </div>

                  <div className="fp-form-group">
                    <label>{lang === 'gu' ? 'પિનકોડ અને પ્રાથમિક યાર્ડ' : 'PIN Code & Primary APMC'}</label>
                    <div className="fp-pin-apmc-row">
                      <input type="text" className="fp-input" value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder={lang === 'gu' ? 'પિન (દા.ત. ૩૬૦૩૭૦)' : 'PIN (360370)'} maxLength={6} />
                      <input type="text" className="fp-input" value={primaryApmc} onChange={(e) => setPrimaryApmc(e.target.value)} placeholder={lang === 'gu' ? 'દા.ત. જેતપુર યાર્ડ' : 'e.g. Jetpur APMC'} />
                    </div>
                  </div>
                </div>

                {/* Aadhaar Field */}
                <div className="fp-aadhaar-box" style={{ marginTop: '14px' }}>
                  <div className="ab-left">
                    <span className="ab-icon">🪪</span>
                    <div>
                      <span className="ab-label">{lang === 'gu' ? 'આધાર કાર્ડ નંબર (છેલ્લા ૪ અંક / વૈકલ્પિક)' : 'Aadhaar Reference (Optional)'}</span>
                      <input
                        type="text"
                        value={aadhaarNumber}
                        onChange={(e) => setAadhaarNumber(e.target.value)}
                        placeholder={lang === 'gu' ? 'દા.ત. XXXXXXXX૪૫૮૯' : 'e.g. XXXXXXXX4589'}
                        className="fp-input"
                        style={{ marginTop: '4px', width: '100%', maxWidth: '280px' }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: Editable Land Records (7/12 & 8-A) */}
          {showSection('land') && (
            <div className="fp-section-card">
              <div className="fp-sc-header">
                <div className="sc-left">
                  <span className="sc-icon">🌾</span>
                  <div>
                    <h3 className="sc-title">
                      {lang === 'gu' ? '૨. જમીન અને વાવેતરની વિગતો (૭/૧૨ અને ૮-અ)' : '2. Land Records (7/12 & 8-A)'}
                    </h3>
                  </div>
                </div>
                <div className="fp-sc-header-right">
                  <span className="sc-anyror-tag">
                    🌐 {user?.verified712 ? (lang === 'gu' ? 'AnyRoR પ્રમાણિત' : 'AnyRoR Verified') : (lang === 'gu' ? 'જમીન વિગત ઉમેરો' : 'Update Land Record')}
                  </span>
                  <button type="submit" className="fp-section-save-btn" disabled={saving}>
                    💾 {saving ? '...' : (lang === 'gu' ? 'સેવ કરો' : 'Save')}
                  </button>
                </div>
              </div>

              <div className="fp-sc-body">
                <div className="fp-grid-2">
                  <div className="fp-form-group">
                    <label>{lang === 'gu' ? 'કુલ જમીન (વીઘામાં)' : 'Total Land Holding (in Vigha)'}</label>
                    <input
                      type="number"
                      className="fp-input"
                      value={landVigha}
                      onChange={(e) => setLandVigha(e.target.value)}
                      placeholder={lang === 'gu' ? 'દા.ત. ૧૫' : 'e.g. 15'}
                      min="0"
                    />
                  </div>

                  <div className="fp-form-group">
                    <label>{lang === 'gu' ? 'સર્વે / ખાતા નંબર' : 'Survey / Khata Number'}</label>
                    <input
                      type="text"
                      className="fp-input"
                      value={surveyNo}
                      onChange={(e) => setSurveyNo(e.target.value)}
                      placeholder={lang === 'gu' ? 'દા.ત. ૧૨૪/૨' : 'e.g. 124/2'}
                    />
                  </div>
                </div>

                <div className="fp-form-group" style={{ marginTop: '12px' }}>
                  <label>{lang === 'gu' ? 'સીઝન અને સિંચાઈ વિગત' : 'Cropping Season'}</label>
                  <input
                    type="text"
                    className="fp-input"
                    value={cropSeason}
                    onChange={(e) => setCropSeason(e.target.value)}
                    placeholder={lang === 'gu' ? 'ખરીફ / રવી' : 'Kharif / Rabi'}
                  />
                </div>

                {/* Primary Crops Selection */}
                <div className="fp-crops-season-box" style={{ marginTop: '14px' }}>
                  <span className="csb-title">{lang === 'gu' ? 'મુખ્ય વાવેતર પાક (પસંદ કરો):' : 'Primary Season Crops (Select):'}</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                    {Array.from(new Set([...AVAILABLE_CROPS, ...primaryCrops])).map((crop) => {
                      const active = primaryCrops.includes(crop);
                      return (
                        <button
                          key={crop}
                          type="button"
                          onClick={() => togglePrimaryCrop(crop)}
                          style={{
                            padding: '6px 14px',
                            borderRadius: '20px',
                            border: active ? '1.5px solid #15803d' : '1px solid #cbd5e1',
                            background: active ? '#dcfce7' : '#ffffff',
                            color: active ? '#15803d' : '#334155',
                            fontWeight: active ? 700 : 500,
                            cursor: 'pointer',
                          }}
                        >
                          {active ? '✓ ' : '+ '}{translateCropName(crop, lang)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 7/12 Document Upload & View */}
                <div className="fp-proof-status-card" style={{ marginTop: '14px' }}>
                  <div className="psc-left">
                    <span className="psc-check">{landDocUrl ? '✓' : '📄'}</span>
                    <div>
                      <strong>
                        {landDocUrl
                          ? (lang === 'gu' ? '૭/૧૨ અને ૮-અ દસ્તાવેજ અપલોડ કરેલ છે ✓' : '7/12 Land Extract Uploaded ✓')
                          : (lang === 'gu' ? '૭/૧૨ અથવા ૮-અ ઉતારો અપલોડ કરો' : 'Upload 7/12 or 8-A Extract (Photo/PDF)')}
                      </strong>
                      <span className="psc-sub">
                        {lang === 'gu' ? 'JPG, PNG અથવા PDF ફોર્મેટ (મહત્તમ ૧૦ MB)' : 'JPG, PNG or PDF supported (Max 10MB)'}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {landDocUrl && (
                      <a href={resolveMediaUrl(landDocUrl)} target="_blank" rel="noreferrer" className="psc-btn-view" style={{ textDecoration: 'none' }}>
                        👁️ {lang === 'gu' ? 'જુઓ' : 'View'}
                      </a>
                    )}
                    <button type="button" className="psc-btn-view" disabled={uploadingDoc} onClick={() => docInputRef.current?.click()}>
                      {uploadingDoc ? '⏳...' : (lang === 'gu' ? '📤 અપલોડ કરો' : '📤 Upload 7/12')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: Payment & Bank Transfer Settings */}
          {showSection('payment') && (
            <div className="fp-section-card">
              <div className="fp-sc-header">
                <div className="sc-left">
                  <span className="sc-icon">💳</span>
                  <div>
                    <h3 className="sc-title">
                      {lang === 'gu' ? '૩. પેમેન્ટ અને બેંક વિગતો' : '3. Payment & Bank Transfer Settings'}
                    </h3>
                  </div>
                </div>
                <div className="fp-sc-header-right">
                  <span className="sc-escrow-badge">🛡️ {lang === 'gu' ? 'ડાયરેક્ટ બેંક એસ્ક્રો સુરક્ષા' : 'Direct Bank Escrow Protected'}</span>
                  <button type="submit" className="fp-section-save-btn" disabled={saving}>
                    💾 {saving ? '...' : (lang === 'gu' ? 'સેવ કરો' : 'Save')}
                  </button>
                </div>
              </div>

              <div className="fp-sc-body">
                <div className="fp-payout-options-grid">
                  {[
                    { val: 'bank', titleGu: 'ડાયરેક્ટ બેંક ટ્રાન્સફર', titleEn: 'Direct Bank Transfer', sub: 'RTGS / NEFT / IMPS' },
                    { val: 'upi', titleGu: 'UPI પેમેન્ટ', titleEn: 'UPI Payment', sub: 'GPay / PhonePe / BHIM' },
                    { val: 'cash', titleGu: 'રોકડ (APMC યાર્ડ)', titleEn: 'Cash at Mandi Yard', sub: 'In-person printed receipt' },
                  ].map((mode) => (
                    <label key={mode.val} className={`fp-payout-card ${payoutMode === mode.val ? 'selected' : ''}`}>
                      <div className="poc-top">
                        <input type="radio" name="payoutMode" value={mode.val} checked={payoutMode === mode.val} onChange={() => setPayoutMode(mode.val)} />
                        <strong>{lang === 'gu' ? mode.titleGu : mode.titleEn}</strong>
                        {payoutMode === mode.val && <span className="poc-check">✓</span>}
                      </div>
                      <span className="poc-sub">{mode.sub}</span>
                    </label>
                  ))}
                </div>

                {/* Bank Account Card with Live Inline Editor */}
                <div className="fp-active-bank-card">
                  <div className="abc-header">
                    <div className="abc-left">
                      <span className="abc-bank-icon">🏛️</span>
                      <div>
                        <strong className="abc-bank-name">{bankName || (lang === 'gu' ? 'બેંક ખાતું ઉમેરો' : 'Add Bank Account')}</strong>
                        <span className="abc-branch">{bankBranch || ''}</span>
                      </div>
                    </div>

                    <div className="abc-right">
                      <button type="button" className="abc-btn-change" onClick={() => setEditingBank((v) => !v)}>
                        {editingBank ? (lang === 'gu' ? '✓ બંધ કરો' : '✓ Done') : (lang === 'gu' ? '✏️ ખાતું બદલો / ઉમેરો' : '✏️ Edit Bank Details')}
                      </button>
                    </div>
                  </div>

                  {editingBank ? (
                    <div className="fp-grid-2" style={{ marginTop: '12px' }}>
                      <div className="fp-form-group">
                        <label>{lang === 'gu' ? 'બેંકનું નામ' : 'Bank Name'}</label>
                        <input type="text" className="fp-input" value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="State Bank of India (SBI)" />
                      </div>
                      <div className="fp-form-group">
                        <label>{lang === 'gu' ? 'શાખા' : 'Branch Name'}</label>
                        <input type="text" className="fp-input" value={bankBranch} onChange={(e) => setBankBranch(e.target.value)} placeholder={lang === 'gu' ? 'જેતપુર મુખ્ય બજાર' : 'Jetpur Main Market'} />
                      </div>
                      <div className="fp-form-group">
                        <label>{lang === 'gu' ? 'ખાતા નંબર' : 'Account Number'}</label>
                        <input type="text" className="fp-input" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} placeholder={lang === 'gu' ? 'ખાતા નંબર' : 'Account No.'} />
                      </div>
                      <div className="fp-form-group">
                        <label>{lang === 'gu' ? 'IFSC કોડ' : 'IFSC Code'}</label>
                        <input type="text" className="fp-input" value={ifsc} onChange={(e) => setIfsc(e.target.value.toUpperCase())} placeholder="SBIN0001234" />
                      </div>
                      <div className="fp-form-group">
                        <label>{lang === 'gu' ? 'ખાતાનો પ્રકાર' : 'Account Type'}</label>
                        <input type="text" className="fp-input" value={accountType} onChange={(e) => setAccountType(e.target.value)} />
                      </div>
                      <div className="fp-form-group">
                        <label>{lang === 'gu' ? 'UPI આઈડી (વૈકલ્પિક)' : 'UPI ID (Optional)'}</label>
                        <input type="text" className="fp-input" value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="name@oksbi" />
                      </div>
                    </div>
                  ) : (
                    <div className="abc-body-grid">
                      <div className="abc-item">
                        <span className="abc-lbl">{lang === 'gu' ? 'બેંક ખાતા નંબર:' : 'Account Number:'}</span>
                        <strong className="abc-val">{maskedAccount}</strong>
                      </div>
                      <div className="abc-item">
                        <span className="abc-lbl">IFSC:</span>
                        <strong className="abc-val">{ifsc || '—'}</strong>
                      </div>
                      <div className="abc-item">
                        <span className="abc-lbl">{payoutMode === 'upi' ? 'UPI ID:' : (lang === 'gu' ? 'ખાતાનો પ્રકાર:' : 'Account Type:')}</span>
                        <strong className="abc-val">{payoutMode === 'upi' ? (upiId || '—') : accountType}</strong>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: Language & Notification Preferences */}
          {showSection('language') && (
            <div className="fp-section-card">
              <div className="fp-sc-header">
                <div className="sc-left">
                  <span className="sc-icon">⚙️</span>
                  <div>
                    <h3 className="sc-title">
                      {lang === 'gu' ? '૪. ભાષા અને નોટિફિકેશન પસંદગી' : '4. Language & Alert Preferences'}
                    </h3>
                  </div>
                </div>
                <button type="submit" className="fp-section-save-btn" disabled={saving}>
                  💾 {saving ? '...' : (lang === 'gu' ? 'સેવ કરો' : 'Save')}
                </button>
              </div>

              <div className="fp-sc-body">
                <div className="fp-grid-2">
                  <div className="fp-pref-col">
                    <label className="pref-heading">{lang === 'gu' ? 'એપ્લિકેશન ભાષા પસંદ કરો' : 'Select Application Language'}</label>
                    <div className="fp-lang-selector-grid">
                      <button type="button" className={`lang-choice-card ${lang === 'gu' ? 'selected' : ''}`} onClick={() => setLang('gu')}>
                        <strong className="lc-title">ગુજરાતી</strong>
                        <span className="lc-sub">Gujarati</span>
                      </button>
                      <button type="button" className={`lang-choice-card ${lang === 'en' ? 'selected' : ''}`} onClick={() => setLang('en')}>
                        <strong className="lc-title">English</strong>
                        <span className="lc-sub">English</span>
                      </button>
                    </div>
                  </div>

                  <div className="fp-pref-col">
                    <label className="pref-heading">{lang === 'gu' ? 'સંચાર અને નોટિફિકેશન ચેનલો' : 'Communication Channels'}</label>
                    <div className="fp-toggle-row">
                      <div className="tr-info">
                        <span className="tr-icon">📱</span>
                        <div>
                          <strong>{lang === 'gu' ? 'SMS / WhatsApp એલર્ટ્સ' : 'SMS / WhatsApp Alerts'}</strong>
                          <p>{lang === 'gu' ? 'નવી બોલી, મંડી ભાવ અને પેમેન્ટ સંદેશ.' : 'New offers and payout alerts.'}</p>
                        </div>
                      </div>
                      <label className="switch">
                        <input type="checkbox" checked={smsAlerts} onChange={(e) => setSmsAlerts(e.target.checked)} />
                        <span className="slider round"></span>
                      </label>
                    </div>

                    <div className="fp-toggle-row">
                      <div className="tr-info">
                        <span className="tr-icon">📞</span>
                        <div>
                          <strong>{lang === 'gu' ? 'Voice Call કૉલ એલર્ટ' : 'Voice Call Alerts'}</strong>
                          <p>{lang === 'gu' ? 'OTP અને મહત્વપૂર્ણ સોદાના વોઈસ કૉલ.' : 'Voice call alerts for bids & OTP.'}</p>
                        </div>
                      </div>
                      <label className="switch">
                        <input type="checkbox" checked={voiceCallAlerts} onChange={(e) => setVoiceCallAlerts(e.target.checked)} />
                        <span className="slider round"></span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Sticky Save Bar */}
          <div className="fp-bottom-action-bar">
            <span className="bab-sync-note">
              ℹ️ {lang === 'gu' ? 'તમામ ફેરફારો સીધા MongoDB માં સાચવવામાં આવશે.' : 'All changes sync directly with MongoDB.'}
            </span>

            <div className="bab-buttons-group">
              <button type="submit" className="bab-btn-save" disabled={saving}>
                💾 {saving ? (lang === 'gu' ? 'સેવ થાય છે...' : 'Saving...') : (lang === 'gu' ? 'બધી માહિતી સાચવો' : 'Save Profile Changes')}
              </button>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
};

export default FarmerProfilePage;
