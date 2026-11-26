import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { formatDigits } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import './FarmerMessagesPage.css';

const INITIAL_CONVERSATIONS = [
  {
    id: 'conv_1',
    traderGu: 'શ્રી જીનિંગ ઇન્ડસ્ટ્રીઝ',
    traderEn: 'Shreeji Ginning Industries',
    subGu: 'રાજકોટ • હસમુખભાઈ વેપારી',
    subEn: 'Rajkot • Hasmukhbhai Trader',
    cropGu: 'સૌરાષ્ટ્ર શંકર-૬ કપાસ (૩૫૦ ક્વિ.)',
    cropEn: 'Saurashtra Shankar-6 Cotton (350 Qtl)',
    timeGu: '૧૦:૨૨ AM',
    timeEn: '10:22 AM',
    badgeText: 'નવી ઑફર ₹૧,૭૨૦',
    badgeGu: 'નવી ઑફર ₹૧,૭૨૦',
    badgeEn: 'New Offer ₹1,720',
    badgeType: 'orange',
    previewGu: 'વેપારી: ₹૧,૭૨૦ ભાવે સોદો કરીએ તો આજે જ ગાડી મોકલીએ.',
    previewEn: 'Trader: If we finalize at ₹1,720, we can dispatch truck today.',
    avatar: 'જી',
    avatarEn: 'S',
    ratingGu: '૪.૯ ★ (૧૪૨ સફળ સોદા)',
    ratingEn: '4.9 ★ (142 deals)',
    phone: '+91 98254 78210',
    proposal: {
      id: '#PROP-8812',
      cropGu: 'સૌરાષ્ટ્ર શંકર-૬ કપાસ ૩૫૦ ક્વિન્ટલ (૧,૭૫૦ મણ)',
      cropEn: 'Saurashtra Shankar-6 Cotton 350 Qtl (1,750 Maund)',
      farmerAskGu: '₹૧,૭૪૦ / મણ',
      farmerAskEn: '₹1,740 / 20kg',
      traderBidGu: '₹૧,૭૨૦ / મણ',
      traderBidEn: '₹1,720 / 20kg',
      totalValGu: '₹૩૦,૧૦,૦૦૦',
      totalValEn: '₹30,10,000',
      tokenGu: '૧૦% એડવાન્સ ટોકન સામેલ',
      tokenEn: '10% Advance Token Included',
      deliveryGu: 'ખેતરેથી ઉપાડ (Farm Gate)',
      deliveryEn: 'Farm Gate Pickup',
      weighmentGu: 'ગોંડલ યાર્ડ સરકારી કાંટો',
      weighmentEn: 'Gondal Yard Weighbridge',
      status: 'pending',
    },
    messages: [
      {
        id: 1,
        sender: 'trader',
        nameGu: 'હસમુખભાઈ (શ્રી જીનિંગ)',
        nameEn: 'Hasmukhbhai (Shree Ginning)',
        timeGu: '૧૦:૧૫ AM',
        timeEn: '10:15 AM',
        textGu: 'જય શ્રી કૃષ્ણ પરેશભાઈ, તમારા કપાસના ફોટા અને લેબ રિપોર્ટ જોયા. ક્વોલિટી સરસ છે.',
        textEn: 'Greetings Pareshbhai, saw your cotton photos and lab test report. Quality is very good.',
      },
      {
        id: 2,
        sender: 'farmer',
        nameGu: 'તમે (ખેડૂત)',
        nameEn: 'You (Farmer)',
        timeGu: '૧૦:૧૮ AM',
        timeEn: '10:18 AM',
        textGu: 'નમસ્તે હસમુખભાઈ, માલ એકદમ સૂકો અને ૨૯mm સ્ટેપલ લંબાઈ છે.',
        textEn: 'Hello Hasmukhbhai, stock is completely dry with 29mm staple length.',
      },
      {
        id: 3,
        sender: 'trader',
        nameGu: 'હસમુખભાઈ (શ્રી જીનિંગ)',
        nameEn: 'Hasmukhbhai (Shree Ginning)',
        timeGu: '૧૦:૨૨ AM',
        timeEn: '10:22 AM',
        textGu: 'અમે ૨૦૦ થી ૩૫૦ ક્વિન્ટલ આખો લોટ લેવા તૈયાર છીએ. ₹૧,૭૨૦ ભાવે સોદો કરીએ તો આજે જ ગાડી મોકલીએ.',
        textEn: 'We are ready to buy full lot of 200 to 350 quintals. If we agree on ₹1,720, we can dispatch truck today.',
      },
      {
        id: 4,
        sender: 'system',
        textGu: '📋 વેપારીએ ₹૧,૭૨૦ નો ડીલ પ્રસ્તાવ મૂક્યો છે.',
        textEn: '📋 Trader placed a deal proposal of ₹1,720.',
        timeGu: '૧૦:૨૩ AM',
        timeEn: '10:23 AM',
      },
    ],
  },
  {
    id: 'conv_2',
    traderGu: 'કિસાન ટ્રેડિંગ કંપની',
    traderEn: 'Kishan Trading Company',
    subGu: 'ઊંઝા • કનુભાઈ પટેલ',
    subEn: 'Unjha • Kanubhai Patel',
    cropGu: 'જીરૂ મશીન ક્લીન (૫૦ બોરી)',
    cropEn: 'Cumin Seed Machine Clean (50 Bags)',
    timeGu: 'ગઈકાલે',
    timeEn: 'Yesterday',
    badgeText: '✓ ડીલ સ્વીકારાઈ',
    badgeGu: '✓ ડીલ સ્વીકારાઈ',
    badgeEn: '✓ Deal Accepted',
    badgeType: 'green',
    previewGu: 'ભાવ ₹૫,૧૫૦/મણ પર સોદો મંજૂર થયો છે. ટોકન જમા.',
    previewEn: 'Deal accepted at ₹5,150/20kg. Token deposited.',
    avatar: 'કિ',
    avatarEn: 'K',
    ratingGu: '૪.૮ ★ (૬૮ સોદા)',
    ratingEn: '4.8 ★ (68 deals)',
    phone: '+91 98254 22334',
    proposal: null,
    messages: [
      {
        id: 1,
        sender: 'trader',
        nameGu: 'કનુભાઈ',
        nameEn: 'Kanubhai',
        timeGu: 'ગઈકાલે ૧૧:૦૦ AM',
        timeEn: 'Yesterday 11:00 AM',
        textGu: 'નમસ્તે પરેશભાઈ, જીરૂની ગુણવત્તા ઉત્તમ છે.',
        textEn: 'Hello Pareshbhai, cumin seed quality is excellent.',
      },
      {
        id: 2,
        sender: 'farmer',
        nameGu: 'તમે',
        nameEn: 'You',
        timeGu: 'ગઈકાલે ૧૧:૧૦ AM',
        timeEn: 'Yesterday 11:10 AM',
        textGu: 'હા કનુભાઈ, પૂરો સર્ટિફાઇડ માલ છે.',
        textEn: 'Yes Kanubhai, fully certified stock.',
      },
      {
        id: 3,
        sender: 'system',
        textGu: '✓ ડીલ સ્વીકારાઈ: ₹૫,૧૫૦/મણ (૫૦ બોરી). ટોકન ₹૧,૦૦,૦૦૦ જમા થયેલ છે.',
        textEn: '✓ Deal Accepted: ₹5,150/20kg (50 Bags). Token ₹1,00,000 deposited.',
        timeGu: 'ગઈકાલે ૦૨:૩૦ PM',
        timeEn: 'Yesterday 02:30 PM',
      },
    ],
  },
  {
    id: 'conv_3',
    traderGu: 'પટેલ એગ્રો મિલ',
    traderEn: 'Patel Agro Mill',
    subGu: 'અમદાવાદ • પરેશભાઈ શાહ',
    subEn: 'Ahmedabad • Pareshbhai Shah',
    cropGu: 'ટુકડા પ્રીમિયમ ઘઉં (૧૨૦ બોરી)',
    cropEn: 'Tukda Premium Wheat (120 Bags)',
    timeGu: '૧૨ એપ્રિલ',
    timeEn: '12 April',
    badgeText: 'ચેટ ચાલુ',
    badgeGu: 'ચેટ ચાલુ',
    badgeEn: 'Chat Active',
    badgeType: 'gray',
    previewGu: 'તમે: અમે કાલ સાંજ સુધીમાં સેમ્પલ મોકલી આપીશું.',
    previewEn: 'You: We will send sample by tomorrow evening.',
    avatar: 'પ',
    avatarEn: 'P',
    ratingGu: '૪.૭ ★ (૨૧૦ સોદા)',
    ratingEn: '4.7 ★ (210 deals)',
    phone: '+91 98254 33445',
    proposal: null,
    messages: [
      {
        id: 1,
        sender: 'trader',
        nameGu: 'પરેશભાઈ શાહ',
        nameEn: 'Pareshbhai Shah',
        timeGu: '૧૨ એપ્રિલ',
        timeEn: '12 April',
        textGu: 'શું ઘઉંનો સેમ્પલ અમદાવાદ ઓફિસ મોકલી શકશો?',
        textEn: 'Can you send wheat sample to Ahmedabad office?',
      },
      {
        id: 2,
        sender: 'farmer',
        nameGu: 'તમે',
        nameEn: 'You',
        timeGu: '૧૨ એપ્રિલ',
        timeEn: '12 April',
        textGu: 'હા, અમે કાલ સાંજ સુધીમાં સેમ્પલ મોકલી આપીશું.',
        textEn: 'Yes, we will send sample by tomorrow evening.',
      },
    ],
  },
];

