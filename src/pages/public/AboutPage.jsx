import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { getPublicPlatformStats } from '../../services/api';
import { formatNumber, formatPrice, formatDigits } from '../../utils/numberUtils';
import './AboutPage.css';

function formatTradeVolume(amountRs, isGu) {
  const num = Number(amountRs || 0);
  if (num >= 10000000) {
    const cr = (num / 10000000).toFixed(2).replace(/\.00$/, '');
    return isGu ? `₹${formatDigits(cr, true)} કરોડ` : `₹${cr} Cr`;
  }
  if (num >= 100000) {
    const lk = (num / 100000).toFixed(2).replace(/\.00$/, '');
    return isGu ? `₹${formatDigits(lk, true)} લાખ` : `₹${lk} Lakhs`;
  }
  return formatPrice(num, isGu);
}

const REGIONAL_HUBS = [
  {
    nameGu: 'રાજકોટ APMC સહાય કેન્દ્ર',
    nameEn: 'Rajkot APMC Facilitation Hub',
    addressGu: 'ગેટ નં. ૨ સામે, બેડી માર્કેટ યાર્ડ, રાજકોટ - ૩૬૦૦૦૩',
    addressEn: 'Opp. Gate No. 2, Bedi APMC Market Yard, Rajkot - 360003',
    timingGu: 'સોમ–શનિ: સવારે ૮:૦૦ થી સાંજે ૭:૦૦',
    timingEn: 'Mon–Sat: 8:00 AM to 7:00 PM',
    phone: '+91 94290 88211',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Rajkot+APMC+Market+Yard+Gujarat',
  },
  {
    nameGu: 'ઊંઝા જીરૂ ભવન સહાય કેન્દ્ર',
    nameEn: 'Unjha Jeeru Bhavan Desk',
    addressGu: 'જીરૂ ભવન કોમ્પ્લેક્સ, APMC માર્કેટ યાર્ડ, ઊંઝા, મહેસાણા - ૩૮૪૧૭૦',
    addressEn: 'Jeeru Bhavan Complex, APMC Market Yard, Unjha, Mehsana - 384170',
    timingGu: 'સોમ–શનિ: સવારે ૮:૩૦ થી સાંજે ૬:૩૦',
    timingEn: 'Mon–Sat: 8:30 AM to 6:30 PM',
    phone: '+91 94290 88212',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Unjha+APMC+Market+Yard+Gujarat',
  },
  {
    nameGu: 'ગોંડલ માર્કેટ યાર્ડ સહાય કેન્દ્ર',
    nameEn: 'Gondal Market Yard Service Center',
    addressGu: 'કિસાન ભવન, નેશનલ હાઇવે પાસે, ગોંડલ APMC, રાજકોટ - ૩૬૦૩૧૧',
    addressEn: 'Kisan Bhavan, Near National Highway, Gondal APMC, Rajkot - 360311',
    timingGu: 'સોમ–શનિ: સવારે ૮:૦૦ થી સાંજે ૭:૦૦',
    timingEn: 'Mon–Sat: 8:00 AM to 7:00 PM',
    phone: '+91 94290 88213',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Gondal+APMC+Market+Yard+Gujarat',
  },
];

