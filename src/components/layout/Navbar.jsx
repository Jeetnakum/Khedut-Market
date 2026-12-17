import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getPriceHighlights } from '../../services/api';
import { formatPrice, formatDigits } from '../../utils/numberUtils';
import { getApmcYardLabel } from '../../data/gujaratLocations';
import { getApmcCommodityLabel } from '../../utils/apmcLocalization';
import toast from 'react-hot-toast';
import './Navbar.css';

/* ---- Fallback APMC Ticker items used only while live API loads ---- */
const FALLBACK_TICKER_ITEMS = [
  { apmc: 'Rajkot APMC', district: 'Rajkot', commodity: 'Cotton', minPrice: 7400, maxPrice: 8725, modalPrice: 8400 },
  { apmc: 'Gondal APMC', district: 'Rajkot', commodity: 'Groundnut', minPrice: 6700, maxPrice: 7050, modalPrice: 6850 },
  { apmc: 'Unjha APMC', district: 'Mehsana', commodity: 'Cumin', minPrice: 26000, maxPrice: 29250, modalPrice: 27250 },
  { apmc: 'Deesa APMC', district: 'Banaskantha', commodity: 'Mustard', minPrice: 5400, maxPrice: 5900, modalPrice: 5625 },
];

const ApmcTicker = () => {
  const { lang } = useLanguage();
  const isGu = lang === 'gu';
  const [liveRows, setLiveRows] = useState([]);
  const [bulletinDate, setBulletinDate] = useState('');

  useEffect(() => {
    let active = true;
    getPriceHighlights()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res.data?.tickerItems) ? res.data.tickerItems : [];
        if (rows.length > 0) {
          setLiveRows(rows);
        }
        if (res.data?.latestArrivalDate) {
          setBulletinDate(res.data.latestArrivalDate);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const baseList = liveRows.length > 0 ? liveRows : FALLBACK_TICKER_ITEMS;
  const items = [...baseList, ...baseList];

  return (
    <div className="apmc-ticker">
      <div className="apmc-ticker__inner">
        {/* Fixed Left Badge */}
        <div className="apmc-ticker__badge">
          <span className="ticker-dot"></span>
          <span>{isGu ? 'લાઈવ APMC મંડી ભાવ' : 'LIVE APMC MANDI RATES'}</span>
        </div>

        {/* Scrolling Items */}
        <div className="apmc-ticker__scroll-container">
          <div className="apmc-ticker__track">
            {items.map((item, idx) => {
              const apmcLbl = getApmcYardLabel(item.apmc, item.district, lang);
              const cropLbl = getApmcCommodityLabel(item.commodity, lang);
              const min20 = Math.round(Number(item.minPrice || item.modalPrice || 0) / 5);
              const max20 = Math.round(Number(item.maxPrice || item.modalPrice || 0) / 5);
              const mod20 = Math.round(Number(item.modalPrice || 0) / 5);
              const rangeStr =
                min20 === max20
                  ? `${formatPrice(mod20, isGu)} / ${isGu ? '૨૦ કિ.ગ્રા.' : '20 kg'}`
                  : `${formatPrice(min20, isGu)} - ${formatPrice(max20, isGu)} / ${isGu ? '૨૦ કિ.ગ્રા.' : '20 kg'}`;

              return (
                <span key={idx} className="apmc-ticker__item">
                  <span className="apmc-ticker__market">{apmcLbl}:</span>
                  <span className="apmc-ticker__crop">{cropLbl}</span>
                  <span className="apmc-ticker__price">{rangeStr}</span>
                  <span className={`apmc-ticker__change ${item.trend === 'down' ? 'down' : 'up'}`}>
                    {item.trend === 'down' ? '▼' : '▲'} {formatPrice(mod20, isGu)}
                  </span>
                  <span className="apmc-ticker__sep">|</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Pinned Right Update Timestamp */}
        <div className="apmc-ticker__timestamp">
          <span>
            ⏱️{' '}
            {bulletinDate
              ? isGu
                ? `લાઈવ તારીખ: ${formatDigits(bulletinDate, true)}`
                : `Live: ${bulletinDate}`
              : isGu
              ? 'લાઈવ AGMARKNET ફીડ'
              : 'Live AGMARKNET Feed'}
          </span>
        </div>
      </div>
    </div>
  );
};

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { lang, toggleLang, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(location.pathname);
  const dropdownRef = useRef(null);

  // Seamlessly identify role context based on path or authenticated user role
  const isTrader = location.pathname.startsWith('/buyer') || (isAuthenticated && user?.role === 'trader' && !location.pathname.startsWith('/farmer') && !location.pathname.startsWith('/public-buyer'));
  const isFarmer = (!isTrader && (location.pathname.startsWith('/farmer') || (isAuthenticated && user?.role === 'farmer' && !location.pathname.startsWith('/public-buyer'))));
  const isPublicBuyer = (!isTrader && !isFarmer && (location.pathname.startsWith('/public-buyer') || (isAuthenticated && user?.role === 'publicBuyer')));
  const homeLink = isTrader ? '/buyer/dashboard' : (isFarmer ? '/farmer/dashboard' : (isPublicBuyer ? '/public-buyer/dashboard' : '/'));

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

  // Close dropdowns when route changes without effect cascading
  if (prevPathname !== location.pathname) {
    setPrevPathname(location.pathname);
    setProfileDropdownOpen(false);
    setMenuOpen(false);
  }

  const handleVoiceSearch = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.lang = lang === 'gu' ? 'gu-IN' : 'en-IN';
      recognition.start();
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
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
      <ApmcTicker />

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
                  <span className="nav-text-primary">{lang === 'gu' ? 'પાક ખરીદો' : 'Buy Crops'}</span>
                </NavLink>
                <NavLink to="/public-buyer/orders" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'મારા ઓર્ડર્સ' : 'My Orders'}</span>
                </NavLink>
                <NavLink to="/public-buyer/b2b" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'કિરાણા B2B' : 'Kirana B2B'}</span>
                </NavLink>
                <NavLink to="/prices" className={({ isActive }) => `navbar__link ${isActive ? 'active' : ''}`}>
                  <span className="nav-text-primary">{lang === 'gu' ? 'મંડી ભાવ' : 'APMC Rates'}</span>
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
                      {(() => {
                        if (lang === 'en') {
                          if (user?.nameEn) return user.nameEn.split(' ')[0];
                          const raw = user?.name || '';
                          if (raw.includes('પરેશ')) return 'Pareshbhai';
                          if (raw.includes('રમેશ')) return 'Rameshbhai';
                          if (raw.includes('હસમુખ')) return 'Hasmukhbhai';
                          if (raw.includes('કાનજી')) return 'Kanjibhai';
                          return isTrader ? 'Trader' : isPublicBuyer ? 'Buyer' : 'Farmer';
                        }
                        return user?.name?.split(' ')[0] || (isTrader ? 'વેપારી' : isPublicBuyer ? 'ગ્રાહક' : 'ખેડૂત');
                      })()}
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
                        <strong className="npd-name">
                          {(lang === 'en' ? (user?.nameEn || user?.name) : (user?.name || user?.nameEn)) ||
                            (isTrader ? (lang === 'gu' ? 'શ્રી જીનિંગ ઇન્ડસ્ટ્રીઝ' : 'Shree Ginning Industries') : isPublicBuyer ? (lang === 'gu' ? 'રમેશભાઈ શાહ' : 'Rameshbhai Shah') : (lang === 'gu' ? 'રમેશભાઈ પટેલ' : 'Rameshbhai Patel'))}
                        </strong>
                        <span className="npd-badge">
                          🛡️ {isTrader
                            ? (lang === 'gu' ? 'APMC લાઇસન્સ પ્રાપ્ત વેપારી' : 'APMC Licensed Trader')
                            : isPublicBuyer
                              ? (lang === 'gu' ? 'પ્રમાણિત જાહેર ગ્રાહક' : 'Verified Citizen Buyer')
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
              <span className="hamburger-bar bar-top"></span>
              <span className="hamburger-bar bar-mid"></span>
              <span className="hamburger-bar bar-bot"></span>
            </button>
          </div>

        </div>

        {/* Mobile Navigation Drawer with Backdrop Overlay */}
        {menuOpen && (
          <div className="navbar__mobile-overlay" onClick={() => setMenuOpen(false)}>
            <div className="navbar__mobile-drawer" onClick={(e) => e.stopPropagation()}>
              <div className="drawer__top">
                <div className="drawer__top-brand">
                  <div className="drawer__top-icon">🚜</div>
                  <span className="drawer__title">{lang === 'gu' ? 'કિસાન બજાર' : 'KisanBazaar'}</span>
                </div>
                <button
                  type="button"
                  className="drawer__close"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                >
                  ✕
                </button>
              </div>

              {isAuthenticated && user && (
                <div className="drawer__user-banner">
                  <div className="drawer__ub-avatar">{isTrader ? '🏢' : isPublicBuyer ? '🛒' : '👨‍🌾'}</div>
                  <div className="drawer__ub-info">
                    <strong className="drawer__ub-name">
                      {(lang === 'en' ? (user?.nameEn || user?.name) : (user?.name || user?.nameEn)) ||
                        (isTrader ? (lang === 'gu' ? 'ગણેશ ટ્રેડિંગ' : 'Ganesh Trading') : isPublicBuyer ? (lang === 'gu' ? 'રમેશભાઈ શાહ' : 'Rameshbhai Shah') : (lang === 'gu' ? 'રમેશભાઈ પટેલ' : 'Rameshbhai Patel'))}
                    </strong>
                    <span className="drawer__ub-role">
                      {isTrader
                        ? (lang === 'gu' ? '🛡️ APMC લાયસન્સ વેપારી' : '🛡️ APMC Licensed Trader')
                        : isPublicBuyer
                          ? (lang === 'gu' ? '🛡️ પ્રમાણિત ગ્રાહક' : '🛡️ Verified Buyer')
                          : (lang === 'gu' ? '🛡️ ૭/૧૨ પ્રમાણિત ખેડૂત' : '🛡️ 7/12 Verified Farmer')}
                    </span>
                  </div>
                </div>
              )}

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
          </div>
        )}
      </header>
    </>
  );
};

export default Navbar;