// Helper getters with guaranteed fallback
const getTraderName = (conv, lang) => {
  return lang === 'gu' ? (conv.traderGu || conv.traderEn) : (conv.traderEn || conv.traderGu);
};

const getSubText = (conv, lang) => {
  if (lang === 'gu') {
    return conv.subGu || (conv.id === 'conv_1' ? 'રાજકોટ • હસમુખભાઈ વેપારી' : conv.id === 'conv_2' ? 'ઊંઝા • કનુભાઈ પટેલ' : 'અમદાવાદ • પરેશભાઈ શાહ');
  }
  return conv.subEn || (conv.id === 'conv_1' ? 'Rajkot • Hasmukhbhai Trader' : conv.id === 'conv_2' ? 'Unjha • Kanubhai Patel' : 'Ahmedabad • Pareshbhai Shah');
};

const getCropText = (conv, lang) => {
  if (lang === 'gu') {
    return conv.cropGu || (conv.id === 'conv_1' ? 'સૌરાષ્ટ્ર શંકર-૬ કપાસ (૩૫૦ ક્વિ.)' : conv.id === 'conv_2' ? 'જીરૂ મશીન ક્લીન (૫૦ બોરી)' : 'ટુકડા પ્રીમિયમ ઘઉં (૧૨૦ બોરી)');
  }
  return conv.cropEn || (conv.id === 'conv_1' ? 'Saurashtra Shankar-6 Cotton (350 Qtl)' : conv.id === 'conv_2' ? 'Cumin Seed Machine Clean (50 Bags)' : 'Tukda Premium Wheat (120 Bags)');
};

