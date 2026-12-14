import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { getUserProfile, updateProfile, depositEscrow, uploadSingleFile } from '../../services/api';
import { useGujaratLocation } from '../../hooks/useGujaratLocation';
import { getDistrictLabel, getTalukaLabel } from '../../data/gujaratLocations';
import {
  CROP_OPTIONS,
  WEIGHT_UNITS,
  getWeightUnitLabel,
  convertToQuintals,
  formatEquivalentWeights,
  translateCropName,
  resolveMediaUrl,
} from '../../utils/cropConstants';
import { formatDigits, formatNumber, formatPrice, cleanNumericInput } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import './TraderProfileSettings.css';

const BUSINESS_TYPES = [
  { val: 'Proprietorship', gu: 'પ્રોપરાઇટરશીપ (એકલ માલિકી)', en: 'Sole Proprietorship' },
  { val: 'Partnership', gu: 'ભાગીદારી પેઢી', en: 'Partnership Firm' },
  { val: 'Private Limited (Pvt. Ltd.)', gu: 'પ્રાઇવેટ લિમિટેડ', en: 'Private Limited (Pvt. Ltd.)' },
  { val: 'LLP', gu: 'એલએલપી કંપની', en: 'Limited Liability Partnership (LLP)' },
  { val: 'FPO / Cooperative', gu: 'સહકારી મંડળી', en: 'FPO / Cooperative Society' },
];

const POPULAR_CROP_KEYS = [
  'Cotton',
  'Groundnut',
  'Cumin',
  'Wheat',
  'Sesame',
  'Castor',
  'Mustard',
  'Onion',
  'Chickpea (Chana)',
  'Pigeon Pea (Tuver)',
  'Garlic (Dry)',
  'Fennel',
];

const maskMobile = (mobile, isGu) => {
  const digits = String(mobile || '').replace(/\D/g, '');
  if (!digits) return isGu ? 'રજિસ્ટર્ડ નથી' : 'Not registered';
  const last4 = digits.slice(-4);
  const masked = `+91 ••••••${last4}`;
  return formatDigits(masked, isGu);
};

const maskAccount = (acc, isGu) => {
  const s = String(acc || '').trim();
  if (!s) return isGu ? 'સેટ કરેલ નથી' : 'Not configured';
  const last4 = s.slice(-4);
  return formatDigits(`••••••••${last4}`, isGu);
};

