import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { publicBuyerService } from '../../services/publicBuyerService';
import QuickBuyModal from './QuickBuyModal';
import toast from 'react-hot-toast';
import './PublicBuyerDashboard.css';

const PublicBuyerDashboard = () => {
  const { user } = useAuth();
  const { lang, formatPrice, formatNumber } = useLanguage();
  const isGu = lang === 'gu';
  const navigate = useNavigate();

  const [stats, setStats] = useState(publicBuyerService.getStats());
  const [crops, setCrops] = useState(publicBuyerService.getCrops());
  const [orders, setOrders] = useState(publicBuyerService.getOrders());
  const [savedIds, setSavedIds] = useState(publicBuyerService.getSavedIds());
  const [activeCategory, setActiveCategory] = useState('all');

  // Quick Buy Modal State
  const [selectedCropForBuy, setSelectedCropForBuy] = useState(null);
  const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);

  // Refresh data on mount or after order
  const refreshData = () => {
    setStats(publicBuyerService.getStats());
    setCrops(publicBuyerService.getCrops());
    setOrders(publicBuyerService.getOrders());
    setSavedIds(publicBuyerService.getSavedIds());
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleOpenBuyModal = (crop) => {
    setSelectedCropForBuy(crop);
    setIsBuyModalOpen(true);
  };

  const handleToggleSave = (cropId, e) => {
    e.stopPropagation();
    const updated = publicBuyerService.toggleSave(cropId);
    setSavedIds(updated);
    if (updated.includes(cropId)) {
      toast.success(isGu ? 'પાક તમારી પસંદગી યાદીમાં સેવ થયો! ❤️' : 'Crop saved to wishlist! ❤️');
    } else {
      toast(isGu ? 'પસંદગી યાદીમાંથી દૂર કર્યો' : 'Removed from wishlist');
    }
  };

  const filteredCrops = activeCategory === 'all'
    ? crops
    : crops.filter(c => c.category === activeCategory);

  const activeOrders = orders.filter(
    o => o.deliveryStatus === 'pending' || o.deliveryStatus === 'confirmed' || o.deliveryStatus === 'dispatched'
  );
  const latestActiveOrder = activeOrders[0] || null;

  return (
    <div className="pbd-page">
      
      {/* Top Banner */}
      <div className="pbd-welcome-banner">
        <div className="pbd-welcome-left">
          <div className="pbd-role-pill">
            <span>🛒</span> {isGu ? 'સામાન્ય નાગરિક / ખરીદદાર પોર્ટલ' : 'Public Buyer & Household Portal'}
          </div>
          <h1 className="pbd-welcome-title">
            {isGu 
              ? `નમસ્તે, ${user?.name || 'રમેશભાઈ શાહ'}! 🙏` 
              : `Welcome, ${user?.nameEn || user?.name || 'Rameshbhai Shah'}! 🙏`}
          </h1>
          <p className="pbd-welcome-subtitle">
            {isGu
              ? 'ખેડૂતો પાસેથી સીધો ૧૦૦% શુદ્ધ અને ભેળસેળ વગરનો પાક ખરીદો — વચેટિયા વગર શ્રેષ્ઠ ભાવ.'
              : 'Procure 100% unadulterated farm produce directly from verified farmers — zero middlemen.'}
          </p>
          <div className="pbd-meta-pills">
            <span className="pbd-meta-pill">📍 {user?.city || 'અમદાવાદ (Ahmedabad)'}</span>
            <span className="pbd-meta-pill">🛡️ {isGu ? 'APMC પ્રમાણિત ગ્રાહક' : 'APMC Verified Buyer'}</span>
            <span className="pbd-meta-pill">🚚 {isGu ? 'સીધી હોમ ડિલિવરી' : 'Direct Home Delivery'}</span>
          </div>
        </div>

        <div className="pbd-welcome-right">
          <div className="pbd-savings-card">
            <span className="pbd-savings-icon">💰</span>
            <div>
              <span className="pbd-savings-label">{isGu ? 'બજાર કરતાં તમારી બચત:' : 'Your Estimated Savings:'}</span>
              <div className="pbd-savings-val">{formatPrice(stats.savingsEstimate, isGu)}</div>
              <span className="pbd-savings-sub">{isGu ? '૧૮% છૂટક દલાલી મુક્ત' : '18% Retail Brokerage Saved'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Stat Metric Cards */}
      <div className="pbd-stats-grid">
        <div className="pbd-stat-card green">
          <div className="pbd-stat-icon">📦</div>
          <div className="pbd-stat-info">
            <span className="pbd-stat-label">{isGu ? 'કુલ ઓર્ડર' : 'Total Orders'}</span>
            <div className="pbd-stat-val">{formatNumber(stats.totalOrders, isGu)}</div>
          </div>
        </div>

        <div className="pbd-stat-card blue">
          <div className="pbd-stat-icon">⏳</div>
          <div className="pbd-stat-info">
            <span className="pbd-stat-label">{isGu ? 'ચાલુ ઓર્ડર' : 'Active Orders'}</span>
            <div className="pbd-stat-val">{formatNumber(stats.activeOrders, isGu)}</div>
          </div>
        </div>

        <div className="pbd-stat-card amber">
          <div className="pbd-stat-icon">💳</div>
          <div className="pbd-stat-info">
            <span className="pbd-stat-label">{isGu ? 'કુલ ખરીદી રકમ' : 'Total Spent'}</span>
            <div className="pbd-stat-val">{formatPrice(stats.totalSpent, isGu)}</div>
          </div>
        </div>

        <div className="pbd-stat-card purple">
          <div className="pbd-stat-icon">🌾</div>
          <div className="pbd-stat-info">
            <span className="pbd-stat-label">{isGu ? 'ઉપલબ્ધ પાક' : 'Available Crops'}</span>
            <div className="pbd-stat-val">{formatNumber(stats.availableCropsCount, isGu)}+</div>
          </div>
        </div>
      </div>

      {/* Live Order In-Transit Tracker (If Any Active Order) */}
      {latestActiveOrder && (
        <div className="pbd-tracking-banner">
          <div className="pbd-track-header">
            <div className="pbd-track-header-left">
              <span className="pbd-track-live-dot"></span>
              <strong>{isGu ? 'લાઈવ ડિલિવરી ટ્રેકિંગ:' : 'Live Delivery Tracking:'}</strong>
              <span className="pbd-track-ord-id">#{latestActiveOrder.id}</span>
              <span>— {latestActiveOrder.cropEmoji} {isGu ? latestActiveOrder.cropNameGu : latestActiveOrder.cropNameEn} ({formatNumber(latestActiveOrder.quantity, isGu)} {isGu ? 'મણ' : 'Mann'})</span>
            </div>
            <Link to="/public-buyer/orders" className="pbd-track-view-link">
              {isGu ? 'વિગતો જુઓ →' : 'View Full Tracker →'}
            </Link>
          </div>

          <div className="pbd-steps-progress">
            {latestActiveOrder.trackingTimeline.map((step, idx) => (
              <div key={idx} className={`pbd-step-node ${step.done ? 'completed' : 'pending'}`}>
                <div className="pbd-step-circle">
                  {step.done ? '✓' : idx + 1}
                </div>
                <div className="pbd-step-text">
                  <span className="pbd-step-title">{isGu ? step.titleGu : step.titleEn}</span>
                  <span className="pbd-step-time">{step.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Section: Direct Farm-Fresh Crops Catalog */}
      <div className="pbd-section-header">
        <div>
          <h2 className="pbd-sec-title">
            🌾 {isGu ? 'ખેડૂતો પાસેથી સીધા તાજા પાક' : 'Fresh Crops Direct from Farmers'}
          </h2>
          <p className="pbd-sec-subtitle">
            {isGu ? '૧૦૦% ચકાસાયેલા ખેડૂતો, તાજા પાક અને ઘર સુધી પહોંચાડવાની સુવિધા.' : '100% verified farmers, authentic quality, and doorstep delivery.'}
          </p>
        </div>
        <Link to="/public-buyer/browse" className="pbd-sec-action-link">
          {isGu ? 'તમામ પાક જુઓ (' : 'Browse All Crops ('}{formatNumber(crops.length, isGu)}{isGu ? ') →' : ') →'}
        </Link>
      </div>

      {/* Category Pills */}
      <div className="pbd-cat-tabs">
        <button 
          type="button" 
          className={`pbd-cat-pill ${activeCategory === 'all' ? 'active' : ''}`}
          onClick={() => setActiveCategory('all')}
        >
          🌾 {isGu ? 'તમામ પાક' : 'All Crops'}
        </button>
        <button 
          type="button" 
          className={`pbd-cat-pill ${activeCategory === 'grain' ? 'active' : ''}`}
          onClick={() => setActiveCategory('grain')}
        >
          🌽 {isGu ? 'અનાજ (ઘઉં/ચોખા)' : 'Grains'}
        </button>
        <button 
          type="button" 
          className={`pbd-cat-pill ${activeCategory === 'pulse' ? 'active' : ''}`}
          onClick={() => setActiveCategory('pulse')}
        >
          🫘 {isGu ? 'કઠોળ (તુવેર દાળ)' : 'Pulses'}
        </button>
        <button 
          type="button" 
          className={`pbd-cat-pill ${activeCategory === 'spice' ? 'active' : ''}`}
          onClick={() => setActiveCategory('spice')}
        >
          🌿 {isGu ? 'મસાલા (જીરૂ/તલ)' : 'Spices'}
        </button>
        <button 
          type="button" 
          className={`pbd-cat-pill ${activeCategory === 'oilseed' ? 'active' : ''}`}
          onClick={() => setActiveCategory('oilseed')}
        >
          🥜 {isGu ? 'તેલીબિયાં (મગફળી)' : 'Oilseeds'}
        </button>
        <button 
          type="button" 
          className={`pbd-cat-pill ${activeCategory === 'vegetable' ? 'active' : ''}`}
          onClick={() => setActiveCategory('vegetable')}
        >
          🥔 {isGu ? 'શાકભાજી (બટાટા/ડુંગળી)' : 'Vegetables'}
        </button>
      </div>

      {/* Crops Cards Grid */}
      <div className="pbd-crops-grid">
        {filteredCrops.slice(0, 6).map((crop) => {
          const isSaved = savedIds.includes(crop.id);
          return (
            <div key={crop.id} className="pbd-crop-card">
              
              {/* Card Media Header */}
              <div className="pbd-crop-img-wrap" style={{ background: crop.colorGradient }}>
                <span className="pbd-crop-emoji">{crop.imageEmoji}</span>
                <span className="pbd-crop-badge">{isGu ? crop.badgeGu : crop.badgeEn}</span>
                {crop.organic && (
                  <span className="pbd-organic-tag">🌱 {isGu ? 'ઓર્ગેનિક' : 'Organic'}</span>
                )}
                <button 
                  type="button" 
                  className={`pbd-save-heart ${isSaved ? 'saved' : ''}`}
                  onClick={(e) => handleToggleSave(crop.id, e)}
                  title={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                >
                  {isSaved ? '❤️' : '🤍'}
                </button>
              </div>

              {/* Card Body */}
              <div className="pbd-crop-body">
                <div className="pbd-crop-category">
                  {isGu ? crop.categoryGu : crop.categoryEn} • {crop.variety}
                </div>

                <h3 className="pbd-crop-title">
                  {isGu ? crop.titleGu : crop.titleEn}
                </h3>

                {/* Farmer Info */}
                <div className="pbd-farmer-row">
                  <span className="pbd-farmer-avatar">👨‍🌾</span>
                  <div className="pbd-farmer-info">
                    <span className="pbd-farmer-name">
                      {isGu ? crop.farmerGu : crop.farmerEn}
                    </span>
                    <span className="pbd-farmer-loc">
                      📍 {isGu ? `${crop.villageGu}, ${crop.districtGu}` : `${crop.villageEn}, ${crop.districtEn}`}
                    </span>
                  </div>
                  <span className="pbd-rating-badge">⭐ {crop.rating}</span>
                </div>

                {/* Pricing & Stock */}
                <div className="pbd-price-row">
                  <div>
                    <span className="pbd-rate-sub">{isGu ? 'ખેડૂત ભાવ:' : 'Farmer Rate:'}</span>
                    <div className="pbd-price-main">
                      {formatPrice(crop.price20kg, isGu, isGu ? ' / મણ' : ' / 20kg')}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="pbd-stock-tag">
                      {formatNumber(crop.availableQty, isGu)} {isGu ? 'મણ સ્ટોક' : 'mann left'}
                    </span>
                    <div className="pbd-per-kg-tag">
                      ({formatPrice(crop.pricePerKg, isGu, isGu ? '/કિલો' : '/kg')})
                    </div>
                  </div>
                </div>

                {/* Delivery Time & Mandi Tag */}
                <div className="pbd-crop-extra">
                  <span>🚚 {isGu ? crop.deliveryDaysGu : crop.deliveryDaysEn}</span>
                  <span>🛡️ {isGu ? crop.apmcGu : crop.apmcEn}</span>
                </div>

                {/* Action Button */}
                <button 
                  type="button" 
                  className="pbd-btn-buy" 
                  onClick={() => handleOpenBuyModal(crop)}
                >
                  🛒 {isGu ? 'સીધું ખરીદો (Buy Now)' : 'Buy Directly'}
                </button>

              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Orders Preview */}
      <div className="pbd-recent-orders-box">
        <div className="pbd-box-header">
          <div>
            <h3 className="pbd-box-title">📦 {isGu ? 'તાજેતરના ઓર્ડર' : 'Recent Orders'}</h3>
            <span className="pbd-box-sub">{isGu ? 'તમારી તાજેતરની ખરીદીનું સ્ટેટસ' : 'Status of your recent purchases'}</span>
          </div>
          <Link to="/public-buyer/orders" className="pbd-link-btn">
            {isGu ? 'બધા ઓર્ડર જુઓ →' : 'View All Orders →'}
          </Link>
        </div>

        <div className="pbd-table-responsive">
          <table className="pbd-orders-table">
            <thead>
              <tr>
                <th>{isGu ? 'ઓર્ડર નં.' : 'Order ID'}</th>
                <th>{isGu ? 'પાક' : 'Crop'}</th>
                <th>{isGu ? 'ખેડૂત' : 'Farmer'}</th>
                <th>{isGu ? 'જથ્થો' : 'Quantity'}</th>
                <th>{isGu ? 'કુલ રકમ' : 'Total'}</th>
                <th>{isGu ? 'ચુકવણી' : 'Payment'}</th>
                <th>{isGu ? 'સ્થિતિ' : 'Status'}</th>
                <th>{isGu ? 'તારીખ' : 'Date'}</th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 3).map((ord) => (
                <tr key={ord.id}>
                  <td className="font-mono font-bold text-green-700">#{ord.id}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span>{ord.cropEmoji}</span>
                      <span className="font-medium">{isGu ? ord.cropNameGu : ord.cropNameEn}</span>
                    </div>
                  </td>
                  <td>{isGu ? ord.farmerNameGu : ord.farmerNameEn}</td>
                  <td>{formatNumber(ord.quantity, isGu)} {isGu ? 'મણ' : 'Mann'}</td>
                  <td className="font-bold text-gray-900">{formatPrice(ord.totalAmount, isGu)}</td>
                  <td>
                    <span className={`pbd-pay-tag ${ord.paymentStatus}`}>
                      {ord.paymentStatus === 'paid' ? (isGu ? '✓ ચૂકવાઈ ગયું' : 'Paid') : (isGu ? 'બાકી (COD)' : 'COD')}
                    </span>
                  </td>
                  <td>
                    <span className={`pbd-status-tag ${ord.deliveryStatus}`}>
                      {ord.deliveryStatus === 'delivered' ? (isGu ? '✅ વિતરિત' : 'Delivered') :
                       ord.deliveryStatus === 'dispatched' ? (isGu ? '🚚 રવાના' : 'In Transit') :
                       ord.deliveryStatus === 'confirmed' ? (isGu ? '⏳ સ્વીકારાયેલ' : 'Confirmed') :
                       (isGu ? 'રદ થયેલ' : 'Cancelled')}
                    </span>
                  </td>
                  <td className="text-gray-500 text-sm">{isGu ? ord.date : (ord.dateEn || ord.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* How it works for Public Buyers / Direct Citizen Purchase */}
      <div className="pbd-info-grid">
        <div className="pbd-info-card">
          <h3 className="pbd-info-title">
            🛒 {isGu ? 'નાગરિકો માટે સીધી ખરીદીના ફાયદા' : 'Benefits of Direct Citizen Purchase'}
          </h3>
          <div className="pbd-benefit-steps">
            <div className="pbd-benefit-item">
              <span className="pbd-b-num">1</span>
              <div>
                <strong>{isGu ? '૧૦૦% શુદ્ધ અને ભેળસેળ મુક્ત' : '100% Farm Fresh & Unadulterated'}</strong>
                <p>{isGu ? 'સીધું ખેડૂતના ખેતરથી તમારા ઘર સુધી. કોઈ રાસાયણિક પોલિશ કે ભેળસેળ નહીં.' : 'Directly from verified farm to your kitchen with no chemical polish.'}</p>
              </div>
            </div>
            <div className="pbd-benefit-item">
              <span className="pbd-b-num">2</span>
              <div>
                <strong>{isGu ? 'દલાલી વગર સીધા ખેડૂત ભાવ' : 'Wholesale Farmer Gate Rates'}</strong>
                <p>{isGu ? 'બજારના રિટેલ ભાવ કરતાં ૧૫% થી ૨૫% સસ્તું, ખેડૂતને પણ વધારે રકમ મળે છે.' : 'Save 15% to 25% compared to supermarkets while supporting farmers directly.'}</p>
              </div>
            </div>
            <div className="pbd-benefit-item">
              <span className="pbd-b-num">3</span>
              <div>
                <strong>{isGu ? 'સુવિધાજનક હોમ ડિલિવરી' : 'Convenient Doorstep Delivery'}</strong>
                <p>{isGu ? 'અમદાવાદ, રાજકોટ, સુરત, વડોદરા સહિત સમગ્ર ગુજરાતમાં ૨૪-૪૮ કલાકમાં ડિલિવરી.' : 'Delivery across Gujarat within 24-48 hours with digital tracking.'}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="pbd-info-card support">
          <h3 className="pbd-info-title">
            📞 {isGu ? 'ગ્રાહક સહાયતા અને હેલ્પલાઇન' : 'Buyer Support & Assistance'}
          </h3>
          <p className="pbd-support-intro">
            {isGu 
              ? 'પાકની ગુણવત્તા, ઓર્ડર ટ્રેકિંગ કે જથ્થાબંધ ખરીદી માટે અમારા સપોર્ટનો સંપર્ક કરો.' 
              : 'Need assistance with crop quality, bulk household orders, or order delivery tracking?'}
          </p>

          <div className="pbd-support-box">
            <div className="pbd-sup-item">
              <span className="pbd-sup-icon">📞</span>
              <div>
                <span className="pbd-sup-lbl">{isGu ? 'ટોલ-ફ્રી હેલ્પલાઇન:' : 'Toll-Free Helpline:'}</span>
                <strong className="pbd-sup-val">૧૮૦૦-૫૪૩-૩૮૮</strong>
              </div>
            </div>

            <div className="pbd-sup-item">
              <span className="pbd-sup-icon">💬</span>
              <div>
                <span className="pbd-sup-lbl">{isGu ? 'વોટ્સએપ હેલ્પડેસ્ક:' : 'WhatsApp Support:'}</span>
                <strong className="pbd-sup-val">+૯૧ ૯૮૨૫૪ ૭૮૨૧૦</strong>
              </div>
            </div>

            <div className="pbd-sup-item">
              <span className="pbd-sup-icon">🕒</span>
              <div>
                <span className="pbd-sup-lbl">{isGu ? 'સમય:' : 'Support Hours:'}</span>
                <span>{isGu ? 'સોમ થી શનિ, સવારે ૮:૦૦ થી રાત્રે ૮:૦૦' : 'Mon-Sat, 8:00 AM to 8:00 PM'}</span>
              </div>
            </div>
          </div>

          <div className="pbd-trust-guarantee">
            🛡️ {isGu ? '૧૦૦% સંતોષ ગેરંટી: માલ પસંદ ન પડે તો સંપૂર્ણ રિફંડ.' : '100% Satisfaction Guarantee: Free return & replacement.'}
          </div>
        </div>
      </div>

      {/* Quick Buy Modal */}
      {isBuyModalOpen && (
        <QuickBuyModal 
          crop={selectedCropForBuy}
          isOpen={isBuyModalOpen}
          onClose={() => setIsBuyModalOpen(false)}
          onSuccess={() => {
            refreshData();
          }}
        />
      )}

    </div>
  );
};

export default PublicBuyerDashboard;