const getBadgeText = (conv, lang) => {
  if (lang === 'gu') {
    return conv.badgeGu || conv.badgeText || (conv.id === 'conv_1' ? 'નવી ઑફર ₹૧,૭૨૦' : conv.id === 'conv_2' ? '✓ ડીલ સ્વીકારાઈ' : 'ચેટ ચાલુ');
  }
  return conv.badgeEn || (conv.id === 'conv_1' ? 'New Offer ₹1,720' : conv.id === 'conv_2' ? '✓ Deal Accepted' : 'Chat Active');
};

const getPreviewText = (conv, lang) => {
  if (lang === 'gu') {
    return conv.previewGu || (conv.id === 'conv_1' ? 'વેપારી: ₹૧,૭૨૦ ભાવે સોદો કરીએ તો આજે જ ગાડી મોકલીએ.' : conv.id === 'conv_2' ? 'ભાવ ₹૫,૧૫૦/મણ પર સોદો મંજૂર થયો છે. ટોકન જમા.' : 'તમે: અમે કાલ સાંજ સુધીમાં સેમ્પલ મોકલી આપીશું.');
  }
  return conv.previewEn || (conv.id === 'conv_1' ? 'Trader: If finalized at ₹1,720, we can dispatch truck today.' : conv.id === 'conv_2' ? 'Deal accepted at ₹5,150/20kg. Token deposited.' : 'You: We will send sample by tomorrow evening.');
};

const getTimeText = (conv, lang) => {
  if (lang === 'gu') {
    return conv.timeGu || (conv.id === 'conv_1' ? '૧૦:૨૨ AM' : conv.id === 'conv_2' ? 'ગઈકાલે' : '૧૨ એપ્રિલ');
  }
  return conv.timeEn || conv.time || (conv.id === 'conv_1' ? '10:22 AM' : conv.id === 'conv_2' ? 'Yesterday' : '12 April');
};

const getRatingText = (conv, lang) => {
  if (lang === 'gu') {
    return conv.ratingGu || (conv.id === 'conv_1' ? '૪.૯ ★ (૧૪૨ સફળ સોદા)' : conv.id === 'conv_2' ? '૪.૮ ★ (૬૮ સોદા)' : '૪.૭ ★ (૨૧૦ સોદા)');
  }
  return conv.ratingEn || (conv.id === 'conv_1' ? '4.9 ★ (142 deals)' : conv.id === 'conv_2' ? '4.8 ★ (68 deals)' : '4.7 ★ (210 deals)');
};

