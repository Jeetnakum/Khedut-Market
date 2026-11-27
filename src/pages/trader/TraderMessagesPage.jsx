import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { traderService } from '../../services/traderService';
import { formatNumber, formatPrice, formatDigits } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import './TraderMessagesPage.css';

export default function TraderMessagesPage() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const isGu = lang === 'gu';

  const [deals, setDeals] = useState([]);
  const [selectedDealId, setSelectedDealId] = useState('APMC-AGR-8812');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // all, counter, accepted, completed
  const [chatMessages, setChatMessages] = useState([]);
  const [inputText, setInputText] = useState('');

  // Modals
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [showRtgsModal, setShowRtgsModal] = useState(false);
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [showFarmerProfileModal, setShowFarmerProfileModal] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    loadDeals();
  }, [lang]);

  useEffect(() => {
    if (selectedDealId) {
      loadMessages(selectedDealId);
    }
  }, [selectedDealId, lang]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const loadDeals = () => {
    const d = traderService.getDeals();
    setDeals(d);
    if (d.length > 0 && !selectedDealId) {
      setSelectedDealId(d[0].id);
    }
  };

  const loadMessages = (dealId) => {
    const msgs = traderService.getChatMessages(dealId);
    setChatMessages(msgs);
  };

  const activeDeal =
    deals.find((d) => d.id === selectedDealId) ||
    deals[0] || {
      id: 'APMC-AGR-8812',
      cropGu: 'સૌરાષ્ટ્ર શંકર-૬ કપાસ',
      cropEn: 'Saurashtra Shankar-6 Cotton',
      grade: 'Grade A (ઉત્તમ)',
      volumeQtl: 350,
      volumeMan: 1750,
      agreedPriceMan: 1720,
      marketRateMan: 1680,
      totalDealValue: 3010000,
      farmer: {
        name: 'રમેશભાઈ કાનજીભાઈ પટેલ',
        nameEn: 'Rameshbhai Kanjibhai Patel',
        rating: '★ ૪.૯ (૪૮ સોદા સફળ)',
        village: 'જેતપુર, જિ. રાજકોટ',
        phone: '+91 98254 78210',
        landVerified: '૭/૧૨ & ૮-અ વેરિફાઇડ ખેડૂત',
        avatar: 'ર',
      },
      deliveryTermsGu:
        'ખેડૂતના ગોડાઉનથી સીધો ઉપાડ (જેતપુર-ધોરાજી હાઇવે, રાજકોટ). વાહન ભાડું: વેપારી પક્ષે.',
      milestones: [
        { step: 1, label: 'ભાવ સંમતિ ૧૦:૩૦ AM', done: true },
        { step: 2, label: 'ડીલ કન્ફર્મ ઇ-સહી થયેલ', done: true },
        { step: 3, label: 'વાહન રવાના & તોલમાપ વેઇટ સ્લિપ બાકી', active: true },
        { step: 4, label: 'RTGS ચૂકવણી તોલ બાદ ત્વરિત', done: false },
      ],
      locked: true,
      status: 'accepted',
    };

  const handleSendMessage = (textToSend) => {
    const text = textToSend || inputText;
    if (!text || !text.trim()) return;

    const trimmed = text.trim();
    const newMsg = traderService.sendChatMessage(selectedDealId, trimmed, {
      sender: 'trader',
      senderName: isGu ? 'ગણેશ ટ્રેડિંગ (તમે)' : 'Ganesh Trading (You)',
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    });

    setChatMessages((prev) => [...prev, newMsg]);
    setInputText('');

    // Simulate farmer reply
    setTimeout(() => {
      const farmerRepliesGu = [
        'હા શેઠ, ડ્રાઇવરનો નંબર અને ગાડીનો નંબર નોંધી લીધો છે. માલ લોડિંગ માટે મજૂરો હાજર છે.',
        'બરાબર છે શેઠ, તોલમાપ શ્રી ખોડિયાર ધર્મકાંટા પર જ કરાવીશું.',
        'કાંટાની ડિજિટલ સ્લિપ WhatsApp અને અહીં પોર્ટલ બંને પર મોકલી આપીશ.',
      ];
      const farmerRepliesEn = [
        'Yes sir, noted the driver and truck registration number. Labor is ready for loading.',
        'Acknowledged, we will conduct weighment at Shree Khodiyar digital weighbridge.',
        'I will upload the digital weighbridge slip here and send via WhatsApp.',
      ];
      const list = isGu ? farmerRepliesGu : farmerRepliesEn;
      const randomReply = list[Math.floor(Math.random() * list.length)];
      const fMsg = traderService.sendChatMessage(selectedDealId, randomReply, {
        sender: 'farmer',
        senderName: isGu ? (activeDeal.farmer?.name || 'ખેડૂત') : (activeDeal.farmer?.nameEn || activeDeal.farmer?.name || 'Farmer'),
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      });
      setChatMessages((prev) => [...prev, fMsg]);
      toast.success(isGu ? 'ખેડૂત તરફથી નવો સંદેશ આવ્યો!' : 'New message from farmer!', { icon: '💬' });
    }, 1500);
  };

  const handleDownloadContract = () => {
    const cropTitle = isGu ? activeDeal.cropGu : (activeDeal.cropEn || activeDeal.cropGu);
    const farmerTitle = isGu ? activeDeal.farmer?.name : (activeDeal.farmer?.nameEn || activeDeal.farmer?.name);
    const contractText = `=====================================================
${isGu ? 'ગુજરાત રાજ્ય કૃષિ માર્કેટિંગ બોર્ડ (APMC)' : 'Gujarat State Agricultural Marketing Board (APMC)'}
${isGu ? 'સત્તાવાર ડિજિટલ ખરીદ કરાર' : 'OFFICIAL DIGITAL PURCHASE AGREEMENT'}
${isGu ? 'કરાર ક્રમાંક:' : 'Agreement ID:'} ${activeDeal.id}
${isGu ? 'તારીખ:' : 'Date:'} ${new Date().toLocaleDateString(isGu ? 'gu-IN' : 'en-IN')}
=====================================================

${isGu ? '૧. ખરીદનાર (વેપારી પેઢી):' : '1. Buyer (Procuring Firm):'}
Shree Ginning & Processing Industries / Ganesh Trading Co.
APMC License: #RJT-421
GSTIN: 24AAACS1234F1Z8

${isGu ? '૨. વેચનાર (ખેડૂત):' : '2. Seller (Farmer):'}
Name: ${farmerTitle}
Address: ${activeDeal.farmer?.village}
Verification: 7/12 & 8-A e-Dhara Verified

${isGu ? '૩. સોદાની વિગત:' : '3. Lot & Pricing Details:'}
- Crop: ${cropTitle} (${activeDeal.grade})
- Volume: ${activeDeal.volumeQtl} Quintals (${activeDeal.volumeMan || activeDeal.volumeQtl * 5} Man)
- Agreed Rate: ₹${activeDeal.agreedPriceMan} / 20 kg
- Total Deal Value: ₹${activeDeal.totalDealValue?.toLocaleString('en-IN')}

${isGu ? '૪. ડિલિવરી અને તોલમાપ શરતો:' : '4. Delivery & Logistics Terms:'}
${activeDeal.deliveryTermsGu}
Weighment Center: Shree Khodiyar Weighbridge, Jetpur Bypass.

${isGu ? '૫. ચૂકવણી ગેરંટી:' : '5. Payment Guarantee:'}
Direct RTGS settlement within 24 hours of weighbridge receipt under APMC Escrow Protection.

Digital Seal: Sealed by APMC Digital System.
=====================================================`;

    const blob = new Blob([contractText], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Contract_${activeDeal.id}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(isGu ? 'ડિજિટલ ખરીદ કરાર ડાઉનલોડ થઈ ગયો છે!' : 'Digital purchase contract downloaded!', { icon: '📄' });
  };

  const handleUploadSlip = () => {
    traderService.updateDealStatus(selectedDealId, { weighSlipUploaded: true });
    setShowSlipModal(false);
    loadDeals();
    toast.success(
      isGu
        ? '૫૦ ટન કમ્પ્યુટરાઇઝ્ડ કાંટાની વેઇટ સ્લિપ સફળતાપૂર્વક અપલોડ થઈ!'
        : '50-Ton weighbridge slip uploaded successfully!',
      { icon: '⚖️' }
    );
  };

  const handleProcessRtgs = () => {
    traderService.updateDealStatus(selectedDealId, { rtgsProcessed: true, status: 'completed' });
    setShowRtgsModal(false);
    loadDeals();
    toast.success(
      isGu
        ? 'RTGS ચૂકવણી ₹૩૦,૧૦,૦૦૦ સફળતાપૂર્વક પ્રોસેસ થઈ ગઈ!'
        : 'RTGS payment of ₹30,10,000 processed successfully!',
      { icon: '🏛️' }
    );
  };

  // Filter threads
  const filteredDeals = deals.filter((d) => {
    if (filterTab === 'counter' && d.status !== 'counter') return false;
    if (filterTab === 'accepted' && d.status !== 'accepted') return false;
    if (filterTab === 'completed' && d.status !== 'completed') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchFarmer = (d.farmer?.name || '').toLowerCase().includes(q) || (d.farmer?.nameEn || '').toLowerCase().includes(q);
      const matchCrop = (d.cropGu || '').toLowerCase().includes(q) || (d.cropEn || '').toLowerCase().includes(q);
      if (!matchFarmer && !matchCrop) return false;
    }
    return true;
  });

  const activeCropTitle = isGu ? activeDeal.cropGu : (activeDeal.cropEn || activeDeal.cropGu);
  const activeFarmerTitle = isGu ? (activeDeal.farmer?.name || 'રમેશભાઈ કાનજીભાઈ પટેલ') : (activeDeal.farmer?.nameEn || activeDeal.farmer?.name || 'Rameshbhai K. Patel');

  return (
    <div className="trader-messages-page">
      {/* Top Breadcrumb Strip */}
      <div className="deal-breadcrumb-strip">
        <div className="deal-breadcrumb-container">
          <span className="deal-breadcrumb-text">
            {isGu
              ? `વેપારી ડેસ્કબોર્ડ > સક્રિય સોદા વાટાઘાટ > સોદો #${activeDeal.id}`
              : `Trader Desk > Active Negotiations > Deal #${activeDeal.id}`}
          </span>
          <span className="deal-verified-firm-badge">
            {isGu
              ? '🛡️ સત્તાવાર વેપારી મંડી ખાતું: ગણેશ ટ્રેડિંગ કું. (શ્રી જીનિંગ)'
              : '🛡️ Official Trader Account: Ganesh Trading Co. (Shree Ginning)'}
          </span>
        </div>
      </div>

      {/* Main Two-Panel Layout */}
      <div className="deal-room-container">
        {/* Left Sidebar: Conversations / Deals List */}
        <div className="deal-sidebar-panel">
          <div className="sidebar-search-bar">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder={isGu ? 'ખેડૂત અથવા પાક શોધો...' : 'Search farmer or crop...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <span className="mic-icon">🎙️</span>
          </div>

          {/* Filter Tabs */}
          <div className="deal-filter-tabs">
            <button
              className={`deal-tab-btn ${filterTab === 'all' ? 'active' : ''}`}
              onClick={() => setFilterTab('all')}
            >
              {isGu ? `બધા (${deals.length})` : `All (${deals.length})`}
            </button>
            <button
              className={`deal-tab-btn ${filterTab === 'counter' ? 'active' : ''}`}
              onClick={() => setFilterTab('counter')}
            >
              {isGu ? 'કાઉન્ટર ઓફર (૧)' : 'Counter Offers (1)'}
            </button>
            <button
              className={`deal-tab-btn ${filterTab === 'accepted' ? 'active' : ''}`}
              onClick={() => setFilterTab('accepted')}
            >
              {isGu ? 'સ્વીકારેલ ડીલ (૨)' : 'Accepted Deals (2)'}
            </button>
            <button
              className={`deal-tab-btn ${filterTab === 'completed' ? 'active' : ''}`}
              onClick={() => setFilterTab('completed')}
            >
              {isGu ? 'પૂર્ણ થયેલ' : 'Completed'}
            </button>
          </div>

          {/* Thread Cards List */}
          <div className="deal-threads-scroll">
            {filteredDeals.map((deal) => {
              const isSelected = deal.id === selectedDealId;
              const isAccepted = deal.status === 'accepted';
              const isCounter = deal.status === 'counter';
              const dCrop = isGu ? deal.cropGu : (deal.cropEn || deal.cropGu);
              const dFarmer = isGu ? deal.farmer?.name : (deal.farmer?.nameEn || deal.farmer?.name);

              return (
                <div
                  key={deal.id}
                  className={`deal-thread-item ${isSelected ? 'selected-thread' : ''}`}
                  onClick={() => setSelectedDealId(deal.id)}
                >
                  <div className="thread-avatar-col">
                    <div
                      className={`thread-avatar ${
                        isAccepted ? 'avatar-green' : isCounter ? 'avatar-orange' : 'avatar-blue'
                      }`}
                    >
                      {isGu ? (deal.farmer?.avatar || 'ખે') : (deal.farmer?.avatarEn || deal.farmer?.nameEn?.[0] || 'F')}
                    </div>
                  </div>

                  <div className="thread-content-col">
                    <div className="thread-top-line">
                      <span className="thread-farmer-name">
                        {dFarmer} ✓
                      </span>
                      <span className="thread-time">{isGu ? deal.lastUpdate : (deal.lastUpdateEn || deal.lastUpdate || '11:45 AM')}</span>
                    </div>

                    <div className="thread-sub-location">
                      {isGu ? (deal.farmer?.villageGu?.split('(')[0] || deal.farmer?.village?.split('(')[0] || 'જેતપુર, રાજકોટ') : (deal.farmer?.villageEn?.split('(')[0] || 'Jetpur, Rajkot')}
                    </div>

                    <div className="thread-crop-line">
                      <span className="crop-title">{dCrop?.split('(')[0]}</span>
                      <span className="crop-vol">{formatNumber(deal.volumeQtl, isGu)} {isGu ? 'ક્વિન્ટલ' : 'Qtl'}</span>
                    </div>

                    <div className="thread-badge-line">
                      {isAccepted && (
                        <span className="thread-status-badge badge-accepted">
                          {isGu
                            ? `✓ ડીલ સ્વીકારેલ: ${formatPrice(deal.agreedPriceMan, isGu)}/મણ`
                            : `✓ Deal Accepted: ${formatPrice(deal.agreedPriceMan, isGu)}/20kg`}
                        </span>
                      )}
                      {isCounter && (
                        <span className="thread-status-badge badge-counter">
                          {isGu
                            ? `💬 ખેડૂતનો પ્રત્યુત્તર: ${formatPrice(deal.farmerCounterMan || 5420, isGu)}`
                            : `💬 Farmer Counter: ${formatPrice(deal.farmerCounterMan || 5420, isGu)}`}
                        </span>
                      )}
                      {deal.status === 'pending' && (
                        <span className="thread-status-badge badge-sample">
                          {isGu ? '🧪 નમૂનો જોઈ લીધો છે' : '🧪 Sample Verified'}
                        </span>
                      )}
                      {deal.status === 'completed' && (
                        <span className="thread-status-badge badge-completed">
                          {isGu ? 'સોદો સંપન્ન ✓' : 'Deal Completed ✓'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Main Deal Room & Chat Panel */}
        <div className="deal-main-panel">
          {/* 1. Farmer Header Bar */}
          <div className="deal-farmer-header">
            <div className="farmer-header-info">
              <div className="farmer-big-avatar">
                {isGu ? (activeDeal.farmer?.avatar || 'ર') : (activeDeal.farmer?.avatarEn || activeDeal.farmer?.nameEn?.[0] || 'R')}
              </div>
              <div className="farmer-header-details">
                <div className="farmer-title-row">
                  <h2 className="farmer-main-name">
                    {activeFarmerTitle}
                  </h2>
                  <span className="farmer-land-verified-tag">
                    {isGu ? '🛡️ ૭/૧૨ & ૮-અ વેરિફાઇડ ખેડૂત' : '🛡️ 7/12 & 8-A Verified Farmer'}
                  </span>
                </div>
                <div className="farmer-meta-row">
                  <span className="farmer-rating">
                    {isGu ? '★ ૪.૯ (૪૮ સોદા સફળ)' : '★ 4.9 (48 completed deals)'}
                  </span>
                  <span className="meta-sep">•</span>
                  <span className="farmer-address">
                    {isGu ? (activeDeal.farmer?.villageGu || activeDeal.farmer?.village || 'જેતપુર, જિ. રાજકોટ') : (activeDeal.farmer?.villageEn || 'Navagadh (Jetpur-Dhoraji Highway, Rajkot)')}
                  </span>
                  <span className="meta-sep">•</span>
                  <span className="farmer-phone-masked">
                    {activeDeal.farmer?.phone || '+91 98254 XXXXX'}
                  </span>
                </div>
              </div>
            </div>

            <div className="farmer-header-actions">
              <a
                href={`tel:${activeDeal.farmer?.phone || '+919825478210'}`}
                className="header-action-btn call-btn"
              >
                📞 {isGu ? 'કોલ કરો' : 'Call'}
              </a>
              <button
                className="header-action-btn profile-btn"
                onClick={() => setShowFarmerProfileModal(true)}
              >
                👤 {isGu ? 'ખેડૂત પ્રોફાઇલ જુઓ' : 'Farmer Profile'}
              </button>
            </div>
          </div>

          {/* 2. Confirmed Digital Deal Agreement Card */}
          <div className="deal-agreement-card">
            <div className="agreement-top-row">
              <div className="agreement-title-group">
                <span className="agreement-icon">📋</span>
                <div>
                  <h3 className="agreement-title">
                    {isGu ? 'સત્તાવાર ડિજિટલ ખરીદ કરાર' : 'Official Digital Purchase Agreement'}
                  </h3>
                  <span className="agreement-sub">
                    Confirmed Digital Deal Agreement #{activeDeal.id}
                  </span>
                </div>
              </div>
              <div className="agreement-locked-badge">
                <span>{isGu ? '🛡️ સ્વીકારેલ ડીલ (DEAL LOCKED)' : '🛡️ Confirmed Deal (DEAL LOCKED)'}</span>
              </div>
            </div>

            {/* 4 Columns Stats Grid */}
            <div className="agreement-grid-4cols">
              <div className="agreement-col">
                <span className="col-label">{isGu ? 'પાક વિગત' : 'Crop Details'}</span>
                <span className="col-main-val">{activeCropTitle}</span>
                <span className="col-sub-pill">{isGu ? activeDeal.grade : (activeDeal.gradeEn || (activeDeal.grade || 'Grade A').replace('(ઉત્તમ)', '(Premium)'))}</span>
              </div>

              <div className="agreement-col">
                <span className="col-label">{isGu ? 'કુલ જથ્થો' : 'Total Quantity'}</span>
                <span className="col-main-val">{formatNumber(activeDeal.volumeQtl, isGu)} {isGu ? 'ક્વિન્ટલ' : 'Qtl'}</span>
                <span className="col-sub-text">({formatNumber(activeDeal.volumeMan || activeDeal.volumeQtl * 5, isGu)} {isGu ? 'મણ' : 'Man'})</span>
              </div>

              <div className="agreement-col">
                <span className="col-label">{isGu ? 'સંમત ભાવ' : 'Agreed Rate'}</span>
                <span className="col-main-val price-gold">
                  {formatPrice(activeDeal.agreedPriceMan, isGu)}{' '}
                  <span className="rate-unit">{isGu ? '/ ૨૦ કિગ્રા' : '/ 20 kg'}</span>
                </span>
                <span className="col-sub-text">
                  {isGu ? 'બજાર દર:' : 'Market Rate:'} {formatPrice(activeDeal.marketRateMan || 1680, isGu)}
                </span>
              </div>

              <div className="agreement-col">
                <span className="col-label">{isGu ? 'કુલ સોદા મૂલ્ય' : 'Total Deal Value'}</span>
                <span className="col-main-val total-green">
                  {formatPrice(activeDeal.totalDealValue, isGu)}
                </span>
                <span className="col-sub-pill escrow-pill">
                  {isGu ? 'એસ્કો ગેરંટી ઉપલબ્ધ' : 'Escrow Protected'}
                </span>
              </div>
            </div>

            {/* Delivery Route Info */}
            <div className="agreement-delivery-row">
              <span className="truck-icon">🚛</span>
              <span className="delivery-text">
                {isGu
                  ? (activeDeal.deliveryTermsGu || 'ખેડૂતના ગોડાઉનથી સીધો ઉપાડ (જેતપુર-ધોરાજી હાઇવે, રાજકોટ). વાહન ભાડું: વેપારી પક્ષે.')
                  : 'Direct farm-gate pickup from warehouse (Jetpur-Dhoraji Highway, Rajkot). Freight handled by buyer.'}
              </span>
            </div>

            {/* Execution Milestones */}
            <div className="agreement-milestones-row">
              <span className="milestone-title">
                {isGu ? 'સોદા પ્રક્રિયા સ્થિતિ:' : 'EXECUTION MILESTONES:'}
              </span>
              <div className="milestones-steps-bar">
                <div className="milestone-step done">
                  <div className="step-circle">✓</div>
                  <div className="step-text">
                    <strong>{isGu ? 'ભાવ સંમતિ' : 'Price Agreed'}</strong>
                    <span>{isGu ? '૧૦:૩૦ AM' : '10:30 AM'}</span>
                  </div>
                </div>
                <div className="step-connector done"></div>

                <div className="milestone-step done">
                  <div className="step-circle">✓</div>
                  <div className="step-text">
                    <strong>{isGu ? 'ડીલ કન્ફર્મ' : 'Deal Confirmed'}</strong>
                    <span>{isGu ? 'ઇ-સહી થયેલ' : 'E-Signed'}</span>
                  </div>
                </div>
                <div className="step-connector active"></div>

                <div className="milestone-step active">
                  <div className="step-circle">{isGu ? '૩' : '3'}</div>
                  <div className="step-text">
                    <strong>{isGu ? 'વાહન રવાના & તોલમાપ' : 'Dispatch & Weighing'}</strong>
                    <span>{isGu ? 'વેઇટ સ્લિપ બાકી' : 'Slip Pending'}</span>
                  </div>
                </div>
                <div className="step-connector"></div>

                <div className="milestone-step pending">
                  <div className="step-circle">{isGu ? '૪' : '4'}</div>
                  <div className="step-text">
                    <strong>{isGu ? 'RTGS ચૂકવણી' : 'RTGS Settlement'}</strong>
                    <span>{isGu ? 'તોલ બાદ ત્વરિત' : 'Instant upon Slip'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Agreement Actions Bar */}
            <div className="agreement-actions-bar">
              <button
                className="agreement-btn download-contract-btn"
                onClick={handleDownloadContract}
              >
                📥 {isGu ? 'ડિજિટલ કરાર ડાઉનલોડ' : 'Download Agreement PDF'}
              </button>
              <button
                className="agreement-btn upload-slip-btn"
                onClick={() => setShowSlipModal(true)}
              >
                📄 {isGu ? 'વેઇટ સ્લિપ અપલોડ કરો' : 'Upload Weighbridge Slip'}
              </button>
              <button
                className="agreement-btn process-rtgs-btn"
                onClick={() => setShowRtgsModal(true)}
              >
                🏛️ {isGu ? 'ચૂકવણી પ્રોસેસ કરો' : 'Process RTGS Payment'}
              </button>
            </div>
          </div>

          {/* 3. Live Chat Messages Area */}
          <div className="deal-chat-feed">
            <div className="chat-date-separator">
              <span>{isGu ? 'આજે, ૧૨ ઓગસ્ટ ૨૦૨૫' : 'Today, 12 August 2025'}</span>
            </div>

            {chatMessages.length === 0 ? (
              <div className="chat-welcome-notice">
                <span>💬 {isGu ? 'ખેડૂત સાથે સીધી વાતચીત શરૂ કરો...' : 'Start direct conversation with farmer...'}</span>
              </div>
            ) : (
              chatMessages.map((msg, index) => {
                const isTrader = msg.sender === 'trader';
                return (
                  <div
                    key={msg.id || index}
                    className={`chat-bubble-row ${isTrader ? 'bubble-trader-row' : 'bubble-farmer-row'}`}
                  >
                    {!isTrader && (
                      <div className="chat-avatar-mini">
                        {isGu ? (activeDeal.farmer?.avatar || 'ર') : (activeDeal.farmer?.avatarEn || activeDeal.farmer?.nameEn?.[0] || 'R')}
                      </div>
                    )}

                    <div className={`chat-bubble ${isTrader ? 'trader-bubble' : 'farmer-bubble'}`}>
                      <div className="bubble-header-row">
                        <span className="bubble-sender-name">
                          {isTrader ? (isGu ? 'ગણેશ ટ્રેડિંગ (તમે)' : 'Ganesh Trading (You)') : activeFarmerTitle}
                        </span>
                        <span className="bubble-timestamp">{msg.time || '10:12 AM'}</span>
                      </div>

                      <p className="bubble-message-text">
                        {(() => {
                          const raw = isGu ? (msg.textGu || msg.text) : (msg.textEn || msg.text);
                          if (typeof raw === 'string') return raw;
                          if (typeof raw === 'object' && raw !== null) {
                            return raw.text || raw.textGu || raw.textEn || '';
                          }
                          return String(raw || '');
                        })()}
                      </p>

                      {/* Sub-badge if present */}
                      {(msg.badge || msg.offerBadge || msg.digitalSign) && (() => {
                        const badgeVal = isGu
                          ? (msg.badgeGu || msg.badge || msg.offerBadgeGu || msg.offerBadge || msg.digitalSignGu || msg.digitalSign)
                          : (msg.badgeEn || msg.offerBadgeEn || msg.digitalSignEn || msg.badge || msg.offerBadge || msg.digitalSign);
                        const badgeStr = typeof badgeVal === 'string' ? badgeVal : (badgeVal ? String(badgeVal) : '');
                        if (!badgeStr) return null;
                        return (
                          <div className="bubble-status-tag">
                            <span>{badgeStr}</span>
                          </div>
                        );
                      })()}

                      {/* Attachments preview */}
                      {msg.attachment && (
                        <div className="chat-attachment-card">
                          <div
                            className="attachment-preview-box"
                            onClick={() => setShowImagePreview(true)}
                          >
                            <img
                              src="/crops/cotton.jpg"
                              alt="Cotton Quality Test"
                              onError={(e) => {
                                e.target.src =
                                  'https://images.unsplash.com/photo-1595855759920-86582396756a?w=400&auto=format&fit=crop&q=80';
                              }}
                            />
                            <span className="attachment-reading-pill">
                              🧪 {isGu ? 'મોઇશ્ચર રીડિંગ: ૭.૮% (ઉત્તમ ગ્રેડ)' : 'Moisture Reading: 7.8% (Grade A)'}
                            </span>
                          </div>
                          <div className="attachment-meta-line">
                            <span className="file-name">cotton_quality_test_12aug.jpg</span>
                            <button
                              className="view-large-btn"
                              onClick={() => setShowImagePreview(true)}
                            >
                              {isGu ? 'મોટું જુઓ 🔍' : 'View Full 🔍'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Weighbridge location pin */}
                      {msg.locationPin && (
                        <div className="chat-weighbridge-pin">
                          <div className="pin-text">
                            <span className="pin-icon">📍</span>
                            <strong>{isGu ? 'શ્રી ખોડિયાર ધર્મકાંટો (તોલમાપ કેન્દ્ર)' : 'Shree Khodiyar Weighbridge'}</strong>
                            <p>{isGu ? 'જેતપુર બાયપાસ, સર્વે નં. ૪૪' : 'Jetpur Bypass, Survey No. 44'}</p>
                          </div>
                          <a
                            href="https://maps.google.com/?q=Jetpur,Gujarat"
                            target="_blank"
                            rel="noreferrer"
                            className="pin-map-btn"
                          >
                            🗺️ {isGu ? 'નકશો' : 'Map'}
                          </a>
                        </div>
                      )}
                    </div>

                    {isTrader && (
                      <div className="chat-avatar-mini trader-avatar-mini">
                        {isGu ? 'ગ' : 'G'}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* 4. Quick Suggestion Chips */}
          <div className="deal-quick-replies-bar">
            <span className="quick-label">{isGu ? 'ત્વરિત સંદેશા:' : 'Quick Replies:'}</span>
            <div className="quick-chips-scroll">
              <button
                className="quick-chip"
                onClick={() => handleSendMessage(isGu ? 'કાલે સવારે ગાડી મોકલીએ છીએ' : 'Sending truck tomorrow morning')}
              >
                {isGu ? 'કાલે સવારે ગાડી મોકલીએ છીએ' : 'Sending truck tomorrow morning'}
              </button>
              <button
                className="quick-chip"
                onClick={() => handleSendMessage(isGu ? 'લેબ રિપોર્ટ મંજૂર છે' : 'Lab report is approved')}
              >
                {isGu ? 'લેબ રિપોર્ટ મંજૂર છે' : 'Lab report is approved'}
              </button>
              <button
                className="quick-chip"
                onClick={() => handleSendMessage(isGu ? 'રૂબરૂ તોલમાપ કરાવીશું' : 'Will conduct joint weighment')}
              >
                {isGu ? 'રૂબરૂ તોલમાપ કરાવીશું' : 'Will conduct joint weighment'}
              </button>
              <button
                className="quick-chip"
                onClick={() => handleSendMessage(isGu ? 'ડ્રાઇવરનો મોબાઇલ નંબર મોકલો' : 'Please send driver mobile number')}
              >
                {isGu ? 'ડ્રાઇવરનો મોબાઇલ નંબર મોકલો' : 'Please send driver mobile number'}
              </button>
            </div>
          </div>

          {/* 5. Chat Input Bar */}
          <div className="deal-chat-input-bar">
            <button
              className="chat-attach-btn"
              title={isGu ? 'કાગળ અથવા ફોટો જોડો' : 'Attach document or photo'}
              onClick={() => {
                toast.info(isGu ? 'ફાઇલ એટેચમેન્ટ: લેબ રિપોર્ટ અથવા બિલ જોડો' : 'Attach Lab report or bill');
              }}
            >
              📎
            </button>
            <input
              type="text"
              placeholder={
                isGu
                  ? `ભાવ ઓફર લખો અથવા ${activeFarmerTitle}ને સંદેશો મોકલો...`
                  : `Type offer or send message to ${activeFarmerTitle}...`
              }
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendMessage();
              }}
            />
            <button
              className="chat-mic-btn"
              title={isGu ? 'વૉઇસ ટાઇપિંગ' : 'Voice Typing'}
              onClick={() => toast(isGu ? 'માઇક્રોફોન સક્રિય થયું' : 'Microphone activated', { icon: '🎙️' })}
            >
              🎙️
            </button>
            <button
              className="chat-send-btn"
              onClick={() => handleSendMessage()}
              disabled={!inputText.trim()}
            >
              {isGu ? 'મોકલો ▷' : 'Send ▷'}
            </button>
          </div>

          {/* Bottom Logistics Note */}
          <div className="deal-bottom-logistics-strip">
            <span className="truck-mini-icon">🚛</span>
            <span>{isGu ? 'APMC લોજિસ્ટિક્સ સહાય ઉપલબ્ધ -' : 'APMC Logistics Assistance Available -'}</span>
            <button
              className="logistics-details-link"
              onClick={() =>
                toast(isGu ? 'ગોંડલ-જેતપુર રૂટ પર 25T અને 50T ટ્રક ટ્રાન્સપોર્ટ સુવિધા ઉપલબ્ધ છે.' : '25T and 50T truck transport available on Gondal-Jetpur route.')
              }
            >
              {isGu ? 'વિગતો' : 'Details'}
            </button>
          </div>
        </div>
      </div>

      {/* --- MODAL 1: UPLOAD WEIGHBRIDGE SLIP --- */}
      {showSlipModal && (
        <div className="modal-backdrop" onClick={() => setShowSlipModal(false)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📄 {isGu ? '૫૦ ટન કમ્પ્યુટરાઇઝ્ડ વેઇટ સ્લિપ અપલોડ કરો' : 'Upload 50T Computerized Weighbridge Slip'}</h3>
              <button className="modal-close-btn" onClick={() => setShowSlipModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-form">
              <div className="weigh-center-preview">
                <p>
                  <strong>{isGu ? 'તોલમાપ કેન્દ્ર:' : 'Weighment Center:'}</strong>{' '}
                  {isGu ? 'શ્રી ખોડિયાર ધર્મકાંટો (જેતપુર બાયપાસ)' : 'Shree Khodiyar Weighbridge (Jetpur Bypass)'}
                </p>
                <p>
                  <strong>{isGu ? 'લૉટ / વાહન:' : 'Lot / Vehicle:'}</strong> GJ-03-BW-9942 &nbsp;|&nbsp;{' '}
                  <strong>{isGu ? 'અંદાજિત જથ્થો:' : 'Est. Volume:'}</strong> 350 {isGu ? 'ક્વિન્ટલ' : 'Qtl'}
                </p>
              </div>

              <div className="form-group">
                <label>{isGu ? 'નેટ વજન (ક્વિન્ટલમાં) *' : 'Net Weight in Quintals *'}</label>
                <input type="number" defaultValue="350.25" placeholder="e.g. 350.25" />
              </div>

              <div className="form-group">
                <label>{isGu ? 'ધર્મકાંટા સ્લિપ નંબર *' : 'Weighbridge Slip Serial *'}</label>
                <input type="text" defaultValue="WB-RJT-88421" placeholder="e.g. WB-12345" />
              </div>

              <div className="file-upload-dropzone">
                <span className="dropzone-icon">📤</span>
                <p>{isGu ? 'વેઇટ સ્લિપનો ફોટો અથવા સ્કેન PDF અહીં અપલોડ કરો' : 'Drag & drop weighbridge slip photo or PDF'}</p>
                <span className="dropzone-hint">{isGu ? 'JPG, PNG, PDF (મહત્તમ ૫ MB)' : 'JPG, PNG, PDF (Max 5 MB)'}</span>
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setShowSlipModal(false)}
                >
                  {isGu ? 'રદ કરો' : 'Cancel'}
                </button>
                <button
                  type="button"
                  className="modal-submit-btn"
                  onClick={handleUploadSlip}
                >
                  {isGu ? 'સ્લિપ કન્ફર્મ કરો ▷' : 'Confirm Slip ▷'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 2: PROCESS RTGS PAYMENT --- */}
      {showRtgsModal && (
        <div className="modal-backdrop" onClick={() => setShowRtgsModal(false)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🏛️ {isGu ? 'ખેડૂતના ખાતામાં RTGS ચૂકવણી પ્રોસેસ કરો' : 'Process RTGS Settlement to Farmer'}</h3>
              <button className="modal-close-btn" onClick={() => setShowRtgsModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-form">
              <div className="rtgs-account-box">
                <span className="rtgs-label">
                  {isGu ? 'ખેડૂત બેંક વિગત (ચકાસાયેલ APMC ખાતું):' : 'Farmer Bank Account (APMC Verified):'}
                </span>
                <h4>{activeFarmerTitle}</h4>
                <p>Bank of Baroda - Jetpur Branch</p>
                <p className="account-masked">A/C: •••••••••••4412 &nbsp;|&nbsp; IFSC: BARB0JETPUR</p>
              </div>

              <div className="rtgs-amount-box">
                <span>{isGu ? 'કુલ ચૂકવણી રકમ:' : 'Total Settlement Amount:'}</span>
                <strong className="rtgs-big-amount">
                  ₹{activeDeal.totalDealValue?.toLocaleString('en-IN')}
                </strong>
                <span className="rtgs-words">
                  {isGu ? 'ત્રીસ લાખ દસ હજાર રૂપિયા પૂરા' : 'Thirty Lakh Ten Thousand Rupees Only'}
                </span>
              </div>

              <div className="rtgs-escrow-note">
                <span className="shield-icon">🛡️</span>
                <p>
                  {isGu
                    ? 'તમારા એસ્કો ડિપોઝિટ ગેરંટી બેલેન્સમાંથી રકમ ખેડૂતના ખાતામાં તુરંત ક્રેડિટ થશે.'
                    : 'Amount will be instantly transferred to the farmer account from your verified Escrow balance.'}
                </p>
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setShowRtgsModal(false)}
                >
                  {isGu ? 'બંધ કરો' : 'Close'}
                </button>
                <button
                  type="button"
                  className="modal-submit-btn"
                  onClick={handleProcessRtgs}
                >
                  {isGu ? 'RTGS રવાના કરો ▷' : 'Execute RTGS ▷'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 3: IMAGE PREVIEW MODAL --- */}
      {showImagePreview && (
        <div className="modal-backdrop" onClick={() => setShowImagePreview(false)}>
          <div className="image-preview-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🔬 {isGu ? 'લેબ મોઇશ્ચર ટેસ્ટ & કપાસ ક્વોલિટી વિઝ્યુઅલ' : 'Lab Moisture Test & Quality Inspection'}</h3>
              <button className="modal-close-btn" onClick={() => setShowImagePreview(false)}>
                ✕
              </button>
            </div>
            <div className="modal-preview-body">
              <img src="/crops/cotton.jpg" alt="Cotton Inspection" />
              <div className="preview-caption">
                <strong>{isGu ? 'રિપોર્ટ સ્પેક્સ:' : 'Report Specs:'}</strong>{' '}
                {isGu
                  ? 'સ્ટેપલ ૨૯.૫ mm • મોઇશ્ચર ૭.૮% • માઇક્રોનેર ૪.૧ • કચરો ૧.૫% થી ઓછો.'
                  : 'Staple: 29.5 mm • Moisture: 7.8% • Micronaire: 4.1 • Trash: < 1.5%.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 4: FARMER PROFILE MODAL --- */}
      {showFarmerProfileModal && (
        <div className="modal-backdrop" onClick={() => setShowFarmerProfileModal(false)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>👤 {isGu ? 'ખેડૂત અધિકૃત પ્રોફાઇલ' : 'Verified Farmer Profile'}</h3>
              <button
                className="modal-close-btn"
                onClick={() => setShowFarmerProfileModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-call-body">
              <div className="farmer-badge-card">
                <div className="farmer-avatar-circle">
                  {activeDeal.farmer?.avatar || (isGu ? 'ર' : 'R')}
                </div>
                <div>
                  <h4>{activeFarmerTitle}</h4>
                  <p>{activeDeal.farmer?.village}</p>
                  <span className="verified-pill">
                    {isGu ? '🛡️ ૭/૧૨ & ૮-અ e-Dhara પ્રમાણિત' : '🛡️ 7/12 & 8-A e-Dhara Verified'}
                  </span>
                </div>
              </div>

              <div className="farmer-profile-stats">
                <div className="p-stat">
                  <span>{isGu ? 'કુલ સફળ સોદા:' : 'Successful Deals:'}</span>
                  <strong>{isGu ? '૪૮ સફળ સોદા' : '48 Deals'}</strong>
                </div>
                <div className="p-stat">
                  <span>{isGu ? 'વેપારી રેટિંગ:' : 'Buyer Rating:'}</span>
                  <strong className="green-txt">★ 4.9 / 5.0</strong>
                </div>
                <div className="p-stat">
                  <span>{isGu ? 'જમીન ધારણ:' : 'Land Holding:'}</span>
                  <strong>{isGu ? '૧૮ વીઘા' : '18 Vigha'}</strong>
                </div>
              </div>

              <div className="phone-display-box">
                <span className="phone-label">{isGu ? 'સંપર્ક નંબર:' : 'Contact Mobile:'}</span>
                <span className="phone-number">{activeDeal.farmer?.phone || '+91 98254 78210'}</span>
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="modal-submit-btn"
                  onClick={() => setShowFarmerProfileModal(false)}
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
