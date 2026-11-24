import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { formatNumber, formatPrice } from '../../utils/numberUtils';
import QuickBuyModal from './QuickBuyModal';
import toast from 'react-hot-toast';
import './PublicBuyerDashboard.css';

const PUBLIC_CROPS_DATA = [
  {
    id: 'crop_wheat_1',
    titleGu: 'ભાલિયા ટુકડા શરબતી ઘઉં (Bhalia Sharbati)',
    titleEn: 'Bhalia Tukda Sharbati Wheat',
    variety: 'Sharbati Bhal Tukda-1',
    farmerGu: 'રમેશભાઈ પટેલ',
    farmerEn: 'Rameshbhai Patel',
    locationGu: 'ગામ: નવાગઢ (જેતપુર)',
    locationEn: 'Village: Navagadh (Jetpur)',
    districtGu: 'રાજકોટ',
    districtEn: 'Rajkot',
    rating: '૪.૯',
    reviewsCount: '૧૫૮',
    verifiedTag: '૭/૧૨ વેરિફાઇડ',
    verifiedTagEn: '7/12 Verified',
    stampGu: '✓ Sortex Clean 100% શુદ્ધ',
    stampSubGu: 'તાજો શિયાળુ પાક ૨૦૨૫',
    supermarketPrice: 55,
    farmerPrice: 44,
    discountPercent: 20,
    image: '/crops/wheat.jpg',
    farmerPhone: '+91 98254 78210',
    packs: [
      { id: 'p1', size: '૫ કિલો બેગ', sizeEn: '5 kg Bag', kg: 5, price: 240 },
      { id: 'p2', size: '૧૦ કિલો ફેમિલી', sizeEn: '10 kg Family', kg: 10, price: 460, bestSeller: true },
      { id: 'p3', size: '૨૫ કિલો બોરી (૧ મણ)', sizeEn: '25 kg Sack (1 Mann)', kg: 25, price: 1100 },
      { id: 'p4', size: '૫૦ કિલો (દુકાનદાર)', sizeEn: '50 kg (Store)', kg: 50, price: 2150 },
    ],
  },
  {
    id: 'crop_groundnut_1',
    titleGu: 'ગીરની તાજી શુદ્ધ મગફળી (Gir Somnath G-20)',
    titleEn: 'Fresh Gir Somnath G-20 Groundnut',
    variety: 'Gir Somnath G-20 Bold',
    farmerGu: 'દેવાભાઈ આહીર',
    farmerEn: 'Devabhai Aahir',
    locationGu: 'તલાલા (ગીર સોમનાથ)',
    locationEn: 'Talala (Gir Somnath)',
    districtGu: 'ગીર સોમનાથ',
    districtEn: 'Gir Somnath',
    rating: '૫.૦',
    reviewsCount: '૮૪',
    verifiedTag: 'કુદરતી ખેતી',
    verifiedTagEn: 'Natural Farming',
    stampGu: '✓ હાઈ ઓઈલ ૫૨% કન્ટેન્ટ',
    stampSubGu: 'ગીરની દેશી લાલ જમીન',
    supermarketPrice: 95,
    farmerPrice: 75,
    discountPercent: 21,
    image: '/crops/groundnut.jpg',
    farmerPhone: '+91 98790 32155',
    packs: [
      { id: 'g1', size: '૧૦ કિલો', sizeEn: '10 kg', kg: 10, price: 750 },
      { id: 'g2', size: '૨૫ કિલો બોરી', sizeEn: '25 kg Sack', kg: 25, price: 1800, bestSeller: true },
      { id: 'g3', size: '૫૦ કિલો બોરી', sizeEn: '50 kg Sack', kg: 50, price: 3500 },
    ],
  },
  {
    id: 'crop_cumin_1',
    titleGu: 'ઊંઝા દેશી મશીન ક્લીન જીરૂ (Unjha Cumin)',
    titleEn: 'Unjha Desi Machine Clean Cumin',
    variety: 'Abu Road Cleaned',
    farmerGu: 'કાનજીભાઈ ચૌધરી',
    farmerEn: 'Kanjibhai Chaudhary',
    locationGu: 'ઊંઝા (મહેસાણા)',
    locationEn: 'Unjha (Mehsana)',
    districtGu: 'મહેસાણા',
    districtEn: 'Mehsana',
    rating: '૪.૯',
    reviewsCount: '૧૧૨',
    verifiedTag: '૭/૧૨ પ્રમાણિત',
    verifiedTagEn: '7/12 Certified',
    stampGu: 'મશીન ક્લીન ૧૦૦% શુદ્ધ',
    stampSubGu: 'હાઈ ઓઈલ જીરૂ',
    supermarketPrice: 320,
    farmerPrice: 280,
    discountPercent: 12,
    image: '/crops/cumin.jpg',
    farmerPhone: '+91 94280 33119',
    packs: [
      { id: 'c1', size: '૧ કિલો ઝિપલોક', sizeEn: '1 kg Ziplock', kg: 1, price: 420 },
      { id: 'c2', size: '૫ કિલો પેક', sizeEn: '5 kg Pack', kg: 5, price: 1950, bestSeller: true },
      { id: 'c3', size: '૫૦ કિલો બોરી (દુકાનદાર)', sizeEn: '50 kg Sack', kg: 50, price: 18900 },
    ],
  },
  {
    id: 'crop_sesame_1',
    titleGu: 'દેશી સફેદ તલ અને કાબુલી/દેશી ચણા',
    titleEn: 'Desi White Sesame & Kabuli Chana',
    variety: 'Guj-Til-1 Pure White',
    farmerGu: 'બાબુભાઈ કોળી',
    farmerEn: 'Babubhai Koli',
    locationGu: 'તળાજા (ભાવનગર)',
    locationEn: 'Talaja (Bhavnagar)',
    districtGu: 'ભાવનગર',
    districtEn: 'Bhavnagar',
    rating: '૪.૮',
    reviewsCount: '૬૪',
    verifiedTag: 'ઓર્ગેનિક પદ્ધતિ',
    verifiedTagEn: 'Organic Method',
    stampGu: 'ઓર્ગેનિક પદ્ધતિ',
    stampSubGu: 'મીઠા શ્વેત તલ',
    supermarketPrice: 210,
    farmerPrice: 180,
    discountPercent: 14,
    image: '/crops/sesame.jpg',
    farmerPhone: '+91 98242 19022',
    packs: [
      { id: 's1', size: '૫ કિલો તલ', sizeEn: '5 kg Sesame', kg: 5, price: 950, bestSeller: true },
      { id: 's2', size: '૧૦ કિલો ચણા', sizeEn: '10 kg Chana', kg: 10, price: 720 },
    ],
  },
];

