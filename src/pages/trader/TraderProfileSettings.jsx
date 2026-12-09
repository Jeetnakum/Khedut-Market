import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { traderService } from '../../services/traderService';
import { getUserProfile, updateProfile, depositEscrow } from '../../services/api';
import { formatNumber, formatPrice } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import './TraderProfileSettings.css';

export default function TraderProfileSettings() {
  const { lang } = useLanguage();
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const isGu = lang === 'gu';

  const fallbackProfile = traderService.getProfile();
  const [profile, setProfile] = useState(() => ({
    ...fallbackProfile,
    ...(user || {}),
    companyNameGu: user?.companyName || user?.name || fallbackProfile.companyNameGu,
    companyNameEn: user?.companyNameEn || user?.nameEn || fallbackProfile.companyNameEn,
    gstin: user?.gstNumber || fallbackProfile.gstin,
    escrowBalance: user?.escrowBalance ?? fallbackProfile.escrowBalance,
  }));

  // Form editable states
  const [infraWeighbridge, setInfraWeighbridge] = useState(
    user?.infrastructure?.weighbridge50T ?? fallbackProfile.infrastructure?.weighbridge50T ?? true
  );
  const [infraMoistureLab, setInfraMoistureLab] = useState(
    user?.infrastructure?.moistureLab ?? fallbackProfile.infrastructure?.moistureLab ?? true
  );
  const [infraRestLounge, setInfraRestLounge] = useState(
    user?.infrastructure?.restLounge ?? fallbackProfile.infrastructure?.restLounge ?? true
  );

  const [whatsappAlert, setWhatsappAlert] = useState(
    user?.alertChannels?.whatsapp ?? fallbackProfile.alerts?.whatsappInstant ?? true
  );
  const [smsAlert, setSmsAlert] = useState(
    user?.alertChannels?.sms ?? fallbackProfile.alerts?.smsOnAccept ?? true
  );

  // Escrow deposit modal
  const [showEscrowModal, setShowEscrowModal] = useState(false);
  const [escrowDepositAmt, setEscrowDepositAmt] = useState('500000');
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchProfile = async () => {
      try {
        const res = await getUserProfile();
        const u = res.data?.user;
        if (active && u) {
          setProfile((prev) => ({
            ...prev,
            ...u,
            companyNameGu: u.companyName || u.name || prev.companyNameGu,
            companyNameEn: u.companyNameEn || u.nameEn || prev.companyNameEn,
            gstin: u.gstNumber || prev.gstin,
            escrowBalance: u.escrowBalance ?? prev.escrowBalance,
          }));
          setInfraWeighbridge(u.infrastructure?.weighbridge50T ?? true);
          setInfraMoistureLab(u.infrastructure?.moistureLab ?? true);
          setInfraRestLounge(u.infrastructure?.restLounge ?? true);
          setWhatsappAlert(u.alertChannels?.whatsapp ?? true);
          setSmsAlert(u.alertChannels?.sms ?? true);
          updateUser(u);
        }
      } catch {
        /* fallback cleanly */
      }
    };
    fetchProfile();
    return () => { active = false; };
  }, [lang, updateUser]);

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      const res = await updateProfile({
        infrastructure: {
          weighbridge50T: infraWeighbridge,
          moistureLab: infraMoistureLab,
          restLounge: infraRestLounge,
        },
        alertChannels: {
          whatsapp: whatsappAlert,
          sms: smsAlert,
        },
      });
      if (res.data?.user) {
        updateUser(res.data.user);
      }
      traderService.updateProfile({
        infrastructure: {
          weighbridge50T: infraWeighbridge,
          moistureLab: infraMoistureLab,
          restLounge: infraRestLounge,
        },
        alerts: {
          ...profile.alerts,
          whatsappInstant: whatsappAlert,
          smsOnAccept: smsAlert,
        },
      });
      toast.success(
        isGu
          ? 'તમારી વેપારી પ્રોફાઇલ અને APMC સેટિંગ્સ MongoDB માં સાચવવામાં આવ્યા!'
          : 'Trader profile and APMC settings saved to MongoDB!',
        { icon: '💾', duration: 3500 }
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
    if (amt <= 0) return;
    try {
      const res = await depositEscrow(amt);
      const newBal = res.data?.escrowBalance ?? ((profile.escrowBalance || 0) + amt);
      setProfile((prev) => ({
        ...prev,
        escrowBalance: newBal,
        escrowBalanceText: `₹${(newBal / 100000).toFixed(2)} Lakh`,
      }));
      if (res.data?.user) updateUser(res.data.user);
      setShowEscrowModal(false);
      toast.success(
        isGu
          ? `${formatPrice(amt, true)} એસ્કો ગેરંટી બેલેન્સમાં સફળતાપૂર્વક જમા થયા!`
          : `${formatPrice(amt, false)} successfully deposited to Escrow Guarantee balance!`,
        { icon: '🏛️' }
      );
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'ડિપોઝિટ નિષ્ફળ ગઈ' : 'Escrow deposit failed'));
    }
  };

  return (
    <div className="trader-profile-page">
      {/* Top Breadcrumb Strip */}
      <div className="profile-breadcrumb-strip">
        <div className="profile-breadcrumb-container">
          <span className="profile-breadcrumb-text">
            {isGu
              ? 'બજાર પેજ > વેપારી પેનલ > બિઝનેસ પ્રોફાઇલ અને APMC વેરિફિકેશન'
              : 'Marketplace > Trader Desk > Business Profile & APMC Settings'}
          </span>
          <span className="profile-live-sync-badge">
            ● {isGu ? 'APMC પોર્ટલ સર્વર સક્રિય (2025 Live Sync)' : 'APMC Portal Server Active (2025 Live Sync)'}
          </span>
        </div>
      </div>

      <div className="profile-main-container">
        {/* Page Header Bar */}
        <div className="profile-header-bar">
          <div className="profile-header-left">
            <h1 className="profile-main-title">
              {isGu
                ? 'વેપારી બિઝનેસ પ્રોફાઇલ અને વેરિફિકેશન'
                : 'Trader Business Profile & APMC Settings'}
            </h1>
            <p className="profile-main-subtitle">
              {isGu
                ? 'તમારી પેઢીની માહિતી, સરકારી APMC લાયસન્સ, જીએસટી અને બેંક વિગતોનું સંચાલન.'
                : 'Manage firm credentials, APMC mandi license, GSTIN compliance, and escrow account.'}
            </p>
          </div>
          <div className="profile-header-right">
            <span className="license-status-badge">
              {isGu ? '🛡️ લાયસન્સ સ્ટેટસ: સત્તાવાર માન્ય' : '🛡️ License Status: Officially Active'}
            </span>
          </div>
        </div>

        {/* Company Main Banner Card */}
        <div className="company-banner-card">
          <div className="company-banner-left">
            <div className="company-avatar-box">
              <span className="company-factory-icon">🏭</span>
            </div>
            <div className="company-banner-info">
              <h2 className="company-name">
                {isGu ? profile.companyNameGu : (profile.companyNameEn || profile.companyNameGu)}
              </h2>
              <div className="proprietor-name">
                👤 {isGu ? 'સંચાલક / પ્રોપરાઇટર:' : 'Proprietor / Director:'}{' '}
                <strong>{isGu ? (profile.proprietorGu || profile.proprietor) : (profile.proprietorEn || 'Hasmukhbhai Puneetbhai Patel')}</strong>
              </div>
              <div className="license-tagline-badge">
                ✓ {isGu ? profile.tagline : 'APMC Category-A Licensed Bulk Buyer & Processor'}
              </div>
            </div>
          </div>

          <div className="company-banner-right">
            <div className="gstin-box">
              <span className="gstin-label">{isGu ? 'GSTIN નંબર' : 'GSTIN Number'}</span>
              <div className="gstin-val-row">
                <span className="gstin-number">{profile.gstin}</span>
                <span className="gstin-active-tag">{isGu ? 'સક્રિય' : 'Active'}</span>
              </div>
            </div>
            <div className="address-box">
              <span className="address-label">
                {isGu ? 'પ્રક્રિયા પ્લાન્ટ અને વેરહાઉસ સરનામું' : 'Processing Plant & Warehouse Address'}
              </span>
              <p className="address-text">
                📍 {isGu ? profile.address : 'Survey No. 421/B, Jetpur-Gondal Highway, Rajkot District, Gujarat'}
              </p>
            </div>
          </div>
        </div>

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
                {isGu ? 'સંપૂર્ણ ચકાસાયેલ ✓' : 'Fully Verified ✓'}
              </span>
            </div>

            <div className="section-card-body">
              <div className="info-field-row">
                <span className="field-title">
                  {isGu ? 'પેઢીનો પ્રકાર' : 'Business Constitution'}
                </span>
                <div className="field-display-box">
                  <span>{isGu ? profile.businessConstitution : 'Private Limited (Pvt. Ltd.)'}</span>
                  <span className="field-meta-icon">📑</span>
                </div>
              </div>

              <div className="info-field-row">
                <span className="field-title">
                  {isGu ? 'APMC મુખ્ય યાર્ડ અધિકારક્ષેત્ર' : 'Licensed Mandi Yards'}
                </span>
                <div className="field-display-box highlight-mandi">
                  <span>🏛️ {isGu ? profile.licensedMandis.split('(')[0] : 'Rajkot & Gondal APMC Yards'}</span>
                  <span className="multi-mandi-tag">Multi-mandi licensed</span>
                </div>
              </div>

              <div className="info-field-row">
                <span className="field-title">
                  {isGu ? 'લાયસન્સ માન્યતા મુદત' : 'APMC Validity Date'}
                </span>
                <div className="field-display-box">
                  <span>📅 {isGu ? profile.apmcValidity.split('•')[0] : '31 March 2027'}</span>
                  <span className="years-left-tag">
                    {isGu ? '૨ વર્ષ શેષ' : '2 Years Remaining'}
                  </span>
                </div>
              </div>

              <div className="info-field-row">
                <span className="field-title">
                  {isGu ? 'અપલોડ કરેલા સત્તાવાર કાગળો' : 'Verified Documents'}
                </span>
                <div className="verified-docs-list">
                  <div className="doc-item">
                    <span className="doc-icon">📄</span>
                    <div className="doc-text">
                      <strong>{isGu ? 'પેઢી પાન કાર્ડ' : 'Firm PAN Card'}</strong>
                      <span>{profile.panNo} (Verified)</span>
                    </div>
                    <span className="doc-check-icon">✓</span>
                  </div>

                  <div className="doc-item">
                    <span className="doc-icon">📄</span>
                    <div className="doc-text">
                      <strong>{isGu ? 'GSTIN પ્રમાણપત્ર' : 'GSTIN Certificate'}</strong>
                      <span>{profile.gstinCert}</span>
                    </div>
                    <span className="doc-check-icon">✓</span>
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
                <h3>{isGu ? 'વિભાગ ૨: ખરીદી પસંદગીઓ અને યાર્ડ સુવિધાઓ' : 'Section 2: Procurement Preferences & Facilities'}</h3>
              </div>
              <span className="section-verified-badge audit-badge">
                {isGu ? 'ઇન્ફ્રાસ્ટ્રક્ચર ઓડિટ ✓' : 'Infrastructure Audited ✓'}
              </span>
            </div>

            <div className="section-card-body">
              <div className="info-field-row">
                <span className="field-title">
                  {isGu ? 'મુખ્ય ખરીદતા પાક' : 'Commodities Procured'}
                </span>
                <div className="commodities-chips-row">
                  {(isGu ? profile.commodities : (profile.commoditiesEn || profile.commodities))?.map((c, i) => (
                    <span key={i} className="comm-chip">
                      ✓ {c}
                    </span>
                  ))}
                </div>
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
                  {isGu ? 'દૈનિક સરેરાશ ખરીદ ક્ષમતા' : 'Daily Intake Capacity'}
                </span>
                <div className="capacity-display-row">
                  <span className="capacity-val">
                    {formatNumber(profile.dailyCapacityQtl || 1500, isGu)}{' '}
                    {isGu ? 'ક્વિન્ટલ / દિવસ' : 'Quintals / Day'}
                  </span>
                  <span className="capacity-badge">
                    {isGu ? (profile.dailyCapacityTag || 'હાઇ-વોલ્યુમ વેપારી') : 'High-Volume Buyer'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Bank Account & Escrow Wallet */}
          <div className="profile-section-card">
            <div className="section-card-header">
              <div className="section-header-title">
                <div className="section-icon-box blue-icon-box">🏦</div>
                <h3>{isGu ? 'વિભાગ ૩: બેંક ખાતું અને એસ્કો વૉલેટ સેટિંગ્સ' : 'Section 3: Bank Account & Settlement'}</h3>
              </div>
              <span className="section-verified-badge rtgs-badge">
                {isGu ? 'RTGS સક્ષમ' : 'RTGS Enabled'}
              </span>
            </div>

            <div className="section-card-body">
              <div className="bank-account-card">
                <div className="bank-name-row">
                  <span className="bank-title">{isGu ? (profile.bank?.nameGu || profile.bank?.name) : (profile.bank?.nameEn || profile.bank?.name)}</span>
                  <span className="bank-verified-tag">
                    {isGu ? profile.bank?.status : (profile.bank?.statusEn || 'Active Verified')}
                  </span>
                </div>
                <div className="bank-details-grid">
                  <div>
                    <span className="bank-label">
                      {isGu ? 'કરંટ એકાઉન્ટ નંબર:' : 'Current Account No:'}
                    </span>
                    <span className="bank-val masked-acc">{isGu ? '•••••••••••૯૧૮૨' : '•••••••••••9182'}</span>
                  </div>
                  <div>
                    <span className="bank-label">
                      {isGu ? 'IFSC કોડ:' : 'IFSC Code:'}
                    </span>
                    <span className="bank-val">{profile.bank?.ifsc}</span>
                  </div>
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
                        : 'Reserve funds for guaranteed 24-hour settlement to farmers'}
                    </p>
                  </div>
                  <span className="gov-safe-badge">
                    {isGu ? 'સરકારી સુરક્ષિત હોલ્ડિંગ' : 'Govt Protected Holding'}
                  </span>
                </div>

                <div className="escrow-amount-row">
                  <span className="escrow-big-num">
                    {formatPrice(profile.escrowBalance || 2500000, isGu)}
                  </span>
                  <button
                    className="topup-escrow-btn"
                    onClick={() => setShowEscrowModal(true)}
                  >
                    + {isGu ? 'ભંડોળ ઉમેરો' : 'Deposit Funds'}
                  </button>
                </div>

                <p className="escrow-guarantee-note">
                  {isGu
                    ? '✓ આ બેલેન્સ ખેડૂતોમાં વિશ્વાસ અને સોદાના ૧૦૦% પેમેન્ટની ખાતરી આપે છે.'
                    : '✓ This balance guarantees 100% payment assurance and builds instant farmer trust.'}
                </p>
              </div>
            </div>
          </div>

          {/* Section 4: Alert Channels & Notifications */}
          <div className="profile-section-card">
            <div className="section-card-header">
              <div className="section-header-title">
                <div className="section-icon-box red-icon-box">🔔</div>
                <h3>{isGu ? 'વિભાગ ૪: એલર્ટ અને સંપર્ક પ્રાથમિકતા' : 'Section 4: Alert Channels & Notifications'}</h3>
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
                      ? 'જથ્થો > ૨૦૦ ક્વિન્ટલ હોય ત્યારે રજિસ્ટર્ડ મોબાઈલ પર સીધો મેસેજ મોકલો.'
                      : 'Direct WhatsApp notification for bulk lots > 200 Quintals.'}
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
                    ? 'પ્રાથમિક નંબર: +૯૧ ૯૮૨૫૦ ••••• (OTP વેરિફિકેશન સાથે સુરક્ષિત લિંક કરેલ).'
                    : 'Primary Number: +91 98250 ••••• (Securely linked with OTP verification).'}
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
                : 'All credentials encrypted under APMC e-Mandi cyber security protocols.'}
            </span>
          </div>

          <div className="bottom-actions-group">
            <button
              className="support-desk-btn"
              onClick={() => setShowHelpModal(true)}
            >
              🎧 {isGu ? 'સહાયતા ડેસ્ક' : 'Help Desk'}
            </button>
            <button className="save-changes-btn" onClick={handleSaveProfile} disabled={saving}>
              💾 {saving ? (isGu ? 'સેવ થાય છે...' : 'Saving...') : (isGu ? 'ફેરફારો સેવ કરો' : 'Save Profile Changes')}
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
              <button className="modal-close-btn" onClick={() => setShowEscrowModal(false)}>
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
                <label>
                  {isGu ? 'જમા કરાવવાની રકમ (₹) *' : 'Deposit Amount (₹) *'}
                </label>
                <input
                  type="number"
                  value={escrowDepositAmt}
                  onChange={(e) => setEscrowDepositAmt(e.target.value)}
                  placeholder={isGu ? 'દા.ત. 500000' : 'e.g. 500000'}
                  step="50000"
                  required
                />
              </div>

              <div className="escrow-modal-calc">
                <span>{isGu ? 'નવું કુલ બેલેન્સ:' : 'New Total Balance:'}</span>
                <strong>
                  {formatPrice((profile.escrowBalance || 2500000) + (Number(escrowDepositAmt) || 0), isGu)}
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
                <button type="submit" className="modal-submit-btn">
                  {isGu ? 'નેટ બેંકિંગ / RTGS દ્વારા જમા કરો ▷' : 'Deposit via Net Banking / RTGS ▷'}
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
              <button className="modal-close-btn" onClick={() => setShowHelpModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-call-body">
              <p>
                {isGu
                  ? 'ગોંડલ અને રાજકોટ માર્કેટ યાર્ડ વેપારી સહાયતા ડેસ્ક પર આપનું સ્વાગત છે.'
                  : 'Welcome to the Rajkot & Gondal APMC Trader Support Desk.'}
              </p>
              <div className="phone-display-box">
                <span className="phone-label">
                  {isGu ? 'ટોલ-ફ્રી હેલ્પલાઇન (સવારે ૮ થી રાત્રે ૮):' : 'Toll-Free Helpline (8:00 AM to 8:00 PM):'}
                </span>
                <span className="phone-number">1800-543-388</span>
              </div>
              <p className="support-email-text">
                📧 {isGu ? 'ઇમેઇલ:' : 'Email:'} support@kisanbazaar.gujarat.gov.in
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
