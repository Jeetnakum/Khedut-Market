import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { publicBuyerService } from '../../services/publicBuyerService';
import toast from 'react-hot-toast';
import './PublicBuyerOrdersPage.css';

const PublicBuyerOrdersPage = () => {
  const { lang, formatPrice, formatNumber } = useLanguage();
  const isGu = lang === 'gu';
  const navigate = useNavigate();

  const [orders] = useState(publicBuyerService.getOrders());
  const [selectedOrderId, setSelectedOrderId] = useState('KB-ORD-98421');
  const [viewMode, setViewMode] = useState('liveTracking'); // 'liveTracking' or 'allOrders'

  // Featured order data matching Image 2 (Image 7)
  const trackedOrder = {
    id: 'KB-ORD-98421',
    statusTextGu: 'વાહન રવાના (Out for Delivery)',
    statusTextEn: 'Out for Delivery',
    etaGu: 'આજે સાંજે ૦૫:૩૦ વાગ્યા સુધી',
    etaEn: 'Today by 05:30 PM',
    distanceGu: 'તમારા ઘરથી માત્ર ૪.૨ કિમી દૂર',
    distanceEn: 'Just 4.2 km away from home',
    orderDateGu: '૧૪ ફેબ્રુઆરી ૨૦૨૫, સવારે ૧૦:૩૦ AM',
    orderDateEn: '14 Feb 2025, 10:30 AM',
    customerNameGu: 'પ્રીતિબેન પટેલ (બોડકદેવ, અમદાવાદ)',
    customerNameEn: 'Pritiben Patel (Bodakdev, Ahmedabad)',
    driver: {
      nameGu: 'મહેશભાઈ વાઘેલા',
      nameEn: 'Maheshbhai Vaghela',
      rating: '૪.૯',
      deliveries: '૧૨૦+ ડિલિવરી',
      vehicleGu: 'ટાટા એસ ગોલ્ડ • GJ-03-BW-4819 (કિસાન બજાર ડેડિકેટેડ એગ્રી ફ્લીટ)',
      vehicleEn: 'Tata Ace Gold • GJ-03-BW-4819 (KisanBazaar Dedicated Fleet)',
      phone: '+91 98795 24110'
    },
    farmer: {
      nameGu: 'રમેશભાઈ ગોવિંદભાઈ પટેલ',
      nameEn: 'Ramesh Govindbhai Patel',
      verifiedTagGu: '૭/૧૨ પ્રમાણિત',
      verifiedTagEn: '7/12 Certified',
      guaranteeGu: '૧૦૦% શુદ્ધતા ગેરંટી - ઝેરી દવાઓ મુક્ત અનાજ',
      locationGu: 'ગામ: નવાગઢ, તાલુકો: જેતપુર, જિલ્લો: રાજકોટ (સૌરાષ્ટ્ર)',
      khataNo: '૨૧૮',
      organicCert: '#NPOP-GJ-2024-88',
      quoteGu: '“મારા પોતાના ખેતરમાં કુદરતી ખાતરથી પકવેલા ભાલિયા ટુકડા શરબતી ઘઉં અને ઊંઝાનું અસલ જીરું તમારા પરિવાર સુધી સીધું પહોંચી રહ્યું છે. કોઈ જ વચેટિયા કે કેમિકલ વગર સીધું પેકિંગ કર્યું છે. આપના રસોડે રોટલીનો અસલ દેશી સ્વાદ મળશે!”',
      quoteEn: '"Bhalia Tukda Sharbati wheat and Unjha cumin grown naturally with organic manure in my own farm are reaching your home directly without middlemen or chemicals."',
      signGu: '— ખેડૂત રમેશભાઈ પટેલના આદરપૂર્વક પ્રણામ',
      photo: '/crops/wheat.jpg',
      phone: '+91 98254 78210'
    },
    items: [
      {
        id: 'item-1',
        titleGu: 'ભાલિયા ટુકડા શરબતી ઘઉં',
        titleEn: 'Bhalia Tukda Sharbati Wheat',
        packGu: '૨૫ કિલો બોરી (૧ કટ્ટો) • રેટ: ₹૪૪/કિલો',
        packEn: '25 kg Sack (1 Bag) • Rate: ₹44/kg',
        badgeGu: 'ગ્રેડ-A સુપર પ્રીમિયમ | નવો શિયાળુ પાક',
        badgeEn: 'Grade-A Super Premium | Fresh Crop',
        price: 1100,
        image: '/crops/wheat.jpg'
      },
      {
        id: 'item-2',
        titleGu: 'ઊંઝા સ્પેશિયલ દેશી જીરું',
        titleEn: 'Unjha Special Desi Cumin',
        packGu: '૧ કિલો ઝિપલોક પ્રીમિયમ પેક • મશીન ક્લીન',
        packEn: '1 kg Ziplock Premium Pack • Machine Cleaned',
        badgeGu: '૧૦૦% કુદરતી સુગંધ | ક્લીન-ગ્રેડેડ',
        badgeEn: '100% Natural Aroma | Clean Graded',
        price: 320,
        image: '/crops/cumin.jpg'
      }
    ],
    addressGu: 'પ્રીતિબેન પટેલ, ફ્લેટ ૪૦૨, વસંત વિહાર એપાર્ટમેન્ટ, જજિસ બંગલો રોડ, બોડકદેવ, અમદાવાદ - ૩૮૦૦૫૪ (મો: +91 98982 XXXXX)',
    addressEn: 'Pritiben Patel, Flat 402, Vasant Vihar Apt, Judges Bungalow Rd, Bodakdev, Ahmedabad - 380054 (M: +91 98982 XXXXX)',
    billing: {
      subtotal: 1420,
      delivery: 0,
      packing: 0,
      supermarketPrice: 1650,
      savingAmount: 230,
      savingPercent: 21,
      totalPaid: 1420,
      upiId: '884020194821'
    },
    timeline: [
      {
        step: 1,
        titleGu: 'ઓર્ડર મંજૂર',
        titleEn: 'Order Placed',
        timeGu: '૧૪ ફેબ્રુ., ૧૦:૩૫ AM',
        descGu: 'UPI પેમેન્ટ સફળ',
        status: 'done'
      },
      {
        step: 2,
        titleGu: 'ખેતરે સીલ પેકિંગ',
        titleEn: 'Farm Sealed Packing',
        timeGu: '૧૪ ફેબ્રુ., ૦૧:૧૫ PM',
        descGu: 'રમેશભાઈ દ્વારા શુદ્ધતા સ્લિપ',
        status: 'done'
      },
      {
        step: 3,
        titleGu: 'જેતપુર હબથી રવાના',
        titleEn: 'Dispatched from Jetpur',
        timeGu: '૧૪ ફેબ્રુ., ૦૩:૫૦ PM',
        descGu: 'સોર્ટિંગ અને બારકોડ સ્કેન',
        status: 'done'
      },
      {
        step: 4,
        titleGu: 'ડિલિવરી વાહનમાં રવાના',
        titleEn: 'Out for Delivery',
        timeGu: '૧૪ ફેબ્રુ., ૦૪:૧૦ PM (આજે)',
        descGu: 'અમદાવાદ એસ.જી. હાઇવે રૂટ',
        status: 'current'
      },
      {
        step: 5,
        titleGu: 'ઘરે પહોંચાડવામાં આવશે',
        titleEn: 'Doorstep Delivery',
        timeGu: 'અંદાજે સાંજે ૦૫:૩૦ PM',
        descGu: 'ડોરસ્ટેપ હેન્ડઓવર',
        status: 'upcoming'
      }
    ]
  };

  const handleShareLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      toast.success(isGu ? 'ટ્રેકિંગ લિંક કોપી થઈ ગઈ છે! 📋' : 'Tracking link copied! 📋');
    }
  };

  const handleDownloadFarmerReceipt = () => {
    toast.success(isGu ? 'ખેડૂત પાકી પાવતી (PDF) ડાઉનલોડ શરૂ થઈ ગયું છે! 📄' : 'Farmer Receipt PDF downloaded! 📄');
  };

  const handleDownloadTaxInvoice = () => {
    toast.success(isGu ? 'જીએસટી ટેક્સ ઇનવોઇસ ડાઉનલોડ થઈ ગયું છે! 📑' : 'Tax Invoice PDF downloaded! 📑');
  };

  const handleCallDriver = () => {
    window.location.href = `tel:${trackedOrder.driver.phone}`;
  };

  const handleSendFarmerThanks = () => {
    toast.success(isGu ? 'ખેડૂત રમેશભાઈને આભાર સંદેશ મોકલાઈ ગયો! 🙏' : 'Thank-you note sent to farmer! 🙏');
  };

  return (
    <div className="kb-tracking-page">
      
      {/* Top Banner Marquee / Breadcrumb */}
      <div className="kb-track-topbar">
        <div className="kb-track-container">
          <div className="kb-track-breadcrumbs">
            <Link to="/public-buyer/dashboard">🏠 {isGu ? 'હોમ' : 'Home'}</Link>
            <span>/</span>
            <span onClick={() => setViewMode('allOrders')} className="crumb-clickable">
              {isGu ? 'મારા ઓર્ડર્સ' : 'My Orders'}
            </span>
            <span>/</span>
            <span className="crumb-active">{isGu ? 'ઓર્ડર ટ્રેકિંગ' : 'Order Tracking'} #{trackedOrder.id}</span>
          </div>

          <div className="kb-view-toggles">
            <button 
              type="button" 
              className={`kb-vt-btn ${viewMode === 'liveTracking' ? 'active' : ''}`}
              onClick={() => setViewMode('liveTracking')}
            >
              📍 {isGu ? 'લાઈવ GPS ટ્રેકિંગ (#KB-ORD-98421)' : 'Live GPS Tracking'}
            </button>
            <button 
              type="button" 
              className={`kb-vt-btn ${viewMode === 'allOrders' ? 'active' : ''}`}
              onClick={() => setViewMode('allOrders')}
            >
              📋 {isGu ? 'તમામ ઓર્ડર ઇતિહાસ' : 'All Orders History'} ({formatNumber(orders.length, isGu)})
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'liveTracking' ? (
        <div className="kb-track-container">
          
          {/* Main Title & Action Bar */}
          <div className="kb-track-header">
            <div className="kb-th-left">
              <h1 className="kb-th-title">
                {isGu ? 'ઓર્ડર ટ્રેકિંગ: ભાલિયા શરબતી ઘઉં + ઊંઝા જીરું' : 'Order Tracking: Bhalia Sharbati Wheat + Unjha Cumin'}
              </h1>
              <span className="kb-badge-out-for-delivery">
                <span className="kb-pulsing-dot"></span>
                {isGu ? trackedOrder.statusTextGu : trackedOrder.statusTextEn}
              </span>
            </div>
            <div className="kb-th-right">
              <span className="kb-order-pill">
                <strong>{isGu ? 'ઓર્ડર ID:' : 'Order ID:'}</strong> #{trackedOrder.id}
              </span>
              <button type="button" className="kb-btn-share" onClick={handleShareLink}>
                🔗 {isGu ? 'શેર ટ્રેકિંગ લિંક' : 'Share Tracking Link'}
              </button>
            </div>
          </div>

          {/* Top Live Status Card */}
          <div className="kb-status-banner">
            <div className="kb-sb-left">
              <div className="kb-sb-truck-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 3h15v13H1z"></path>
                  <path d="M16 8h4l3 3v5h-7V8z"></path>
                  <circle cx="5.5" cy="18.5" r="2.5"></circle>
                  <circle cx="18.5" cy="18.5" r="2.5"></circle>
                </svg>
              </div>
              <div className="kb-sb-details">
                <div className="kb-sb-pill-loc">
                  {isGu ? `લાઈવ જીપીએસ સ્ટેટસ • ${trackedOrder.distanceGu}` : `Live GPS Status • ${trackedOrder.distanceEn}`}
                </div>
                <div className="kb-sb-eta">
                  {isGu ? `અંદાજિત ડિલિવરી: ${trackedOrder.etaGu}` : `Estimated Delivery: ${trackedOrder.etaEn}`}
                </div>
                <div className="kb-sb-meta">
                  {isGu ? `ઓર્ડર તારીખ: ${trackedOrder.orderDateGu} • ગ્રાહક: ${trackedOrder.customerNameGu}` : `Date: ${trackedOrder.orderDateEn} • Buyer: ${trackedOrder.customerNameEn}`}
                </div>
              </div>
            </div>

            <div className="kb-sb-right">
              <div className="kb-sb-driver-snippet">
                <div className="kb-sb-driver-avatar">મ</div>
                <div>
                  <div className="kb-sb-driver-label">{isGu ? 'ડિલિવરી પાર્ટનર' : 'Delivery Partner'}</div>
                  <div className="kb-sb-driver-name">{isGu ? trackedOrder.driver.nameGu : trackedOrder.driver.nameEn}</div>
                </div>
              </div>
              <button type="button" className="kb-btn-call-driver" onClick={handleCallDriver}>
                📞 {isGu ? 'ડ્રાઇવર સાથે વાત કરો' : 'Call Driver'}
              </button>
            </div>
          </div>

          {/* 5-Stage Live Journey Timeline */}
          <div className="kb-timeline-card">
            <div className="kb-tl-header">
              <span className="kb-tl-title">
                ~ {isGu ? 'ખેતરથી રસોડા સુધીની સફર (Live Journey Timeline)' : 'Farm-to-Kitchen Journey (Live Timeline)'}
              </span>
              <span className="kb-tl-progress-tag">
                {isGu ? 'કુલ પ્રગતિ: ૭૫% પૂર્ણ' : 'Total Progress: 75% Completed'}
              </span>
            </div>

            <div className="kb-tl-steps-row">
              {trackedOrder.timeline.map((st, idx) => (
                <div key={idx} className={`kb-tl-step ${st.status}`}>
                  <div className="kb-tl-icon-wrapper">
                    {st.status === 'done' ? (
                      <span className="kb-tl-check">✓</span>
                    ) : st.status === 'current' ? (
                      <span className="kb-tl-truck-active">🚚</span>
                    ) : (
                      <span className="kb-tl-pin">📍</span>
                    )}
                  </div>
                  {idx < trackedOrder.timeline.length - 1 && (
                    <div className={`kb-tl-line ${st.status === 'done' ? 'completed' : ''}`}></div>
                  )}
                  <div className="kb-tl-step-info">
                    <div className="kb-tl-step-title">{isGu ? st.titleGu : st.titleEn}</div>
                    <div className="kb-tl-step-time">{isGu ? st.timeGu : st.timeGu}</div>
                    <div className="kb-tl-step-desc">{isGu ? st.descGu : st.descGu}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Two-Column Grid: Left (Map & Farmer) | Right (Items & Bill) */}
          <div className="kb-track-grid">
            
            {/* LEFT COLUMN */}
            <div className="kb-tg-left">
              
              {/* 1. Live GPS Route Map Simulation */}
              <div className="kb-map-card">
                <div className="kb-mc-header">
                  <div className="kb-mc-title-group">
                    <span className="kb-mc-icon">🗺️</span>
                    <div>
                      <h3 className="kb-mc-title">
                        {isGu ? 'લાઈવ જીપીએસ ટ્રેકિંગ નકશો' : 'Live GPS Tracking Map'}
                      </h3>
                      <p className="kb-mc-subtitle">
                        {isGu ? 'રાજકોટ-અમદાવાદ હાઇવે થઈને બોડકદેવ તરફ પ્રગતિ' : 'Progress along Rajkot-Ahmedabad Highway towards Bodakdev'}
                      </p>
                    </div>
                  </div>
                  <span className="kb-mc-live-signal">
                    <span className="kb-live-pulse-dot"></span>
                    {isGu ? 'GPS લાઈવ સિગ્નલ' : 'GPS Live Signal'}
                  </span>
                </div>

                {/* Simulated Interactive Highway Canvas */}
                <div className="kb-map-display">
                  <svg className="kb-map-svg" viewBox="0 0 600 300" preserveAspectRatio="none">
                    <rect width="600" height="300" fill="#0f172a" />
                    
                    {/* Highway Path */}
                    <path 
                      d="M 50 260 Q 180 240 280 180 T 480 90 T 540 60" 
                      fill="none" 
                      stroke="#334155" 
                      strokeWidth="14" 
                      strokeLinecap="round" 
                    />
                    <path 
                      d="M 50 260 Q 180 240 280 180 T 480 90 T 540 60" 
                      fill="none" 
                      stroke="#64748b" 
                      strokeWidth="10" 
                      strokeDasharray="6 6" 
                      strokeLinecap="round" 
                    />
                    {/* Traveled Highway Path in Bright Green */}
                    <path 
                      d="M 50 260 Q 180 240 280 180 T 440 105" 
                      fill="none" 
                      stroke="#22c55e" 
                      strokeWidth="6" 
                      strokeLinecap="round" 
                    />

                    {/* Origin Marker: Jetpur */}
                    <circle cx="50" cy="260" r="10" fill="#ea580c" />
                    <circle cx="50" cy="260" r="4" fill="#ffffff" />
                    
                    {/* Waypoint Marker: Rajkot Bypass */}
                    <circle cx="240" cy="205" r="7" fill="#fbbf24" />

                    {/* Destination Marker: Bodakdev Ahmedabad */}
                    <circle cx="540" cy="60" r="12" fill="#ef4444" />
                    <circle cx="540" cy="60" r="5" fill="#ffffff" />
                  </svg>

                  {/* HTML Labels on top of Map */}
                  <div className="kb-map-node node-origin">
                    <span className="kb-node-badge origin">
                      {isGu ? 'જેતપુર કૃષિ હબ (ઉદ્ગમ સ્થાન)' : 'Jetpur Agri Hub (Origin)'}
                    </span>
                  </div>

                  <div className="kb-map-node node-waypoint">
                    <span className="kb-node-badge waypoint">
                      {isGu ? '• રાજકોટ બાયપાસ પસાર' : '• Rajkot Bypass Passed'}
                    </span>
                  </div>

                  {/* Moving Vehicle Marker & Tooltip */}
                  <div className="kb-map-vehicle-tracker">
                    <div className="kb-vehicle-tooltip">
                      <span className="kb-vt-time">⏱️ {isGu ? '૩૫ મિનિટમાં આગમન' : 'Arrival in 35 mins'}</span>
                      <span className="kb-vt-addr">📍 {isGu ? 'તમારું સરનામું (બોડકદેવ)' : 'Bodakdev Delivery'}</span>
                    </div>
                    <div className="kb-vehicle-marker">
                      🚚
                      <span className="kb-plate-tag">GJ-03-BW-4819</span>
                    </div>
                  </div>

                  <div className="kb-map-node node-dest">
                    <span className="kb-node-badge dest">
                      {isGu ? 'તમારું સરનામું (બોડકદેવ)' : 'Your Address (Bodakdev)'}
                    </span>
                  </div>
                </div>

                {/* Map Bottom Telemetry Metrics */}
                <div className="kb-map-telemetry">
                  <div className="kb-tel-item">
                    <span className="kb-tel-label">{isGu ? 'વાહન ગતિ:' : 'Vehicle Speed:'}</span>
                    <strong className="kb-tel-val">{isGu ? '૪૨ કિમી/કલાક' : '42 km/h'}</strong>
                  </div>
                  <div className="kb-tel-divider"></div>
                  <div className="kb-tel-item">
                    <span className="kb-tel-label">{isGu ? 'બાકી અંતર:' : 'Remaining Distance:'}</span>
                    <strong className="kb-tel-val highlight">{isGu ? '૪.૨ કિલોમીટર' : '4.2 km'}</strong>
                  </div>
                  <div className="kb-tel-divider"></div>
                  <div className="kb-tel-item">
                    <span className="kb-tel-label">{isGu ? 'રૂટ સિગ્નલ:' : 'Route Signal:'}</span>
                    <strong className="kb-tel-val status-green">{isGu ? 'ક્લિયર (ટ્રાફિક મુક્ત)' : 'Clear (Smooth)'}</strong>
                  </div>
                </div>
              </div>

              {/* 2. Delivery Driver Profile Card */}
              <div className="kb-driver-card">
                <div className="kb-dc-main">
                  <div className="kb-dc-avatar">👤</div>
                  <div className="kb-dc-details">
                    <div className="kb-dc-name-row">
                      <h4 className="kb-dc-name">{isGu ? trackedOrder.driver.nameGu : trackedOrder.driver.nameEn}</h4>
                      <span className="kb-dc-rating">★ {trackedOrder.driver.rating} ({isGu ? trackedOrder.driver.deliveries : '120+ trips'})</span>
                    </div>
                    <p className="kb-dc-vehicle">{isGu ? trackedOrder.driver.vehicleGu : trackedOrder.driver.vehicleEn}</p>
                  </div>
                </div>
                <div className="kb-dc-actions">
                  <button type="button" className="kb-dc-btn-call" onClick={handleCallDriver}>
                    📞 {isGu ? 'કૉલ કરો' : 'Call Driver'}
                  </button>
                  <button 
                    type="button" 
                    className="kb-dc-btn-share"
                    onClick={() => {
                      window.open(`https://wa.me/?text=${encodeURIComponent(isGu ? 'કિસાન બજાર ઓર્ડર લાઈવ લોકેશન ટ્રેક કરો: ' + window.location.href : 'Track KisanBazaar order live: ' + window.location.href)}`, '_blank');
                    }}
                  >
                    📍 {isGu ? 'લાઈવ લોકેશન શેર' : 'Share Location'}
                  </button>
                </div>
              </div>

              {/* 3. Verified Farmer Trust Certificate Card */}
              <div className="kb-farmer-cert-card">
                <div className="kb-fcc-header">
                  <div className="kb-fcc-avatar-wrap">
                    <img src={trackedOrder.farmer.photo} alt="Farmer" className="kb-fcc-avatar" />
                    <span className="kb-fcc-tick">✓</span>
                  </div>
                  <div className="kb-fcc-meta">
                    <div className="kb-fcc-name-row">
                      <h4 className="kb-fcc-name">{isGu ? trackedOrder.farmer.nameGu : trackedOrder.farmer.nameEn}</h4>
                      <span className="kb-fcc-badge-712">{isGu ? trackedOrder.farmer.verifiedTagGu : trackedOrder.farmer.verifiedTagEn}</span>
                      <span className="kb-fcc-badge-org">{isGu ? trackedOrder.farmer.guaranteeGu : '100% Pure Organic'}</span>
                    </div>
                    <p className="kb-fcc-location">{isGu ? trackedOrder.farmer.locationGu : 'Village Navagadh, Jetpur, Rajkot'}</p>
                    <p className="kb-fcc-khata">
                      {isGu ? `જમીન ખાતા નં: ${trackedOrder.farmer.khataNo} | NPOP ઓર્ગેનિક પ્રમાણપત્ર: ${trackedOrder.farmer.organicCert}` : `Land Record: 218 | NPOP: ${trackedOrder.farmer.organicCert}`}
                    </p>
                  </div>
                </div>

                {/* Farmer Direct Quote */}
                <div className="kb-fcc-quote-box">
                  <span className="kb-quote-mark">“</span>
                  <p className="kb-quote-text">
                    {isGu ? trackedOrder.farmer.quoteGu : trackedOrder.farmer.quoteEn}
                  </p>
                  <div className="kb-quote-author">{isGu ? trackedOrder.farmer.signGu : '— Farmer Ramesh Govindbhai Patel'}</div>
                </div>

                <div className="kb-fcc-buttons">
                  <span className="kb-fcc-tag-cert">
                    🌿 {isGu ? 'કુદરતી રીતે મૂલવેલ અને ગ્રેડિંગ કરેલ પાક' : 'Naturally Graded & Verified Crop'}
                  </span>
                  <button type="button" className="kb-fcc-btn-thanks" onClick={handleSendFarmerThanks}>
                    💬 {isGu ? 'ખેડૂતને આભાર સંદેશ મોકલો' : 'Send Thanks Message'}
                  </button>
                  <a href={`tel:${trackedOrder.farmer.phone}`} className="kb-fcc-btn-call">
                    📞 {isGu ? 'ખેડૂત સાથે વાત કરો' : 'Call Farmer'}
                  </a>
                </div>
              </div>

              {/* 4. Three Quality Assurance Pills */}
              <div className="kb-assurances-row">
                <div className="kb-assure-item">
                  <span className="kb-ai-icon">⚖️</span>
                  <div>
                    <strong>{isGu ? '૧૦૦% વજન ચકાસણી' : '100% Weight Verified'}</strong>
                    <p>{isGu ? 'ઇલેક્ટ્રોનિક કાંટા દ્વારા પ્રમાણિત' : 'Certified Electronic Weighing'}</p>
                  </div>
                </div>
                <div className="kb-assure-item">
                  <span className="kb-ai-icon">🌾</span>
                  <div>
                    <strong>{isGu ? 'સહજાનંદ પેકિંગ' : 'Food-Grade Packing'}</strong>
                    <p>{isGu ? 'ખાદ્ય-ગ્રેડ શણની નવી થેલી' : 'New Jute / Grain Bags'}</p>
                  </div>
                </div>
                <div className="kb-assure-item">
                  <span className="kb-ai-icon">🔬</span>
                  <div>
                    <strong>{isGu ? 'લેબ ગુણવત્તા સ્લિપ' : 'Lab Quality Slip'}</strong>
                    <p>{isGu ? 'બોરી અંદર અધિકૃત રિપોર્ટ સામેલ' : 'Official Report in Bag'}</p>
                  </div>
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN */}
            <div className="kb-tg-right">
              
              {/* 1. Ordered Crop Items List */}
              <div className="kb-items-card">
                <div className="kb-ic-header">
                  <h3 className="kb-ic-title">
                    🛍️ {isGu ? 'ઓર્ડર કરાયેલ પાક સામગ્રી (૨ વસ્તુઓ)' : 'Ordered Crops (2 items)'}
                  </h3>
                  <span className="kb-ic-tag">{isGu ? 'તાજો પાક ૨૦૨૫' : 'Fresh Crop 2025'}</span>
                </div>

                <div className="kb-ic-list">
                  {trackedOrder.items.map((it) => (
                    <div key={it.id} className="kb-item-row">
                      <img src={it.image} alt={it.titleGu} className="kb-item-thumb" />
                      <div className="kb-item-details">
                        <h4 className="kb-item-name">{isGu ? it.titleGu : it.titleEn}</h4>
                        <div className="kb-item-pack">{isGu ? it.packGu : it.packEn}</div>
                        <span className="kb-item-badge">{isGu ? it.badgeGu : it.badgeEn}</span>
                      </div>
                      <div className="kb-item-price">
                        {formatPrice(it.price, isGu)}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="kb-ic-address-box">
                  <div className="kb-addr-title">
                    📍 {isGu ? 'ડિલિવરી સરનામું:' : 'Delivery Address:'}
                  </div>
                  <p className="kb-addr-text">
                    {isGu ? trackedOrder.addressGu : trackedOrder.addressEn}
                  </p>
                </div>
              </div>

              {/* 2. Billing & Savings Breakdown */}
              <div className="kb-bill-card">
                <div className="kb-bc-header">
                  <h3 className="kb-bc-title">
                    🧾 {isGu ? 'બિલિંગ અને બચત વિશ્લેષણ' : 'Billing & Savings Analysis'}
                  </h3>
                  <span className="kb-bc-paid-badge">{isGu ? 'ચુકવણી પૂર્ણ (Paid)' : 'Paid (UPI)'}</span>
                </div>

                <div className="kb-bc-rows">
                  <div className="kb-bc-row">
                    <span>{isGu ? 'પાકની ખેતર કિંમત (ખેડૂત રેટ):' : 'Farm Gate Price (Farmer Rate):'}</span>
                    <strong>{formatPrice(trackedOrder.billing.subtotal, isGu)}</strong>
                  </div>
                  <div className="kb-bc-row">
                    <span>{isGu ? 'ડિલિવરી ચાર્જ (ખેતરથી ઘર સુધી):' : 'Delivery Charges (Farm to Door):'}</span>
                    <span className="text-green-600 font-semibold">{isGu ? 'મફત (FREE)' : 'FREE'}</span>
                  </div>
                  <div className="kb-bc-row">
                    <span>{isGu ? 'પેકિંગ અને બારકોડ લેબલિંગ:' : 'Packaging & Barcode Label:'}</span>
                    <span>{isGu ? '₹૦ (કિસાન બજાર સૌજન્ય)' : '₹0 (KisanBazaar Sponsor)'}</span>
                  </div>
                  <div className="kb-bc-row muted">
                    <span>{isGu ? 'અમદાવાદ સિટી સુપરમાર્કેટ બજાર ભાવ:' : 'Ahmedabad Supermarket Price:'}</span>
                    <del>{formatPrice(trackedOrder.billing.supermarketPrice, isGu)}</del>
                  </div>
                  
                  {/* Highlight Green Banner */}
                  <div className="kb-bc-savings-banner">
                    <span>🎉 {isGu ? `ખેડૂત પાસેથી સીધી ખરીદીમાં બચત: ${formatPrice(trackedOrder.billing.savingAmount, isGu)} (${formatNumber(trackedOrder.billing.savingPercent, isGu)}% બચત)` : `Direct Farm Saving: ${formatPrice(trackedOrder.billing.savingAmount, false)} (21% saved)`}</span>
                  </div>

                  <div className="kb-bc-total-row">
                    <span>{isGu ? 'કુલ ચૂકવેલ રકમ:' : 'Total Amount Paid:'}</span>
                    <strong className="kb-bc-total-val">{formatPrice(trackedOrder.billing.totalPaid, isGu)}</strong>
                  </div>

                  <div className="kb-bc-upi-id">
                    {isGu ? `Google Pay / UPI ટ્રાન્ઝેક્શન ID: ${trackedOrder.billing.upiId}` : `Google Pay / UPI ID: ${trackedOrder.billing.upiId}`}
                  </div>
                </div>

                <div className="kb-bc-actions">
                  <button type="button" className="kb-btn-pdf" onClick={handleDownloadFarmerReceipt}>
                    ⬇ {isGu ? 'ખેડૂત પાકી પાવતી (PDF)' : 'Farmer Receipt (PDF)'}
                  </button>
                  <button type="button" className="kb-btn-tax-inv" onClick={handleDownloadTaxInvoice}>
                    📄 {isGu ? 'ટેક્સ ઇનવોઇસ ડાઉનલોડ' : 'Download Tax Invoice'}
                  </button>
                </div>
              </div>

              {/* 3. KisanBazaar Customer Guarantee */}
              <div className="kb-guarantee-card">
                <div className="kb-gc-icon">🛡️</div>
                <div className="kb-gc-body">
                  <h4 className="kb-gc-title">
                    {isGu ? 'કિસાન બજાર ગ્રાહક સુરક્ષા વચન' : 'KisanBazaar Buyer Protection Guarantee'}
                  </h4>
                  <p className="kb-gc-text">
                    {isGu 
                      ? 'જો ઘઉં કે જીરાના પેકિંગમાં ભેજ હોય, બોરી ફાટેલી જણાય કે સ્વાદ-ગુણવત્તામાં સંતોષ ન મળે, તો ડિલિવરી સમયે જ તાત્કાલિક રીટર્ન કરી શકો છો. ૨૪ કલાકમાં ૧૦૦% પૈસા પાછા જમા થશે.'
                      : 'If packaging has moisture or grains do not meet quality expectations, you can return immediately upon delivery with a 100% full refund within 24 hours.'}
                  </p>
                  <div className="kb-gc-links">
                    <a href="tel:1800543388" className="kb-gc-link">
                      📞 {isGu ? 'ટોલ-ફ્રી ગ્રાહક સહાય: 1800-543-388' : 'Toll-free: 1800-543-388'}
                    </a>
                    <span className="kb-gc-sep">•</span>
                    <Link to="/about" className="kb-gc-link">
                      {isGu ? 'ડિલિવરી નિયમો વાંચો' : 'Read Delivery Policies'}
                    </Link>
                  </div>
                </div>
              </div>

              {/* 4. Help & Modification Prompt Box */}
              <div className="kb-help-prompt-box">
                <div className="kb-hp-left">
                  <span className="kb-hp-icon">✏️</span>
                  <div>
                    <strong>{isGu ? 'ઓર્ડરમાં કંઈ ફેરફાર કરવો છે?' : 'Need to modify your order?'}</strong>
                    <p>{isGu ? 'સરનામું અપડેટ કરી શકાય, ડિલિવરી સમય બદલો' : 'Update address or reschedule delivery slot'}</p>
                  </div>
                </div>
                <Link to="/public-buyer/help" className="kb-hp-btn">
                  {isGu ? 'સહાયતા મેળવો →' : 'Get Help →'}
                </Link>
              </div>

            </div>

          </div>

        </div>
      ) : (
        /* ALL ORDERS TAB */
        <div className="kb-track-container kb-all-orders-view">
          <div className="pbo-header-clean">
            <h2 className="text-xl font-bold text-gray-800">
              📋 {isGu ? 'મારા પાક ઓર્ડર્સ અને બિલિંગ ઇતિહાસ' : 'My Orders & Purchase History'}
            </h2>
            <button 
              type="button" 
              className="pbo-btn-back-track"
              onClick={() => setViewMode('liveTracking')}
            >
              ← {isGu ? 'લાઈવ ટ્રેકિંગ પર પાછા જાઓ' : 'Back to Live Tracking'}
            </button>
          </div>

          <div className="pbo-orders-grid">
            {orders.map((ord) => (
              <div key={ord.id} className="pbo-order-box-clean">
                <div className="pbo-ob-top">
                  <div>
                    <span className="pbo-ob-id">#{ord.id}</span>
                    <span className="pbo-ob-date">{ord.date}</span>
                  </div>
                  <span className={`pbo-status-chip ${ord.deliveryStatus}`}>
                    {ord.deliveryStatus === 'delivered' ? '✓ ' + (isGu ? 'વિતરિત' : 'Delivered') : '🚚 ' + (isGu ? 'રવાના' : 'In Transit')}
                  </span>
                </div>

                <div className="pbo-ob-body">
                  <h4 className="pbo-ob-crop">{isGu ? ord.cropNameGu : ord.cropNameEn}</h4>
                  <p className="pbo-ob-farmer">👤 {isGu ? ord.farmerNameGu : ord.farmerNameEn}</p>
                  <p className="pbo-ob-qty">📦 {formatNumber(ord.quantity, isGu)} {isGu ? ord.unitGu : ord.unitEn}</p>
                  <div className="pbo-ob-total">
                    <span>{isGu ? 'કુલ રકમ:' : 'Total:'}</span>
                    <strong>{formatPrice(ord.totalAmount, isGu)}</strong>
                  </div>
                </div>

                <div className="pbo-ob-actions">
                  <button 
                    type="button" 
                    className="pbo-btn-track-now"
                    onClick={() => {
                      setSelectedOrderId(ord.id);
                      setViewMode('liveTracking');
                    }}
                  >
                    📍 {isGu ? 'લાઈવ ટ્રેક કરો' : 'Track Live'}
                  </button>
                  <button 
                    type="button" 
                    className="pbo-btn-bill"
                    onClick={() => toast.success(isGu ? 'બિલ ડાઉનલોડ થઈ ગયું છે!' : 'Bill downloaded!')}
                  >
                    📄 {isGu ? 'બિલ' : 'Bill'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};

export default PublicBuyerOrdersPage;