const HELPLINE_CARDS = [
  {
    tagGu: 'ટોલ-ફ્રી / TOLL-FREE',
    tagEn: 'TOLL-FREE HELPLINE',
    titleGu: 'ટોલ-ફ્રી કિસાન હેલ્પલાઇન',
    titleEn: 'Toll-Free Kisan Helpline',
    contact: '1800-543-388',
    subGu: '(કિસાન કૉલ સેન્ટર - ખેડૂત મિત્રો માટે તદ્દન મફત)',
    subEn: '(Kisan Call Center - Completely Free for Farmers)',
    line1Gu: '⏰ સમય: સવારે ૭:૦૦ થી રાત્રે ૯:૦૦ (સોમવાર થી શનિવાર)',
    line1En: '⏰ Timing: 7:00 AM to 9:00 PM (Monday to Saturday)',
    line2Gu: '🗣 ભાષા: શુદ્ધ ગુજરાતીમાં સંપૂર્ણ સહાય',
    line2En: '🗣 Support in Gujarati, Hindi & English',
    btnTextGu: '📞 કૉલ કરો',
    btnTextEn: '📞 Call Now',
    btnAction: 'tel:1800543388',
    btnClass: 'btn-green',
    isHubBtn: false,
  },
  {
    tagGu: '૨૪x૭ WHATSAPP',
    tagEn: '24X7 WHATSAPP',
    titleGu: 'વોટ્સએપ ખેડૂત સહાય',
    titleEn: 'WhatsApp Farmer Helpline',
    contact: '+91 94290 88211',
    subGu: '(ખેડૂતો માટે ૨૪ કલાક ઝડપી સહાય)',
    subEn: '(24x7 Fast Digital Assistance)',
    line1Gu: 'પાકના ફોટા મોકલો, વિવિધ માર્કેટના ભાવ મેળવો અથવા તમારા ખાતા અંગે મદદ પૂછો.',
    line1En: 'Send crop photos, get live mandi rates, or ask account assistance.',
    line2Gu: '⚡ રિસ્પોન્સ: માત્ર ૫ મિનિટમાં જવાબ',
    line2En: '⚡ Fast Response: Reply within 5 minutes',
    btnTextGu: '💬 વોટ્સએપ પર મેસેજ કરો',
    btnTextEn: '💬 Chat on WhatsApp',
    btnAction: 'https://wa.me/919429088211',
    btnClass: 'btn-whatsapp',
    isHubBtn: false,
  },
  {
    tagGu: 'રૂબરૂ મુલાકાત',
    tagEn: 'REGIONAL HUBS',
    titleGu: 'જિલ્લા સહાય કેન્દ્રો',
    titleEn: 'Regional Facilitation Centers',
    contact: 'રાજકોટ • ઊંઝા • ગોંડલ',
    contactEn: 'Rajkot • Unjha • Gondal',
    subGu: '(રૂબરૂ સેવા અને સહાય કેન્દ્રો)',
    subEn: '(In-Person Service & Verification Hubs)',
    line1Gu: '📍 રાજકોટ શાખા: ગેટ નં. ૨ સામે, માર્કેટ યાર્ડ, રાજકોટ.',
    line1En: '📍 Rajkot Hub: Opp. Gate 2, APMC Market Yard, Rajkot.',
    line2Gu: '📍 ઊંઝા શાખા: જીરૂ ભવન કોમ્પ્લેક્સ, ઊંઝા. • ગોંડલ: માર્કેટ યાર્ડ.',
    line2En: '📍 Unjha Hub: Jeeru Bhavan, Unjha. • Gondal: Market Yard.',
    btnTextGu: '🗺️ કેન્દ્રોનું સરનામું અને નકશો જુઓ',
    btnTextEn: '🗺️ View Hub Locations',
    btnAction: '#hubs',
    btnClass: 'btn-orange',
    isHubBtn: true,
  },
];

const BENEFITS = [
  {
    icon: '🛡️',
    titleGu: 'શૂન્ય દલાલી (૦% Brokerage)',
    titleEn: '0% Brokerage (Zero Commission)',
    descGu: 'ખેડૂત અને વેપારી બંને માટે કોઈ ચાર્જ નહિ. કોઈપણ પ્રકારની દલાલી કે કમિશન આપ્યા વગર સીધો સોદો ખેડૂત અને મિલર્સ વચ્ચે.',
    descEn: 'Zero commission for both farmers and buyers. Direct farm-to-mill trade eliminating unnecessary middleman cuts.',
    tag1Gu: '✓ ખેડૂત પાસે થી કોઈ કમિશન નહિ',
    tag1En: '✓ Zero fee charged to farmers',
    tag2Gu: '✓ વેપારી માટે પારદર્શક ખરીદી',
    tag2En: '✓ 100% transparent procurement',
  },
  {
    icon: '📊',
    titleGu: 'લાઇવ મંડી પારદર્શિતા',
    titleEn: 'Live Mandi Price Transparency',
    descGu: 'ગુજરાતના રાજકોટ, ઊંઝા, ગોંડલ, ડીસા, અમરેલી સહિતના એપીએમસીના રોજેરોજના લાઈવ સાચા ભાવ જેથી ખેડૂતો સસ્તા ભાવે માલ ન વેચે.',
    descEn: 'Official real-time APMC data from Rajkot, Unjha, Gondal, Deesa, and Amreli ensuring farmers get true fair market value.',
    tag1Gu: '✓ ગુજરાતના ૩૩ જિલ્લા નેટવર્ક',
    tag1En: '✓ 33 Gujarat districts covered',
    tag2Gu: '✓ લાઈવ એપીએમસી ડેટાબેઝ',
    tag2En: '✓ Live APMC database rates',
  },
  {
    icon: '🏦',
    titleGu: 'સુરક્ષિત ચુકવણી વ્યવસ્થા',
    titleEn: 'Secure Direct Bank Transfer',
    descGu: 'ખેતરમાંથી માલ ઉપાડતાની સાથે જ બેંક ખાતામાં વજન રસીદના આધારે તુરંત જ પૈસા ટ્રાન્સફર (RTGS/NEFT) દ્વારા જમા કરવાની સુરક્ષિત સિસ્ટમ.',
    descEn: 'Instant payment settlement via RTGS/NEFT straight into farmer bank accounts upon weighbridge receipt generation.',
    tag1Gu: '✓ ડિજિટલ વજન પહોંચ ની ખાતરી',
    tag1En: '✓ Digital weighbridge verification',
    tag2Gu: '✓ ૧૦૦% સુરક્ષિત બેંક સેટલમેન્ટ',
    tag2En: '✓ 100% Escrow safe settlement',
  },
];

