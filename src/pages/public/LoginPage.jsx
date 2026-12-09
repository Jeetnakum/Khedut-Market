import { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { sendOtp, verifyOtp, registerUser } from '../../services/api';
import { useGujaratLocation } from '../../hooks/useGujaratLocation';
import toast from 'react-hot-toast';
import './LoginPage.css';

const LoginPage = () => {
  const [searchParams] = useSearchParams();
  const { login, isAuthenticated, user } = useAuth();
  const { lang } = useLanguage();
  const navigate = useNavigate();

  // All useState hooks MUST come before any early returns (Rules of Hooks)
  const [tab, setTab] = useState(searchParams.get('tab') === 'login' ? 'login' : 'register');
  const [role, setRole] = useState(
    searchParams.get('role') === 'publicBuyer'
      ? 'publicBuyer'
      : searchParams.get('role') === 'trader'
      ? 'trader'
      : 'farmer'
  );
  const [mobile, setMobile] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [devOtpHint, setDevOtpHint] = useState('');
  const [smsDeliveryMode, setSmsDeliveryMode] = useState(null); // 'real' | 'dev_console'
  const [sendingOtp, setSendingOtp] = useState(false);
  const [timer, setTimer] = useState(0);
  const [fullName, setFullName] = useState('');
  const {
    district: selectedDistrict,
    setDistrict: setSelectedDistrict,
    taluka: selectedTaluka,
    setTaluka: setSelectedTaluka,
    village,
    setVillage,
    handleVillageSelect,
    villages,
    villageOptions,
    loadingVillages,
    isManualVillage,
    setIsManualVillage,
    districtOptions,
    talukaOptions: currentTalukas,
  } = useGujaratLocation({ initialDistrict: 'Rajkot', initialTaluka: 'Jetpur', initialVillage: '' });
  const [termsAgreed, setTermsAgreed] = useState(true);
  const [loading, setLoading] = useState(false);

  // useRef and useEffect MUST be before any early return (Rules of Hooks)
  const otpRefs = useRef([]);

  useEffect(() => {
    let interval = null;
    if (otpSent && timer > 0) {
      interval = setInterval(() => setTimer(t => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [otpSent, timer]);

  // ✅ If already logged in, redirect away from login page (after all hooks are called)
  if (isAuthenticated && user) {
    if (user.role === 'farmer') return <Navigate to="/farmer/dashboard" replace />;
    if (user.role === 'trader') return <Navigate to="/buyer/dashboard" replace />;
    if (user.role === 'publicBuyer') return <Navigate to="/public-buyer/dashboard" replace />;
    if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  }

  const navigateByRole = (userRole) => {
    if (userRole === 'farmer') navigate('/farmer/dashboard');
    else if (userRole === 'trader') navigate('/buyer/dashboard');
    else if (userRole === 'publicBuyer') navigate('/public-buyer/dashboard');
    else if (userRole === 'admin') navigate('/admin/dashboard');
    else navigate('/');
  };

  const handleSendOtp = async () => {
    if (!/^\d{10}$/.test(mobile)) {
      toast.error(lang === 'gu' ? 'કૃપા કરીને ૧૦ અંકનો સાચો મોબાઇલ નંબર દાખલ કરો' : 'Please enter valid 10-digit mobile number');
      return;
    }
    try {
      setSendingOtp(true);
      const res = await sendOtp(mobile);
      setOtpSent(true);
      setTimer(30);
      setOtp(['', '', '', '', '', '']);
      if (res.data?.smsSent) {
        const isVoice = String(res.data?.provider || '').includes('voice');
        setSmsDeliveryMode(isVoice ? 'voice' : 'real');
        setDevOtpHint('');
        toast.success(
          isVoice
            ? (lang === 'gu'
                ? `📞 +91 ${mobile} પર OTP કૉલ આવી રહ્યો છે! કૉલ ઉપાડીને ૬-અંક સાંભળો.`
                : `📞 OTP Voice Call is ringing on +91 ${mobile}! Answer the call to hear your 6-digit OTP.`)
            : (lang === 'gu'
                ? `📲 +91 ${mobile} પર રિયલ SMS OTP મોકલવામાં આવ્યો છે! તમારો ફોન ચેક કરો.`
                : `📲 Real SMS OTP sent to +91 ${mobile}! Please check your phone.`),
          { duration: 7000 }
        );
      } else {
        const receivedOtp = res.data?.otp || '';
        setSmsDeliveryMode('dev_console');
        setDevOtpHint(receivedOtp);
        toast.success(
          receivedOtp
            ? (lang === 'gu'
                ? `OTP +91 ${mobile} માટે જનરેટ થયો (Dev OTP: ${receivedOtp})`
                : `OTP generated for +91 ${mobile} (Dev OTP: ${receivedOtp})`)
            : (lang === 'gu' ? `OTP +91 ${mobile} પર મોકલાઈ ગયો છે` : `OTP sent to +91 ${mobile}`),
          { duration: 7000 }
        );
      }
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch (err) {
      const errMsg =
        err.response?.data?.message ||
        (err.request
          ? (lang === 'gu' ? 'સર્વર સાથે સંપર્ક થઈ શક્યો નથી (Port 5000 બંધ છે)' : 'Cannot reach server (Backend offline)')
          : (lang === 'gu' ? 'OTP મોકલવામાં ભૂલ થઈ' : 'Failed to send OTP'));
      toast.error(errMsg);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      e.preventDefault();
      setOtp(pasted.split(''));
      otpRefs.current[5]?.focus();
    }
  };

  const handleOtpChange = (val, idx) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (e, idx) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!/^\d{10}$/.test(mobile)) {
      toast.error(lang === 'gu' ? '૧૦ અંકનો મોબાઇલ નંબર દાખલ કરો' : 'Enter 10-digit mobile number');
      return;
    }
    if (!otpSent) {
      toast.error(lang === 'gu' ? 'પહેલા "ઓટીપી મોકલો" બટન પર ક્લિક કરો' : 'Please click Send OTP first');
      return;
    }
    const otpCode = otp.join('');
    if (!/^\d{6}$/.test(otpCode)) {
      toast.error(lang === 'gu' ? 'કૃપા કરીને ૬-અંકનો OTP દાખલ કરો' : 'Please enter 6-digit OTP');
      return;
    }
    if (tab === 'register' && !fullName.trim()) {
      toast.error(lang === 'gu' ? 'પૂરું નામ દાખલ કરો' : 'Please enter full name');
      return;
    }
    if (tab === 'register' && !termsAgreed) {
      toast.error(lang === 'gu' ? 'કૃપા કરીને નિયમો અને શરતો સ્વીકારો' : 'Please agree to terms and conditions');
      return;
    }

    try {
      setLoading(true);
      if (tab === 'login') {
        const res = await verifyOtp(mobile, otpCode);
        if (res.data?.isNewUser) {
          setTab('register');
          toast(lang === 'gu'
            ? 'આ નંબર રજીસ્ટર નથી — કૃપા કરીને નામ અને વિગતો ભરી રજીસ્ટ્રેશન પૂર્ણ કરો.'
            : 'Number not registered yet — please complete your name & details to register.');
          return;
        }
        if (res.data?.token && res.data?.user) {
          login(res.data.token, res.data.user);
          toast.success(lang === 'gu' ? 'સફળતાપૂર્વક લૉગિન થયું! 🎉' : 'Logged in successfully! 🎉');
          navigateByRole(res.data.user.role);
        }
      } else {
        const res = await registerUser({
          name: fullName.trim(),
          mobile,
          otp: otpCode,
          role,
          district: selectedDistrict,
          taluka: selectedTaluka,
          village: village.trim() || selectedTaluka,
        });
        if (res.data?.token && res.data?.user) {
          login(res.data.token, res.data.user);
          toast.success(lang === 'gu' ? 'નોંધણી અને લૉગિન સફળ થયું! 🎉' : 'Registration & Login Successful! 🎉');
          navigateByRole(res.data.user.role);
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || (lang === 'gu' ? 'પ્રવેશ નિષ્ફળ ગયો, વિગતો તપાસો' : 'Authentication failed');
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-pdf1-wrapper">
      <div className="login-pdf1-container">
        
        {/* ================= LEFT PROMO PANEL ================= */}
        <div className="login-pdf1__left">
          
          <div className="lp-gov-pill">
            ● {lang === 'gu' ? 'ગુજરાત સરકાર માન્ય કૃષિ સેવા પહેલ' : 'Gujarat Govt Recognized Agri-Services Initiative'}
          </div>

          <h1 className="lp-heading">
            {lang === 'gu' ? (
              <>ગુજરાતના <span className="text-green-brand">કૃષિ ક્રાંતિ મંચ</span> પર આપનું સ્વાગત છે</>
            ) : (
              <>Welcome to Gujarat <span className="text-green-brand">Agri-Revolution Platform</span></>
            )}
          </h1>

          <p className="lp-subheading">
            {lang === 'gu'
              ? 'ખેડૂતો અને વેપારીઓ માટે ૧૦૦% પારદર્શક અને વિના મૂલ્યે પ્લેટફોર્મ. તમારા પાકનું સાચું મૂલ્ય સીધું તમારા હાથમાં.'
              : '100% transparent and free platform for farmers and buyers. True crop valuation directly in your hands.'}
          </p>

          {/* 4 Feature Items */}
          <div className="lp-features-list">
            
            <div className="lp-feat-item">
              <div className="lp-feat-icon">🌾</div>
              <div>
                <div className="lp-feat-title">
                  {lang === 'gu' ? 'સીધા ખેતરેથી ખરીદી / વેચાણ' : 'Direct Farm Procurement / Sale'}{' '}
                  <span className="lp-feat-tag green">0% Brokerage</span>
                </div>
                <div className="lp-feat-desc">
                  {lang === 'gu'
                    ? 'કોઈપણ પ્રકારની દલાલી કે કમિશન આપ્યા વગર સીધો સોદો ખેડૂત અને મિલર્સ વચ્ચે.'
                    : 'Direct deal between farmer and millers without any brokerage or commission.'}
                </div>
              </div>
            </div>

            <div className="lp-feat-item">
              <div className="lp-feat-icon">📊</div>
              <div>
                <div className="lp-feat-title">
                  {lang === 'gu' ? 'તમામ APMC ના લાઈવ ભાવ' : 'Live Rates from All APMCs'}{' '}
                  <span className="lp-feat-tag blue">Real-time</span>
                </div>
                <div className="lp-feat-desc">
                  {lang === 'gu'
                    ? 'રાજકોટ, ઊંઝા, ગોંડલ, પાટણ સહિત ૧૬૦+ માર્કેટિંગ યાર્ડના પ્રતિ-મણ સચોટ દૈનિક ભાવો.'
                    : 'Accurate daily prices per 20kg from 160+ APMC market yards including Rajkot, Unjha, Gondal.'}
                </div>
              </div>
            </div>

            <div className="lp-feat-item">
              <div className="lp-feat-icon">🛡️</div>
              <div>
                <div className="lp-feat-title">
                  {lang === 'gu' ? '૧૦૦% વેરિફાઇડ ખેડૂતો અને જીનર્સ' : '100% Verified Farmers & Ginners'}{' '}
                  <span className="lp-feat-tag green">KYC Verified</span>
                </div>
                <div className="lp-feat-desc">
                  {lang === 'gu'
                    ? '7/12 & 8-A પ્રમાણિત જમીન ખાતા ધારકો અને લાઈસન્સ ધરાવતા વેપારીઓ સાથે સુરક્ષિત વ્યાપાર.'
                    : 'Safe trade with 7/12 & 8-A certified landholders and verified licensed mandi buyers.'}
                </div>
              </div>
            </div>

            <div className="lp-feat-item">
              <div className="lp-feat-icon">🏦</div>
              <div>
                <div className="lp-feat-title">
                  {lang === 'gu' ? '૨૪ કલાકમાં સુરક્ષિત બેંક ચુકવણી' : 'Guaranteed 24-Hour Settlement'}{' '}
                  <span className="lp-feat-tag orange">Escrow Safe</span>
                </div>
                <div className="lp-feat-desc">
                  {lang === 'gu'
                    ? 'ડિજિટલ વજન કાંટાની પહોંચ જમા થતા જ સીધા તમારા બેંક ખાતામાં UPI/NEFT દ્વારા રકમ.'
                    : 'Direct payment to your bank account via UPI/NEFT immediately upon digital weighbridge receipt.'}
                </div>
              </div>
            </div>

          </div>

          {/* Testimonial Box */}
          <div className="lp-testi-box">
            <div className="lp-testi-stars">★★★★★</div>
            <p className="lp-testi-quote">
              {lang === 'gu'
                ? '"મને ઊંઝા યાર્ડ સુધી ગયા વગર મારા જીરૂના સારા ભાવ સીધા ખેતરે મળ્યા."'
                : '"I received higher rates for my cumin directly at my farm without travelling to Unjha mandi."'}
            </p>
            <div className="lp-testi-author">
              {lang === 'gu' ? '— રમેશભાઈ પટેલ • મહેસાણા (જીરૂ ઉત્પાદક)' : '— Rameshbhai Patel • Mehsana (Cumin Producer)'}
            </div>
          </div>

          {/* Bottom Trust Seals */}
          <div className="lp-trust-seals">
            <span>✓ {lang === 'gu' ? 'ગુજરાત APMC સહાયક ડિજિટલ મંચ' : 'Official APMC Facilitation Platform'}</span>
            <span>🔒 {lang === 'gu' ? '100% સુરક્ષિત OTP પ્રવેશ' : '100% Secure OTP Login'}</span>
          </div>

        </div>

        {/* ================= RIGHT FORM PANEL ================= */}
        <div className="login-pdf1__right">
          
          {/* Top Tabs */}
          <div className="lp-tabs-bar">
            <button
              type="button"
              className={`lp-tab-btn ${tab === 'login' ? 'active' : ''}`}
              onClick={() => setTab('login')}
            >
              🔑 {lang === 'gu' ? 'લૉગિન (Login)' : 'Login'}
            </button>
            <button
              type="button"
              className={`lp-tab-btn ${tab === 'register' ? 'active' : ''}`}
              onClick={() => setTab('register')}
            >
              ✨ {lang === 'gu' ? 'નવું રજીસ્ટ્રેશન (Register)' : 'New Registration'}
            </button>
          </div>

          <div className="lp-form-header">
            <h2 className="lp-form-title">
              {tab === 'register' ? (
                <>
                  {lang === 'gu' ? 'નવા સભ્ય તરીકે જોડાઓ' : 'Join as New Member'}{' '}
                  <span className="free-badge">{lang === 'gu' ? 'તદ્દન મફત' : '100% Free'}</span>
                </>
              ) : (
                <>{lang === 'gu' ? 'ખાતામાં પ્રવેશ કરો (Login)' : 'Sign In to Your Account'}</>
              )}
            </h2>
            <p className="lp-form-subtitle">
              {lang === 'gu'
                ? 'માત્ર ૩ સરળ પગલાંમાં તમારી પ્રોફાઇલ પૂર્ણ કરો અને ગુજરાતના સૌથી મોટા એગ્રી નેટવર્કમાં પ્રવેશ કરો.'
                : 'Complete your profile in 3 simple steps to join Gujarat’s largest agricultural network.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="lp-form">
            
            {/* Role Selection (Only needed for New Registration; Login detects role from MongoDB) */}
            {tab === 'register' && (
            <div className="lp-form-group">
              <label className="lp-label">
                {lang === 'gu' ? 'તમારી ભૂમિકા પસંદ કરો (Select Your Role):' : 'Select Your Role:'}
              </label>

              <div className="lp-role-cards">
                <div
                  className={`lp-role-card ${role === 'farmer' ? 'selected' : ''}`}
                  onClick={() => setRole('farmer')}
                >
                  <div className="role-radio-circle">
                    {role === 'farmer' && <div className="inner-dot"></div>}
                  </div>
                  <div>
                    <div className="role-card-title">
                      🌱 {lang === 'gu' ? 'હું ખેડૂત છું' : 'I am a Farmer'}
                    </div>
                    <div className="role-card-en">
                      {lang === 'gu' ? 'I am a Farmer' : 'Sell Your Crops'}
                    </div>
                    <span className="role-card-pill green">
                      {lang === 'gu' ? 'પાક વેચવા માટે (Sell Crops)' : 'Direct farm-gate bids'}
                    </span>
                  </div>
                </div>

                <div
                  className={`lp-role-card ${role === 'trader' ? 'selected' : ''}`}
                  onClick={() => setRole('trader')}
                >
                  <div className="role-radio-circle">
                    {role === 'trader' && <div className="inner-dot"></div>}
                  </div>
                  <div>
                    <div className="role-card-title">
                      🏢 {lang === 'gu' ? 'હું વેપારી/જીનર છું' : 'I am a Buyer / Trader'}
                    </div>
                    <div className="role-card-en">
                      {lang === 'gu' ? 'I am a Buyer / Trader' : 'Procure Agri Commodities'}
                    </div>
                    <span className="role-card-pill blue">
                      {lang === 'gu' ? 'જથ્થાબંધ ખરીદી (Bulk Mandi)' : 'Bulk direct procurement'}
                    </span>
                  </div>
                </div>

                <div
                  className={`lp-role-card ${role === 'publicBuyer' ? 'selected' : ''}`}
                  onClick={() => setRole('publicBuyer')}
                >
                  <div className="role-radio-circle">
                    {role === 'publicBuyer' && <div className="inner-dot"></div>}
                  </div>
                  <div>
                    <div className="role-card-title">
                      🛒 {lang === 'gu' ? 'હું સામાન્ય ગ્રાહક છું' : 'I am a Public Buyer'}
                    </div>
                    <div className="role-card-en">
                      {lang === 'gu' ? 'Household / Shopkeeper' : 'Direct Consumer / Retailer'}
                    </div>
                    <span className="role-card-pill green">
                      {lang === 'gu' ? 'સીધા પાક ખરીદવા (Direct Buy)' : 'Direct farm purchase'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            )}

            {/* Mobile Number & OTP */}
            <div className="lp-form-group">
              <label className="lp-label">
                {lang === 'gu' ? 'મોબાઈલ નંબર (Mobile Number) *' : 'Mobile Number *'}
              </label>
              <div className="lp-mobile-input-row">
                <span className="country-prefix">+91</span>
                <input
                  type="tel"
                  maxLength={10}
                  className="lp-mobile-field"
                  placeholder={lang === 'gu' ? '૯૮૨૫૪ ૭૮૨૧૦' : '98254 78210'}
                  value={mobile}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '');
                    setMobile(cleaned);
                    if (otpSent) {
                      setOtpSent(false);
                      setOtp(['', '', '', '', '', '']);
                      setDevOtpHint('');
                      setSmsDeliveryMode(null);
                      setTimer(0);
                    }
                  }}
                />
                <button
                  type="button"
                  className="lp-send-otp-btn"
                  onClick={handleSendOtp}
                  disabled={sendingOtp}
                >
                  {sendingOtp
                    ? (lang === 'gu' ? 'મોકલાય છે...' : 'Sending...')
                    : (lang === 'gu' ? 'ઓટીપી મોકલો' : 'Send OTP')}
                </button>
              </div>
              <span className="lp-field-note">
                ⓘ {lang === 'gu' ? 'આ નંબર પર ૬ આંકડાનો ચકાસણી કોડ મોકલવામાં આવશે.' : 'A 6-digit verification code will be sent to this number.'}
              </span>
            </div>

            {/* OTP Input Boxes (6-digit) */}
            {otpSent && (
              <div className="lp-form-group">
                <div className="otp-header-row">
                  <label className="lp-label">
                    {lang === 'gu' ? '૬-ડિજિટ OTP દાખલ કરો (Verification OTP)' : 'Enter 6-Digit OTP'}
                  </label>
                  <span className="otp-timer">
                    ⏱ {lang === 'gu' ? `બાકી સમય: 00:${timer < 10 ? '0' : ''}${timer}` : `Time: 00:${timer < 10 ? '0' : ''}${timer}`}
                  </span>
                </div>

                <div className="otp-boxes-container" onPaste={handleOtpPaste}>
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => (otpRefs.current[idx] = el)}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      className="otp-box-input"
                      value={digit}
                      onChange={(e) => handleOtpChange(e.target.value, idx)}
                      onKeyDown={(e) => handleOtpKeyDown(e.key, idx)}
                    />
                  ))}
                </div>

                <div className="otp-feedback-row">
                  {smsDeliveryMode === 'voice' ? (
                    <span className="otp-verified-check" style={{ color: '#15803d', fontWeight: 700 }}>
                      📞 {lang === 'gu' ? `+91 ${mobile} પર OTP ફોન કૉલ આવી રહ્યો છે (સાંભળીને અહીં લખો)` : `Voice OTP call sent to +91 ${mobile} (listen & enter code)`}
                    </span>
                  ) : smsDeliveryMode === 'real' ? (
                    <span className="otp-verified-check" style={{ color: '#15803d', fontWeight: 700 }}>
                      📲 {lang === 'gu' ? `+91 ${mobile} પર SMS OTP મોકલાયો છે` : `Real SMS OTP sent to +91 ${mobile}`}
                    </span>
                  ) : devOtpHint ? (
                    <span className="otp-verified-check" style={{ color: '#b45309', fontSize: '0.82rem' }}>
                      ⚙️ {lang === 'gu' ? `Dev Mode OTP (SMS Key વગર): ${devOtpHint}` : `Dev Mode OTP (No SMS key yet): ${devOtpHint}`}
                    </span>
                  ) : (
                    <span className="otp-verified-check" style={{ color: '#64748b' }}>
                      {lang === 'gu' ? '૬ અંક દાખલ કરો' : 'Enter 6 digits'}
                    </span>
                  )}
                  <button
                    type="button"
                    className="otp-resend-btn"
                    onClick={handleSendOtp}
                    disabled={timer > 0 || sendingOtp}
                  >
                    {lang === 'gu' ? 'ફરીથી OTP મોકલો (Resend OTP)' : 'Resend OTP'}
                  </button>
                </div>
              </div>
            )}

            {/* Registration Additional Fields */}
            {tab === 'register' && (
              <>
                {/* Full Name */}
                <div className="lp-form-group">
                  <label className="lp-label">
                    {role === 'farmer'
                      ? (lang === 'gu' ? 'ખેડૂતનું પૂરું નામ (Full Name) *' : 'Farmer Full Name *')
                      : (lang === 'gu' ? 'વેપારી / પેઢીનું નામ (Full Name / Firm) *' : 'Trader / Firm Name *')}
                  </label>
                  <div className="lp-input-with-icon">
                    <span className="input-icon">👤</span>
                    <input
                      type="text"
                      className="lp-text-field"
                      placeholder={lang === 'gu' ? 'દા.ત. પરેશભાઈ કાનજીભાઈ પટેલ' : 'e.g. Pareshbhai Kanjibhai Patel'}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                </div>

                {/* 3-Column Location: District, Taluka, Village */}
                <div className="lp-form-group">
                  <label className="lp-label">
                    {lang === 'gu' ? 'સ્થાન વિગતો (Location Details - 7/12 મુજબ) *' : 'Location Details (As per 7/12 Land Record) *'}
                  </label>

                  <div className="location-3grid">
                    <div>
                      <span className="sub-label">{lang === 'gu' ? 'જિલ્લો (District - 33)' : 'District (33)'}</span>
                      <select
                        className="lp-select-field"
                        value={selectedDistrict}
                        onChange={(e) => setSelectedDistrict(e.target.value)}
                      >
                        {districtOptions.map((d) => (
                          <option key={d.district} value={d.district}>
                            {lang === 'gu' ? `${d.gu} (${d.district})` : d.district}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <span className="sub-label">{lang === 'gu' ? 'તાલુકો (Taluka)' : 'Taluka'}</span>
                      <select
                        className="lp-select-field"
                        value={selectedTaluka}
                        onChange={(e) => setSelectedTaluka(e.target.value)}
                      >
                        {currentTalukas.map((t) => (
                          <option key={t.val} value={t.val}>
                            {lang === 'gu' ? t.gu : t.en}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <span className="sub-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>{lang === 'gu' ? 'ગામ (Village)' : 'Village'}</span>
                        {isManualVillage && villages.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setIsManualVillage(false)}
                            style={{ background: 'none', border: 'none', color: '#15803d', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                          >
                            {lang === 'gu' ? '↩ સૂચિ' : '↩ List'}
                          </button>
                        )}
                      </span>
                      {!isManualVillage && (villages.length > 0 || loadingVillages) ? (
                        <select
                          className="lp-select-field"
                          value={village}
                          onChange={(e) => handleVillageSelect(e.target.value)}
                          disabled={loadingVillages}
                        >
                          <option value="">
                            {loadingVillages
                              ? (lang === 'gu' ? 'લોડ થઈ રહ્યું છે...' : 'Loading villages...')
                              : (lang === 'gu' ? `-- ગામ પસંદ કરો (${villages.length}) --` : `-- Select Village (${villages.length}) --`)}
                          </option>
                          {villageOptions.map((v) => (
                            <option key={v.en} value={v.en}>
                              {lang === 'gu' && v.gu && v.gu !== v.en ? `${v.gu} (${v.en})` : v.en}
                            </option>
                          ))}
                          <option value="__OTHER__">
                            {lang === 'gu' ? '✍️ અન્ય ગામ લખો (Other)' : '✍️ Other / Type Village'}
                          </option>
                        </select>
                      ) : (
                        <input
                          type="text"
                          className="lp-village-field"
                          placeholder={lang === 'gu' ? 'ગામનું નામ લખો' : 'Enter Village Name'}
                          value={village}
                          onChange={(e) => setVillage(e.target.value)}
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Terms & Conditions Checkbox */}
                <div className="lp-form-group">
                  <label className="terms-checkbox-label">
                    <input
                      type="checkbox"
                      checked={termsAgreed}
                      onChange={(e) => setTermsAgreed(e.target.checked)}
                    />
                    <span>
                      {lang === 'gu' ? (
                        <>
                          હું ગુજરાત કિસાન બજારના{' '}
                          <Link to="/about">નિયમો અને શરતો (Terms & Conditions)</Link>{' '}
                          તથા ગોપનીયતા નીતિ સ્વીકારું છું.
                        </>
                      ) : (
                        <>
                          I accept the Gujarat Kisan Bazaar{' '}
                          <Link to="/about">Terms & Conditions</Link>{' '}
                          and Privacy Policy.
                        </>
                      )}
                    </span>
                  </label>
                </div>
              </>
            )}

            {/* Submit Button */}
            <button type="submit" className="lp-submit-button" disabled={loading}>
              {loading ? (
                <span>{lang === 'gu' ? 'ચકાસણી ચાલુ છે...' : 'Verifying...'}</span>
              ) : tab === 'register' ? (
                <span>{lang === 'gu' ? 'ખાતું બનાવો અને પ્રવેશ કરો (Complete Registration & Login) →' : 'Complete Registration & Login →'}</span>
              ) : (
                <span>{lang === 'gu' ? 'પ્રવેશ કરો (Login) →' : 'Sign In →'}</span>
              )}
            </button>

            {/* Switch Tab Link */}
            <div className="lp-switch-row">
              {tab === 'register' ? (
                <button
                  type="button"
                  className="lp-switch-btn"
                  onClick={() => setTab('login')}
                >
                  {lang === 'gu' ? 'પહેલેથી ખાતું છે? ફક્ત મોબાઇલ નંબરથી લૉગિન કરો →' : 'Already registered? Login with mobile number →'}
                </button>
              ) : (
                <button
                  type="button"
                  className="lp-switch-btn"
                  onClick={() => setTab('register')}
                >
                  {lang === 'gu' ? 'નવું ખાતું બનાવવું છે? અહીં નોંધણી કરો →' : 'New here? Create an account now →'}
                </button>
              )}
            </div>

          </form>

        </div>

      </div>

      {/* Bottom Bar: Privacy & Helpline */}
      <div className="lp-bottom-security-bar">
        <div>
          🔒 {lang === 'gu'
            ? 'ખેડૂતોનો વ્યક્તિગત ડેટા ગુજરાત સરકારના ડેટા સુરક્ષા ધારા અનુસાર સુરક્ષિત રાખવામાં આવે છે.'
            : 'User personal information is encrypted and secured under Gujarat Data Protection Guidelines.'}
        </div>
        <div>
          🎧 {lang === 'gu' ? 'નિઃશુલ્ક હેલ્પડેસ્ક: ૧૮૦૦-૫૪૩-૩૮૮' : 'Toll-Free Helpdesk: 1800-543-388'} &nbsp;|&nbsp; {lang === 'gu' ? 'સવારે ૮:૦૦ થી રાત્રે ૮:૦૦' : '8:00 AM to 8:00 PM'}
        </div>
      </div>

    </div>
  );
};

export default LoginPage;