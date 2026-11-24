import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import toast from 'react-hot-toast';
import './Navbar.css';

/* ---- Live APMC Ticker Data with clean bilingual support ---- */
const TICKER_ITEMS = [
  { apmcGu: 'રાજકોટ યાર્ડ', apmcEn: 'Rajkot Mandi', cropGu: 'કપાસ શંકર', cropEn: 'Shankar Cotton', rangeGu: '₹૧,૪૮૦ - ₹૧,૭૪૫ / ૨૦ કિ.ગ્રા.', rangeEn: '₹1,480 - ₹1,745 / 20 kg', changeGu: '+₹૩૫', changeEn: '+₹35', up: true },
  { apmcGu: 'ગોંડલ યાર્ડ', apmcEn: 'Gondal Mandi', cropGu: 'મગફળી G-20', cropEn: 'Groundnut G-20', rangeGu: '₹૧,૩૪૦ - ₹૧,૪૧૦ / ૨૦ કિ.ગ્રા.', rangeEn: '₹1,340 - ₹1,410 / 20 kg', changeGu: '+₹૧૮', changeEn: '+₹18', up: true },
  { apmcGu: 'ઊંઝા ગંજબજાર', apmcEn: 'Unjha Market', cropGu: 'જીરૂ આબુ રોડ', cropEn: 'Cumin Seed', rangeGu: '₹૫,૨૦૦ - ₹૫,૮૫૦ / ૨૦ કિ.ગ્રા.', rangeEn: '₹5,200 - ₹5,850 / 20 kg', changeGu: '+₹૧૧૦', changeEn: '+₹110', up: true },
  { apmcGu: 'મહુવા માર્કેટ', apmcEn: 'Mahuva Mandi', cropGu: 'સફેદ તલ', cropEn: 'White Sesame', rangeGu: '₹૨,૮૦૦ - ₹૩,૧૦૦ / ૨૦ કિ.ગ્રા.', rangeEn: '₹2,800 - ₹3,100 / 20 kg', changeGu: '+₹૪૫', changeEn: '+₹45', up: true },
  { apmcGu: 'ડીસા યાર્ડ', apmcEn: 'Deesa Mandi', cropGu: 'રાયડો દેશી', cropEn: 'Desi Mustard', rangeGu: '₹૧,૦૮૦ - ₹૧,૧૮૦ / ૨૦ કિ.ગ્રા.', rangeEn: '₹1,080 - ₹1,180 / 20 kg', changeGu: '-₹૧૦', changeEn: '-₹10', up: false },
  { apmcGu: 'અમરેલી યાર્ડ', apmcEn: 'Amreli Mandi', cropGu: 'તલ સફેદ', cropEn: 'Sesame White', rangeGu: '₹૨,૬૦૦ - ₹૨,૯૫૦ / ૨૦ કિ.ગ્રા.', rangeEn: '₹2,600 - ₹2,950 / 20 kg', changeGu: '+₹૨૦', changeEn: '+₹20', up: true },
];

