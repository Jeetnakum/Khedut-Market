import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import './NotFoundPage.css';

const NotFoundPage = () => {
  const { lang } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const isGu = lang === 'gu';

  const userDashboard = user?.role === 'trader'
    ? '/buyer/dashboard'
    : user?.role === 'publicBuyer'
    ? '/public-buyer/dashboard'
    : '/farmer/dashboard';

  return (
    <div className="kb-not-found-page">
      <div className="kb-nf-card">
        <div className="kb-nf-badge">404 ERROR</div>
        <div className="kb-nf-icon">🚜</div>
        <h1 className="kb-nf-title">
          {isGu ? 'પેજ મળી શક્યું નથી' : 'Page Not Found'}
        </h1>
        <p className="kb-nf-sub">
          {isGu
            ? 'માફ કરશો, તમે જે પેજ શોધી રહ્યા છો તે અસ્તિત્વમાં નથી અથવા તેનું સરનામું બદલાઈ ગયું છે.'
            : 'Sorry, the page you are looking for does not exist or has been moved.'}
        </p>

        <div className="kb-nf-links-grid">
          <Link to="/" className="kb-nf-btn primary">
            🏠 {isGu ? 'મુખ્ય પેજ (Home)' : 'Home Page'}
          </Link>
          <Link to="/listings" className="kb-nf-btn">
            🌾 {isGu ? 'બજાર પાક (Market)' : 'Marketplace'}
          </Link>
          <Link to="/prices" className="kb-nf-btn">
            📈 {isGu ? 'મંડી ભાવ (APMC)' : 'APMC Mandi Rates'}
          </Link>
          {isAuthenticated ? (
            <Link to={userDashboard} className="kb-nf-btn portal">
              📊 {isGu ? 'તમારું ડેશબોર્ડ' : 'Your Dashboard'}
            </Link>
          ) : (
            <Link to="/login" className="kb-nf-btn portal">
              🔑 {isGu ? 'લૉગિન / નોંધણી' : 'Login / Register'}
            </Link>
          )}
        </div>

        <div className="kb-nf-footer">
          <span>📞 {isGu ? 'સહાયતા હેલ્પલાઇન: ૧૮૦૦-૫૪૩-૩૮૮' : 'Toll-Free Helpline: 1800-543-388'}</span>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