const FAQS = [
  {
    qGu: 'શું આ પોર્ટલ પર પાક જોવા માટે કોઈ ફી ચૂકવવી પડે છે?',
    qEn: 'Is there any fee to browse crops or check APMC rates?',
    aGu: 'ના, કોઈપણ ખેડૂત કે વેપારી કોઈપણ પ્રકારની ફી આપ્યા વગર તમામ APMC ના લાઈવ ભાવ નિશુલ્ક જોઈ શકે છે. ફક્ત ખેડૂતો માટે પાક વેચવા માટે મફતમાં લિસ્ટિંગ કરવાની સુવિધા ઉપલબ્ધ છે.',
    aEn: 'No! All mandi rates, price graphs, and crop listings are 100% free for everyone. Farmers can list crops with zero platform charges.',
  },
  {
    qGu: 'ખેડૂત માટે પાકની જાહેરાત મૂકવાનો કોઈ ચાર્જ છે?',
    qEn: 'Does a farmer have to pay to list crops for sale?',
    aGu: 'બિલકુલ નહીં! કિસાન બજાર પર પાકનું લિસ્ટિંગ કરવું ૧૦૦% મફત છે. કોઈ છૂપી ફી કે કમિશન લેવામાં આવતું નથી.',
    aEn: 'Not a single rupee! Listing crops is completely free. We do not deduct any broker commission or hidden fees.',
  },
  {
    qGu: 'પેમેન્ટની સુરક્ષા કેવી રીતે થાય છે?',
    qEn: 'How is farmer payment security guaranteed?',
    aGu: 'જ્યારે ખેતરેથી માલ ઉપાડવામાં આવે ત્યારે વજનકાંટાની ડિજિટલ સ્લિપ મુજબ રકમ સીધી RTGS/NEFT દ્વારા ખેડૂતના બેંક ખાતામાં જમા થાય છે.',
    aEn: 'Payment is guaranteed through our Escrow protocol. Upon weighbridge receipt generation at farm gate, money is credited directly via RTGS/NEFT.',
  },
  {
    qGu: 'જો તોલ કે ભાવ અંગે વિવાદ થાય તો શું?',
    qEn: 'What happens if there is a dispute regarding quality or weight?',
    aGu: 'કિસાન બજારની મધ્યસ્થી ટીમ ૭૨ કલાકમાં ખેડૂત અને વેપારી વચ્ચે એપીએમસી નિયમો અનુસાર સમાધાન કરાવી આપે છે.',
    aEn: 'Our dedicated dispute resolution team resolves any discrepancies within 72 hours following standard APMC mandi bylaws.',
  },
];