const ApmcTicker = ({ isPublicBuyer }) => {
  const { lang } = useLanguage();
  const isGu = lang === 'gu';
  const items = [...TICKER_ITEMS, ...TICKER_ITEMS];

  if (isPublicBuyer) {
    return (
      <div className="apmc-ticker apmc-ticker-public">
        <div className="apmc-ticker__inner">
          <div className="apmc-ticker__badge" style={{ background: '#14532d' }}>
            <span className="ticker-dot"></span>
            <span>{isGu ? '🌾 સીધું ખેતરેથી ઘર સુધી' : '🌾 DIRECT FARM-TO-DOOR'}</span>
          </div>

          <div className="apmc-ticker__scroll-container">
            <div className="apmc-ticker__track">
              <span className="apmc-ticker__item">
                <span className="text-white font-semibold">
                  {isGu ? 'નાના પેકિંગમાં શુદ્ધ, ઓર્ગેનિક અને સીધા ખેડૂત દ્વારા પેક કરેલ પાક (GST ઇનવોઇસ ઉપલબ્ધ)' : 'Direct Farm-Fresh Quantities: 5kg, 10kg, 25kg, 1 Bag (GST Invoices Available)'}
                </span>
                <span className="apmc-ticker__sep">|</span>
                <span>{isGu ? 'ઘઉં ટુકડા: ₹૪૪/કિલો • શુદ્ધ દેશી તેલ: ₹૧૮૦/કિલો • તુવેર દાળ અનપોલિશ્ડ: ₹૧૪૦/કિલો' : 'Wheat: ₹44/kg • Desi Oil: ₹180/kg • Toor Dal: ₹140/kg'}</span>
                <span className="apmc-ticker__sep">|</span>
                <span className="text-emerald-300 font-bold">{isGu ? '૧૦૦% પ્રમાણિત ખેડૂતો • મફત ડિલિવરી' : '100% Certified Farmers • Free Delivery'}</span>
              </span>
            </div>
          </div>

          <div className="apmc-ticker__timestamp" style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', color: '#86efac' }}>{isGu ? 'લોકપ્રિય જથ્થો:' : 'Packs:'}</span>
            <Link to="/public-buyer/dashboard#crops" style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600 }}>{isGu ? '૫ કિલો' : '5 kg'}</Link>
            <Link to="/public-buyer/dashboard#crops" style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600 }}>{isGu ? '૧૦ કિલો' : '10 kg'}</Link>
            <Link to="/public-buyer/dashboard#crops" style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600 }}>{isGu ? '૨૫ કિલો (૧ કટ્ટો)' : '25 kg'}</Link>
            <Link to="/public-buyer/b2b" style={{ background: '#f59e0b', color: '#000', padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700 }}>{isGu ? '૧ ક્વિન્ટલ (દુકાનદાર)' : '1 Qtl (Store)'}</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="apmc-ticker">
      <div className="apmc-ticker__inner">
        {/* Fixed Left Badge */}
        <div className="apmc-ticker__badge">
          <span className="ticker-dot"></span>
          <span>{isGu ? 'લાઈવ મંડી ભાવ (APMC)' : 'LIVE MANDI RATES (APMC)'}</span>
        </div>

        {/* Scrolling Items */}
        <div className="apmc-ticker__scroll-container">
          <div className="apmc-ticker__track">
            {items.map((item, idx) => (
              <span key={idx} className="apmc-ticker__item">
                <span className="apmc-ticker__market">{isGu ? item.apmcGu : item.apmcEn}:</span>
                <span className="apmc-ticker__crop">{isGu ? item.cropGu : item.cropEn}</span>
                <span className="apmc-ticker__price">{isGu ? item.rangeGu : item.rangeEn}</span>
                <span className={`apmc-ticker__change ${item.up ? 'up' : 'down'}`}>
                  {item.up ? '▲' : '▼'} {isGu ? item.changeGu : item.changeEn}
                </span>
                <span className="apmc-ticker__sep">|</span>
              </span>
            ))}
          </div>
        </div>

        {/* Pinned Right Update Timestamp */}
        <div className="apmc-ticker__timestamp">
          <span>⏱️ {isGu ? 'અપડેટ: ૭ મિનિટ પહેલા' : 'Updated: 7 min ago'}</span>
        </div>
      </div>
    </div>
  );
};

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { lang, toggleLang, setLanguage } = useLanguage();
  const [navSearch, setNavSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  // If farmer is authenticated, farmer portal navigation remains active everywhere
  const isFarmer = (isAuthenticated && user?.role === 'farmer') || location.pathname.startsWith('/farmer');
  const isTrader = (isAuthenticated && user?.role === 'trader') || location.pathname.startsWith('/buyer');
  const isPublicBuyer = (isAuthenticated && user?.role === 'publicBuyer') || location.pathname.startsWith('/public-buyer');
  const homeLink = isFarmer ? '/farmer/dashboard' : (isTrader ? '/buyer/dashboard' : (isPublicBuyer ? '/public-buyer/dashboard' : '/'));

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close dropdown on route change
  useEffect(() => {
    setProfileDropdownOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  const handleVoiceSearch = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.lang = lang === 'gu' ? 'gu-IN' : 'en-IN';
      recognition.start();
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setNavSearch(transcript);
        navigate(`/listings?search=${encodeURIComponent(transcript)}`);
      };
    } else {
      alert(lang === 'gu' ? 'તમારા બ્રાઉઝરમાં વોઇસ સર્ચ સપોર્ટ નથી' : 'Voice search is not supported in this browser');
    }
  };

  const handleLogout = () => {
    logout();
    setProfileDropdownOpen(false);
    setMenuOpen(false);
    toast.success(
      lang === 'gu' ? 'સફળતાપૂર્વક લૉગઆઉટ થયા! 🙏' : 'Logged out successfully! 🙏'
    );
    navigate('/login');
  };

  return (
    <>
      {/* 1. Top APMC Ticker */}
      <ApmcTicker isPublicBuyer={isPublicBuyer} />

      {/* 2. Main Navbar */}
      <header className="navbar">
        <div className="navbar__inner">

          {/* Logo with Tractor Icon */}
          <Link to={homeLink} className="navbar__logo">
            <div className="navbar__logo-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 17h18"></path>
                <path d="M6 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"></path>
                <path d="M18 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"></path>
                <path d="M9 14h6"></path>
                <path d="M9 11V7l4-2v6"></path>
                <path d="M17 11V5"></path>
              </svg>
            </div>
            <div className="navbar__logo-text">
              <span className="navbar__logo-main">
                {lang === 'gu' ? 'કિસાન બજાર' : 'KisanBazaar'}
              </span>
              <span className="navbar__logo-sub">
                {isFarmer
                  ? (lang === 'gu' ? 'ગુજરાત ઈ-મંડી - ખેડૂત પોર્ટલ' : 'Gujarat E-Mandi - Farmer Portal')
                  : isTrader
                  ? (lang === 'gu' ? 'ગુજરાત ઈ-મંડી - વેપારી પોર્ટલ' : 'Gujarat E-Mandi - Trader Portal')
                  : isPublicBuyer
                  ? (lang === 'gu' ? 'ગુજરાત ઈ-મંડી - ગ્રાહક પોર્ટલ' : 'Gujarat E-Mandi - Citizen Buyer Portal')
                  : (lang === 'gu' ? 'ગુજરાત ઓનલાઇન કૃષિ મંડી મંચ' : 'Gujarat Online Agri Mandi Platform')}
              </span>
            </div>
          </Link>

          {/* Navbar Search Capsule Button - Visible only on Public Pages to keep portal clean */}
          {!isAuthenticated && (
            <div className="navbar__search-capsule" onClick={() => navigate('/listings')} title={lang === 'gu' ? 'પાક શોધો' : 'Search Crops'}>
              <span className="search-cap-icon">🔍</span>
              <span className="search-cap-divider"></span>
              <button
                type="button"
                className="search-cap-mic"
                onClick={(e) => { e.stopPropagation(); handleVoiceSearch(); }}
                title={lang === 'gu' ? 'વોઇસ દ્વારા શોધો' : 'Voice Search'}
              >
                🎙️
              </button>
            </div>
          )}

          {/* Navigation Links */}
          <nav className="navbar__links">
            {isFarmer ? (
              <>
                <NavLink to="/farmer/dashboard" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'મુખ્ય પેજ' : 'Home'}</span>
                </NavLink>
                <NavLink to="/farmer/my-crops" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'મારા પાક સ્ટોક' : 'My Crops'}</span>
                </NavLink>
                <NavLink to="/prices" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'મંડી ભાવ' : 'APMC Rates'}</span>
                </NavLink>
                <NavLink to="/farmer/traders" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'વેપારીઓ' : 'Traders'}</span>
                </NavLink>
                <NavLink to="/farmer/messages" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'ડીલ રૂમ' : 'Deal Room'}</span>
                </NavLink>
              </>
            ) : isTrader ? (
              <>
                <NavLink to="/buyer/dashboard" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'મુખ્ય પેજ' : 'Home'}</span>
                </NavLink>
                <NavLink to="/buyer/browse" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'બજાર પાક' : 'Market'}</span>
                </NavLink>
                <NavLink to="/buyer/saved" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'સેવ કરેલ' : 'Saved'}</span>
                </NavLink>
                <NavLink to="/buyer/messages" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'ડીલ રૂમ' : 'Deal Room'}</span>
                </NavLink>
                <NavLink to="/prices" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'મંડી ભાવ' : 'APMC Rates'}</span>
                </NavLink>
              </>
            ) : isPublicBuyer ? (
              <>
                <NavLink to="/public-buyer/dashboard" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'મુખ્ય પેજ' : 'Home'}</span>
                </NavLink>
                <NavLink to="/public-buyer/browse" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'પાક બજાર' : 'Marketplace'}</span>
                </NavLink>
                <NavLink to="/public-buyer/orders" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'મારા ઓર્ડર્સ' : 'My Orders'}</span>
                </NavLink>
                <NavLink to="/public-buyer/help" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'ઓર્ડર સહાયતા' : 'Order Help'}</span>
                </NavLink>
                <NavLink to="/public-buyer/b2b" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'કિરાણા B2B' : 'Kirana B2B'}</span>
                </NavLink>
                <NavLink to="/public-buyer/feedback" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'રેટિંગ/ફીડબેક' : 'Feedback'}</span>
                </NavLink>
              </>
            ) : (
              <>
                <NavLink to="/" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`} end>
                  <span className="nav-text-primary">{lang === 'gu' ? 'મુખ્ય પેજ' : 'Home'}</span>
                </NavLink>
                <NavLink to="/listings" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'બજાર પાક' : 'Marketplace'}</span>
                </NavLink>
                <NavLink to="/prices" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'મંડી ભાવ' : 'APMC Rates'}</span>
                </NavLink>
                <NavLink to="/about" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'અમારા વિશે' : 'About'}</span>
                </NavLink>
                <NavLink to="/about#helpline" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'સહાયતા' : 'Helpline'}</span>
                </NavLink>
              </>
            )}
          </nav>

          {/* Right Action Tools */}
          <div className="navbar__actions">
            
            {/* Language Toggle Dropdown Pill */}
            <button className="navbar__lang-pill" onClick={toggleLang} title={lang === 'gu' ? 'Switch to English' : 'ગુજરાતીમાં બદલો'}>
              <span className="lang-icon">🌐</span>
              <span className="lang-label">{lang === 'gu' ? 'ગુજરાતી' : 'English'}</span>
              <span className="lang-arrow">▾</span>
            </button>

            {/* Helpline quick link - Only shown on public pages to avoid cluttering portal */}
            {!isAuthenticated && (
              <a href="tel:1800543388" className="navbar__helpline-pill" title="Toll-Free Helpline">
                <span className="hl-icon">📞</span>
                <span className="hl-num">{lang === 'gu' ? '૧૮૦૦-૫૪૩-૩૮૮' : '1800-543-388'}</span>
              </a>
            )}

            {/* Public Buyer City & Helpline & Cart Tools */}
            {isPublicBuyer && (
              <>
                <div className="navbar__city-capsule" style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '6px 12px', borderRadius: '20px', fontSize: '0.8rem', color: '#166534', fontWeight: 600 }}>
                  <span>📍</span>
                  <span>{lang === 'gu' ? 'અમદાવાદ / ગાંધીનગર' : 'Ahmedabad'}</span>
                </div>
                <a href="tel:1800543388" className="navbar__helpline-pill" title="Toll-Free Helpline" style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #cbd5e1', padding: '6px 10px', borderRadius: '20px', fontSize: '0.78rem', color: '#334155', textDecoration: 'none', fontWeight: 600 }}>
                  <span>📞</span>
                  <span>{lang === 'gu' ? '૧૮૦૦-૫૪૩-૩૮૮' : '1800-543-388'}</span>
                </a>
                <Link to="/public-buyer/orders" className="navbar__cart-btn" style={{ position: 'relative', background: '#ffffff', border: '1px solid #cbd5e1', padding: '6px 10px', borderRadius: '8px', fontSize: '1.1rem', textDecoration: 'none' }} title={lang === 'gu' ? 'ઓર્ડર્સ / કાર્ટ' : 'Cart'}>
                  🛒
                  <span style={{ position: 'absolute', top: '-6px', right: '-6px', background: '#ef4444', color: '#ffffff', fontSize: '0.65rem', fontWeight: 800, width: '18px', height: '18px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    ૨
                  </span>
                </Link>
              </>
            )}

            {/* Sell Crop or Buy Crops / Post Demand Button */}
            {isTrader ? (
              <Link to="/buyer/post-demand" className="navbar__sell-crop-btn">
                <span className="btn-icon">📢</span>
                <span className="btn-single-txt">{lang === 'gu' ? 'માગ પ્રકાશિત' : 'Post Demand'}</span>
              </Link>
            ) : isPublicBuyer ? (
              <Link to="/public-buyer/browse" className="navbar__sell-crop-btn">
                <span className="btn-icon">🛒</span>
                <span className="btn-single-txt">{lang === 'gu' ? 'પાક ખરીદો' : 'Buy Crops'}</span>
              </Link>
            ) : (
              <Link to="/farmer/add-crop" className="navbar__sell-crop-btn">
                <span className="btn-icon">⊕</span>
                <span className="btn-single-txt">{lang === 'gu' ? 'પાક વેચો' : 'Sell Crop'}</span>
              </Link>
            )}

            {/* User Profile Capsule with Interactive Dropdown & Direct Logout */}
            {isAuthenticated ? (
              <div className="navbar__profile-container" ref={dropdownRef}>
                <button
                  type="button"
                  className={`navbar__login-btn ${profileDropdownOpen ? 'active' : ''}`}
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  title="User Profile & Menu"
                >
                  <span className="btn-icon">{isTrader ? '🏢' : isPublicBuyer ? '🛒' : '👤'}</span>
                  <div className="btn-text-stacked">
                    <span className="btn-main-txt">
                      {user?.name?.split(' ')[0] || (isTrader ? (lang === 'gu' ? 'વેપારી' : 'Trader') : isPublicBuyer ? (lang === 'gu' ? 'ગ્રાહક' : 'Buyer') : (lang === 'gu' ? 'ખેડૂત' : 'Farmer'))}
                    </span>
                    <span className="btn-sub-txt">
                      {isTrader
                        ? (lang === 'gu' ? 'વેપારી ખાતું' : 'Licensed Trader')
                        : isPublicBuyer
                        ? (lang === 'gu' ? 'ખરીદદાર' : 'Public Buyer')
                        : user?.verified712 
                        ? (lang === 'gu' ? '૭/૧૨ પ્રમાણિત' : '7/12 Verified') 
                        : (lang === 'gu' ? 'ખેડૂત ખાતું' : 'Farmer')}
                    </span>
                  </div>
                  <span className="btn-dropdown-arrow">▾</span>
                </button>

                {/* Direct Visible Logout Icon Button for Instant 1-Click Access */}
                <button
                  type="button"
                  className="navbar__quick-logout-btn"
                  onClick={handleLogout}
                  title={lang === 'gu' ? 'લૉગઆઉટ કરો' : 'Logout'}
                >
                  <span className="lo-icon">🚪</span>
                  <span className="lo-text">{lang === 'gu' ? 'લૉગઆઉટ' : 'Logout'}</span>
                </button>

                {/* Profile Dropdown Menu */}
                {profileDropdownOpen && (
                  <div className="navbar__profile-dropdown">
                    <div className="npd-header">
                      <div className="npd-avatar">{isTrader ? '🏭' : isPublicBuyer ? '🛒' : '👨‍🌾'}</div>
                      <div className="npd-user-info">
                        <strong className="npd-name">{user?.name || (isTrader ? (lang === 'gu' ? 'શ્રી જીનિંગ ઇન્ડસ્ટ્રીઝ' : 'Shree Ginning Industries') : isPublicBuyer ? (lang === 'gu' ? 'રમેશભાઈ શાહ' : 'Rameshbhai Shah') : (lang === 'gu' ? 'રમેશભાઈ પટેલ' : 'Rameshbhai Patel'))}</strong>
                        <span className="npd-badge">
                          🛡️ {isTrader
                            ? (lang === 'gu' ? 'APMC લાઇસન્સ પ્રાપ્ત વેપારી' : 'APMC Licensed Trader')
                            : isPublicBuyer
                            ? (lang === 'gu' ? 'પ્રમાણિત ગ્રાહક (Public Buyer)' : 'Verified Citizen Buyer')
                            : (lang === 'gu' ? '૭/૧૨ વેરિફાઇડ ખેડૂત' : '7/12 Verified Farmer')}
                        </span>
                      </div>
                    </div>

                    <div className="npd-menu">
                      {isTrader ? (
                        <>
                          <Link to="/buyer/dashboard" className="npd-item">
                            <span>📊</span> {lang === 'gu' ? 'વેપારી ડેશબોર્ડ' : 'Trader Dashboard'}
                          </Link>
                          <Link to="/buyer/profile" className="npd-item">
                            <span>⚙️</span> {lang === 'gu' ? 'બિઝનેસ પ્રોફાઇલ & APMC' : 'Business Profile & APMC'}
                          </Link>
                          <Link to="/buyer/saved" className="npd-item">
                            <span>🔖</span> {lang === 'gu' ? 'સેવ કરેલ વોચલિસ્ટ' : 'Saved Watchlist'}
                          </Link>
                          <Link to="/buyer/messages" className="npd-item">
                            <span>💬</span> {lang === 'gu' ? 'ડીલ રૂમ અને વાટાઘાટો' : 'Deal Room & Messages'}
                          </Link>
                        </>
                      ) : isPublicBuyer ? (
                        <>
                          <Link to="/public-buyer/dashboard" className="npd-item">
                            <span>📊</span> {lang === 'gu' ? 'ગ્રાહક ડેશબોર્ડ' : 'Buyer Dashboard'}
                          </Link>
                          <Link to="/public-buyer/browse" className="npd-item">
                            <span>🌾</span> {lang === 'gu' ? 'પાક બજાર (ખરીદી)' : 'Buy Crops Market'}
                          </Link>
                          <Link to="/public-buyer/orders" className="npd-item">
                            <span>📦</span> {lang === 'gu' ? 'મારા ઓર્ડર્સ & લાઈવ ટ્રેકિંગ' : 'Orders & Live Tracking'}
                          </Link>
                          <Link to="/public-buyer/help" className="npd-item">
                            <span>🛠️</span> {lang === 'gu' ? 'ઓર્ડર સહાયતા અને ફેરફાર' : 'Order Help Center'}
                          </Link>
                          <Link to="/public-buyer/b2b" className="npd-item">
                            <span>🏬</span> {lang === 'gu' ? 'કિરાણા B2B GST બિલિંગ' : 'Kirana B2B GST Invoicing'}
                          </Link>
                          <Link to="/public-buyer/feedback" className="npd-item">
                            <span>⭐</span> {lang === 'gu' ? 'રેટિંગ અને ફીડબેક' : 'Rate & Feedback'}
                          </Link>
                          <Link to="/public-buyer/profile" className="npd-item">
                            <span>⚙️</span> {lang === 'gu' ? 'પ્રોફાઇલ & સરનામાં' : 'Profile & Addresses'}
                          </Link>
                        </>
                      ) : (
                        <>
                          <Link to="/farmer/dashboard" className="npd-item">
                            <span>📊</span> {lang === 'gu' ? 'ખેડૂત ડેશબોર્ડ' : 'Farmer Dashboard'}
                          </Link>
                          <Link to="/farmer/profile" className="npd-item">
                            <span>👤</span> {lang === 'gu' ? 'મારી પ્રોફાઇલ & ૭/૧૨' : 'My Profile & 7/12'}
                          </Link>
                          <Link to="/farmer/my-crops" className="npd-item">
                            <span>🌾</span> {lang === 'gu' ? 'મારા પાકની યાદી' : 'My Crop Listings'}
                          </Link>
                          <Link to="/farmer/messages" className="npd-item">
                            <span>💬</span> {lang === 'gu' ? 'ખેડૂત ડીલ રૂમ' : 'Farmer Deal Room'}
                          </Link>
                        </>
                      )}
                      
                      <div className="npd-divider"></div>
                      <button type="button" className="npd-item npd-logout" onClick={handleLogout}>
                        <span>🚪</span> {lang === 'gu' ? 'લૉગઆઉટ કરો' : 'Logout'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="navbar__login-btn">
                <span className="btn-icon">👤</span>
                <div className="btn-text-stacked">
                  <span className="btn-main-txt">{lang === 'gu' ? 'લૉગ ઇન' : 'Login'}</span>
                  <span className="btn-sub-txt">{lang === 'gu' ? 'ખેડૂત / વેપારી' : 'Farmer / Trader'}</span>
                </div>
              </Link>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              className={`navbar__hamburger ${menuOpen ? 'open' : ''}`}
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle navigation"
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
          </div>

        </div>

        {/* Mobile Navigation Drawer */}
        {menuOpen && (
          <div className="navbar__mobile-drawer">
            <div className="drawer__top">
              <span className="drawer__title">{lang === 'gu' ? 'મેનુ' : 'Menu'}</span>
              <button
                type="button"
                className="drawer__close"
                onClick={() => setMenuOpen(false)}
              >
                ✕
              </button>
            </div>

            <nav className="drawer__links">
              {isFarmer ? (
                <>
                  <Link to="/farmer/dashboard" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    📊 {lang === 'gu' ? 'મુખ્ય પેજ / ડેશબોર્ડ' : 'Home / Dashboard'}
                  </Link>
                  <Link to="/farmer/my-crops" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    🌾 {lang === 'gu' ? 'મારા પાક સ્ટોક' : 'My Crops'}
                  </Link>
                  <Link to="/prices" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    📈 {lang === 'gu' ? 'મંડી ભાવ' : 'APMC Rates'}
                  </Link>
                  <Link to="/farmer/traders" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    🏪 {lang === 'gu' ? 'વેપારીઓ' : 'Traders'}
                  </Link>
                  <Link to="/farmer/messages" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    💬 {lang === 'gu' ? 'ડીલ રૂમ' : 'Deal Room'}
                  </Link>
                  <Link to="/farmer/profile" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    👤 {lang === 'gu' ? 'પ્રોફાઇલ' : 'Profile'}
                  </Link>
                </>
              ) : isTrader ? (
                <>
                  <Link to="/buyer/dashboard" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    📊 {lang === 'gu' ? 'મુખ્ય પેજ' : 'Home'}
                  </Link>
                  <Link to="/buyer/browse" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    🛒 {lang === 'gu' ? 'બજાર પાક' : 'Market'}
                  </Link>
                  <Link to="/buyer/saved" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    🔖 {lang === 'gu' ? 'સેવ કરેલ' : 'Saved'}
                  </Link>
                  <Link to="/buyer/messages" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    💬 {lang === 'gu' ? 'ડીલ રૂમ' : 'Deal Room'}
                  </Link>
                  <Link to="/prices" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    📈 {lang === 'gu' ? 'મંડી ભાવ' : 'APMC Rates'}
                  </Link>
                  <Link to="/buyer/profile" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    ⚙️ {lang === 'gu' ? 'વેપારી પ્રોફાઇલ' : 'Trader Profile'}
                  </Link>
                </>
              ) : isPublicBuyer ? (
                <>
                  <Link to="/public-buyer/dashboard" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    📊 {lang === 'gu' ? 'મુખ્ય પેજ / ડેશબોર્ડ' : 'Home / Dashboard'}
                  </Link>
                  <Link to="/public-buyer/browse" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    🌾 {lang === 'gu' ? 'પાક ખરીદો (બજાર)' : 'Buy Crops Market'}
                  </Link>
                  <Link to="/public-buyer/orders" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    📦 {lang === 'gu' ? 'મારા ઓર્ડર & ટ્રેકિંગ' : 'My Orders & Tracking'}
                  </Link>
                  <Link to="/public-buyer/profile" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    👤 {lang === 'gu' ? 'પ્રોફાઇલ & સરનામાં' : 'Profile & Addresses'}
                  </Link>
                  <Link to="/prices" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    📈 {lang === 'gu' ? 'મંડી ભાવ' : 'APMC Rates'}
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    🏠 {lang === 'gu' ? 'મુખ્ય પેજ' : 'Home'}
                  </Link>
                  <Link to="/listings" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    🌾 {lang === 'gu' ? 'બજાર પાક' : 'Marketplace'}
                  </Link>
                  <Link to="/prices" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    📈 {lang === 'gu' ? 'મંડી ભાવ' : 'APMC Rates'}
                  </Link>
                  <Link to="/about" className="drawer__link" onClick={() => setMenuOpen(false)}>
                    ℹ️ {lang === 'gu' ? 'અમારા વિશે' : 'About'}
                  </Link>
                </>
              )}

              <div className="drawer__divider"></div>

              {/* Language Switch inside Mobile Drawer */}
              <div className="drawer__lang-toggle">
                <span>🌐 {lang === 'gu' ? 'ભાષા પસંદ કરો:' : 'Select Language:'}</span>
                <div className="drawer__lang-btns">
                  <button
                    type="button"
                    className={`lang-btn ${lang === 'gu' ? 'active' : ''}`}
                    onClick={() => { setLanguage('gu'); setMenuOpen(false); }}
                  >
                    ગુજરાતી
                  </button>
                  <button
                    type="button"
                    className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
                    onClick={() => { setLanguage('en'); setMenuOpen(false); }}
                  >
                    English
                  </button>
                </div>
              </div>

              {isAuthenticated ? (
                <button type="button" className="drawer__link drawer__logout" onClick={handleLogout}>
                  🚪 {lang === 'gu' ? 'લૉગઆઉટ' : 'Logout'}
                </button>
              ) : (
                <Link to="/login" className="drawer__link drawer__login-btn" onClick={() => setMenuOpen(false)}>
                  👤 {lang === 'gu' ? 'લૉગ ઇન / નોંધણી' : 'Login / Register'}
                </Link>
              )}
            </nav>
          </div>
        )}
      </header>
    </>
  );
};

export default Navbar;