const getMsgText = (msg, convId, lang) => {
  if (msg.textGu && msg.textEn) {
    return lang === 'gu' ? msg.textGu : msg.textEn;
  }
  const map = {
    conv_1: {
      1: {
        gu: 'જય શ્રી કૃષ્ણ પરેશભાઈ, તમારા કપાસના ફોટા અને લેબ રિપોર્ટ જોયા. ક્વોલિટી સરસ છે.',
        en: 'Greetings Pareshbhai, saw your cotton photos and lab test report. Quality is very good.',
      },
      2: {
        gu: 'નમસ્તે હસમુખભાઈ, માલ એકદમ સૂકો અને ૨૯mm સ્ટેપલ લંબાઈ છે.',
        en: 'Hello Hasmukhbhai, stock is completely dry with 29mm staple length.',
      },
      3: {
        gu: 'અમે ૨૦૦ થી ૩૫૦ ક્વિન્ટલ આખો લોટ લેવા તૈયાર છીએ. ₹૧,૭૨૦ ભાવે સોદો કરીએ તો આજે જ ગાડી મોકલીએ.',
        en: 'We are ready to buy full lot of 200 to 350 quintals. If we agree on ₹1,720, we can dispatch truck today.',
      },
      4: {
        gu: '📋 વેપારીએ ₹૧,૭૨૦ નો ડીલ પ્રસ્તાવ મૂક્યો છે.',
        en: '📋 Trader placed a deal proposal of ₹1,720.',
      },
    },
    conv_2: {
      1: {
        gu: 'નમસ્તે પરેશભાઈ, જીરૂની ગુણવત્તા ઉત્તમ છે.',
        en: 'Hello Pareshbhai, cumin seed quality is excellent.',
      },
      2: {
        gu: 'હા કનુભાઈ, પૂરો સર્ટિફાઇડ માલ છે.',
        en: 'Yes Kanubhai, fully certified stock.',
      },
      3: {
        gu: '✓ ડીલ સ્વીકારાઈ: ₹૫,૧૫૦/મણ (૫૦ બોરી). ટોકન ₹૧,૦૦,૦૦૦ જમા થયેલ છે.',
        en: '✓ Deal Accepted: ₹5,150/20kg (50 Bags). Token ₹1,00,000 deposited.',
      },
    },
    conv_3: {
      1: {
        gu: 'શું ઘઉંનો સેમ્પલ અમદાવાદ ઓફિસ મોકલી શકશો?',
        en: 'Can you send wheat sample to Ahmedabad office?',
      },
      2: {
        gu: 'હા, અમે કાલ સાંજ સુધીમાં સેમ્પલ મોકલી આપીશું.',
        en: 'Yes, we will send sample by tomorrow evening.',
      },
    },
  };

  if (map[convId] && map[convId][msg.id]) {
    return lang === 'gu' ? map[convId][msg.id].gu : map[convId][msg.id].en;
  }
  return lang === 'gu' ? (msg.textGu || msg.text) : (msg.textEn || msg.text);
};

const getMsgSenderName = (msg, convId, lang) => {
  if (msg.sender === 'farmer') {
    return lang === 'gu' ? 'તમે (ખેડૂત)' : 'You (Farmer)';
  }
  if (convId === 'conv_1') {
    return lang === 'gu' ? 'હસમુખભાઈ (શ્રી જીનિંગ)' : 'Hasmukhbhai (Shree Ginning)';
  }
  if (convId === 'conv_2') {
    return lang === 'gu' ? 'કનુભાઈ' : 'Kanubhai';
  }
  if (convId === 'conv_3') {
    return lang === 'gu' ? 'પરેશભાઈ શાહ' : 'Pareshbhai Shah';
  }
  return lang === 'gu' ? (msg.nameGu || msg.name) : (msg.nameEn || msg.name);
};

const getMsgTime = (msg, convId, lang) => {
  const map = {
    conv_1: {
      1: { gu: '૧૦:૧૫ AM', en: '10:15 AM' },
      2: { gu: '૧૦:૧૮ AM', en: '10:18 AM' },
      3: { gu: '૧૦:૨૨ AM', en: '10:22 AM' },
      4: { gu: '૧૦:૨૩ AM', en: '10:23 AM' },
    },
    conv_2: {
      1: { gu: 'ગઈકાલે ૧૧:૦૦ AM', en: 'Yesterday 11:00 AM' },
      2: { gu: 'ગઈકાલે ૧૧:૧૦ AM', en: 'Yesterday 11:10 AM' },
      3: { gu: 'ગઈકાલે ૦૨:૩૦ PM', en: 'Yesterday 02:30 PM' },
    },
    conv_3: {
      1: { gu: '૧૨ એપ્રિલ', en: '12 April' },
      2: { gu: '૧૨ એપ્રિલ', en: '12 April' },
    },
  };
  if (map[convId] && map[convId][msg.id]) {
    return lang === 'gu' ? map[convId][msg.id].gu : map[convId][msg.id].en;
  }
  return lang === 'gu' ? (msg.timeGu || msg.time) : (msg.timeEn || msg.time);
};