export default function TraderProfileSettings() {
  const { lang } = useLanguage();
  const { user, updateUser } = useAuth();
  const isGu = lang === 'gu';

  const apmcInputRef = useRef(null);
  const gstInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState('');
  const [editMode, setEditMode] = useState(false);

  // Core firm & user profile state (zero fake defaults)
  const [companyName, setCompanyName] = useState(user?.companyName || user?.name || '');
  const [companyNameEn, setCompanyNameEn] = useState(user?.companyNameEn || user?.nameEn || '');
  const [proprietor, setProprietor] = useState(user?.proprietor || user?.name || '');
  const [proprietorEn, setProprietorEn] = useState(user?.proprietorEn || user?.nameEn || '');
  const [businessType, setBusinessType] = useState(user?.businessType || 'Proprietorship');
  const [gstNumber, setGstNumber] = useState(user?.gstNumber || '');
  const [panNumber, setPanNumber] = useState(user?.panNumber || '');
  const [apmcLicense, setApmcLicense] = useState(user?.apmcLicense || '');
  const [apmcValidity, setApmcValidity] = useState(user?.apmcValidity || '');
  const [licensedMandis, setLicensedMandis] = useState(user?.licensedMandis || '');
  const [address, setAddress] = useState(user?.address || '');
  const [addressEn, setAddressEn] = useState(user?.addressEn || '');

  // Commodities & capacity
  const [commodities, setCommodities] = useState(
    Array.isArray(user?.commodities) && user.commodities.length > 0
      ? user.commodities
      : Array.isArray(user?.commoditiesEn)
      ? user.commoditiesEn
      : []
  );
  const [customCropPick, setCustomCropPick] = useState('');
  const [dailyCapacityQtl, setDailyCapacityQtl] = useState(user?.dailyCapacityQtl ?? 500);
  const [capacityUnit, setCapacityUnit] = useState('quintal');

  // Documents
  const [apmcLicenseDocUrl, setApmcLicenseDocUrl] = useState(user?.apmcLicenseDocUrl || '');
  const [gstDocUrl, setGstDocUrl] = useState(user?.gstDocUrl || '');

  // Infrastructure switches
  const [infraWeighbridge, setInfraWeighbridge] = useState(Boolean(user?.infrastructure?.weighbridge50T));
  const [infraMoistureLab, setInfraMoistureLab] = useState(Boolean(user?.infrastructure?.moistureLab));
  const [infraRestLounge, setInfraRestLounge] = useState(Boolean(user?.infrastructure?.restLounge));

  // Bank & Escrow
  const [bankName, setBankName] = useState(user?.bankAccount?.bankName || '');
  const [accountNumber, setAccountNumber] = useState(user?.bankAccount?.accountNumber || '');
  const [ifsc, setIfsc] = useState(user?.bankAccount?.ifsc || '');
  const [branch, setBranch] = useState(user?.bankAccount?.branch || '');
  const [upiId, setUpiId] = useState(user?.bankAccount?.upiId || '');
  const [escrowBalance, setEscrowBalance] = useState(Number(user?.escrowBalance || 0));

  // Alert Channels
  const [whatsappAlert, setWhatsappAlert] = useState(user?.alertChannels?.whatsapp ?? true);
  const [smsAlert, setSmsAlert] = useState(user?.alertChannels?.sms ?? true);

  // Meta
  const [mobileNum, setMobileNum] = useState(user?.mobile || '');
  const [isVerified, setIsVerified] = useState(Boolean(user?.isVerified));
  const [villageGuVal, setVillageGuVal] = useState(user?.villageGu || '');

  // Location Hook
  const {
    district,
    setDistrict,
    taluka,
    setTaluka,
    village,
    setVillage,
    syncLocation,
    handleVillageSelect,
    villageOptions,
    loadingVillages,
    isManualVillage,
    districtOptions,
    talukaOptions,
  } = useGujaratLocation({
    initialDistrict: user?.district || 'Rajkot',
    initialTaluka: user?.taluka || 'Rajkot',
    initialVillage: user?.village || '',
  });

  // Modals
  const [showEscrowModal, setShowEscrowModal] = useState(false);
  const [escrowDepositAmt, setEscrowDepositAmt] = useState('100000');
  const [depositing, setDepositing] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const hydrateFromUser = (u) => {
    if (!u) return;
    setCompanyName(u.companyName || u.name || '');
    setCompanyNameEn(u.companyNameEn || u.nameEn || u.name || '');
    setProprietor(u.proprietor || u.name || '');
    setProprietorEn(u.proprietorEn || u.nameEn || u.name || '');
    setBusinessType(u.businessType || 'Proprietorship');
    setGstNumber(u.gstNumber || '');
    setPanNumber(u.panNumber || '');
    setApmcLicense(u.apmcLicense || '');
    setApmcValidity(u.apmcValidity || '');
    setLicensedMandis(u.licensedMandis || '');
    setAddress(u.address || '');
    setAddressEn(u.addressEn || '');
    setCommodities(
      Array.isArray(u.commoditiesEn) && u.commoditiesEn.length > 0
        ? u.commoditiesEn
        : Array.isArray(u.commodities)
        ? u.commodities
        : []
    );
    setDailyCapacityQtl(Number(u.dailyCapacityQtl ?? 500));
    setApmcLicenseDocUrl(u.apmcLicenseDocUrl || '');
    setGstDocUrl(u.gstDocUrl || '');
    setInfraWeighbridge(Boolean(u.infrastructure?.weighbridge50T));
    setInfraMoistureLab(Boolean(u.infrastructure?.moistureLab));
    setInfraRestLounge(Boolean(u.infrastructure?.restLounge));
    setBankName(u.bankAccount?.bankName || '');
    setAccountNumber(u.bankAccount?.accountNumber || '');
    setIfsc(u.bankAccount?.ifsc || '');
    setBranch(u.bankAccount?.branch || '');
    setUpiId(u.bankAccount?.upiId || '');
    setEscrowBalance(Number(u.escrowBalance || 0));
    setWhatsappAlert(u.alertChannels?.whatsapp ?? true);
    setSmsAlert(u.alertChannels?.sms ?? true);
    setMobileNum(u.mobile || '');
    setIsVerified(Boolean(u.isVerified));
    setVillageGuVal(u.villageGu || '');
    if (u.district || u.taluka || u.village !== undefined) {
      syncLocation(u.district || 'Rajkot', u.taluka || 'Rajkot', u.village || '');
    }
  };

  useEffect(() => {
    let active = true;
    const fetchProfile = async () => {
      try {
        const res = await getUserProfile();
        const u = res.data?.user;
        if (active && u) {
          hydrateFromUser(u);
          updateUser(u);
        }
      } catch {
        toast.error(isGu ? 'પ્રોફાઇલ લોડ કરવામાં નિષ્ફળતા' : 'Failed to load profile from server');
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchProfile();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleCommodity = (cropEn) => {
    setCommodities((prev) =>
      prev.includes(cropEn) ? prev.filter((c) => c !== cropEn) : [...prev, cropEn]
    );
  };

  const handleAddCustomCrop = (val) => {
    setCustomCropPick('');
    if (!val) return;
    setCommodities((prev) => (prev.includes(val) ? prev : [...prev, val]));
  };

  const handleUploadDoc = async (file, type) => {
    if (!file) return;
    try {
      setUploadingDoc(type);
      const res = await uploadSingleFile(file, 'documents');
      const uploadedUrl = res.data?.url || res.data?.fileUrl || '';
      if (!uploadedUrl) throw new Error('No file URL returned');
      if (type === 'apmc') setApmcLicenseDocUrl(uploadedUrl);
      if (type === 'gst') setGstDocUrl(uploadedUrl);

      // Immediately persist doc URL to MongoDB
      const patch = type === 'apmc' ? { apmcLicenseDocUrl: uploadedUrl } : { gstDocUrl: uploadedUrl };
      const updRes = await updateProfile(patch);
      if (updRes.data?.user) {
        updateUser(updRes.data.user);
      }
      toast.success(
        isGu ? 'દસ્તાવેજ સફળતાપૂર્વક અપલોડ અને સેવ થયો!' : 'Document uploaded and saved!'
      );
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'અપલોડ નિષ્ફળ ગયો' : 'Upload failed'));
    } finally {
      setUploadingDoc('');
    }
  };

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      const selectedVillageObj = villageOptions.find(
        (v) => v.en?.toLowerCase() === String(village || '').trim().toLowerCase()
      );
      const resolvedVillageGu = selectedVillageObj?.gu || villageGuVal || village;

      const commoditiesGuList = commodities.map((c) => translateCropName(c, 'gu'));

      const payload = {
        companyName: companyName.trim(),
        companyNameEn: (companyNameEn || companyName).trim(),
        proprietor: proprietor.trim(),
        proprietorEn: (proprietorEn || proprietor).trim(),
        businessType,
        gstNumber: gstNumber.trim().toUpperCase(),
        panNumber: panNumber.trim().toUpperCase(),
        apmcLicense: apmcLicense.trim(),
        apmcValidity: apmcValidity.trim(),
        licensedMandis: licensedMandis.trim(),
        district,
        taluka,
        village: village.trim(),
        villageGu: resolvedVillageGu,
        address: address.trim(),
        addressEn: (addressEn || address).trim(),
        commodities: commoditiesGuList,
        commoditiesEn: commodities,
        dailyCapacityQtl: Math.max(0, Math.round(convertToQuintals(dailyCapacityQtl, capacityUnit))),
        apmcLicenseDocUrl,
        gstDocUrl,
        infrastructure: {
          weighbridge50T: infraWeighbridge,
          moistureLab: infraMoistureLab,
          restLounge: infraRestLounge,
        },
        bankAccount: {
          bankName: bankName.trim(),
          accountNumber: accountNumber.trim(),
          ifsc: ifsc.trim().toUpperCase(),
          branch: branch.trim(),
          upiId: upiId.trim(),
          accountType: 'Current / RTGS',
        },
        alertChannels: {
          whatsapp: whatsappAlert,
          sms: smsAlert,
          voiceCall: true,
        },
      };

      const res = await updateProfile(payload);
      if (res.data?.user) {
        hydrateFromUser(res.data.user);
        updateUser(res.data.user);
      }
      setEditMode(false);
      toast.success(
        isGu
          ? 'વેપારી પ્રોફાઇલ અને APMC વિગતો MongoDB માં સેવ થઈ ગઈ!'
          : 'Trader profile and APMC settings saved to MongoDB!',
        { duration: 3500 }
      );
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'સેવ કરવામાં ભૂલ થઈ' : 'Failed to save profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleDepositEscrow = async (e) => {
    e.preventDefault();
    const amt = Number(escrowDepositAmt) || 0;
    if (amt <= 0) {
      toast.error(isGu ? 'માન્ય રકમ દાખલ કરો' : 'Enter a valid amount');
      return;
    }
    try {
      setDepositing(true);
      const res = await depositEscrow(amt);
      const newBal = res.data?.escrowBalance ?? escrowBalance + amt;
      setEscrowBalance(newBal);
      if (res.data?.user) updateUser(res.data.user);
      setShowEscrowModal(false);
      toast.success(
        isGu
          ? `${formatPrice(amt, true)} એસ્કો બેલેન્સમાં જમા થયા!`
          : `${formatPrice(amt, false)} deposited to Escrow balance!`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'ડિપોઝિટ નિષ્ફળ ગઈ' : 'Escrow deposit failed'));
    } finally {
      setDepositing(false);
    }
  };

  const displayFirmName = formatDigits(
    isGu
      ? companyName || companyNameEn || 'તમારી પેઢીનું નામ ઉમેરો'
      : companyNameEn || companyName || 'Set Company Name',
    isGu
  );
  const displayProprietor = formatDigits(
    isGu
      ? proprietor || proprietorEn || 'પ્રોપરાઇટરનું નામ સેટ કરો'
      : proprietorEn || proprietor || 'Set Proprietor Name',
    isGu
  );
  const displayBusinessType =
    BUSINESS_TYPES.find((b) => b.val === businessType)?.[isGu ? 'gu' : 'en'] || businessType;

  const districtLabel = getDistrictLabel(district, lang);
  const talukaLabel = getTalukaLabel(taluka, district, lang);
  const villageDisplay = isGu ? villageGuVal || village : village;
  const fullLocationLine = [villageDisplay, talukaLabel, districtLabel].filter(Boolean).join(', ');
  const displayAddress = isGu
    ? address || fullLocationLine || 'પ્લાન્ટ / ઓફિસ સરનામું ઉમેરો'
    : addressEn || address || fullLocationLine || 'Add plant / warehouse address';

  const capacityTag =
    convertToQuintals(dailyCapacityQtl, capacityUnit) >= 1000
      ? isGu
        ? 'હાઇ-વોલ્યુમ બલ્ક ખરીદદાર'
        : 'High-Volume Bulk Buyer'
      : isGu
      ? 'પ્રમાણિત APMC વેપારી'
      : 'Verified APMC Trader';

  if (loading) {
    return (
      <div className="trader-profile-page">
        <div className="profile-main-container" style={{ padding: '48px 16px', textAlign: 'center' }}>
          <p style={{ fontSize: 16, fontWeight: 700, color: '#15803d' }}>
            {isGu ? 'વેપારી પ્રોફાઇલ લોડ થઈ રહી છે...' : 'Loading trader business profile...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="trader-profile-page">
      {/* Top Breadcrumb Strip */}
      <div className="profile-breadcrumb-strip">
        <div className="profile-breadcrumb-container">
          <span className="profile-breadcrumb-text">
            {isGu
              ? 'બજાર પેજ > વેપારી પેનલ > બિઝનેસ પ્રોફાઇલ અને APMC સેટિંગ્સ'
              : 'Marketplace > Trader Desk > Business Profile & APMC Settings'}
          </span>
          <span className="profile-live-sync-badge">
            ● {isGu ? 'લાઇવ MongoDB સિંક સક્રિય' : 'Live MongoDB Sync Active'}
          </span>
        </div>
      </div>

      <div className="profile-main-container">
        {/* Page Header Bar */}
        <div className="profile-header-bar">
          <div className="profile-header-left">
            <h1 className="profile-main-title">
              {isGu ? 'વેપારી બિઝનેસ પ્રોફાઇલ અને વેરિફિકેશન' : 'Trader Business Profile & APMC Settings'}
            </h1>
            <p className="profile-main-subtitle">
              {isGu
                ? 'તમારી પેઢીની માહિતી, APMC લાયસન્સ, GSTIN, પાક પસંદગી અને બેંક વિગતો અહીં અપડેટ કરો.'
                : 'Manage firm credentials, APMC mandi license, GSTIN compliance, commodities, and escrow account.'}
            </p>
          </div>
          <div className="profile-header-right">
            <span className="license-status-badge">
              {isVerified
                ? isGu
                  ? '🛡️ ચકાસાયેલ APMC વેપારી'
                  : '🛡️ Verified APMC Trader'
                : isGu
                ? '📋 પ્રોફાઇલ વિગતો પૂર્ણ કરો'
                : '📋 Complete Profile Details'}
            </span>
            <button
              type="button"
              className="tp-edit-toggle-btn"
              onClick={() => setEditMode((prev) => !prev)}
            >
              {editMode
                ? isGu
                  ? '✕ સંપાદન બંધ કરો'
                  : '✕ Close Edit'
                : isGu
                ? '✏️ પ્રોફાઇલ સુધારો'
                : '✏️ Edit Business Info'}
            </button>
          </div>
        </div>

        {/* Company Main Banner Card */}
        <div className="company-banner-card">
          <div className="company-banner-left">
            <div className="company-avatar-box">
              <span className="company-factory-icon">🏭</span>
            </div>
            <div className="company-banner-info">
              <h2 className="company-name">{displayFirmName}</h2>
              <div className="proprietor-name">
                👤 {isGu ? 'સંચાલક / પ્રોપરાઇટર:' : 'Proprietor / Director:'}{' '}
                <strong>{displayProprietor}</strong>
              </div>
              <div className="license-tagline-badge">
                ✓{' '}
                {apmcLicense
                  ? `${isGu ? 'APMC લાયસન્સ:' : 'APMC License:'} ${formatDigits(apmcLicense, isGu)}`
                  : isGu
                  ? 'APMC લાયસન્સ નંબર ઉમેરો'
                  : 'Add APMC License Number'}
              </div>
            </div>
          </div>

          <div className="company-banner-right">
            <div className="gstin-box">
              <span className="gstin-label">{isGu ? 'GSTIN નંબર' : 'GSTIN Number'}</span>
              <div className="gstin-val-row">
                <span className="gstin-number">
                  {gstNumber ? formatDigits(gstNumber, isGu) : isGu ? 'દાખલ કરેલ નથી' : 'Not Added'}
                </span>
                {gstNumber && (
                  <span className="gstin-active-tag">{isGu ? 'સક્રિય' : 'Active'}</span>
                )}
              </div>
            </div>
            <div className="address-box">
              <span className="address-label">
                {isGu ? 'પ્રક્રિયા પ્લાન્ટ અને વેરહાઉસ સરનામું' : 'Plant / Warehouse Address & Location'}
              </span>
              <p className="address-text">📍 {formatDigits(displayAddress, isGu)}</p>
            </div>
          </div>
        </div>

        {/* Inline Full Edit Drawer Card (when Edit Mode active) */}
        {editMode && (
          <div className="profile-section-card tp-edit-card">
            <div className="section-card-header">
              <div className="section-header-title">
                <div className="section-icon-box green-icon-box">✏️</div>
                <h3>
                  {isGu
                    ? 'પેઢી, સ્થાન અને APMC લાયસન્સ વિગતો સુધારો'
                    : 'Edit Firm, Location & APMC License Credentials'}
                </h3>
              </div>
              <button
                type="button"
                className="save-changes-btn"
                onClick={handleSaveProfile}
                disabled={saving}
              >
                {saving
                  ? isGu
                    ? 'સેવ થાય છે...'
                    : 'Saving...'
                  : isGu
                  ? '💾 ફેરફારો સેવ કરો'
                  : '💾 Save Changes'}
              </button>
            </div>

            <div className="section-card-body">
              <div className="tp-edit-grid-2">
                <div className="form-group">
                  <label>{isGu ? 'પેઢીનું નામ (ગુજરાતીમાં) *' : 'Firm / Company Name (Primary) *'}</label>
                  <input
                    type="text"
                    className="tp-form-input"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder={isGu ? 'દા.ત. શ્રી પટેલ એગ્રો ટ્રેડર્સ' : 'e.g. Shree Patel Agro Traders'}
                  />
                </div>
                <div className="form-group">
                  <label>{isGu ? 'પેઢીનું નામ (અંગ્રેજી)' : 'Firm / Company Name (English)'}</label>
                  <input
                    type="text"
                    className="tp-form-input"
                    value={companyNameEn}
                    onChange={(e) => setCompanyNameEn(e.target.value)}
                    placeholder="e.g. Shree Patel Agro Traders"
                  />
                </div>
                <div className="form-group">
                  <label>{isGu ? 'સંચાલક / પ્રોપરાઇટર નામ (ગુજરાતી)' : 'Proprietor Name (Local)'}</label>
                  <input
                    type="text"
                    className="tp-form-input"
                    value={proprietor}
                    onChange={(e) => setProprietor(e.target.value)}
                    placeholder={isGu ? 'પૂરું નામ દાખલ કરો' : 'Full proprietor name'}
                  />
                </div>
                <div className="form-group">
                  <label>{isGu ? 'સંચાલક નામ (અંગ્રેજી)' : 'Proprietor Name (English)'}</label>
                  <input
                    type="text"
                    className="tp-form-input"
                    value={proprietorEn}
                    onChange={(e) => setProprietorEn(e.target.value)}
                    placeholder="Full name in English"
                  />
                </div>
                <div className="form-group">
                  <label>{isGu ? 'પેઢીનો પ્રકાર' : 'Business Constitution'}</label>
                  <select
                    className="tp-form-input"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                  >
                    {BUSINESS_TYPES.map((b) => (
                      <option key={b.val} value={b.val}>
                        {isGu ? b.gu : b.en}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>{isGu ? 'GSTIN નંબર' : 'GSTIN Number'}</label>
                  <input
                    type="text"
                    className="tp-form-input"
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                    placeholder="24AABCU9603R1ZM"
                    maxLength={15}
                  />
                </div>
                <div className="form-group">
                  <label>{isGu ? 'પેઢી PAN કાર્ડ નંબર' : 'Firm PAN Number'}</label>
                  <input
                    type="text"
                    className="tp-form-input"
                    value={panNumber}
                    onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                    placeholder="AABCU9603R"
                    maxLength={10}
                  />
                </div>
                <div className="form-group">
                  <label>{isGu ? 'APMC લાયસન્સ નંબર' : 'APMC License Number'}</label>
                  <input
                    type="text"
                    className="tp-form-input"
                    value={apmcLicense}
                    onChange={(e) => setApmcLicense(e.target.value)}
                    placeholder="APMC/RJT/2025/0418"
                  />
                </div>
                <div className="form-group">
                  <label>{isGu ? 'લાયસન્સ માન્યતા તારીખ' : 'License Valid Until'}</label>
                  <input
                    type="text"
                    className="tp-form-input"
                    value={apmcValidity}
                    onChange={(e) => setApmcValidity(e.target.value)}
                    placeholder="31 March 2027"
                  />
                </div>
                <div className="form-group">
                  <label>{isGu ? 'લાયસન્સ ધરાવતા APMC યાર્ડ' : 'Licensed APMC Yards'}</label>
                  <input
                    type="text"
                    className="tp-form-input"
                    value={licensedMandis}
                    onChange={(e) => setLicensedMandis(e.target.value)}
                    placeholder={isGu ? 'દા.ત. રાજકોટ, ગોંડલ, જૂનાગઢ APMC' : 'e.g. Rajkot, Gondal APMC'}
                  />
                </div>
              </div>

              {/* Gujarat 33 Districts Location */}
              <div className="tp-edit-grid-3">
                <div className="form-group">
                  <label>{isGu ? 'જિલ્લો' : 'District'}</label>
                  <select
                    className="tp-form-input"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                  >
                    {districtOptions.map((d) => (
                      <option key={d.val} value={d.val}>
                        {isGu ? d.gu : d.en}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>{isGu ? 'તાલુકો' : 'Taluka'}</label>
                  <select
                    className="tp-form-input"
                    value={taluka}
                    onChange={(e) => setTaluka(e.target.value)}
                  >
                    {talukaOptions.map((t) => (
                      <option key={t.val} value={t.val}>
                        {isGu ? t.gu : t.en}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>{isGu ? 'ગામ / શહેર' : 'Village / City'}</label>
                  {loadingVillages ? (
                    <input className="tp-form-input" disabled value={isGu ? 'લોડ થાય છે...' : 'Loading...'} />
                  ) : isManualVillage || villageOptions.length === 0 ? (
                    <input
                      type="text"
                      className="tp-form-input"
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      placeholder={isGu ? 'ગામ / શહેરનું નામ લખો' : 'Type village or city name'}
                    />
                  ) : (
                    <select
                      className="tp-form-input"
                      value={village}
                      onChange={(e) => handleVillageSelect(e.target.value)}
                    >
                      <option value="">{isGu ? '-- પસંદ કરો --' : '-- Select --'}</option>
                      {villageOptions.map((v) => (
                        <option key={v.en} value={v.en}>
                          {isGu ? v.gu || v.en : v.en}
                        </option>
                      ))}
                      <option value="__OTHER__">{isGu ? 'અન્ય લખો...' : 'Other (Type manually)'}</option>
                    </select>
                  )}
                </div>
              </div>

              <div className="tp-edit-grid-2">
                <div className="form-group">
                  <label>{isGu ? 'પ્લાન્ટ / ઓફિસ સરનામું' : 'Plant / Warehouse Address (Local)'}</label>
                  <input
                    type="text"
                    className="tp-form-input"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={isGu ? 'GIDC / માર્કેટ યાર્ડ / હાઇવે સરનામું' : 'GIDC / APMC / Highway address'}
                  />
                </div>
                <div className="form-group">
                  <label>{isGu ? 'પ્લાન્ટ સરનામું (અંગ્રેજી)' : 'Plant / Warehouse Address (English)'}</label>
                  <input
                    type="text"
                    className="tp-form-input"
                    value={addressEn}
                    onChange={(e) => setAddressEn(e.target.value)}
                    placeholder="Full address in English"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4 Main Grid Sections (2x2) */}
        <div className="profile-grid-sections">
          {/* Section 1: Business & Legal Credentials */}
          <div className="profile-section-card">
            <div className="section-card-header">
              <div className="section-header-title">
                <div className="section-icon-box green-icon-box">🏢</div>
                <h3>{isGu ? 'વિભાગ ૧: બિઝનેસ અને કાનૂની વિગતો' : 'Section 1: Company & Legal Credentials'}</h3>
              </div>
              <span className="section-verified-badge">
                {gstNumber && apmcLicense
                  ? isGu
                    ? 'સંપૂર્ણ માહિતી ✓'
                    : 'Complete ✓'
                  : isGu
                  ? 'અપડેટ કરો'
                  : 'Update Info'}
              </span>
            </div>

            <div className="section-card-body">
              <div className="info-field-row">
                <span className="field-title">{isGu ? 'પેઢીનો પ્રકાર' : 'Business Constitution'}</span>
                <div className="field-display-box">
                  <span>{displayBusinessType}</span>
                  <span className="field-meta-icon">📑</span>
                </div>
              </div>

              <div className="info-field-row">
                <span className="field-title">
                  {isGu ? 'APMC મુખ્ય યાર્ડ અધિકારક્ષેત્ર' : 'Licensed Mandi Yards'}
                </span>
                <div className="field-display-box highlight-mandi">
                  <span>
                    🏛️{' '}
                    {licensedMandis
                      ? formatDigits(licensedMandis, isGu)
                      : fullLocationLine || (isGu ? 'યાર્ડ સેટ કરેલ નથી' : 'Not configured')}
                  </span>
                  <span className="multi-mandi-tag">{districtLabel}</span>
                </div>
              </div>

              <div className="info-field-row">
                <span className="field-title">{isGu ? 'લાયસન્સ માન્યતા મુદત' : 'APMC Validity Date'}</span>
                <div className="field-display-box">
                  <span>
                    📅{' '}
                    {apmcValidity
                      ? formatDigits(apmcValidity, isGu)
                      : isGu
                      ? 'તારીખ ઉમેરેલ નથી'
                      : 'Not specified'}
                  </span>
                  {apmcValidity && (
                    <span className="years-left-tag">{isGu ? 'સક્રિય લાયસન્સ' : 'Valid License'}</span>
                  )}
                </div>
              </div>

              {/* Real Uploaded Document Controls */}
              <div className="info-field-row">
                <span className="field-title">
                  {isGu ? 'અપલોડ કરેલા સત્તાવાર કાગળો' : 'Official KYC Documents'}
                </span>
                <div className="verified-docs-list">
                  <div className="doc-item">
                    <span className="doc-icon">📄</span>
                    <div className="doc-text">
                      <strong>{isGu ? 'APMC લાયસન્સ / PAN' : 'APMC License / PAN'}</strong>
                      <span>
                        {panNumber ? formatDigits(panNumber, isGu) : isGu ? 'PAN ઉમેરો' : 'Add PAN'}
                      </span>
                      <div className="doc-action-links">
                        {apmcLicenseDocUrl && (
                          <a
                            href={resolveMediaUrl(apmcLicenseDocUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="doc-view-link"
                          >
                            {isGu ? 'દસ્તાવેજ જુઓ ↗' : 'View Doc ↗'}
                          </a>
                        )}
                        <button
                          type="button"
                          className="doc-upload-btn"
                          onClick={() => apmcInputRef.current?.click()}
                          disabled={uploadingDoc === 'apmc'}
                        >
                          {uploadingDoc === 'apmc'
                            ? isGu
                              ? 'અપલોડ...'
                              : 'Uploading...'
                            : apmcLicenseDocUrl
                            ? isGu
                              ? 'બદલો'
                              : 'Replace'
                            : isGu
                            ? 'અપલોડ કરો'
                            : 'Upload'}
                        </button>
                        <input
                          ref={apmcInputRef}
                          type="file"
                          accept="image/*,.pdf"
                          style={{ display: 'none' }}
                          onChange={(e) => handleUploadDoc(e.target.files?.[0], 'apmc')}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="doc-item">
                    <span className="doc-icon">📄</span>
                    <div className="doc-text">
                      <strong>{isGu ? 'GSTIN પ્રમાણપત્ર' : 'GSTIN Certificate'}</strong>
                      <span>
                        {gstNumber ? formatDigits(gstNumber, isGu) : isGu ? 'GSTIN ઉમેરો' : 'Add GSTIN'}
                      </span>
                      <div className="doc-action-links">
                        {gstDocUrl && (
                          <a
                            href={resolveMediaUrl(gstDocUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="doc-view-link"
                          >
                            {isGu ? 'દસ્તાવેજ જુઓ ↗' : 'View Doc ↗'}
                          </a>
                        )}
                        <button
                          type="button"
                          className="doc-upload-btn"
                          onClick={() => gstInputRef.current?.click()}
                          disabled={uploadingDoc === 'gst'}
                        >
                          {uploadingDoc === 'gst'
                            ? isGu
                              ? 'અપલોડ...'
                              : 'Uploading...'
                            : gstDocUrl
                            ? isGu
                              ? 'બદલો'
                              : 'Replace'
                            : isGu
                            ? 'અપલોડ કરો'
                            : 'Upload'}
                        </button>
                        <input
                          ref={gstInputRef}
                          type="file"
                          accept="image/*,.pdf"
                          style={{ display: 'none' }}
                          onChange={(e) => handleUploadDoc(e.target.files?.[0], 'gst')}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Procurement Preferences & Facilities */}
          <div className="profile-section-card">
            <div className="section-card-header">
              <div className="section-header-title">
                <div className="section-icon-box orange-icon-box">⚙️</div>
                <h3>
                  {isGu
                    ? 'વિભાગ ૨: ખરીદી પસંદગીઓ અને યાર્ડ સુવિધાઓ'
                    : 'Section 2: Procurement Preferences & Facilities'}
                </h3>
              </div>
              <span className="section-verified-badge audit-badge">
                {isGu ? 'યાર્ડ પ્રોફાઇલ ✓' : 'Yard Profile ✓'}
              </span>
            </div>

            <div className="section-card-body">
              <div className="info-field-row">
                <span className="field-title">
                  {isGu ? 'મુખ્ય ખરીદતા પાક (પસંદ કરો)' : 'Commodities Procured (Tap to toggle)'}
                </span>
                <div className="commodities-chips-row">
                  {POPULAR_CROP_KEYS.map((cropKey) => {
                    const active = commodities.includes(cropKey);
                    return (
                      <button
                        type="button"
                        key={cropKey}
                        className={`comm-chip comm-chip-btn ${active ? 'active' : 'inactive'}`}
                        onClick={() => toggleCommodity(cropKey)}
                      >
                        {active ? '✓ ' : '+ '}
                        {translateCropName(cropKey, lang)}
                      </button>
                    );
                  })}
                  {commodities
                    .filter((c) => !POPULAR_CROP_KEYS.includes(c))
                    .map((extraCrop) => (
                      <button
                        type="button"
                        key={extraCrop}
                        className="comm-chip comm-chip-btn active"
                        onClick={() => toggleCommodity(extraCrop)}
                      >
                        ✓ {translateCropName(extraCrop, lang)} ✕
                      </button>
                    ))}
                </div>
                <select
                  className="tp-form-input"
                  style={{ marginTop: 8 }}
                  value={customCropPick}
                  onChange={(e) => handleAddCustomCrop(e.target.value)}
                >
                  <option value="">
                    {isGu ? '+ અન્ય કોઈ પાક ઉમેરો (૨૨૫+ પાકમાંથી)...' : '+ Add any other crop from catalog...'}
                  </option>
                  {CROP_OPTIONS.map((c) => (
                    <option key={c.id} value={c.nameEn}>
                      {isGu ? c.nameGu : c.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="info-field-row">
                <span className="field-title">
                  {isGu ? 'ઇન-હાઉસ યાર્ડ સુવિધાઓ' : 'Yard Infrastructure'}
                </span>
                <div className="infra-checkboxes-list">
                  <label className="infra-checkbox-item">
                    <input
                      type="checkbox"
                      checked={infraWeighbridge}
                      onChange={(e) => setInfraWeighbridge(e.target.checked)}
                    />
                    <span className="checkbox-custom">✓</span>
                    <div className="checkbox-text">
                      <strong>
                        {isGu ? '૫૦ ટન કમ્પ્યુટરાઇઝ્ડ કાંટો' : '50 Ton Digital Weighbridge'}
                      </strong>
                    </div>
                  </label>

                  <label className="infra-checkbox-item">
                    <input
                      type="checkbox"
                      checked={infraMoistureLab}
                      onChange={(e) => setInfraMoistureLab(e.target.checked)}
                    />
                    <span className="checkbox-custom">✓</span>
                    <div className="checkbox-text">
                      <strong>
                        {isGu ? 'ઇન્સ્ટન્ટ ભેજ માપક લેબ' : 'Instant Moisture Testing Lab'}
                      </strong>
                    </div>
                  </label>

                  <label className="infra-checkbox-item">
                    <input
                      type="checkbox"
                      checked={infraRestLounge}
                      onChange={(e) => setInfraRestLounge(e.target.checked)}
                    />
                    <span className="checkbox-custom">✓</span>
                    <div className="checkbox-text">
                      <strong>
                        {isGu ? 'ખેડૂત અને ડ્રાઇવર વિશ્રામ ભવન' : 'Farmer & Driver Rest Lounge / Canteen'}
                      </strong>
                    </div>
                  </label>
                </div>
              </div>

              <div className="info-field-row">
                <span className="field-title">
                  {isGu ? 'દૈનિક સરેરાશ ખરીદ ક્ષમતા' : 'Daily Intake Capacity (All Weight Units)'}
                </span>
                <div className="capacity-display-row" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <div className="tp-capacity-edit-group">
                    <input
                      type="text"
                      inputMode="decimal"
                      className="tp-form-input tp-capacity-input"
                      value={formatDigits(dailyCapacityQtl, isGu)}
                      onChange={(e) => setDailyCapacityQtl(cleanNumericInput(e.target.value, true))}
                      placeholder={isGu ? 'દા.ત. ૧૦૦' : 'e.g. 100'}
                    />
                    <select
                      className="tp-form-input"
                      style={{ width: 'auto', minWidth: 160 }}
                      value={capacityUnit}
                      onChange={(e) => setCapacityUnit(e.target.value)}
                    >
                      {WEIGHT_UNITS.map((u) => (
                        <option key={u.value} value={u.value}>
                          {isGu ? u.labelGu : u.labelEn}
                        </option>
                      ))}
                    </select>
                    <span className="capacity-val">
                      {formatNumber(dailyCapacityQtl || 0, isGu)} {getWeightUnitLabel(capacityUnit, lang)}{' '}
                      {isGu ? '/ દિવસ' : '/ Day'}
                    </span>
                  </div>
                  <span className="capacity-badge">{capacityTag}</span>
                </div>
                <small style={{ color: '#15803d', fontWeight: 600, display: 'block', marginTop: 4 }}>
                  ⚖️ {formatEquivalentWeights(dailyCapacityQtl || 0, capacityUnit, isGu)}
                </small>
              </div>
            </div>
          </div>

          {/* Section 3: Bank Account & Escrow Wallet */}
          <div className="profile-section-card">
            <div className="section-card-header">
              <div className="section-header-title">
                <div className="section-icon-box blue-icon-box">🏦</div>
                <h3>
                  {isGu
                    ? 'વિભાગ ૩: બેંક ખાતું અને એસ્કો વૉલેટ સેટિંગ્સ'
                    : 'Section 3: Bank Account & Escrow Settlement'}
                </h3>
              </div>
              <span className="section-verified-badge rtgs-badge">
                {accountNumber && ifsc ? (isGu ? 'RTGS તૈયાર' : 'RTGS Ready') : isGu ? 'બાકી' : 'Pending'}
              </span>
            </div>

            <div className="section-card-body">
              <div className="bank-account-card">
                <div className="bank-name-row">
                  <span className="bank-title">
                    {bankName || (isGu ? 'બેંકની વિગતો ઉમેરો' : 'Add Firm Bank Account')}
                  </span>
                  <span className="bank-verified-tag">
                    {accountNumber && ifsc
                      ? isGu
                        ? 'કરંટ એકાઉન્ટ'
                        : 'Current Account'
                      : isGu
                      ? 'સેટઅપ જરૂરી'
                      : 'Setup Required'}
                  </span>
                </div>
                <div className="bank-details-grid">
                  <div>
                    <span className="bank-label">
                      {isGu ? 'કરંટ એકાઉન્ટ નંબર:' : 'Current Account No:'}
                    </span>
                    <span className="bank-val masked-acc">{maskAccount(accountNumber, isGu)}</span>
                  </div>
                  <div>
                    <span className="bank-label">{isGu ? 'IFSC કોડ:' : 'IFSC Code:'}</span>
                    <span className="bank-val">{ifsc ? formatDigits(ifsc, isGu) : isGu ? 'ઉમેરેલ નથી' : 'Not set'}</span>
                  </div>
                </div>

                {/* Always allow quick bank edit */}
                <div className="tp-edit-grid-2" style={{ marginTop: 12 }}>
                  <input
                    type="text"
                    className="tp-form-input"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder={isGu ? 'બેંકનું નામ (દા.ત. SBI / HDFC)' : 'Bank Name (e.g. SBI / HDFC)'}
                  />
                  <input
                    type="text"
                    className="tp-form-input"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder={isGu ? 'એકાઉન્ટ નંબર' : 'Account Number'}
                  />
                  <input
                    type="text"
                    className="tp-form-input"
                    value={ifsc}
                    onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                    placeholder={isGu ? 'IFSC કોડ (દા.ત. SBIN0001234)' : 'IFSC Code (e.g. SBIN0001234)'}
                  />
                  <input
                    type="text"
                    className="tp-form-input"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder={isGu ? 'UPI ID વૈકલ્પિક' : 'UPI ID (Optional)'}
                  />
                </div>
              </div>

              <div className="escrow-balance-card">
                <div className="escrow-header-row">
                  <div>
                    <h4 className="escrow-title">
                      {isGu ? 'એસ્કો ડિપોઝિટ ગેરંટી બેલેન્સ' : 'Escrow Guarantee Deposit Balance'}
                    </h4>
                    <p className="escrow-desc">
                      {isGu
                        ? 'ખેડૂતોને ૨૪ કલાકમાં ઝડપી અને સુરક્ષિત ચૂકવણી માટે અનામત ભંડોળ'
                        : 'Reserve funds for guaranteed 24-hour RTGS settlement to farmers'}
                    </p>
                  </div>
                  <span className="gov-safe-badge">
                    {isGu ? 'સુરક્ષિત વૉલેટ' : 'Escrow Protected'}
                  </span>
                </div>

                <div className="escrow-amount-row">
                  <span className="escrow-big-num">{formatPrice(escrowBalance, isGu)}</span>
                  <button
                    type="button"
                    className="topup-escrow-btn"
                    onClick={() => setShowEscrowModal(true)}
                  >
                    + {isGu ? 'ભંડોળ ઉમેરો' : 'Deposit Funds'}
                  </button>
                </div>

                <p className="escrow-guarantee-note">
                  {isGu
                    ? '✓ આ બેલેન્સ ખેડૂતોમાં વિશ્વાસ અને સોદાના ૧૦૦% પેમેન્ટની ખાતરી આપે છે.'
                    : '✓ This balance guarantees payment assurance and builds instant farmer trust.'}
                </p>
              </div>
            </div>
          </div>

          {/* Section 4: Alert Channels & Notifications */}
          <div className="profile-section-card">
            <div className="section-card-header">
              <div className="section-header-title">
                <div className="section-icon-box red-icon-box">🔔</div>
                <h3>
                  {isGu
                    ? 'વિભાગ ૪: એલર્ટ અને સંપર્ક પ્રાથમિકતા'
                    : 'Section 4: Alert Channels & Notifications'}
                </h3>
              </div>
              <span className="section-verified-badge realtime-badge">
                {isGu ? 'રીઅલ-ટાઇમ ચેનલ્સ' : 'Real-time Channels'}
              </span>
            </div>

            <div className="section-card-body">
              <div className="notification-toggle-item">
                <div className="toggle-text-col">
                  <div className="toggle-title">
                    <span className="wa-icon-green">💬</span>
                    <strong>
                      {isGu
                        ? 'નવો પાક લિસ્ટ થતાં તાત્કાલિક WhatsApp એલર્ટ'
                        : 'Instant WhatsApp Alert on New Crop Listings'}
                    </strong>
                  </div>
                  <p className="toggle-desc">
                    {isGu
                      ? 'જ્યારે તમારા પસંદ કરેલા પાક માર્કેટમાં મુકાય ત્યારે તરત જાણકારી મેળવો.'
                      : 'Get notified whenever crops matching your procurement list go live.'}
                  </p>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={whatsappAlert}
                    onChange={(e) => setWhatsappAlert(e.target.checked)}
                  />
                  <span className="slider round"></span>
                </label>
              </div>

              <div className="notification-toggle-item">
                <div className="toggle-text-col">
                  <div className="toggle-title">
                    <span className="sms-icon-yellow">📱</span>
                    <strong>
                      {isGu
                        ? 'ખેડૂત દ્વારા ઓફર સ્વીકારાતા SMS નોટિફિકેશન'
                        : 'SMS Notification when Farmer Accepts Offer'}
                    </strong>
                  </div>
                  <p className="toggle-desc">
                    {isGu
                      ? 'જ્યારે ખેડૂત તમારો બિડ/દર સ્વીકારે ત્યારે ત્વરિત કન્ફર્મેશન SMS.'
                      : 'Instant SMS confirmation whenever a farmer accepts your bid rate.'}
                  </p>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={smsAlert}
                    onChange={(e) => setSmsAlert(e.target.checked)}
                  />
                  <span className="slider round"></span>
                </label>
              </div>

              <div className="phone-security-info-box">
                <span className="shield-info-icon">ℹ️</span>
                <span>
                  {isGu
                    ? `પ્રાથમિક નંબર: ${maskMobile(mobileNum, true)} (OTP વેરિફિકેશન સાથે લિંક કરેલ).`
                    : `Primary Number: ${maskMobile(mobileNum, false)} (Verified via OTP).`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Security Protocol & Save Bar */}
        <div className="profile-bottom-action-bar">
          <div className="security-protocol-text">
            <span className="lock-icon">🔒</span>
            <span>
              {isGu
                ? 'બધા ડેટા APMC ઇ-માર્કેટ સિક્યોરિટી પ્રોટોકોલ હેઠળ એન્ક્રિપ્ટ કરેલા છે.'
                : 'All credentials synced and secured with Khedut Market backend.'}
            </span>
          </div>

          <div className="bottom-actions-group">
            <button
              type="button"
              className="support-desk-btn"
              onClick={() => setShowHelpModal(true)}
            >
              🎧 {isGu ? 'સહાયતા ડેસ્ક' : 'Help Desk'}
            </button>
            <button
              type="button"
              className="save-changes-btn"
              onClick={handleSaveProfile}
              disabled={saving}
            >
              💾 {saving ? (isGu ? 'સેવ થાય છે...' : 'Saving...') : isGu ? 'ફેરફારો સેવ કરો' : 'Save Profile Changes'}
            </button>
          </div>
        </div>
      </div>

      {/* --- ESCROW DEPOSIT MODAL --- */}
      {showEscrowModal && (
        <div className="modal-backdrop" onClick={() => setShowEscrowModal(false)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🏛️ {isGu ? 'એસ્કો ડિપોઝિટ ગેરંટી બેલેન્સ વધારો' : 'Deposit Escrow Guarantee Balance'}</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowEscrowModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleDepositEscrow} className="modal-form">
              <p>
                {isGu
                  ? 'એસ્કો બેલેન્સ વધારવાથી તમારા તમામ ખરીદ સોદા માટે ખેડૂતોને ત્વરિત ચૂકવણી ગેરંટી મળે છે.'
                  : 'Adding escrow funds ensures immediate payment guarantee and builds farmer confidence.'}
              </p>
              <div className="form-group">
                <label>{isGu ? 'જમા કરાવવાની રકમ (₹) *' : 'Deposit Amount (₹) *'}</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={formatDigits(escrowDepositAmt, isGu)}
                  onChange={(e) => setEscrowDepositAmt(cleanNumericInput(e.target.value, true))}
                  placeholder={isGu ? 'દા.ત. ૧૦૦૦૦૦' : 'e.g. 100000'}
                  required
                />
              </div>

              <div className="escrow-modal-calc">
                <span>{isGu ? 'નવું કુલ બેલેન્સ:' : 'New Total Balance:'}</span>
                <strong>
                  {formatPrice(escrowBalance + (Number(escrowDepositAmt) || 0), isGu)}
                </strong>
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setShowEscrowModal(false)}
                >
                  {isGu ? 'રદ કરો' : 'Cancel'}
                </button>
                <button type="submit" className="modal-submit-btn" disabled={depositing}>
                  {depositing
                    ? isGu
                      ? 'પ્રક્રિયા ચાલુ...'
                      : 'Processing...'
                    : isGu
                    ? 'એસ્કોમાં રકમ જમા કરો ▷'
                    : 'Deposit to Escrow ▷'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- SUPPORT HELP MODAL --- */}
      {showHelpModal && (
        <div className="modal-backdrop" onClick={() => setShowHelpModal(false)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🎧 {isGu ? 'APMC વેપારી સહાયતા ડેસ્ક' : 'APMC Trader Help Desk'}</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowHelpModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-call-body">
              <p>
                {isGu
                  ? 'ગુજરાત માર્કેટ યાર્ડ વેપારી સહાયતા ડેસ્ક પર આપનું સ્વાગત છે.'
                  : 'Welcome to the Gujarat APMC Trader Support Desk.'}
              </p>
              <div className="phone-display-box">
                <span className="phone-label">
                  {isGu
                    ? 'ટોલ-ફ્રી હેલ્પલાઇન (સવારે ૮ થી રાત્રે ૮):'
                    : 'Toll-Free Helpline (8:00 AM to 8:00 PM):'}
                </span>
                <span className="phone-number">{formatDigits('1800-543-388', isGu)}</span>
              </div>
              <p className="support-email-text">
                📧 {isGu ? 'ઇમેઇલ:' : 'Email:'} support@khedutmarket.gujarat.in
              </p>
              <div className="modal-actions-row">
                <button
                  type="button"
                  className="modal-submit-btn"
                  onClick={() => setShowHelpModal(false)}
                >
                  {isGu ? 'બંધ કરો' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
