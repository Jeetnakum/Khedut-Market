import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { formatNumber, formatPrice } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import './PublicBuyerOrderHelpPage.css';

const PublicBuyerOrderHelpPage = () => {
  const { lang } = useLanguage();
  const isGu = lang === 'gu';
  const navigate = useNavigate();

  // Form State for Option A (Address & Reschedule)
  const [flatSociety, setFlatSociety] = useState(isGu ? 'બી-૪૦૨, શિવમ સ્લાઇડ્સ' : 'B-402, Shivam Slides');
  const [landmark, setLandmark] = useState(isGu ? 'પકવાન ચાર રસ્તા પાસે' : 'Near Pakwan Cross Roads');
  const [areaCity, setAreaCity] = useState(isGu ? 'બોડકદેવ, એસ.જી. હાઇવે, અમદાવાદ' : 'Bodakdev, S.G. Highway, Ahmedabad');
  const [pincode, setPincode] = useState('380054');
  const [altPhone, setAltPhone] = useState('+91 98795 24110');
  const [selectedSlot, setSelectedSlot] = useState('today_eve'); // 'today_eve', 'tmrw_morn', 'tmrw_noon'

  useEffect(() => {
    if (isGu) {
      setFlatSociety((prev) => (prev === 'B-402, Shivam Slides' ? 'બી-૪૦૨, શિવમ સ્લાઇડ્સ' : prev));
      setLandmark((prev) => (prev === 'Near Pakwan Cross Roads' ? 'પકવાન ચાર રસ્તા પાસે' : prev));
      setAreaCity((prev) => (prev === 'Bodakdev, S.G. Highway, Ahmedabad' ? 'બોડકદેવ, એસ.જી. હાઇવે, અમદાવાદ' : prev));
    } else {
      setFlatSociety((prev) => (prev === 'બી-૪૦૨, શિવમ સ્લાઇડ્સ' ? 'B-402, Shivam Slides' : prev));
      setLandmark((prev) => (prev === 'પકવાન ચાર રસ્તા પાસે' ? 'Near Pakwan Cross Roads' : prev));
      setAreaCity((prev) => (prev === 'બોડકદેવ, એસ.જી. હાઇવે, અમદાવાદ' ? 'Bodakdev, S.G. Highway, Ahmedabad' : prev));
    }
  }, [isGu]);

  // Form State for Option B (Cancel Order)
  const [cancelReason, setCancelReason] = useState('not_available');
  const [isCancelled, setIsCancelled] = useState(false);

  const handleUpdateAddress = (e) => {
    e.preventDefault();
    toast.success(
      isGu
        ? '✅ સરનામું અને ડિલિવરી સ્લોટ સફળતાપૂર્વક અપડેટ થઈ ગયો છે! ડ્રાઇવરને સૂચિત કરવામાં આવ્યો છે.'
        : '✅ Address and delivery time slot updated successfully! Driver notified.'
    );
  };

  const handleCancelOrder = () => {
    if (window.confirm(isGu ? 'શું તમે ખરેખર આ ઓર્ડર રદ કરવા માંગો છો? ₹૧,૪૨૦ તમારા UPI ખાતામાં જમા કરવામાં આવશે.' : 'Are you sure you want to cancel? Full ₹1,420 refund will be credited.')) {
      setIsCancelled(true);
      toast.success(
        isGu
          ? '⛔ ઓર્ડર રદ થઈ ગયો છે! ₹૧,૪૨૦ રિફંડ તમારા Google Pay ખાતામાં ૨૪ કલાકમાં જમા થશે.'
          : '⛔ Order cancelled! Full refund of ₹1,420 will be credited within 24 hours.'
      );
    }
  };

  return (
    <div className="kb-help-page">
      
      {/* Top Breadcrumb & Status */}
      <div className="kb-help-topbar">
        <div className="kb-help-container">
          <div className="kb-help-breadcrumbs">
            <Link to="/public-buyer/dashboard">🏠 {isGu ? 'મુખ્ય પેજ' : 'Home'}</Link>
            <span>/</span>
            <Link to="/public-buyer/orders">{isGu ? 'મારા ઓર્ડર્સ' : 'My Orders'}</Link>
            <span>/</span>
            <Link to="/public-buyer/orders">#KB-ORD-98421</Link>
            <span>/</span>
            <span className="crumb-active">{isGu ? 'ઓર્ડર સહાયતા કેન્દ્ર' : 'Order Help Center'}</span>
          </div>

          <div className="kb-help-live-assist">
            <span className="kb-assist-dot"></span>
            <span>{isGu ? 'લાઈવ સહાયતા સર્વર સક્રિય' : 'Live Assist Server Active'}</span>
          </div>
        </div>
      </div>

      <div className="kb-help-container">
        
        {/* Top Order Summary Card */}
        <div className="kb-help-order-snippet">
          <div className="kb-hos-left">
            <img src="/crops/wheat.jpg" alt="Order Crop" className="kb-hos-thumb" />
            <div className="kb-hos-meta">
              <div className="kb-hos-badges">
                <span className="kb-hos-id">#KB-ORD-98421</span>
                <span className="kb-hos-verified">🌱 {isGu ? 'ખેડૂત સીધો પાક (પ્રમાણિત)' : 'Farm Verified'}</span>
              </div>
              <h2 className="kb-hos-title">
                {isGu ? 'ભાલિયા શરબતી ઘઉં (૨૫ કિલો કટો) + ઊંઝા શુદ્ધ જીરું (૧ કિલો)' : 'Bhalia Sharbati Wheat (25 kg) + Unjha Pure Cumin (1 kg)'}
              </h2>
              <p className="kb-hos-sub">
                {isGu ? 'ખેડૂત: રમેશભાઈ પટેલ (બોડકદેવ) • કુલ ચૂકવેલ રકમ: ' : 'Farmer: Ramesh Patel • Paid: '}
                <strong>{formatPrice(1420, isGu)}</strong> {isGu ? '(UPI દ્વારા ચૂકવેલ)' : '(UPI Paid)'}
              </p>
            </div>
          </div>

          <div className="kb-hos-right">
            <div className="kb-hos-status-pill">
              <span className="kb-hos-dot"></span>
              {isGu ? 'વાહન રવાના' : 'OUT FOR DELIVERY'}
            </div>
            <div className="kb-hos-eta">{isGu ? 'આજે સાંજે ૦૫:૩૦ વાગ્યે' : 'Today by 05:30 PM'}</div>
            <div className="kb-hos-dist">{isGu ? 'ડ્રાઇવર અંતર: ૨.૪ કિમી દૂર' : 'Driver Distance: 2.4 km away'}</div>
            <a href="tel:+919879524110" className="kb-hos-btn-call">
              📞 {isGu ? 'ડ્રાઇવર સંપર્ક' : 'Contact Driver'}
            </a>
          </div>
        </div>

        {/* Informational Alert Strip */}
        <div className="kb-help-info-alert">
          ℹ️ {isGu 
            ? 'ઓર્ડર રવાનાની સ્થિતિમાં હોવાથી સરનામું ૩ કિ.મી. વિસ્તારમાં તાત્કાલિક અપડેટ થશે. ડિલિવરી સમય ૦૪ કલાક સુધી શિફ્ટ થઈ શકશે.'
            : 'Since order is out for delivery, address changes within 3 km radius update instantly. Delivery slot can be shifted up to 24 hours.'}
        </div>

        {/* Two Main Option Cards */}
        <div className="kb-help-options-grid">
          
          {/* OPTION A: Change Address & Reschedule */}
          <div className="kb-help-card option-a">
            <div className="kb-hc-header">
              <div className="kb-hc-badge-opt">
                <span className="kb-opt-circle">A</span>
                <div>
                  <span className="kb-opt-tag">{isGu ? 'વિકલ્પ A' : 'OPTION A'}</span>
                  <h3 className="kb-opt-title">{isGu ? 'સરનામું અથવા ડિલિવરી સમય બદલો' : 'Update Address or Reschedule Delivery'}</h3>
                </div>
              </div>
              <span className="kb-badge-instant">{isGu ? 'ઝડપી મંજૂરી' : 'Instant Approval'}</span>
            </div>

            <div className="kb-opt-note-green">
              ✓ {isGu 
                ? 'વિશેષ સુવિધા નીતિ: ડિલિવરી વાહન તમારા બોડકદેવ વિસ્તારમાં હોવાથી વર્તમાન લોકેશનથી ૩ કિલોમીટરના વિસ્તારમાં વિના મૂલ્યે સરનામું તાત્કાલિક બદલી આપવામાં આવશે.'
                : 'Special Policy: Delivery vehicle is already in Bodakdev. Address changes within 3 km will be updated free of charge immediately.'}
            </div>

            <form onSubmit={handleUpdateAddress} className="kb-help-form">
              <div className="kb-hf-group">
                <label>{isGu ? 'ફ્લેટ / મકાન નં. અને સોસાયટી' : 'House / Flat No. & Society'}</label>
                <input 
                  type="text" 
                  value={flatSociety}
                  onChange={(e) => setFlatSociety(e.target.value)}
                  placeholder={isGu ? 'દા.ત. બી-૪૦૨, શિવમ સ્લાઇડ્સ' : 'e.g. B-402, Shivam Slides'}
                  required
                />
              </div>

              <div className="kb-hf-group">
                <label>{isGu ? 'લેન્ડમાર્ક / નજીકની જાણીતી જગ્યા' : 'Landmark'}</label>
                <input 
                  type="text" 
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder={isGu ? 'દા.ત. પકવાન ચાર રસ્તા પાસે' : 'e.g. Near Pakwan Cross Roads'}
                />
              </div>

              <div className="kb-hf-row">
                <div className="kb-hf-group flex-2">
                  <label>{isGu ? 'વિસ્તાર અને શહેર' : 'Area & City'}</label>
                  <input 
                    type="text" 
                    value={areaCity}
                    onChange={(e) => setAreaCity(e.target.value)}
                    required
                  />
                </div>
                <div className="kb-hf-group flex-1">
                  <label>{isGu ? 'પીનકોડ' : 'Pincode'}</label>
                  <input 
                    type="text" 
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="kb-hf-group">
                <label>
                  {isGu ? 'ડિલિવરી સમયે વૈકલ્પિક ફોન નંબર' : 'Alternate Mobile for Delivery'}
                  <span className="kb-label-hint">({isGu ? 'ડ્રાઇવર સંપર્ક માટે' : 'For driver contact'})</span>
                </label>
                <input 
                  type="text" 
                  value={altPhone}
                  onChange={(e) => setAltPhone(e.target.value)}
                  placeholder="+91 98795 24110"
                />
              </div>

              {/* Slot Reschedule Selector */}
              <div className="kb-hf-slots-section">
                <label className="kb-slots-label">
                  🕒 {isGu ? 'ડિલિવરી સમય સ્લોટ બદલો' : 'Reschedule Delivery Slot'}
                  <span className="kb-slots-hint">{isGu ? 'જો તમે હાજર ન હોવ, તો અનુકૂળ સમય પસંદ કરો:' : 'Select preferred convenient time:'}</span>
                </label>

                <div className="kb-slots-list">
                  <div 
                    className={`kb-slot-card ${selectedSlot === 'today_eve' ? 'selected' : ''}`}
                    onClick={() => setSelectedSlot('today_eve')}
                  >
                    <div className="kb-sc-title">{isGu ? 'આજે સાંજે' : 'Today Evening'}</div>
                    <div className="kb-sc-time">{isGu ? '૦૪:૩૦ - ૦૬:૦૦' : '04:30 - 06:00'}</div>
                    <span className="kb-sc-badge">{isGu ? 'હાલનો સ્લોટ' : 'Current Slot'}</span>
                  </div>

                  <div 
                    className={`kb-slot-card ${selectedSlot === 'tmrw_morn' ? 'selected' : ''}`}
                    onClick={() => setSelectedSlot('tmrw_morn')}
                  >
                    <div className="kb-sc-title">{isGu ? 'કાલે સવારે' : 'Tomorrow Morning'}</div>
                    <div className="kb-sc-time">{isGu ? '૦૯:૦૦ - ૧૧:૦૦' : '09:00 - 11:00'}</div>
                    <span className="kb-sc-badge sub">{isGu ? 'સવારનો સમય' : 'Morning Slot'}</span>
                  </div>

                  <div 
                    className={`kb-slot-card ${selectedSlot === 'tmrw_noon' ? 'selected' : ''}`}
                    onClick={() => setSelectedSlot('tmrw_noon')}
                  >
                    <div className="kb-sc-title">{isGu ? 'કાલે બપોરે' : 'Tomorrow Afternoon'}</div>
                    <div className="kb-sc-time">{isGu ? '૦૧:૦૦ - ૦૩:૦૦' : '01:00 - 03:00'}</div>
                    <span className="kb-sc-badge sub">{isGu ? 'બપોરનો સ્લોટ' : 'Afternoon Slot'}</span>
                  </div>
                </div>
              </div>

              <button type="submit" className="kb-btn-save-address">
                💾 {isGu ? 'નવું સરનામું અને સમય સાચવો' : 'Update Address & Schedule'}
              </button>
            </form>
          </div>

          {/* OPTION B: Cancel Order */}
          <div className="kb-help-card option-b">
            <div className="kb-hc-header">
              <div className="kb-hc-badge-opt">
                <span className="kb-opt-circle red">B</span>
                <div>
                  <span className="kb-opt-tag red">{isGu ? 'વિકલ્પ B' : 'OPTION B'}</span>
                  <h3 className="kb-opt-title">{isGu ? 'ઓર્ડર રદ કરો' : 'Cancel Order'}</h3>
                </div>
              </div>
            </div>

            <p className="kb-opt-desc">
              {isGu 
                ? 'જો તમને ઓર્ડરની જરૂર ન હોય તો તમે ડિલિવરી પહોંચ્યા વિના સંકોચ રદ કરી શકો છો. ૧૦૦% રકમ તમારા મૂળ પેમેન્ટ સ્રોતમાં પરત થશે.'
                : 'If you no longer need the order, you can cancel before arrival. 100% full refund will be processed directly to your original payment method.'}
            </p>

            {/* Refund Calculation Box */}
            <div className="kb-refund-card">
              <div className="kb-rc-header">
                <span className="kb-rc-title">{isGu ? 'રિફંડ વિગત (૧૦૦% રિફંડ)' : 'Refund Details (100% Refund)'}</span>
                <span className="kb-rc-auto-tag">{isGu ? 'ઓટોમેટિક' : 'Automatic'}</span>
              </div>
              <div className="kb-rc-amount">
                {isGu ? `${formatPrice(1420, isGu)} પૂરેપૂરા જમા થશે` : `Full ${formatPrice(1420, false)} will be credited`}
              </div>
              <p className="kb-rc-note">
                {isGu 
                  ? 'ચૂકવણી સ્રોત: Google Pay UPI (**9879). કેન્સલેશન મંજૂર થતાં જ રકમ ૨૪ કલાકમાં તમારા બેંક ખાતામાં જમા કરવામાં આવશે.'
                  : 'Source: Google Pay UPI (**9879). Refund will be credited to your bank account within 24 hours.'}
              </p>
            </div>

            {/* Cancellation Reason Radios */}
            <div className="kb-cancel-reasons">
              <label className="kb-cr-title">
                {isGu ? 'ઓર્ડર રદ કરવાનું મુખ્ય કારણ પસંદ કરો:' : 'Select primary reason for cancellation:'}
              </label>

              <label className={`kb-cr-option ${cancelReason === 'not_available' ? 'selected' : ''}`}>
                <input 
                  type="radio" 
                  name="cancelReason" 
                  value="not_available"
                  checked={cancelReason === 'not_available'}
                  onChange={() => setCancelReason('not_available')}
                />
                <span>{isGu ? 'સરનામે કોઈ હાજર નથી / ડિલિવરી લેનાર નથી' : 'No one available at delivery address'}</span>
              </label>

              <label className={`kb-cr-option ${cancelReason === 'wrong_item' ? 'selected' : ''}`}>
                <input 
                  type="radio" 
                  name="cancelReason" 
                  value="wrong_item"
                  checked={cancelReason === 'wrong_item'}
                  onChange={() => setCancelReason('wrong_item')}
                />
                <span>{isGu ? 'ભૂલથી ખોટો જથ્થો અથવા જાત પસંદ થઈ ગઈ' : 'Ordered incorrect variety or quantity by mistake'}</span>
              </label>

              <label className={`kb-cr-option ${cancelReason === 'bought_local' ? 'selected' : ''}`}>
                <input 
                  type="radio" 
                  name="cancelReason" 
                  value="bought_local"
                  checked={cancelReason === 'bought_local'}
                  onChange={() => setCancelReason('bought_local')}
                />
                <span>{isGu ? 'સ્થાનિક દુકાનેથી ખરીદી લીધું છે' : 'Purchased already from local grocery store'}</span>
              </label>

              <label className={`kb-cr-option ${cancelReason === 'other' ? 'selected' : ''}`}>
                <input 
                  type="radio" 
                  name="cancelReason" 
                  value="other"
                  checked={cancelReason === 'other'}
                  onChange={() => setCancelReason('other')}
                />
                <span>{isGu ? 'અન્ય કોઈ અંગત કારણ' : 'Other personal reasons'}</span>
              </label>
            </div>

            <button 
              type="button" 
              className="kb-btn-cancel-action"
              onClick={handleCancelOrder}
              disabled={isCancelled}
            >
              {isCancelled 
                ? (isGu ? '✓ ઓર્ડર રદ થઈ ગયો છે' : '✓ Order Cancelled')
                : (isGu ? '⛔ ઓર્ડર કેન્સલેશન આગળ વધારો' : 'Proceed with Order Cancellation')}
            </button>
          </div>

        </div>

        {/* Bottom Direct Instant Support Channels */}
        <div className="kb-help-channels-section">
          <div className="kb-hcs-header">
            <h3 className="kb-hcs-title">
              📞 {isGu ? 'ડાયરેક્ટ સપોર્ટ ચેનલ્સ' : 'Instant Direct Support Channels'}
            </h3>
            <span className="kb-hcs-timing">
              {isGu ? 'સવારના ૦૮:૦૦ થી રાત્રિના ૦૯:૦૦ સુધી ઉપલબ્ધ' : 'Available 08:00 AM to 09:00 PM'}
            </span>
          </div>

          <div className="kb-channels-grid">
            
            {/* Channel 1: Delivery Driver */}
            <div className="kb-channel-card">
              <div className="kb-cc-top">
                <div className="kb-cc-icon driver">🚚</div>
                <span className="kb-cc-status live">{isGu ? 'લાઇવ ઓન-રૂટ' : 'Live On-Route'}</span>
              </div>
              <div className="kb-cc-role">{isGu ? 'ડિલિવરી પાર્ટનર' : 'Delivery Partner'}</div>
              <h4 className="kb-cc-name">{isGu ? 'મહેશભાઈ રબારી' : 'Maheshbhai Rabari'}</h4>
              <p className="kb-cc-desc">
                {isGu 
                  ? 'વાહન નં: GJ 01 ET 4821 (Mahindra Bolero Pickup). તમારા ઘરથી ફક્ત ૧૨ મિનિટ દૂર.' 
                  : 'Vehicle: GJ 01 ET 4821. Just 12 minutes away from your location.'}
              </p>
              <a href="tel:+919879524110" className="kb-cc-btn call">
                📞 {isGu ? 'ડ્રાઇવર સાથે સીધી વાત કરો' : 'Direct Call Driver'}
              </a>
            </div>

            {/* Channel 2: WhatsApp Chat Assistant */}
            <div className="kb-channel-card">
              <div className="kb-cc-top">
                <div className="kb-cc-icon whatsapp">💬</div>
                <span className="kb-cc-status quick">{isGu ? '૨ મિનિટમાં જવાબ' : '2 min reply'}</span>
              </div>
              <div className="kb-cc-role">{isGu ? 'લાઈવ વ્હોટ્સએપ સહાય' : 'WhatsApp Live Help'}</div>
              <h4 className="kb-cc-name">{isGu ? 'કિસાન બજાર ચેટ આસિસ્ટન્ટ' : 'KisanBazaar Chat Assistant'}</h4>
              <p className="kb-cc-desc">
                {isGu 
                  ? 'ઓર્ડર સ્લિપ, સરનામું લોકેશન પિન બદલવા ફોટો શેર કરવા માટે WhatsApp ચેટ શરૂ કરો.' 
                  : 'Chat on WhatsApp to share location pin, order receipts, or photo requests.'}
              </p>
              <button 
                type="button" 
                className="kb-cc-btn whatsapp"
                onClick={() => window.open('https://wa.me/919876543210?text=Hello%20KisanBazaar%20Support', '_blank')}
              >
                💬 {isGu ? 'વ્હોટ્સએપ પર ચેટ કરો' : 'Chat on WhatsApp'}
              </button>
            </div>

            {/* Channel 3: Toll-Free Helpline */}
            <div className="kb-channel-card">
              <div className="kb-cc-top">
                <div className="kb-cc-icon helpline">🎧</div>
                <span className="kb-cc-status free">{isGu ? 'ટોલ-ફ્રી સેવા' : 'Toll-Free'}</span>
              </div>
              <div className="kb-cc-role">{isGu ? 'ગ્રાહક સંભાળ ટીમ' : 'Customer Care'}</div>
              <h4 className="kb-cc-name">1800-543-388</h4>
              <p className="kb-cc-desc">
                {isGu 
                  ? 'ગુજરાતી ભાષામાં ઓર્ડર રદ, માલ રિપ્લેસમેન્ટ અથવા બિલિંગ સહાય માટે અધિકારી સાથે વાત કરો.' 
                  : 'Speak directly in Gujarati with an executive for replacements, billing or cancellations.'}
              </p>
              <a href="tel:1800543388" className="kb-cc-btn helpline">
                📞 {isGu ? 'ટોલ-ફ્રી કૉલ લગાવો' : 'Call Toll-Free'}
              </a>
            </div>

          </div>
        </div>

        {/* Consumer Trust Charter Banner */}
        <div className="kb-trust-charter-card">
          <div className="kb-tcc-header">
            <span className="kb-tcc-icon">🛡️</span>
            <div>
              <span className="kb-tcc-tag">{isGu ? 'કિસાન બજાર ગ્રાહક હિત નીતિ' : 'CONSUMER TRUST CHARTER'}</span>
              <h3 className="kb-tcc-title">
                {isGu ? 'ખેડૂતો અને ગ્રાહકો બંનેના હિતનું રક્ષણ કરતું પારદર્શક પ્લેટફોર્મ' : 'A Transparent Platform Protecting Both Farmers and Consumers'}
              </h3>
            </div>
          </div>

          <div className="kb-tcc-grid">
            <div className="kb-tcc-item">
              <div className="kb-tcc-tick">✓</div>
              <div>
                <strong>{isGu ? '૧૦૦% રિફંડ ગેરંટી' : '100% Refund Guarantee'}</strong>
                <p>{isGu ? 'ડિલિવરી પહેલાં કેન્સલ કરેલ કોઈ પણ ઓર્ડર પર કોઈ કેન્સલેશન ચાર્જ લેવાતો નથી. સંપૂર્ણ રકમ તમારા ખાતામાં પરત મળશે.' : 'No cancellation fees prior to delivery. Full refund is credited directly to original method.'}</p>
              </div>
            </div>

            <div className="kb-tcc-item">
              <div className="kb-tcc-tick">✓</div>
              <div>
                <strong>{isGu ? 'ડોરસ્ટેપ ગુણવત્તા ચકાસણી' : 'Doorstep Quality Check'}</strong>
                <p>{isGu ? 'ઘઉં કે જીરું સ્વીકારતાં પહેલાં તમે ડ્રાઇવર સામે પેકિંગ ચકાસી શકો છો. અસંતોષ જણાય તો સ્થળ પર જ ઓર્ડર પરત કરી શકાય છે.' : 'Inspect bags upon arrival with the driver. Instant returns accepted at doorstep if unsatisfied.'}</p>
              </div>
            </div>

            <div className="kb-tcc-item">
              <div className="kb-tcc-tick">✓</div>
              <div>
                <strong>{isGu ? 'સરનામાની લવચીકતા' : 'Address Flexibility'}</strong>
                <p>{isGu ? 'જો તમારે અચાનક બહાર જવું પડે તો નજીકના સંબંધી કે પાડોશીના ઘેર ડિલિવરી રી-રૂટ કરી શકાય છે.' : 'Easily re-route deliveries to neighbors or nearby relatives within 3 km.'}</p>
              </div>
            </div>

            <div className="kb-tcc-item">
              <div className="kb-tcc-tick">✓</div>
              <div>
                <strong>{isGu ? '૭/૧૨ પ્રમાણિત મૂળ' : '7/12 Verified Source'}</strong>
                <p>{isGu ? 'તમારા સુધી પહોંચતો દરેક કિલો માલ સીધો ખેડૂતના સંગ્રહાગારમાંથી જ વજન કરીને નીકળ્યો છે.' : 'Directly weighed and dispatched from authenticated farmer storage sheds.'}</p>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};

export default PublicBuyerOrderHelpPage;