const FarmerMessagesPage = () => {
  const { lang } = useLanguage();

  const [conversations, setConversations] = useState(INITIAL_CONVERSATIONS);
  const [activeConvId, setActiveConvId] = useState('conv_1');
  const [activeFilter, setActiveFilter] = useState('all'); // all, new_offer, accepted
  const [searchQuery, setSearchQuery] = useState('');
  const [inputText, setInputText] = useState('');

  // Re-sync with INITIAL_CONVERSATIONS on language switch
  useEffect(() => {
    setConversations(INITIAL_CONVERSATIONS);
  }, [lang]);

  const activeConv = conversations.find(c => c.id === activeConvId) || conversations[0];

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const newMsg = {
      id: Date.now(),
      sender: 'farmer',
      nameGu: 'તમે (ખેડૂત)',
      nameEn: 'You (Farmer)',
      timeGu: 'હમણાં જ',
      timeEn: 'Just now',
      textGu: inputText.trim(),
      textEn: inputText.trim(),
    };

    setConversations(prev =>
      prev.map(c =>
        c.id === activeConvId
          ? {
              ...c,
              messages: [...c.messages, newMsg],
              previewGu: `તમે: ${inputText.trim()}`,
              previewEn: `You: ${inputText.trim()}`,
            }
          : c
      )
    );
    setInputText('');
  };

  const handleAcceptProposal = () => {
    setConversations(prev =>
      prev.map(c => {
        if (c.id === activeConvId && c.proposal) {
          return {
            ...c,
            badgeGu: '✓ ડીલ સ્વીકારાઈ',
            badgeEn: '✓ Deal Accepted',
            badgeType: 'green',
            proposal: { ...c.proposal, status: 'accepted' },
            messages: [
              ...c.messages,
              {
                id: Date.now(),
                sender: 'system',
                textGu: `🎉 રમેશભાઈએ ₹૧,૭૨૦/મણ ની ઓફર સ્વીકારી છે! APMC લીગલ કોન્ટ્રાક્ટ જનરેટ થયો છે. કાલે સવારે ગાડી ખેતરે પહોંચશે.`,
                textEn: `🎉 Offer of ₹1,720/20kg accepted! Legal APMC Contract generated. Truck will arrive tomorrow morning.`,
                timeGu: 'હમણાં જ',
                timeEn: 'Just now',
              },
            ],
          };
        }
        return c;
      })
    );
    toast.success(lang === 'gu' ? 'ઑફર સ્વીકારાઈ! APMC ડિજિટલ કોન્ટ્રાક્ટ જનરેટ થયો. 🎉' : 'Offer accepted! Legal APMC Contract created.');
  };

  const handleRejectProposal = () => {
    setConversations(prev =>
      prev.map(c => {
        if (c.id === activeConvId && c.proposal) {
          return {
            ...c,
            proposal: { ...c.proposal, status: 'rejected' },
            messages: [
              ...c.messages,
              {
                id: Date.now(),
                sender: 'system',
                textGu: '✕ આ ઑફર નામંજૂર કરવામાં આવી છે.',
                textEn: '✕ This offer has been rejected.',
                timeGu: 'હમણાં જ',
                timeEn: 'Just now',
              },
            ],
          };
        }
        return c;
      })
    );
    toast.error(lang === 'gu' ? 'ઑફર નામંજૂર કરવામાં આવી' : 'Offer rejected');
  };

  const handleCounterChip = (rateGu, rateEn) => {
    setInputText(
      lang === 'gu'
        ? `અમને ${rateGu} ભાવે સોદો માન્ય છે. કૃપા કરીને પુષ્ટિ કરો.`
        : `We agree on price of ${rateEn}. Please confirm.`
    );
  };

  const filteredConversations = conversations.filter(c => {
    if (activeFilter === 'new_offer' && c.badgeType !== 'orange') return false;
    if (activeFilter === 'accepted' && c.badgeType !== 'green') return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const nameGu = (c.traderGu || '').toLowerCase();
      const nameEn = (c.traderEn || '').toLowerCase();
      const cropGu = (c.cropGu || '').toLowerCase();
      const cropEn = (c.cropEn || '').toLowerCase();
      return nameGu.includes(q) || nameEn.includes(q) || cropGu.includes(q) || cropEn.includes(q);
    }
    return true;
  });

  return (
    <div className="farmer-messages-page">
      <div className="fm-container">

        {/* Top Header Bar */}
        <div className="fm-top-header">
          <div className="fm-th-left">
            <Link to="/farmer/dashboard" className="fm-back-btn">←</Link>
            <div>
              <div className="fm-th-title-row">
                <h1 className="fm-th-title">
                  {lang === 'gu' ? 'ડીલ રૂમ અને વાતચીત' : 'Deal Room & Negotiation Center'}
                </h1>
                <span className="fm-active-deals-badge">
                  {lang === 'gu' ? 'સક્રિય સોદા: ૦૩' : 'Active Deals: 03'}
                </span>
              </div>
              <p className="fm-th-sub">
                {lang === 'gu'
                  ? 'વેપારી સાથે સીધો ભાવ-તાલ, ઓર્ડર પુષ્ટિ અને એપીએમસી માન્ય કરાર સુરક્ષા.'
                  : 'Direct negotiation with verified mandi millers, legal purchase contracts & escrow guarantee.'}
              </p>
            </div>
          </div>

          <div className="fm-th-right">
            <span className="fm-secure-pill">
              🛡️ {lang === 'gu' ? '૧૦૦% ચૂકવણી સુરક્ષા: ડિલિવરી બાદ ૨૪ કલાકમાં બેંક ખાતામાં જમા' : '100% Payment Guarantee: Direct RTGS within 24h'}
            </span>
          </div>
        </div>

        {/* 2-Column Split Layout */}
        <div className="fm-chat-layout">
          
          {/* LEFT SIDEBAR: Conversations List */}
          <div className="fm-sidebar">
            
            {/* Search Box */}
            <div className="fm-search-wrap">
              <input
                type="text"
                placeholder={lang === 'gu' ? 'વેપારી અથવા પાક શોધો...' : 'Search trader or crop...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="fm-search-input"
              />
              <button type="button" className="fm-mic-btn">🎙️</button>
            </div>

            {/* Filter Pills */}
            <div className="fm-filter-pills-row">
              <button
                type="button"
                className={`f-pill ${activeFilter === 'all' ? 'active' : ''}`}
                onClick={() => setActiveFilter('all')}
              >
                {lang === 'gu' ? 'બધા (૩)' : 'All (3)'}
              </button>
              <button
                type="button"
                className={`f-pill ${activeFilter === 'new_offer' ? 'active' : ''}`}
                onClick={() => setActiveFilter('new_offer')}
              >
                {lang === 'gu' ? 'નવી ઑફર (૧)' : 'New Bid (1)'}
              </button>
              <button
                type="button"
                className={`f-pill ${activeFilter === 'accepted' ? 'active' : ''}`}
                onClick={() => setActiveFilter('accepted')}
              >
                {lang === 'gu' ? 'સ્વીકારેલ (૧)' : 'Accepted (1)'}
              </button>
            </div>

            {/* Conversation Threads List */}
            <div className="fm-threads-list">
              {filteredConversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`fm-thread-item ${conv.id === activeConvId ? 'selected' : ''}`}
                  onClick={() => setActiveConvId(conv.id)}
                >
                  <div className="ti-avatar">{lang === 'gu' ? conv.avatar : (conv.avatarEn || 'T')}</div>

                  <div className="ti-info">
                    <div className="ti-top">
                      <strong className="ti-name">{getTraderName(conv, lang)}</strong>
                      <span className="ti-time">{getTimeText(conv, lang)}</span>
                    </div>

                    <span className="ti-sub">{getSubText(conv, lang)}</span>
                    <span className="ti-crop">{getCropText(conv, lang)}</span>

                    <div className="ti-bottom">
                      <span className={`ti-badge ${conv.badgeType}`}>
                        {getBadgeText(conv, lang)}
                      </span>
                    </div>

                    <p className="ti-preview">{getPreviewText(conv, lang)}</p>
                  </div>
                </div>
              ))}
            </div>

          </div>

          {/* RIGHT CHAT & NEGOTIATION PANEL */}
          <div className="fm-chat-panel">
            
            {/* Header of Active Thread */}
            <div className="fm-cp-header">
              <div className="cph-left">
                <div className="cph-avatar">{lang === 'gu' ? activeConv.avatar : (activeConv.avatarEn || 'T')}</div>
                <div>
                  <div className="cph-name-row">
                    <strong className="cph-title">{getTraderName(activeConv, lang)}</strong>
                    <span className="cph-verified-badge">
                      🛡️ {lang === 'gu' ? 'ખરીદદાર પ્રમાણિત' : 'Verified Buyer'}
                    </span>
                  </div>
                  <span className="cph-sub-text">
                    {getSubText(activeConv, lang)} • {lang === 'gu' ? `રેટિંગ: ${getRatingText(activeConv, lang)}` : `Rating: ${getRatingText(activeConv, lang)}`}
                  </span>
                </div>
              </div>

              <div className="cph-right">
                <a href={`tel:${activeConv.phone}`} className="cph-btn-call">
                  📞 {activeConv.phone}
                </a>
                <button type="button" className="cph-btn-menu">⋮</button>
              </div>
            </div>

            {/* STICKY DEAL PROPOSAL CARD (If active) */}
            {activeConv.proposal && activeConv.proposal.status !== 'rejected' && (
              <div className={`fm-proposal-card ${activeConv.proposal.status === 'accepted' ? 'accepted' : ''}`}>
                <div className="pr-top-strip">
                  <div className="pr-ts-left">
                    <span className="pr-icon">🤝</span>
                    <div>
                      <strong>
                        {lang === 'gu'
                          ? `વેપારી દ્વારા મોકલેલ નવી ઑફર ${activeConv.proposal.id}`
                          : `Fresh Offer from Buyer ${activeConv.proposal.id}`}
                      </strong>
                      <span className="pr-sub-valid">
                        {lang === 'gu' ? 'આ ઑફર આગામી ૩ કલાક માટે માન્ય રહેશે' : 'Offer valid for next 3 hours'}
                      </span>
                    </div>
                  </div>

                  <span className={`pr-status-pill ${activeConv.proposal.status === 'accepted' ? 'accepted' : 'review'}`}>
                    {activeConv.proposal.status === 'accepted'
                      ? (lang === 'gu' ? '✓ ઑફર સ્વીકૃત • સોદો મંજૂર' : '✓ Deal Accepted')
                      : (lang === 'gu' ? 'ઑફર વિચારણા હેઠળ' : 'Under Review')}
                  </span>
                </div>

                {/* 4 Data Columns in Proposal */}
                <div className="pr-data-grid">
                  <div className="pr-d-col">
                    <span className="pr-lbl">{lang === 'gu' ? 'સંબંધિત પાક / જથ્થો:' : 'Crop & Quantity:'}</span>
                    <strong className="pr-val">
                      {lang === 'gu'
                        ? (activeConv.proposal.cropGu || activeConv.proposal.crop)
                        : (activeConv.proposal.cropEn || activeConv.proposal.crop)}
                    </strong>
                  </div>

                  <div className="pr-d-col">
                    <span className="pr-lbl">{lang === 'gu' ? 'તમે મુકેલ ભાવ:' : 'Your Asking Price:'}</span>
                    <span className="pr-ask">
                      {lang === 'gu'
                        ? (activeConv.proposal.farmerAskGu || activeConv.proposal.farmerAsk)
                        : (activeConv.proposal.farmerAskEn || activeConv.proposal.farmerAsk)}
                    </span>
                    <div className="pr-bid-highlight">
                      <span>{lang === 'gu' ? 'વેપારીની ઑફર:' : 'Buyer Bid:'}</span>
                      <strong>
                        {lang === 'gu'
                          ? (activeConv.proposal.traderBidGu || activeConv.proposal.traderBid)
                          : (activeConv.proposal.traderBidEn || activeConv.proposal.traderBid)}
                      </strong>
                    </div>
                  </div>

                  <div className="pr-d-col">
                    <span className="pr-lbl">{lang === 'gu' ? 'કુલ ડીલ રકમ:' : 'Total Deal Value:'}</span>
                    <strong className="pr-val-total">
                      {lang === 'gu'
                        ? (activeConv.proposal.totalValGu || activeConv.proposal.totalVal)
                        : (activeConv.proposal.totalValEn || activeConv.proposal.totalVal)}
                    </strong>
                    <span className="pr-token">
                      {lang === 'gu'
                        ? (activeConv.proposal.tokenGu || activeConv.proposal.token)
                        : (activeConv.proposal.tokenEn || activeConv.proposal.token)}
                    </span>
                  </div>

                  <div className="pr-d-col">
                    <span className="pr-lbl">{lang === 'gu' ? 'ડિલિવરી શરત:' : 'Delivery Terms:'}</span>
                    <strong className="pr-val">
                      {lang === 'gu'
                        ? (activeConv.proposal.deliveryGu || activeConv.proposal.delivery)
                        : (activeConv.proposal.deliveryEn || activeConv.proposal.delivery)}
                    </strong>
                    <span className="pr-weigh">
                      {lang === 'gu'
                        ? (activeConv.proposal.weighmentGu || activeConv.proposal.weighment)
                        : (activeConv.proposal.weighmentEn || activeConv.proposal.weighment)}
                    </span>
                  </div>
                </div>

                {/* Proposal Decision Buttons */}
                {activeConv.proposal.status !== 'accepted' && (
                  <div className="pr-actions-row">
                    <button
                      type="button"
                      className="pr-btn-reject"
                      onClick={handleRejectProposal}
                    >
                      ✕ {lang === 'gu' ? 'નામંજૂર કરો' : 'Reject'}
                    </button>
                    <button
                      type="button"
                      className="pr-btn-counter"
                      onClick={() => handleCounterChip('₹૧,૭૩૫ / મણ', '₹1,735 / 20kg')}
                    >
                      ⇄ {lang === 'gu' ? 'સામે નવો ભાવ આપો' : 'Counter Offer'}
                    </button>
                    <button
                      type="button"
                      className="pr-btn-accept"
                      onClick={handleAcceptProposal}
                    >
                      ✓ {lang === 'gu' ? 'ઑફર સ્વીકારો' : 'Accept Deal'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Chat Messages Stream */}
            <div className="fm-messages-stream">
              <div className="fm-date-divider">
                <span>{lang === 'gu' ? 'આજે, ૧૪ એપ્રિલ ૨૦૨૫' : 'Today, 14 April 2025'}</span>
              </div>

              {activeConv.messages.map((msg) => {
                if (msg.sender === 'system') {
                  return (
                    <div key={msg.id} className="msg-system-bubble">
                      <span>{getMsgText(msg, activeConv.id, lang)}</span>
                      <span className="msg-sys-time">{getMsgTime(msg, activeConv.id, lang)}</span>
                    </div>
                  );
                }

                const isFarmer = msg.sender === 'farmer';

                return (
                  <div key={msg.id} className={`msg-bubble-wrap ${isFarmer ? 'farmer' : 'trader'}`}>
                    <div className="msg-bubble">
                      <span className="msg-sender-name">{getMsgSenderName(msg, activeConv.id, lang)}</span>
                      <p className="msg-text">{getMsgText(msg, activeConv.id, lang)}</p>
                      <span className="msg-time">{getMsgTime(msg, activeConv.id, lang)}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Counter Chips */}
            <div className="fm-quick-counter-bar">
              <span className="qc-label">{lang === 'gu' ? 'ઝડપી કાઉન્ટર ભાવ:' : 'Quick Counter:'}</span>
              <button
                type="button"
                className="qc-chip"
                onClick={() => handleCounterChip('₹૧,૭૩૫ / મણ', '₹1,735 / 20kg')}
              >
                {lang === 'gu' ? '₹૧,૭૩૫ / મણ' : '₹1,735 / 20kg'}
              </button>
              <button
                type="button"
                className="qc-chip"
                onClick={() => handleCounterChip('₹૧,૭૩૦ / મણ', '₹1,730 / 20kg')}
              >
                {lang === 'gu' ? '₹૧,૭૩૦ / મણ' : '₹1,730 / 20kg'}
              </button>
              <button
                type="button"
                className="qc-chip"
                onClick={() => handleCounterChip('₹૧,૭૨૫ / મણ', '₹1,725 / 20kg')}
              >
                {lang === 'gu' ? '₹૧,૭૨૫ / મણ' : '₹1,725 / 20kg'}
              </button>
            </div>

            {/* Chat Input Form */}
            <form onSubmit={handleSendMessage} className="fm-input-bar">
              <button
                type="button"
                className="btn-attach"
                onClick={() => toast.success(lang === 'gu' ? 'ફાઈલ જોડો' : 'Attach file')}
                title="Attach"
              >
                📎
              </button>
              <input
                type="text"
                placeholder={lang === 'gu' ? 'સંદેશ લખો અથવા કાઉન્ટર ભાવ મોકલો...' : 'Type message or counter offer...'}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="fm-chat-input"
              />
              <button type="submit" className="btn-send">
                {lang === 'gu' ? 'મોકલો →' : 'Send →'}
              </button>
            </form>

          </div>

        </div>

      </div>
    </div>
  );
};

export default FarmerMessagesPage;