const PublicBuyerDashboard = () => {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const isGu = lang === 'gu';
  const navigate = useNavigate();

  // Mode: 'family' (ખરીદદાર/Family) or 'kirana' (દુકાનદાર/Kirana)
  const [buyerMode, setBuyerMode] = useState('family');

  // Filter chips
  const [activeFilterChip, setActiveFilterChip] = useState('all'); // all, 5kg, 10kg, 25kg, 50kg
  const [searchWord, setSearchWord] = useState('');
  const [radiusFilter, setRadiusFilter] = useState('15');
  const [organicOnly, setOrganicOnly] = useState(false);

  // Selected pack in cards: { cropId: packIndex }
  const [selectedPacks, setSelectedPacks] = useState({
    crop_wheat_1: 1, // 10kg default
    crop_groundnut_1: 1, // 25kg default
    crop_cumin_1: 1, // 5kg default
    crop_sesame_1: 0, // 5kg default
  });

  // Smart Calculator state
  const [calcCropIndex, setCalcCropIndex] = useState(0);
  const [calcKg, setCalcKg] = useState(25);
  const [calcDeliveryType, setCalcDeliveryType] = useState('home'); // 'home' (₹70) or 'apmc' (₹0)

  // Buy Modal state
  const [modalCrop, setModalCrop] = useState(null);
  const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);

  // Handler for pack chip selection on cards
  const handleSelectPack = (cropId, packIdx) => {
    setSelectedPacks(prev => ({ ...prev, [cropId]: packIdx }));
  };

  // Direct order modal opener
  const handleOpenBuy = (crop, customPack = null) => {
    const packIdx = selectedPacks[crop.id] || 0;
    const chosenPack = customPack || crop.packs[packIdx] || crop.packs[0];
    
    // Construct standard crop payload for modal
    const modalPayload = {
      id: crop.id,
      titleGu: crop.titleGu,
      titleEn: crop.titleEn,
      image: crop.image,
      farmer: {
        name: crop.farmerGu,
        nameEn: crop.farmerEn,
        village: crop.locationGu,
        villageEn: crop.locationEn,
        district: crop.districtGu,
        districtEn: crop.districtEn,
        phone: crop.farmerPhone,
        rating: crop.rating,
      },
      price20kg: Math.round(crop.farmerPrice * 20),
      pricePerKg: crop.farmerPrice,
      minOrderQty: 1,
      maxOrderQty: 25,
      unitGu: `${chosenPack.size}`,
      unitEn: `${chosenPack.sizeEn}`,
    };

    setModalCrop(modalPayload);
    setIsBuyModalOpen(true);
  };

  // Calculator price values
  const currentCalcCrop = PUBLIC_CROPS_DATA[calcCropIndex];
  const calcBasePrice = calcKg * (currentCalcCrop?.farmerPrice || 44);
  const calcDeliveryFee = calcDeliveryType === 'home' ? 70 : 0;
  const calcTotalPrice = calcBasePrice + calcDeliveryFee;
  const calcSupermarketSaving = Math.round(calcKg * ((currentCalcCrop?.supermarketPrice || 55) - (currentCalcCrop?.farmerPrice || 44)));

  return (
    <div className="pbd1-page">
      
      {/* 1. Top Announcement Marquee Ticker */}
      <div className="pbd1-top-ticker">
        <div className="pbd1-ticker-content">
          <span>🌾 <strong>{isGu ? 'ખેતરેથી સીધું ઘર / દુકાન સુધી' : 'Direct Farm-Fresh to Home & Shop'}</strong> | Direct Farm-Fresh Quantities (૫kg, ૧૦kg, ૨૫kg, ૧ ગુણી): ઘઉં ટુકડા (નવો પાક): ₹૪૪/કિલો • શુદ્ધ દેશી તલ: ₹૧૮૦/કિલો • તુવેર દાળ અનપોલિશ્ડ: ₹૧૪૫/કિલો • 🛡️ ૭/૧૨ પ્રમાણિત ખેડૂતો</span>
        </div>
      </div>

      {/* 2. Quick Action Welcome Strip */}
      <div className="pbd1-welcome-strip">
        <div className="pbd1-ws-inner">
          <div className="pbd1-ws-left">
            <span className="pbd1-ws-greet">
              👋 {isGu ? `નમસ્તે, ${user?.name?.split(' ')[0] || 'ગ્રાહક'}!` : `Hello, ${user?.name?.split(' ')[0] || 'Buyer'}!`}
            </span>
            <span className="pbd1-ws-sub">
              {isGu ? 'ખેડૂતેથી સીધું ઘઉં, જીરૂ, તલ, મગફળી — ૭/૧૨ પ્રમાણિત' : 'Farm-fresh certified crops — direct to your door'}
            </span>
          </div>
          <div className="pbd1-ws-actions">
            <button type="button" className="pbd1-ws-btn primary" onClick={() => navigate('/public-buyer/browse')}>
              🛒 {isGu ? 'પાક ખરીદો' : 'Buy Crops'}
            </button>
            <button type="button" className="pbd1-ws-btn outline" onClick={() => navigate('/public-buyer/orders')}>
              📦 {isGu ? 'મારા ઓર્ડર્સ' : 'My Orders'}
            </button>
            <button type="button" className="pbd1-ws-btn outline" onClick={() => navigate('/public-buyer/b2b')}>
              🏬 {isGu ? 'કિરાણા B2B' : 'Kirana B2B'}
            </button>
            <button type="button" className="pbd1-ws-btn outline" onClick={() => navigate('/public-buyer/help')}>
              🛠️ {isGu ? 'ઓર્ડર સહાય' : 'Order Help'}
            </button>
            <button type="button" className="pbd1-ws-btn outline" onClick={() => navigate('/public-buyer/feedback')}>
              ⭐ {isGu ? 'પ્રતિસાદ' : 'Feedback'}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Green Hero Banner */}
      <div className="pbd1-hero-banner">
        <div className="pbd1-hero-top">
          <div className="pbd1-hero-tags">
            <span className="pbd1-hero-tag green">● {isGu ? 'ગ્રાહકોના અનુકૂળ નાના પેકમાં વેચાણ' : 'Direct Retail Packs for Consumers'}</span>
            <span className="pbd1-hero-tag amber">🛡️ {isGu ? 'ઓર્ગેનિક ગ્રેડિંગ સ્ટેમ્પ સર્ટિફાઇડ' : 'Certified Organic Grading'}</span>
          </div>

          {/* Mode Switch Toggle (Family vs Kirana) */}
          <div className="pbd1-mode-switch">
            <button
              type="button"
              className={`pbd1-mode-btn ${buyerMode === 'family' ? 'active' : ''}`}
              onClick={() => setBuyerMode('family')}
            >
              🏠 {isGu ? 'ગ્રાહક ખરીદદાર (Family)' : 'Household / Family'}
            </button>
            <button
              type="button"
              className={`pbd1-mode-btn ${buyerMode === 'kirana' ? 'active' : ''}`}
              onClick={() => {
                setBuyerMode('kirana');
                navigate('/public-buyer/b2b');
              }}
            >
              🏪 {isGu ? 'દુકાનદાર મોડ (Kirana)' : 'Kirana B2B Store'}
            </button>
          </div>
        </div>

        <h1 className="pbd1-hero-title">
          {isGu 
            ? `નમસ્તે, ${user?.name || 'પ્રીતિબેન પટેલ'}`
            : `Welcome, ${user?.nameEn || user?.name || 'Pritiben Patel'}`}
        </h1>
        <p className="pbd1-hero-desc">
          {isGu
            ? 'ખેડૂતના ખેતરેથી સીધો તમારા રસોડા અને દુકાન સુધી — ૧૦૦% શુદ્ધ, તાજો પાક વચેટિયા વગર શ્રેષ્ઠ પોસાય તેવા ભાવે.'
            : 'Procure 100% farm-pure, chemical-free crops directly from Gujarati farmers with verified 7/12 land records.'}
        </p>

        {/* 4 Stat Metric Cards */}
        <div className="pbd1-stats-strip">
          <div className="pbd1-stat-box">
            <div className="pbd1-sb-header">
              <span>{isGu ? 'સીધી અંદાજિત બચત' : 'Estimated Direct Savings'}</span>
              <span className="pbd1-sb-icon">💰</span>
            </div>
            <div className="pbd1-sb-val">{isGu ? '₹૪,૨૫૦' : '₹4,250'}</div>
            <span className="pbd1-sb-sub">{isGu ? 'સિટી સુપરમાર્કેટ ભાવ સરખામણીએ' : 'vs Supermarket retail rates'}</span>
          </div>

          <div className="pbd1-stat-box">
            <div className="pbd1-sb-header">
              <span>{isGu ? 'ચાલુ ઓર્ડર્સ સ્થિતિ' : 'Active Orders Status'}</span>
              <span className="pbd1-sb-icon">🚚</span>
            </div>
            <div className="pbd1-sb-val text-amber">{isGu ? '૨ ઓર્ડર' : '2 Orders'}</div>
            <span className="pbd1-sb-sub">{isGu ? '૧૦૦kg ઘઉં + ૨૫kg જીરૂ રસ્તામાં' : 'Wheat + Cumin in transit'}</span>
          </div>

          <div className="pbd1-stat-box">
            <div className="pbd1-sb-header">
              <span>{isGu ? 'મનપસંદ ખેડૂત લિસ્ટ' : 'Preferred Farmers'}</span>
              <span className="pbd1-sb-icon">🛡️</span>
            </div>
            <div className="pbd1-sb-val">{isGu ? '૮ વેરિફાઇડ' : '8 Verified'}</div>
            <span className="pbd1-sb-sub">{isGu ? 'રાજકોટ, આણંદ, મહેસાણા' : 'Rajkot, Anand, Mehsana'}</span>
          </div>

          <div className="pbd1-stat-box">
            <div className="pbd1-sb-header">
              <span>{isGu ? 'ઓર્ગેનિક ખાતરી' : 'Organic Assurance'}</span>
              <span className="pbd1-sb-icon">🌱</span>
            </div>
            <div className="pbd1-sb-val text-green">{isGu ? '૧૦૦% શુદ્ધ' : '100% Pure'}</div>
            <span className="pbd1-sb-sub">{isGu ? '૭/૧૨ & લેબ પ્રમાણપત્ર સાથે' : '7/12 & Lab tested guarantee'}</span>
          </div>
        </div>
      </div>

      {/* 3. Search & Quick Size Filters Row */}
      <div className="pbd1-search-filter-section">
        <div className="pbd1-sf-top-row">
          
          {/* Main Search */}
          <div className="pbd1-search-box">
            <span className="pbd1-icon">🔍</span>
            <input
              type="text"
              placeholder={isGu ? 'ઘઉં, મગફળી, જીરૂ, તલ, દેશી ગોળ, કઠોળ શોધો...' : 'Search wheat, groundnut, cumin, sesame, jaggery...'}
              value={searchWord}
              onChange={(e) => setSearchWord(e.target.value)}
            />
            <span className="pbd1-mic-icon">🎙️</span>
          </div>

          {/* Location Radius */}
          <div className="pbd1-radius-pill">
            <span>📍 {isGu ? 'મારાથી નજીક (૧૫ km)' : 'Near Me (15 km)'}</span>
            <span>▾</span>
          </div>

          {/* Organic Filter */}
          <div 
            className={`pbd1-organic-pill ${organicOnly ? 'active' : ''}`}
            onClick={() => setOrganicOnly(!organicOnly)}
          >
            <span>🌱 {isGu ? 'ગાય આધારિત ઓર્ગેનિક' : 'Cow-Based Organic'}</span>
            <span>▾</span>
          </div>
        </div>

        {/* Quick Size Chips */}
        <div className="pbd1-chips-row">
          <div className="pbd1-chips-left">
            <span className="pbd1-chip-lbl">{isGu ? 'જથ્થા પસંદગી:' : 'Pack Size:'}</span>
            <button 
              type="button" 
              className={`pbd1-size-chip ${activeFilterChip === 'all' ? 'active' : ''}`}
              onClick={() => setActiveFilterChip('all')}
            >
              {isGu ? 'બધા પેક' : 'All Packs'}
            </button>
            <button 
              type="button" 
              className={`pbd1-size-chip ${activeFilterChip === '5kg' ? 'active' : ''}`}
              onClick={() => setActiveFilterChip('5kg')}
            >
              {isGu ? '૫ કિલો ટ્રાયલ પેક' : '5 kg Trial Pack'}
            </button>
            <button 
              type="button" 
              className={`pbd1-size-chip ${activeFilterChip === '10kg' ? 'active' : ''}`}
              onClick={() => setActiveFilterChip('10kg')}
            >
              {isGu ? '૧૦ કિલો ફેમિલી પેક' : '10 kg Family Pack'}
            </button>
            <button 
              type="button" 
              className={`pbd1-size-chip ${activeFilterChip === '25kg' ? 'active' : ''}`}
              onClick={() => setActiveFilterChip('25kg')}
            >
              {isGu ? '૨૫ કિલો બોરી પેક (૧ મણ)' : '25 kg Sack (1 Mann)'}
            </button>
            <button 
              type="button" 
              className={`pbd1-size-chip b2b ${activeFilterChip === '50kg' ? 'active' : ''}`}
              onClick={() => setActiveFilterChip('50kg')}
            >
              🏪 {isGu ? '૧ બોરી / ૫૦ કિલો (દુકાનદાર સ્પેશિયલ)' : '50 kg Store Pack'}
            </button>
          </div>

          <div className="pbd1-chips-right">
            <span className="pbd1-verified-note">
              🛡️ {isGu ? 'ફક્ત ૭/૧૨ પ્રમાણિત ખેડૂતો ઓનલાઇન સ્ટોકમાં' : 'Only 7/12 verified farmers in live stock'}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Main 2-Column Grid Layout (Cards on Left + Calculator/Widgets on Right) */}
      <div className="pbd1-main-grid">
        
        {/* ================= LEFT COLUMN: CROP CARDS ================= */}
        <div className="pbd1-left-crops">
          
          <div className="pbd1-crops-head">
            <div>
              <h2 className="pbd1-ch-title">
                {isGu ? 'ખેડૂતો પાસેથી સીધા નાના પેકમાં ઉપલબ્ધ તાજા પાક' : 'Fresh Crops Direct from Farmers in Consumer Packs'}
              </h2>
              <span className="pbd1-ch-sub">
                {isGu ? 'કોટન વેરિફાઈડ બજાર ચાલુ ફોટો સાથે ખેતરેથી પેક કરેલો માલ' : 'Directly packed from verified Gujarat farms with live harvest photos'}
              </span>
            </div>
            <Link to="/public-buyer/browse" className="pbd1-view-all-link">
              {isGu ? 'બધા ૫૭ જુઓ →' : 'View All 57 Crops →'}
            </Link>
          </div>

          {/* Cards List */}
          <div className="pbd1-cards-stack">
            {PUBLIC_CROPS_DATA.map((crop) => {
              const currentPackIdx = selectedPacks[crop.id] || 0;
              const activePack = crop.packs[currentPackIdx] || crop.packs[0];

              return (
                <div key={crop.id} className="pbd1-crop-card">
                  
                  {/* Left Big Crop Photo with Real Badges */}
                  <div className="pbd1-card-media">
                    <img 
                      src={crop.image} 
                      alt={crop.titleGu} 
                      className="pbd1-card-img" 
                    />
                    <span className="pbd1-stamp-badge">
                      {crop.stampGu}
                    </span>
                    <span className="pbd1-harvest-tag">
                      {crop.stampSubGu}
                    </span>
                  </div>

                  {/* Right Content */}
                  <div className="pbd1-card-details">
                    
                    {/* Header */}
                    <div className="pbd1-cd-header">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="pbd1-cd-title">
                            {isGu ? crop.titleGu : crop.titleEn}
                          </h3>
                          <span className="pbd1-badge-712">
                            {isGu ? crop.verifiedTag : crop.verifiedTagEn}
                          </span>
                        </div>
                        <p className="pbd1-cd-farmer">
                          👨‍🌾 {isGu ? crop.farmerGu : crop.farmerEn} • {isGu ? crop.locationGu : crop.locationEn} • ⭐ {crop.rating} ({crop.reviewsCount})
                        </p>
                      </div>
                    </div>

                    {/* Price Comparison Line */}
                    <div className="pbd1-price-compare-bar">
                      <div className="pbd1-pc-left">
                        <span className="pbd1-mkt-rate">
                          {isGu ? 'સુપરમાર્કેટ ભાવ:' : 'Supermarket Rate:'} <del>{formatPrice(crop.supermarketPrice, isGu)}/કિલો</del>
                        </span>
                        <span className="pbd1-farmer-rate">
                          {isGu ? 'ખેડૂત ભાવ:' : 'Farmer Rate:'} <strong>{formatPrice(crop.farmerPrice, isGu)}/કિલો</strong>
                        </span>
                        <span className="pbd1-save-badge">
                          {crop.discountPercent}% {isGu ? 'સસ્તું' : 'OFF'}
                        </span>
                      </div>
                    </div>

                    {/* Pack Size Selector Grid */}
                    <div className="pbd1-packs-grid">
                      {crop.packs.map((p, pIdx) => (
                        <button
                          key={p.id}
                          type="button"
                          className={`pbd1-pack-pill ${currentPackIdx === pIdx ? 'selected' : ''}`}
                          onClick={() => handleSelectPack(crop.id, pIdx)}
                        >
                          <div className="pbd1-pp-name">
                            <span>{isGu ? p.size : p.sizeEn}</span>
                            {p.bestSeller && <span className="pbd1-best-tag">{isGu ? 'બેસ્ટ સેલર' : 'Best Seller'}</span>}
                          </div>
                          <div className="pbd1-pp-price">
                            {formatPrice(p.price, isGu)}
                          </div>
                        </button>
                      ))}
                    </div>

                    {/* Action Bar */}
                    <div className="pbd1-actions-bar">
                      <button
                        type="button"
                        className="pbd1-btn-buy-pack"
                        onClick={() => handleOpenBuy(crop, activePack)}
                      >
                        🛒 {isGu ? 'ઓર્ડર કરો (Buy Now)' : 'Order & Buy Now'} — {formatPrice(activePack.price, isGu)}
                      </button>

                      <a
                        href={`tel:${crop.farmerPhone}`}
                        className="pbd1-btn-call-farmer"
                        title={isGu ? 'ખેડૂત સાથે વાત કરો' : 'Call Farmer'}
                      >
                        📞
                      </a>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>

        </div>

        {/* ================= RIGHT COLUMN: SIDEBAR WIDGETS ================= */}
        <div className="pbd1-right-widgets">
          
          {/* Widget 1: Smart Buy Calculator */}
          <div className="pbd1-calc-widget">
            <div className="pbd1-widget-title">
              <span className="text-xl">🧮</span>
              <div>
                <h4>{isGu ? 'સ્માર્ટ ખરીદ કેલ્ક્યુલેટર' : 'Smart Purchase Calculator'}</h4>
                <span>{isGu ? 'બચત અને ડિલિવરી માર્ગ ગણતરી' : 'Instant Savings & Delivery Estimator'}</span>
              </div>
            </div>

            {/* Select Crop */}
            <div className="pbd1-calc-field">
              <label>{isGu ? 'પાક પસંદ કરો:' : 'Select Crop:'}</label>
              <select
                className="pbd1-calc-select"
                value={calcCropIndex}
                onChange={(e) => setCalcCropIndex(Number(e.target.value))}
              >
                {PUBLIC_CROPS_DATA.map((c, idx) => (
                  <option key={c.id} value={idx}>
                    {isGu ? c.titleGu : c.titleEn}
                  </option>
                ))}
              </select>
            </div>

            {/* Quantity Stepper */}
            <div className="pbd1-calc-field">
              <div className="flex justify-between items-center mb-1">
                <label>{isGu ? 'જથ્થો (કિલોમાં):' : 'Quantity (kg):'}</label>
                <strong className="text-green-800 text-base">{formatNumber(calcKg, isGu)} {isGu ? 'કિલો' : 'kg'}</strong>
              </div>

              {/* Stepper Buttons */}
              <div className="pbd1-stepper-wrap">
                <button type="button" onClick={() => setCalcKg(k => Math.max(5, k - 5))}>–</button>
                <div className="pbd1-stepper-display">{formatNumber(calcKg, isGu)} kg</div>
                <button type="button" onClick={() => setCalcKg(k => k + 5)}>+</button>
              </div>

              {/* Quick weight pills */}
              <div className="pbd1-quick-weights">
                {[5, 25, 50, 100].map(kgVal => (
                  <button
                    key={kgVal}
                    type="button"
                    className={`pbd1-qw-btn ${calcKg === kgVal ? 'active' : ''}`}
                    onClick={() => setCalcKg(kgVal)}
                  >
                    {formatNumber(kgVal, isGu)} kg {kgVal === 25 ? (isGu ? '(૧ મણ)' : '(1 Mann)') : kgVal === 50 ? (isGu ? '(બોરી)' : '(Sack)') : ''}
                  </button>
                ))}
              </div>
            </div>

            {/* Delivery Option Toggle */}
            <div className="pbd1-calc-field">
              <label>{isGu ? 'ડિલિવરી પસંદગી:' : 'Delivery Preference:'}</label>
              <div className="pbd1-delivery-toggle">
                <button
                  type="button"
                  className={`pbd1-del-btn ${calcDeliveryType === 'home' ? 'active' : ''}`}
                  onClick={() => setCalcDeliveryType('home')}
                >
                  🚚 <strong>{isGu ? 'ઘરે ડિલિવરી' : 'Home Delivery'}</strong>
                  <span>+₹૭૦</span>
                </button>
                <button
                  type="button"
                  className={`pbd1-del-btn ${calcDeliveryType === 'apmc' ? 'active' : ''}`}
                  onClick={() => setCalcDeliveryType('apmc')}
                >
                  🏪 <strong>{isGu ? 'નજીકની APMC/હબ' : 'Mandi Hub Pickup'}</strong>
                  <span className="text-green-700 font-bold">{isGu ? '₹૦ (મફત)' : 'FREE'}</span>
                </button>
              </div>
            </div>

            {/* Bill Breakdown Box */}
            <div className="pbd1-calc-summary">
              <div className="flex justify-between text-xs text-gray-600 mb-1">
                <span>{isGu ? 'ખેડૂત સીધો ભાવ:' : 'Direct Farmer Price:'}</span>
                <span className="font-semibold">{formatPrice(calcBasePrice, isGu)}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-600 mb-2">
                <span>{isGu ? 'પરિવહન / ડિલિવરી:' : 'Freight / Delivery:'}</span>
                <span>{calcDeliveryFee === 0 ? (isGu ? 'મફત' : 'FREE') : formatPrice(calcDeliveryFee, isGu)}</span>
              </div>
              <div className="h-px bg-gray-200 my-1"></div>
              <div className="flex justify-between text-base font-extrabold text-gray-900 mt-2">
                <span>{isGu ? 'ચૂકવવાપાત્ર કુલ:' : 'Total Payable:'}</span>
                <span className="text-green-800 text-lg">{formatPrice(calcTotalPrice, isGu)}</span>
              </div>

              {/* Green Supermarket Saving Highlight */}
              <div className="pbd1-calc-saving-badge">
                ✓ {isGu ? `સુપરમાર્કેટ કરતાં ${formatPrice(calcSupermarketSaving, isGu)} ની ચોખ્ખી બચત!` : `Save ${formatPrice(calcSupermarketSaving, false, '')} vs Supermarket!`}
              </div>
            </div>

            {/* Confirm CTA */}
            <button
              type="button"
              className="pbd1-btn-calc-confirm"
              onClick={() => {
                toast.success(
                  isGu 
                    ? `ઓર્ડર વિનંતી સફળ! ખેડૂત ${currentCalcCrop?.farmerGu} ને જાણ કરવામાં આવી છે.` 
                    : `Order request placed! Farmer has been notified.`,
                  { duration: 4000 }
                );
                navigate('/public-buyer/orders');
              }}
            >
              🚀 {isGu ? 'ઓર્ડર કન્ફર્મ / ખેડૂતને વિનંતી મોકલો' : 'Confirm Order / Request Farmer'}
            </button>
          </div>

          {/* Widget 2: Kirana B2B Scheme */}
          <div className="pbd1-b2b-scheme-widget">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl">🏪</span>
              <h4 className="font-extrabold text-amber-900 text-sm">
                {isGu ? 'દુકાનદાર જથ્થાબંધ સ્કીમ (B2B)' : 'Kirana Store B2B Bulk Scheme'}
              </h4>
            </div>
            <p className="text-xs text-amber-800 leading-relaxed mb-3">
              {isGu
                ? 'જો તમે કરિયાણાના વેપારી કે સંસ્થાકીય ગ્રાહક હોય તો ૫ બોરી (૨૫૦ kg) કે તેથી વધુ પર ફ્રી ટ્રાન્સપોર્ટ અને સ્પેશિયલ વેપારી ડિસ્કાઉન્ટ.'
                : 'Get GST input tax credit, free transit insurance, and wholesale margins on orders above 5 sacks (250 kg).'}
            </p>
            <div className="text-xs text-amber-900 flex flex-col gap-1 mb-3">
              <span>🚚 વાહન યોગ્ય ડિલિવરી અમદાવાદ-ગાંધીનગર</span>
              <span>📄 જીએસટી બિલિંગ અને કિસાન E-વે બિલ પાવતી</span>
            </div>
            <Link to="/public-buyer/b2b" className="pbd1-btn-b2b-link">
              📄 {isGu ? 'દુકાનદાર B2B પત્રક (B2B Rate Card)' : 'Open Kirana B2B Portal →'}
            </Link>
          </div>

          {/* Widget 3: Quality Assurance Shield */}
          <div className="pbd1-trust-widget">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl">🛡️</span>
              <div>
                <h4 className="font-extrabold text-green-900 text-sm">{isGu ? 'ગ્રાહક સુરક્ષા કવચ' : '100% Quality Assurance'}</h4>
                <span className="text-xs text-green-700">100% Quality Assurance Guarantee</span>
              </div>
            </div>
            <p className="text-xs text-gray-700 leading-relaxed mb-3">
              {isGu
                ? 'જો માલ વર્ણન મુજબનો ન હોય કે કોઈ ભેળસેળ જણાય, તો ૨૪ કલાકમાં ૧૦૦% રિફંડ અથવા માલ બદલી આપવાની કિસાન બજાર ગેરંટી.'
                : 'Free door-side inspection upon arrival. Full refund or replacement within 24 hours if quality differs.'}
            </p>
            <div className="pbd1-helpline-row">
              <span>📞 {isGu ? 'મફત સહાયતા હેલ્પલાઇન:' : 'Toll-Free Helpline:'}</span>
              <strong>૧૮૦૦-૫૪૩-૩૮૮</strong>
            </div>
          </div>

          {/* Widget 4: Live Farmer Hubs Map Pin */}
          <div className="pbd1-map-widget">
            <div className="flex justify-between items-center mb-2">
              <strong className="text-xs font-bold text-gray-800">{isGu ? 'સક્રિય ખેડૂત કેન્દ્રો (ગુજરાત)' : 'Active Farmer Hubs (Gujarat)'}</strong>
              <span className="text-xs text-green-700 font-semibold">{isGu ? 'લાઈવ મેપ' : 'Live Map'}</span>
            </div>
            <div className="pbd1-map-box">
              <div className="pbd1-map-pin">
                <span>📍</span> <strong>સૌરાષ્ટ્ર & ઉત્તર ગુજરાત ઝોન</strong>
              </div>
              <span className="text-xs text-green-700 font-bold">૧૨ વાહનો રવાના</span>
            </div>
          </div>

        </div>

      </div>

      {/* Quick Buy Modal */}
      {isBuyModalOpen && modalCrop && (
        <QuickBuyModal 
          crop={modalCrop}
          isOpen={isBuyModalOpen}
          onClose={() => setIsBuyModalOpen(false)}
          onSuccess={() => {}}
        />
      )}

    </div>
  );
};

export default PublicBuyerDashboard;
