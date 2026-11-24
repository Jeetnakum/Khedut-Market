import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { formatNumber, formatPrice } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import './PublicBuyerFeedbackPage.css';

const PublicBuyerFeedbackPage = () => {
  const { lang } = useLanguage();
  const isGu = lang === 'gu';
  const navigate = useNavigate();

  // Ratings State
  const [qualityStars, setQualityStars] = useState(4);
  const [driverStars, setDriverStars] = useState(5);
  const [npsScore, setNpsScore] = useState(10);

  // Tags State
  const [qualityTags, setQualityTags] = useState(['natural_aroma', 'clean', 'authentic_taste']);
  const [driverTags, setDriverTags] = useState(['on_time', 'safe_unloading', 'polite']);

  // Text Review
  const [thankYouNote, setThankYouNote] = useState(
    'ઘઉંની ગુણવત્તા બહુ જ સરસ છે! લોટ બાંધ્યા પછી રોટલી એકદમ ફૂલેલી અને મીઠી બની છે. બજાર કરતા ઘણો સારો અનુભવ રહ્યો. રમેશભાઈ અને સમગ્ર પરિવારનો ખૂબ ખૂબ આભાર!'
  );

  const toggleQualityTag = (tag) => {
    setQualityTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const toggleDriverTag = (tag) => {
    setDriverTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const handleCopyCode = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText('PRITI-DESI50');
      toast.success(isGu ? 'રેફરલ કોડ PRITI-DESI50 કોપી થઈ ગયો! 📋' : 'Referral code PRITI-DESI50 copied! 📋');
    }
  };

  const handleShareWhatsapp = () => {
    const text = isGu
      ? 'કિસાન બજાર પર ખેડૂતો પાસેથી સીધા શુદ્ધ ઘઉં અને જીરું મંગાવો! મારો રેફરલ કોડ PRITI-DESI50 વાપરો અને ₹૫૦ છૂટ મેળવો: https://kisanbazaar.in'
      : 'Buy pure farm fresh crops directly from Gujarat farmers on KisanBazaar! Use my code PRITI-DESI50 for ₹50 off: https://kisanbazaar.in';
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleSubmitReview = (e) => {
    e.preventDefault();
    toast.success(
      isGu
        ? '🙏 તમારો પ્રામાણિક પ્રતિસાદ સફળતાપૂર્વક સબમિટ થઈ ગયો છે! ખેડૂત રમેશભાઈને સંદેશ પહોંચી ગયો.'
        : '🙏 Your verified review has been submitted! Farmer Ramesh Patel has been notified.'
    );
    setTimeout(() => {
      navigate('/public-buyer/orders');
    }, 1500);
  };

  return (
    <div className="kb-feedback-page">
      
      {/* Top Breadcrumb & Status */}
      <div className="kb-fb-topbar">
        <div className="kb-fb-container">
          <div className="kb-fb-breadcrumbs">
            <Link to="/public-buyer/dashboard">🏠 {isGu ? 'હોમ (Home)' : 'Home'}</Link>
            <span>/</span>
            <Link to="/public-buyer/orders">{isGu ? 'મારા ઓર્ડર્સ (My Orders)' : 'My Orders'}</Link>
            <span>/</span>
            <span className="crumb-active">{isGu ? 'ઓર્ડર સમીક્ષા અને રેટિંગ' : 'Order Review & Rating'}</span>
          </div>

          <div className="kb-fb-order-status">
            <span>{isGu ? 'ઓર્ડર ID: #KB-ORD-98421 | સફળ ડિલિવરી: ૧૪ મિનિટ અગાઉ સંપન્ન થયેલ' : 'Order ID: #KB-ORD-98421 | Delivered 14 mins ago'}</span>
          </div>
        </div>
      </div>

      <div className="kb-fb-container">
        
        {/* Top Green Banner */}
        <div className="kb-fb-hero-banner">
          <span className="kb-fb-hero-badge">
            ✓ {isGu ? 'સત્યાપિત ગ્રાહક રિવ્યૂ • ૧૦૦% સાચો કિસાન સંદેશ' : 'Verified Consumer Review • 100% Authentic'}
          </span>
          <h1 className="kb-fb-hero-title">
            {isGu 
              ? 'તમારો અનુભવ કેવો રહ્યો? ખેડૂત અને ડિલિવરી મિત્રને તમારો પ્રતિસાદ આપો' 
              : 'How was your experience? Share your feedback with the farmer & delivery partner'}
          </h1>
          <p className="kb-fb-hero-sub">
            {isGu 
              ? 'પ્રીતિબેન પટેલ (Pritiben Patel), તમારા પ્રામાણિક પ્રતિસાદથી સૌરાષ્ટ્રના ખેડૂતોને પ્રોત્સાહન મળે છે અને અન્ય પરિવારોને શુદ્ધ સાત્વિક અનાજ પસંદ કરવામાં મદદ મળે છે.' 
              : 'Pritiben Patel, your honest review motivates Saurashtra farmers and guides other families in choosing authentic pure grains.'}
          </p>
        </div>

        {/* Farmer & Delivered Items Strip */}
        <div className="kb-fb-farmer-strip">
          <div className="kb-fs-left">
            <div className="kb-fs-avatar-wrap">
              <img src="/crops/wheat.jpg" alt="Farmer" className="kb-fs-avatar" />
              <span className="kb-fs-tick">✓</span>
            </div>
            <div className="kb-fs-details">
              <div className="kb-fs-name-row">
                <h3 className="kb-fs-name">{isGu ? 'રમેશભાઈ ગોવિંદભાઈ પટેલ' : 'Ramesh Govindbhai Patel'}</h3>
                <span className="kb-fs-badge-712">{isGu ? '૭/૧૨ વેરિફાઇડ ખેડૂત' : '7/12 Verified'}</span>
              </div>
              <p className="kb-fs-loc">{isGu ? 'ગામ: નવાગઢ, તાલુકો: જેતપુર, જિલ્લો: રાજકોટ' : 'Village Navagadh, Jetpur, Rajkot'}</p>
              <p className="kb-fs-trust">{isGu ? 'કિસાન બજાર સાથે ૪ વર્ષથી જોડાયેલા • ૧,૧૪૦+ સંતુષ્ટ પરિવારો' : '4 years with KisanBazaar • 1,140+ satisfied families'}</p>
            </div>
          </div>

          <div className="kb-fs-right">
            <span className="kb-fs-del-title">{isGu ? 'ખરીદેલ પાક (DELIVERED ITEMS):' : 'DELIVERED ITEMS:'}</span>
            <ul className="kb-fs-del-list">
              <li>🌾 {isGu ? 'ભાલિયા ટુકડા શરબતી ઘઉં (૨૫ કિલો બોરી)' : 'Bhalia Sharbati Wheat (25 kg bag)'}</li>
              <li>🌱 {isGu ? 'ઊંઝા સ્પેશિયલ જીરું (૧ કિલો પેક)' : 'Unjha Special Cumin (1 kg pack)'}</li>
            </ul>
          </div>
        </div>

        {/* SECTION 1: Grain Quality & Freshness Rating */}
        <div className="kb-fb-card">
          <div className="kb-fc-header">
            <div>
              <h3 className="kb-fc-title">
                {isGu ? 'પાકની ગુણવત્તા અને સ્વાદનું રેટિંગ (Grain Quality & Freshness)' : 'Grain Quality & Freshness Rating'}
              </h3>
              <p className="kb-fc-sub">
                {isGu ? 'દાણાની સોનેરી ચમક, જીરાની સુગંધ અને રોટલીના સોફ્ટપણા માટે રેટિંગ આપો' : 'Rate golden grain luster, cumin aroma, and roti softness'}
              </p>
            </div>
            <span className="kb-fc-quality-badge">
              {isGu ? 'અતિ ઉત્તમ ગુણવત્તા (Outstanding Purity)' : 'Outstanding Purity'}
            </span>
          </div>

          {/* Interactive Stars */}
          <div className="kb-stars-row">
            <div className="kb-stars-picker">
              {[1, 2, 3, 4, 5].map((star) => (
                <button 
                  key={star}
                  type="button" 
                  className={`kb-star-btn ${star <= qualityStars ? 'filled' : ''}`}
                  onClick={() => setQualityStars(star)}
                >
                  ★
                </button>
              ))}
            </div>
            <span className="kb-stars-num">
              {formatNumber(qualityStars, isGu)}.૦ / {formatNumber(5, isGu)}.૦
            </span>
          </div>

          {/* Tag Chips */}
          <div className="kb-tags-section">
            <span className="kb-tags-label">{isGu ? 'તમને આ પાકમાં વિશેષ શું ગમ્યું? (Select Highlights):' : 'Select Highlights:'}</span>
            <div className="kb-tags-list">
              <button 
                type="button" 
                className={`kb-tag-chip ${qualityTags.includes('natural_aroma') ? 'active' : ''}`}
                onClick={() => toggleQualityTag('natural_aroma')}
              >
                {qualityTags.includes('natural_aroma') ? '✓ ' : '+ '}
                {isGu ? '૧૦૦% કુદરતી સુગંધ' : '100% Natural Aroma'}
              </button>

              <button 
                type="button" 
                className={`kb-tag-chip ${qualityTags.includes('clean') ? 'active' : ''}`}
                onClick={() => toggleQualityTag('clean')}
              >
                {qualityTags.includes('clean') ? '✓ ' : '+ '}
                {isGu ? 'કાંકરી/કચરા વગરનું સાફ' : 'Clean & Stone Free'}
              </button>

              <button 
                type="button" 
                className={`kb-tag-chip ${qualityTags.includes('authentic_taste') ? 'active' : ''}`}
                onClick={() => toggleQualityTag('authentic_taste')}
              >
                {qualityTags.includes('authentic_taste') ? '✓ ' : '+ '}
                {isGu ? 'અસલ કરકરો સ્વાદ' : 'Authentic Sweet Taste'}
              </button>

              <button 
                type="button" 
                className={`kb-tag-chip ${qualityTags.includes('air_tight') ? 'active' : ''}`}
                onClick={() => toggleQualityTag('air_tight')}
              >
                {qualityTags.includes('air_tight') ? '✓ ' : '+ '}
                {isGu ? 'એરટાઈટ પેકિંગ (Air-Tight Bag)' : 'Air-Tight Bag Packing'}
              </button>

              <button 
                type="button" 
                className={`kb-tag-chip ${qualityTags.includes('mandi_rate') ? 'active' : ''}`}
                onClick={() => toggleQualityTag('mandi_rate')}
              >
                {qualityTags.includes('mandi_rate') ? '✓ ' : '+ '}
                {isGu ? 'વાજબી ભાવ (Mandi Competitive)' : 'Mandi Competitive Price'}
              </button>
            </div>
          </div>
        </div>

        {/* SECTION 2: Farmer Thank-You Note */}
        <div className="kb-fb-card">
          <div className="kb-fc-header">
            <div>
              <h3 className="kb-fc-title">
                {isGu ? 'રમેશભાઈ માટે તમારો અભિપ્રાય / ધન્યવાદ સંદેશ લખો' : 'Write a Thank-You Note for Farmer Ramesh Patel'}
              </h3>
              <p className="kb-fc-sub">
                {isGu ? 'આ સંદેશ સીધો ખેડૂત રમેશભાઈના કિસાન મિત્ર એપ પર મોકલવામાં આવશે.' : 'This message will be delivered directly to the farmer via the Kisan Mitra App.'}
              </p>
            </div>
          </div>

          <textarea 
            className="kb-fb-textarea"
            rows="4"
            value={thankYouNote}
            onChange={(e) => setThankYouNote(e.target.value)}
            placeholder={isGu ? 'તમારો અભિપ્રાય અહીં લખો...' : 'Write your feedback here...'}
          ></textarea>
        </div>

        {/* SECTION 3: Attach Photos Gallery */}
        <div className="kb-fb-card">
          <div className="kb-fc-header">
            <div>
              <h3 className="kb-fc-title">
                📷 {isGu ? 'પાક અને રોટલી/રસોઈના ફોટા જોડો (Attach Photo for Verified Badge)' : 'Attach Photos of Grains & Cooked Rotis'}
              </h3>
              <p className="kb-fc-sub">
                {isGu ? "ફોટો અપલોડ કરવાથી તમારા રિવ્યૂને 'Verified Kitchen Purchase' બેજ મળશે." : "Attaching photos gives your review the 'Verified Kitchen Purchase' trust badge."}
              </p>
            </div>
            <span className="kb-fc-points-badge">
              +૧૦ {isGu ? 'રિવ્યૂ પોઈન્ટ્સ' : 'Review Points'}
            </span>
          </div>

          <div className="kb-photos-grid">
            
            {/* Photo 1: Wheat Grain in Hand */}
            <div className="kb-photo-card">
              <div className="kb-photo-img-wrap">
                <img src="/crops/wheat.jpg" alt="Grains" className="kb-photo-img" />
                <span className="kb-photo-tag">{isGu ? 'ઘઉં દાણા' : 'Wheat Grains'}</span>
              </div>
            </div>

            {/* Photo 2: Gujarati Thali with Rotis */}
            <div className="kb-photo-card">
              <div className="kb-photo-img-wrap">
                <div className="kb-thali-preview">
                  <div className="kb-thali-plate">
                    <span className="kb-roti-icon">🫓</span>
                    <span className="kb-curry-icon">🍲</span>
                    <span className="kb-dal-icon">🥣</span>
                  </div>
                </div>
                <span className="kb-photo-tag">{isGu ? 'કાઠિયાવાડી ડિનર' : 'Kathiyawadi Meal'}</span>
              </div>
            </div>

            {/* Box 3: Upload Photo Button */}
            <div 
              className="kb-upload-box"
              onClick={() => toast.success(isGu ? 'ફોટો પસંદ કરો ડાયલોગ ઓપન થયો!' : 'Photo selector opened!')}
            >
              <span className="kb-ub-icon">📷</span>
              <strong>{isGu ? '+ ફોટો ઉમેરો' : '+ Add Photo'}</strong>
              <span className="kb-ub-sub">{isGu ? 'PNG, JPG મહત્તમ 10MB' : 'PNG, JPG max 10MB'}</span>
            </div>

            {/* Box 4: Video Review Option */}
            <div 
              className="kb-upload-box video"
              onClick={() => toast.success(isGu ? 'વિડિઓ રિવ્યૂ સુવિધા સક્રિય છે!' : 'Video review feature active!')}
            >
              <span className="kb-ub-icon">🎥</span>
              <strong>{isGu ? 'વિડિયો રિવ્યૂ' : 'Video Review'}</strong>
              <span className="kb-ub-sub">{isGu ? 'પેક કરી શકાશે (૩૦ સે.)' : 'Up to 30 sec review'}</span>
            </div>

          </div>
        </div>

        {/* SECTION 4: Driver Rating */}
        <div className="kb-fb-card">
          <div className="kb-driver-rating-header">
            <div className="kb-drh-left">
              <div className="kb-drh-avatar">🚚</div>
              <div>
                <div className="kb-drh-role-row">
                  <h4 className="kb-drh-name">{isGu ? 'મહેશભાઈ વાઘેલા' : 'Maheshbhai Vaghela'}</h4>
                  <span className="kb-drh-badge">{isGu ? 'કિસાન ઝડપ ડિલિવરી પાર્ટનર' : 'Kisan Fast Delivery Partner'}</span>
                </div>
                <p className="kb-drh-meta">
                  {isGu ? 'વાહન: ટાટા એસ ગોલ્ડ • GJ-03-BW-4819 | પ્રામાણિક સમય પાલન: ૨૫ મિનિટ વહેલા ડિલિવરી કરેલ' : 'Tata Ace Gold GJ-03-BW-4819 | Delivered 25 mins ahead of time'}
                </p>
              </div>
            </div>

            <div className="kb-drh-stats">
              <div>{isGu ? 'કુલ ટ્રીપ:' : 'Total Trips:'} <strong>૬૮૦+</strong></div>
              <div>{isGu ? 'રેટિંગ:' : 'Rating:'} <strong className="text-amber-600">૪.૯ ★</strong></div>
            </div>
          </div>

          <div className="kb-dr-sub-header">
            <div>
              <h4 className="kb-dr-title">{isGu ? 'ડિલિવરી સેવા રેટિંગ (Delivery Service Experience)' : 'Delivery Service Rating'}</h4>
              <p className="kb-dr-desc">{isGu ? 'સમયસર પહોંચાડવું, ભારે બોરીનું સુરક્ષિત મૂકવું અને નમ્ર વ્યવહાર માટે રેટ કરો' : 'Rate on-time arrival, careful bag unloading, and driver courtesy'}</p>
            </div>
            <span className="kb-dr-pill">{formatNumber(driverStars, isGu)} {isGu ? 'માંથી ૫ સ્ટાર' : 'of 5 Stars'}</span>
          </div>

          <div className="kb-stars-picker driver">
            {[1, 2, 3, 4, 5].map((star) => (
              <button 
                key={star}
                type="button" 
                className={`kb-star-btn ${star <= driverStars ? 'filled' : ''}`}
                onClick={() => setDriverStars(star)}
              >
                ★
              </button>
            ))}
          </div>

          <div className="kb-tags-list driver">
            <button 
              type="button" 
              className={`kb-tag-chip ${driverTags.includes('on_time') ? 'active' : ''}`}
              onClick={() => toggleDriverTag('on_time')}
            >
              {driverTags.includes('on_time') ? '✓ ' : '+ '}
              {isGu ? 'સમયસર પહોંચાડ્યું (On-time Delivery)' : 'On-time Delivery'}
            </button>

            <button 
              type="button" 
              className={`kb-tag-chip ${driverTags.includes('safe_unloading') ? 'active' : ''}`}
              onClick={() => toggleDriverTag('safe_unloading')}
            >
              {driverTags.includes('safe_unloading') ? '✓ ' : '+ '}
              {isGu ? 'સુરક્ષિત હેન્ડલિંગ (Safe Unloading)' : 'Safe Unloading'}
            </button>

            <button 
              type="button" 
              className={`kb-tag-chip ${driverTags.includes('polite') ? 'active' : ''}`}
              onClick={() => toggleDriverTag('polite')}
            >
              {driverTags.includes('polite') ? '✓ ' : '+ '}
              {isGu ? 'સજ્જન વર્તણૂક અને નમ્ર સ્વભાવ' : 'Polite & Courteous'}
            </button>

            <button 
              type="button" 
              className={`kb-tag-chip ${driverTags.includes('verified') ? 'active' : ''}`}
              onClick={() => toggleDriverTag('verified')}
            >
              {driverTags.includes('verified') ? '✓ ' : '+ '}
              {isGu ? 'ઓર્ડર વેરિફિકેશન યોગ્ય રીતે કર્યું' : 'Order Verification Done Properly'}
            </button>
          </div>
        </div>

        {/* SECTION 5: NPS & Referral Card Grid */}
        <div className="kb-fb-bottom-grid">
          
          {/* NPS Scale */}
          <div className="kb-nps-card">
            <div className="kb-nps-savings-pill">
              🎉 {isGu ? 'વચેટિયા વગર ડાયરેક્ટ ખેડૂત બચત: કિસાન બજારથી તમને આ ઓર્ડરમાં ₹૨૩૦ ની સીધી બચત થઈ!' : 'Direct Farm Savings: You saved ₹230 on this order!'}
            </div>

            <h4 className="kb-nps-question">
              {isGu ? 'શું તમે તમારા મિત્રો કે સગાંવહાલાંને કિસાન બજારની ભલામણ કરશો?' : 'Would you recommend KisanBazaar to friends and relatives?'}
            </h4>
            <p className="kb-nps-sub">
              {isGu ? '૧ (ક્યારેય નહીં) થી ૧૦ (ચોક્કસ ભલામણ કરીશ) સુધી રેટિંગ પસંદ કરો (Net Promoter Score)' : 'Select from 1 (Never) to 10 (Definitely)'}
            </p>

            <div className="kb-nps-scale">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
                <button 
                  key={score}
                  type="button" 
                  className={`kb-nps-btn ${npsScore === score ? 'active' : ''}`}
                  onClick={() => setNpsScore(score)}
                >
                  {formatNumber(score, isGu)}
                </button>
              ))}
            </div>

            <div className="kb-nps-labels">
              <span>{isGu ? '૧ = અસંભવિત' : '1 = Unlikely'}</span>
              <span>{isGu ? '૧૦ = ચોક્કસ, ૧૦૦% ભલામણ કરીશ' : '10 = 100% Highly Recommend'}</span>
            </div>

            <div className="kb-nps-trust-footer">
              🛡️ {isGu ? 'સરકારી પોર્ટલ પ્રમાણિત રેટિંગ બુકમાર્ક #KB-Consumer Trust v2.4' : 'Certified Consumer Rating #KB-Consumer Trust v2.4'}
            </div>
          </div>

          {/* Referral Bonus Card */}
          <div className="kb-referral-card">
            <div className="kb-ref-badge">
              🎁 {isGu ? 'કિસાન બોનસ પ્રોગ્રામ' : 'Kisan Bonus Program'}
            </div>
            <h3 className="kb-ref-title">
              {isGu ? 'મિત્રને રેફર કરો અને બંને મેળવો ₹૫૦ આજની ખરીદી પર' : 'Refer a friend and both get ₹50 off today'}
            </h3>
            <p className="kb-ref-desc">
              {isGu 
                ? 'તમારા સોસાયટી કે પરિવાર ગ્રુપમાં સીધા ખેડૂતો પાસેથી અનાજ મંગાવવાની લિંક શેર કરો. તમારા મિત્રને પ્રથમ ઓર્ડર પર ₹૫૦ છૂટ મળશે અને તમને તે જ ઓર્ડર પર ₹૫૦ જમા થશે.'
                : 'Share direct farm grains with your family and society groups. Friend gets ₹50 off first order, you get ₹50 credited.'}
            </p>

            <div className="kb-ref-code-box">
              <span className="kb-ref-code">PRITI-DESI50</span>
              <button type="button" className="kb-btn-copy-code" onClick={handleCopyCode}>
                📋 {isGu ? 'કોપી કરો' : 'Copy'}
              </button>
            </div>

            <button type="button" className="kb-btn-share-whatsapp" onClick={handleShareWhatsapp}>
              💬 {isGu ? 'WhatsApp પર પરિવાર અને ગ્રુપમાં શેર કરો' : 'Share on WhatsApp'}
            </button>
          </div>

        </div>

        {/* Bottom Submission Action Bar */}
        <div className="kb-fb-submit-bar">
          <div className="kb-fb-privacy-note">
            🛡️ {isGu 
              ? 'આ રિવ્યૂ પરિવારના હિતાર્થે બનશે. તમારો ફોન નંબર કે સરનામું ગોપનીય રહેશે (Privacy Protected)' 
              : 'Your review helps fellow families. Your mobile and address remain confidential.'}
          </div>

          <div className="kb-fb-actions">
            <button 
              type="button" 
              className="kb-btn-skip"
              onClick={() => navigate('/public-buyer/orders')}
            >
              {isGu ? 'પછીથી આપો (Skip for Later)' : 'Skip for Later'}
            </button>
            <button 
              type="button" 
              className="kb-btn-submit-review"
              onClick={handleSubmitReview}
            >
              ✅ {isGu ? 'પ્રતિસાદ સબમિટ કરો (Submit Verified Review)' : 'Submit Verified Review'}
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};

export default PublicBuyerFeedbackPage;