const AboutPage = () => {
  const { lang } = useLanguage();
  const isGu = lang === 'gu';
  const [openFaq, setOpenFaq] = useState(0);
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [showHubsModal, setShowHubsModal] = useState(false);

  useEffect(() => {
    let active = true;
    getPublicPlatformStats()
      .then((res) => {
        if (active && res.data?.success) {
          setStats(res.data.stats || null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingStats(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const liveStatsCards = [
    {
      val: loadingStats && !stats ? '...' : formatNumber(stats?.farmersCount ?? 0, isGu),
      label: isGu ? 'નોંધાયેલ ખેડૂતો' : 'Registered Farmers',
      sub:
        stats?.verifiedFarmersCount !== undefined
          ? isGu
            ? `${formatNumber(stats.verifiedFarmersCount, true)} ચકાસાયેલ ખેડૂતો`
            : `${formatNumber(stats.verifiedFarmersCount, false)} Verified Farmers`
          : isGu
          ? 'લાઈવ MongoDB રેકોર્ડ'
          : 'Live MongoDB Records',
    },
    {
      val: loadingStats && !stats ? '...' : formatNumber(stats?.tradersCount ?? 0, isGu),
      label: isGu ? 'સક્રિય વેપારીઓ અને પ્રોસેસર્સ' : 'Active Buyers & Millers',
      sub:
        stats?.publicBuyersCount !== undefined
          ? isGu
            ? `+ ${formatNumber(stats.publicBuyersCount, true)} ગ્રાહક ખરીદદારો`
            : `+ ${formatNumber(stats.publicBuyersCount, false)} Public Buyers`
          : isGu
          ? 'લાયસન્સ ધારક વેપારીઓ'
          : 'Licensed Mandi Buyers',
    },
    {
      val: loadingStats && !stats ? '...' : formatNumber(stats?.apmcRatesCount ?? 0, isGu),
      label: isGu ? 'APMC દૈનિક લાઈવ ભાવ' : 'Daily Live Mandi Rates',
      sub: isGu
        ? `${formatNumber(stats?.activeCropsCount ?? 0, true)} સક્રિય પાક લિસ્ટિંગ્સ`
        : `${formatNumber(stats?.activeCropsCount ?? 0, false)} Active Crop Listings`,
    },
    {
      val: loadingStats && !stats ? '...' : formatTradeVolume(stats?.tradeVolumeRs ?? 0, isGu),
      label: isGu ? 'પારદર્શક વેપાર વોલ્યુમ' : 'Transparent Trade Volume',
      sub: isGu
        ? `${formatNumber(stats?.completedDealsCount ?? 0, true)} પૂર્ણ/સ્વીકારેલ સોદા`
        : `${formatNumber(stats?.completedDealsCount ?? 0, false)} Confirmed Deals`,
    },
  ];

  return (
    <div className="about-pdf1-wrapper">
      {/* 1. Hero Title & Intro */}
      <section className="ap-hero-section">
        <div className="ap-hero-inner">
          <div className="ap-hero-pill">
            ●{' '}
            {isGu
              ? '૧૦૦% ખેડૂત હિતલક્ષી - ગુજરાત કૃષિ સેતુ મંચ'
              : '100% Farmer-Centric - Gujarat Agri Bridge Platform'}
          </div>
          <h1 className="ap-hero-title">
            {isGu
              ? 'ગુજરાતના ખેડૂતોને સીધા વેપારીઓ સાથે જોડતો ડિજિટલ સેતુ'
              : 'Digital Bridge Connecting Gujarat Farmers Directly with Buyers'}
          </h1>
          <p className="ap-hero-desc">
            {isGu
              ? 'અમારો સંકલ્પ દરેક ખેડૂતને પાકના પોષણક્ષમ ભાવ અને વચેટિયા વગર પારદર્શક વેપાર આપવાનો છે.'
              : 'Our mission: Ensuring remunerative prices for every farmer with zero middlemen and total transparency.'}
          </p>

          {/* 4 Live MongoDB Stat Badges */}
          <div className="ap-stats-grid">
            {liveStatsCards.map((s, i) => (
              <div key={i} className="ap-stat-card">
                <div className="ap-stat-val">{s.val}</div>
                <div className="ap-stat-label">{s.label}</div>
                <div className="ap-stat-sub">{s.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. 3 Helpline Cards */}
      <section id="helpline">
        <div className="ap-section-inner">
          <div className="ap-section-header">
            <span className="ap-pre-title">
              {isGu ? 'કિસાન સહાયતા કંટ્રોલ રૂમ' : 'KISAN ASSISTANCE / 24X7 SUPPORT'}
            </span>
            <h2 className="ap-section-title">
              {isGu ? 'ખેડૂત હેલ્પલાઇન અને સીધી સંપર્ક સેવા' : 'Farmer Helpline & Direct Support'}
            </h2>
            <p className="ap-section-desc">
              {isGu
                ? 'કોઈપણ પ્રશ્ન, ભાવ બાબતે માર્ગદર્શન અથવા ટેકનિકલ મુશ્કેલી માટે અમારી પ્રશિક્ષિત ટીમ આપની સેવા માટે સદાય હાજર છે.'
                : 'Our dedicated agricultural support team is ready to assist you with rates, listings, or technical inquiries.'}
            </p>
          </div>

          <div className="ap-helpline-grid">
            {HELPLINE_CARDS.map((c, i) => (
              <div key={i} className="ap-hl-card">
                <div className="ap-hl-tag">{isGu ? c.tagGu : c.tagEn}</div>
                <h3 className="ap-hl-title">{isGu ? c.titleGu : c.titleEn}</h3>
                <div className="ap-hl-contact">
                  {i === 2 && !isGu ? c.contactEn : formatDigits(c.contact, isGu)}
                </div>
                <div className="ap-hl-sub">{isGu ? c.subGu : c.subEn}</div>

                <div className="ap-hl-lines">
                  <div>{isGu ? c.line1Gu : c.line1En}</div>
                  <div>{isGu ? c.line2Gu : c.line2En}</div>
                </div>

                {c.isHubBtn ? (
                  <button
                    type="button"
                    className={`ap-hl-btn ${c.btnClass}`}
                    onClick={() => setShowHubsModal(true)}
                  >
                    {isGu ? c.btnTextGu : c.btnTextEn}
                  </button>
                ) : (
                  <a
                    href={c.btnAction}
                    target={c.btnAction.startsWith('http') ? '_blank' : undefined}
                    rel={c.btnAction.startsWith('http') ? 'noreferrer' : undefined}
                    className={`ap-hl-btn ${c.btnClass}`}
                  >
                    {isGu ? c.btnTextGu : c.btnTextEn}
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. 3 Core Platform Benefits */}
      <section>
        <div className="ap-section-inner">
          <div className="ap-section-header">
            <span className="ap-pre-title">{isGu ? 'મુખ્ય ફાયદા' : 'CORE BENEFITS'}</span>
            <h2 className="ap-section-title">
              {isGu
                ? 'ગુજરાતના અન્નદાતાને ટેકનોલોજી દ્વારા આત્મનિર્ભર બનાવવો'
                : 'Empowering Gujarat Farmers Through Agri-Tech'}
            </h2>
            <p className="ap-section-desc">
              {isGu
                ? 'કિસાન બજારનું દરેક ફીચર ખેડૂતોના પરિશ્રમનું સાચું વળતર મળે તેવા એકમાત્ર લક્ષ્ય સાથે બનાવવામાં આવ્યું છે.'
                : 'Every feature of KisanBazaar is crafted to ensure farmers receive maximum returns for their hard work.'}
            </p>
          </div>

          <div className="ap-benefits-grid">
            {BENEFITS.map((b, i) => (
              <div key={i} className="ap-benefit-card">
                <div className="ap-benefit-icon">{b.icon}</div>
                <h3 className="ap-benefit-title">{isGu ? b.titleGu : b.titleEn}</h3>
                <p className="ap-benefit-desc">{isGu ? b.descGu : b.descEn}</p>
                <div className="ap-benefit-tags">
                  <span>{isGu ? b.tag1Gu : b.tag1En}</span>
                  <span>{isGu ? b.tag2Gu : b.tag2En}</span>
                </div>
              </div>
            ))}
          </div>

          {/* 7/12 Land Record Verification Banner */}
          <div className="ap-712-banner">
            <div className="banner-shield">🛡️</div>
            <div>
              <strong>
                {isGu
                  ? '૭/૧૨ અને ૮-અ જમીન પ્રમાણિત પ્રોફાઇલ'
                  : '7/12 & 8-A Land Record Verified (Verified Farmer Badge)'}
              </strong>
              <p>
                {isGu
                  ? 'દરેક નોંધાયેલ ખેડૂતનું મહેસૂલ રેકોર્ડ સાથે વેરિફિકેશન જેથી વેપારીઓને મળે ૧૦૦% સાચા અને અધિકૃત ખેડૂતો.'
                  : 'Every registered farmer is verified against Gujarat revenue records, ensuring 100% genuine and verified trade.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Frequently Asked Questions (FAQ) */}
      <section>
        <div className="ap-section-inner">
          <div className="ap-section-header">
            <span className="ap-pre-title">{isGu ? 'વારંવાર પૂછાતા પ્રશ્નો' : 'HELPFUL FAQS'}</span>
            <h2 className="ap-section-title">
              {isGu ? 'ખેડૂત મિત્રોના સામાન્ય પ્રશ્નો અને ઉત્તરો' : 'Frequently Asked Questions (FAQs)'}
            </h2>
            <p className="ap-section-desc">
              {isGu
                ? 'પોર્ટલના ઉપયોગ, ભાવ તપાસવા અને પેમેન્ટ બાબતે ખેડૂતો દ્વારા વારંવાર પૂછાતા સવાલો.'
                : 'Common questions from farmers and buyers regarding mandi rates, crop sales, and escrow payments.'}
            </p>
          </div>

          <div className="ap-faq-list">
            {FAQS.map((faq, i) => (
              <div key={i} className="ap-faq-item">
                <button
                  type="button"
                  className="ap-faq-question"
                  onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                >
                  <span>{isGu ? faq.qGu : faq.qEn}</span>
                  <span className="faq-toggle-arrow">{openFaq === i ? '▲' : '▼'}</span>
                </button>
                {openFaq === i && (
                  <div className="ap-faq-answer">
                    <p>{isGu ? faq.aGu : faq.aEn}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Still have questions Callout */}
          <div className="ap-help-callout">
            <h4 className="callout-q">
              {isGu ? 'હજુ કોઈ અન્ય મૂંઝવણ કે પ્રશ્ન છે?' : 'Still have queries or need assistance?'}
            </h4>
            <p className="callout-p">
              {isGu
                ? 'અમારા ખેડૂત મિત્ર પ્રતિનિધિ સાથે સીધી વાત કરવા માટે હેલ્પલાઇન પર સંપર્ક કરો.'
                : 'Connect directly with our agricultural coordinators for immediate guidance.'}
            </p>
            <div className="callout-buttons">
              <a href="tel:1800543388" className="btn-call-helpline">
                📞 {formatDigits('1800-543-388', isGu)} {isGu ? 'પર કૉલ કરો' : 'Call Toll-Free'}
              </a>
              <a
                href="https://wa.me/919429088211"
                target="_blank"
                rel="noreferrer"
                className="btn-wa-helpline"
              >
                💬 {isGu ? `વોટ્સએપ સહાય (${formatDigits('+91 94290 88211', true)})` : 'WhatsApp (+91 94290 88211)'}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Regional Facilitation Centers Modal */}
      {showHubsModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 1000,
          }}
          onClick={() => setShowHubsModal(false)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: 16,
              maxWidth: 580,
              width: '100%',
              padding: 24,
              boxShadow: '0 20px 45px rgba(0,0,0,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                📍 {isGu ? 'ગુજરાત APMC સહાય કેન્દ્રો' : 'Gujarat APMC Facilitation Centers'}
              </h3>
              <button
                type="button"
                onClick={() => setShowHubsModal(false)}
                style={{
                  background: '#f1f5f9',
                  border: 'none',
                  borderRadius: '50%',
                  width: 32,
                  height: 32,
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {REGIONAL_HUBS.map((hub, idx) => (
                <div
                  key={idx}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 12,
                    padding: 14,
                    background: '#f8fafc',
                  }}
                >
                  <strong style={{ fontSize: 15, color: '#15803d', display: 'block', marginBottom: 4 }}>
                    {isGu ? hub.nameGu : hub.nameEn}
                  </strong>
                  <p style={{ margin: '0 0 4px', fontSize: 13, color: '#334155' }}>
                    📌 {isGu ? hub.addressGu : hub.addressEn}
                  </p>
                  <p style={{ margin: '0 0 10px', fontSize: 12, color: '#64748b' }}>
                    ⏰ {isGu ? hub.timingGu : hub.timingEn}
                  </p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <a
                      href={`tel:${hub.phone.replace(/\s+/g, '')}`}
                      style={{
                        background: '#15803d',
                        color: '#fff',
                        padding: '6px 12px',
                        borderRadius: 7,
                        fontSize: 12.5,
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      📞 {formatDigits(hub.phone, isGu)}
                    </a>
                    <a
                      href={hub.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        color: '#0f172a',
                        padding: '6px 12px',
                        borderRadius: 7,
                        fontSize: 12.5,
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      🗺️ {isGu ? 'Google Maps પર જુઓ ↗' : 'Open in Google Maps ↗'}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AboutPage;
