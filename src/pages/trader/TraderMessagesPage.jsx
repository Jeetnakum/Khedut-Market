import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  getConversations,
  getMessages,
  sendMessage,
  getTraderOffers,
  respondToOffer,
  respondToDealMessage,
  uploadWeighbridgeSlip,
  settleOfferRtgs,
  uploadSingleFile,
} from '../../services/api';
import { getSocket } from '../../services/socket';
import { getDistrictLabel, getTalukaLabel } from '../../data/gujaratLocations';
import {
  translateCropName,
  translateStatus,
  WEIGHT_UNITS,
  getWeightUnitLabel,
  convertToQuintals,
  convertToMaunds,
  formatEquivalentWeights,
  resolveMediaUrl,
  getCropDisplayTitle,
  getPersonDisplayName,
  localizeDealMessage,
} from '../../utils/cropConstants';
import { formatNumber, formatPrice, formatDigits, cleanNumericInput } from '../../utils/numberUtils';
import {
  transliterateToGujarati,
  transliterateCompletedWordsToGujarati,
  formatChatTime,
} from '../../utils/gujaratiTyping';
import toast from 'react-hot-toast';
import './TraderMessagesPage.css';

const maskAcc = (acc, isGu) => {
  const s = String(acc || '').trim();
  if (!s) return isGu ? 'ખેડૂત બેંક ખાતું' : 'Farmer Verified Account';
  return formatDigits(`••••••••${s.slice(-4)}`, isGu);
};

export default function TraderMessagesPage() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const isGu = lang === 'gu';

  const attachInputRef = useRef(null);
  const slipFileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const [conversations, setConversations] = useState([]);
  const [offers, setOffers] = useState([]);
  const [selectedConvId, setSelectedConvId] = useState(() => searchParams.get('conv') || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // all, counter, accepted, completed
  const [messages, setMessages] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const [inputText, setInputText] = useState('');
  const [guTyping, setGuTyping] = useState(true);
  const [listening, setListening] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);

  // Counter-offer input inline modal
  const [showCounterModal, setShowCounterModal] = useState(false);
  const [counterRateInput, setCounterRateInput] = useState('');
  const [counterBusy, setCounterBusy] = useState(false);

  // Weighbridge Slip Modal
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [slipWeight, setSlipWeight] = useState('');
  const [slipWeightUnit, setSlipWeightUnit] = useState('quintal');
  const [slipSerial, setSlipSerial] = useState('');
  const [slipFile, setSlipFile] = useState(null);
  const [uploadingSlip, setUploadingSlip] = useState(false);

  // RTGS Payment Modal
  const [showRtgsModal, setShowRtgsModal] = useState(false);
  const [rtgsUtr, setRtgsUtr] = useState('');
  const [rtgsAmount, setRtgsAmount] = useState('');
  const [settlingRtgs, setSettlingRtgs] = useState(false);

  // Image lightbox & farmer profile modal
  const [previewImgUrl, setPreviewImgUrl] = useState('');
  const [showFarmerProfileModal, setShowFarmerProfileModal] = useState(false);

  const loadThreads = useCallback(async () => {
    try {
      const [convRes, offerRes] = await Promise.all([
        getConversations(),
        getTraderOffers().catch(() => ({ data: { offers: [] } })),
      ]);
      const convList = Array.isArray(convRes.data?.conversations) ? convRes.data.conversations : [];
      const offerList = Array.isArray(offerRes.data?.offers) ? offerRes.data.offers : [];
      setConversations(convList);
      setOffers(offerList);
      setSelectedConvId((prev) => {
        if (prev && convList.some((c) => String(c._id) === String(prev))) return prev;
        const urlConv = searchParams.get('conv');
        if (urlConv && convList.some((c) => String(c._id) === String(urlConv))) return urlConv;
        return convList[0]?._id || '';
      });
    } catch {
      toast.error(isGu ? 'ડીલ રૂમ લોડ કરવામાં ભૂલ થઈ' : 'Failed to load Deal Room');
    } finally {
      setLoadingList(false);
    }
  }, [isGu, searchParams]);

  const loadMessages = useCallback(
    async (convId) => {
      if (!convId) {
        setMessages([]);
        return;
      }
      try {
        const res = await getMessages(convId);
        setMessages(Array.isArray(res.data?.messages) ? res.data.messages : []);
      } catch {
        toast.error(isGu ? 'સંદેશા લોડ થઈ શક્યા નથી' : 'Failed to load messages');
      } finally {
        setLoadingMsgs(false);
      }
    },
    [isGu]
  );

  useEffect(() => {
    Promise.resolve().then(() => loadThreads());
  }, [loadThreads]);

  useEffect(() => {
    if (selectedConvId) {
      Promise.resolve().then(() => loadMessages(selectedConvId));
    }
  }, [selectedConvId, loadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Real-time Socket.io integration
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;

    if (selectedConvId) {
      socket.emit('joinConversation', selectedConvId);
    }

    const handleNewMessage = (msg) => {
      const msgConvId = String(msg?.conversation?._id || msg?.conversation || '');
      if (msgConvId === String(selectedConvId)) {
        setMessages((prev) =>
          prev.some((m) => String(m._id) === String(msg._id)) ? prev : [...prev, msg]
        );
      }
      loadThreads();
    };

    const handleDealUpdated = (payload) => {
      if (String(payload?.conversationId) === String(selectedConvId)) {
        loadMessages(selectedConvId);
      }
      loadThreads();
    };

    const handleOnline = (users) => {
      if (Array.isArray(users)) setOnlineUsers(users);
    };

    socket.on('newMessage', handleNewMessage);
    socket.on('dealUpdated', handleDealUpdated);
    socket.on('onlineUsers', handleOnline);

    return () => {
      socket.off('newMessage', handleNewMessage);
      socket.off('dealUpdated', handleDealUpdated);
      socket.off('onlineUsers', handleOnline);
    };
  }, [selectedConvId, loadMessages, loadThreads]);

  // Build unified thread view objects pairing conversation + offer
  const enrichedThreads = useMemo(() => {
    return conversations.map((conv) => {
      const farmer =
        conv.participants?.find((p) => String(p._id) !== String(user?._id)) ||
        conv.participants?.[0] ||
        null;
      const linkedOffer =
        offers.find((o) => String(o.conversation) === String(conv._id)) ||
        offers.find((o) => conv.crop?._id && String(o.crop?._id || o.crop) === String(conv.crop._id)) ||
        null;
      const status = linkedOffer?.status || (conv.status === 'Deal Done' ? 'Accepted' : 'Active');
      return {
        conv,
        farmer,
        crop: conv.crop || linkedOffer?.crop || null,
        offer: linkedOffer,
        status,
      };
    });
  }, [conversations, offers, user]);

  const filteredThreads = useMemo(() => {
    return enrichedThreads.filter(({ conv, farmer, crop, status }) => {
      if (filterTab === 'counter' && status !== 'Countered') return false;
      if (filterTab === 'accepted' && status !== 'Accepted') return false;
      if (filterTab === 'completed' && status !== 'Completed') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = [
          farmer?.name,
          farmer?.nameEn,
          farmer?.district,
          farmer?.village,
          crop?.title,
          crop?.titleGu,
          crop?.lotId,
          conv.lastMessage,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedThreads, filterTab, searchQuery]);

  const activeThread =
    enrichedThreads.find((t) => String(t.conv._id) === String(selectedConvId)) ||
    enrichedThreads[0] ||
    null;

  const activeFarmer = activeThread?.farmer || null;
  const activeCrop = activeThread?.crop || null;
  const activeOffer = activeThread?.offer || null;

  const handleChatInputChange = (val) => {
    if (isGu && guTyping) {
      setInputText(transliterateCompletedWordsToGujarati(val));
    } else {
      setInputText(val);
    }
  };

  const handleVoiceDictation = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error(
        isGu
          ? 'આ બ્રાઉઝરમાં વોઇસ ટાઇપિંગ ઉપલબ્ધ નથી — કીબોર્ડથી લખી શકો છો'
          : 'Voice typing is not supported in this browser'
      );
      return;
    }
    try {
      const recognition = new SpeechRecognition();
      recognition.lang = isGu ? 'gu-IN' : 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setListening(true);
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInputText((prev) => `${prev ? `${prev} ` : ''}${isGu ? formatDigits(transcript, true) : transcript}`);
        }
      };
      recognition.onerror = () => {
        setListening(false);
        toast.error(isGu ? 'અવાજ ઓળખાયો નહીં, ફરી પ્રયાસ કરો' : 'Voice capture failed, please try again');
      };
      recognition.onend = () => setListening(false);
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const handleSendText = async (overrideText) => {
    const raw = (overrideText ?? inputText).trim();
    const txt = !overrideText && isGu && guTyping ? transliterateToGujarati(raw).trim() : raw;
    if (!txt || !activeThread) return;
    try {
      setSending(true);
      const res = await sendMessage(activeThread.conv._id, { text: txt });
      const created = res.data?.message;
      if (created) {
        setMessages((prev) =>
          prev.some((m) => String(m._id) === String(created._id)) ? prev : [...prev, created]
        );
      }
      if (!overrideText) setInputText('');
      loadThreads();
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'સંદેશ મોકલાયો નહીં' : 'Failed to send message'));
    } finally {
      setSending(false);
    }
  };

  const handleAttachPhoto = async (file) => {
    if (!file || !activeThread) return;
    try {
      setUploadingFile(true);
      const upRes = await uploadSingleFile(file, 'crops');
      const imgUrl = upRes.data?.url || upRes.data?.fileUrl;
      if (!imgUrl) throw new Error('Upload failed');
      const res = await sendMessage(activeThread.conv._id, {
        text: isGu ? `📎 ફાઇલ મોકલી: ${file.name}` : `📎 Shared file: ${file.name}`,
        image: imgUrl,
      });
      if (res.data?.message) {
        setMessages((prev) => [...prev, res.data.message]);
      }
      toast.success(isGu ? 'ફોટો / દસ્તાવેજ મોકલાયો!' : 'Attachment sent!');
      loadThreads();
    } catch {
      toast.error(isGu ? 'ફાઇલ અપલોડ નિષ્ફળ ગઈ' : 'Attachment upload failed');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleOfferAction = async (action, customRate) => {
    if (!activeOffer) return;
    try {
      setCounterBusy(true);
      await respondToOffer(activeOffer._id, {
        action,
        ...(customRate ? { counterPricePer20kg: Number(customRate) } : {}),
      });
      setShowCounterModal(false);
      toast.success(
        action === 'accept'
          ? isGu
            ? '✅ ઓફર સ્વીકારાઈ! ડીલ કન્ફર્મ થઈ.'
            : '✅ Offer accepted! Deal confirmed.'
          : action === 'counter'
          ? isGu
            ? `⇄ નવો કાઉન્ટર ભાવ ${formatPrice(customRate, true)} મોકલાયો!`
            : `⇄ Counter rate ${formatPrice(customRate, false)} proposed!`
          : isGu
          ? 'ઓફર નકારવામાં આવી'
          : 'Offer declined'
      );
      await Promise.all([loadMessages(activeThread.conv._id), loadThreads()]);
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'પ્રક્રિયા નિષ્ફળ ગઈ' : 'Action failed'));
    } finally {
      setCounterBusy(false);
    }
  };

  const handleDealMsgAction = async (messageId, action) => {
    try {
      await respondToDealMessage(messageId, { action });
      toast.success(isGu ? 'પ્રતિક્રિયા મોકલાઈ!' : 'Response updated!');
      await Promise.all([loadMessages(activeThread.conv._id), loadThreads()]);
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'ભૂલ થઈ' : 'Failed'));
    }
  };

  const openSlipModal = () => {
    if (!activeOffer) return;
    setSlipSerial(activeOffer.weighbridgeSlip?.slipNumber || `WB-${Date.now().toString().slice(-6)}`);
    if (activeOffer.weighbridgeSlip?.actualWeightQtl) {
      setSlipWeightUnit('quintal');
      setSlipWeight(String(activeOffer.weighbridgeSlip.actualWeightQtl));
    } else {
      setSlipWeightUnit(activeOffer.quantityUnit || 'quintal');
      setSlipWeight(String(activeOffer.quantity ?? activeCrop?.quantity ?? ''));
    }
    setSlipFile(null);
    setShowSlipModal(true);
  };

  const handleSubmitSlip = async (e) => {
    e.preventDefault();
    if (!activeOffer) return;
    try {
      setUploadingSlip(true);
      let imageUrl = activeOffer.weighbridgeSlip?.imageUrl || '';
      if (slipFile) {
        const upRes = await uploadSingleFile(slipFile, 'documents');
        imageUrl = upRes.data?.url || upRes.data?.fileUrl || imageUrl;
      }
      const normalizedQtl = convertToQuintals(slipWeight, slipWeightUnit);
      await uploadWeighbridgeSlip(activeOffer._id, {
        slipNumber: slipSerial.trim(),
        actualWeightQtl: normalizedQtl > 0 ? Number(normalizedQtl.toFixed(2)) : undefined,
        imageUrl,
      });
      setShowSlipModal(false);
      toast.success(isGu ? '⚖️ ધર્મકાંટા સ્લિપ સેવ થઈ!' : '⚖️ Weighbridge slip saved!');
      await Promise.all([loadMessages(activeThread.conv._id), loadThreads()]);
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'અપલોડ નિષ્ફળ ગયો' : 'Slip upload failed'));
    } finally {
      setUploadingSlip(false);
    }
  };

  const openRtgsModal = () => {
    if (!activeOffer) return;
    const total = activeOffer.totalAmount || 0;
    setRtgsUtr(`UTR${Date.now().toString().slice(-8)}`);
    setRtgsAmount(String(total));
    setShowRtgsModal(true);
  };

  const handleSubmitRtgs = async (e) => {
    e.preventDefault();
    if (!activeOffer) return;
    try {
      setSettlingRtgs(true);
      await settleOfferRtgs(activeOffer._id, {
        utrNumber: rtgsUtr.trim(),
        paidAmount: Number(rtgsAmount),
        bankRef: 'RTGS / NEFT Escrow Settlement',
      });
      setShowRtgsModal(false);
      toast.success(
        isGu
          ? `🏛️ RTGS ચૂકવણી ${formatPrice(rtgsAmount, true)} પૂર્ણ થઈ!`
          : `🏛️ RTGS payment ${formatPrice(rtgsAmount, false)} settled!`
      );
      await Promise.all([loadMessages(activeThread.conv._id), loadThreads()]);
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'ચૂકવણી નિષ્ફળ ગઈ' : 'Settlement failed'));
    } finally {
      setSettlingRtgs(false);
    }
  };

  const handleDownloadContract = () => {
    if (!activeThread || !activeOffer) return;
    const firm = isGu ? user?.companyName || user?.name : user?.companyNameEn || user?.nameEn || user?.name;
    const fName = isGu ? activeFarmer?.name : activeFarmer?.nameEn || activeFarmer?.name;
    const cName = isGu
      ? activeCrop?.titleGu || translateCropName(activeCrop?.category, 'gu')
      : activeCrop?.title || translateCropName(activeCrop?.category, 'en');
    const rate = activeOffer.counterPricePer20kg || activeOffer.bidPer20kg || 0;

    const text = `=====================================================
KHEDUT MARKET - DIGITAL APMC PURCHASE AGREEMENT
Agreement ID: ${activeCrop?.lotId || activeOffer._id}
Date: ${new Date().toLocaleDateString('en-IN')}
=====================================================
1. Buyer Firm: ${firm || 'Registered Trader'}
   APMC License: ${user?.apmcLicense || 'N/A'} | GSTIN: ${user?.gstNumber || 'N/A'}
2. Seller Farmer: ${fName || 'Farmer'} (${activeFarmer?.district || ''})
   Mobile: ${activeFarmer?.mobile || 'Verified'}
3. Produce & Rate:
   Crop: ${cName}
   Quantity: ${activeOffer.quantity} ${activeOffer.quantityUnit || 'quintal'}
   Agreed Rate: Rs. ${rate} / 20 kg (Maund)
   Total Deal Value: Rs. ${(activeOffer.totalAmount || 0).toLocaleString('en-IN')}
   Delivery Terms: ${activeOffer.deliveryTerms || 'Direct Farm Gate / Mandi'}
4. Weighbridge Slip: ${activeOffer.weighbridgeSlip?.slipNumber || 'Pending'}
   RTGS UTR: ${activeOffer.rtgsPayment?.utrNumber || 'Pending Settlement'}
=====================================================`;

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Contract_${activeCrop?.lotId || activeOffer._id}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(isGu ? 'ડિજિટલ ખરીદ કરાર ડાઉનલોડ થઈ ગયો!' : 'Digital purchase contract downloaded!');
  };

  const firmTitle = formatDigits(
    isGu
      ? user?.companyName || user?.name || 'વેપારી ખાતું'
      : user?.companyNameEn || user?.nameEn || user?.companyName || user?.name || 'Trader Account',
    isGu
  );

  const activeFarmerName = getPersonDisplayName(activeFarmer, lang, 'Farmer', 'ખેડૂત');
  const activeFarmerOnline =
    activeFarmer?._id && onlineUsers.includes(String(activeFarmer._id));
  const activeCropTitle = activeCrop
    ? getCropDisplayTitle(activeCrop, lang)
    : isGu
    ? 'સામાન્ય સોદા વાતચીત'
    : 'Direct Crop Inquiry';

  const agreedRate = activeOffer?.counterPricePer20kg || activeOffer?.bidPer20kg || activeCrop?.pricePer20kg || 0;
  const dealQty = activeOffer?.quantity ?? activeCrop?.quantity ?? 0;
  const dealUnit = activeOffer?.quantityUnit || activeCrop?.quantityUnit || 'quintal';
  const totalDealVal =
    activeOffer?.totalAmount ||
    Math.round(convertToMaunds(dealQty, dealUnit) * agreedRate);

  return (
    <div className="trader-messages-page">
      {/* Top Breadcrumb Strip */}
      <div className="deal-breadcrumb-strip">
        <div className="deal-breadcrumb-container">
          <span className="deal-breadcrumb-text">
            {isGu
              ? `વેપારી ડેશબોર્ડ > સક્રિય ડીલ રૂમ${activeCrop?.lotId ? ` > ${formatDigits(activeCrop.lotId, true)}` : ''}`
              : `Trader Desk > Active Deal Room${activeCrop?.lotId ? ` > ${activeCrop.lotId}` : ''}`}
          </span>
          <span className="deal-verified-firm-badge">🛡️ {firmTitle}</span>
        </div>
      </div>

      {/* Main Two-Panel Layout */}
      <div className="deal-room-container">
        {/* Left Sidebar: Live Conversations */}
        <div className="deal-sidebar-panel">
          <div className="sidebar-search-bar">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder={isGu ? 'ખેડૂત અથવા પાક શોધો...' : 'Search farmer or crop...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="deal-filter-tabs">
            <button
              type="button"
              className={`deal-tab-btn ${filterTab === 'all' ? 'active' : ''}`}
              onClick={() => setFilterTab('all')}
            >
              {isGu
                ? `બધા (${formatNumber(enrichedThreads.length, true)})`
                : `All (${enrichedThreads.length})`}
            </button>
            <button
              type="button"
              className={`deal-tab-btn ${filterTab === 'counter' ? 'active' : ''}`}
              onClick={() => setFilterTab('counter')}
            >
              {isGu
                ? `કાઉન્ટર (${formatNumber(enrichedThreads.filter((t) => t.status === 'Countered').length, true)})`
                : `Counter (${enrichedThreads.filter((t) => t.status === 'Countered').length})`}
            </button>
            <button
              type="button"
              className={`deal-tab-btn ${filterTab === 'accepted' ? 'active' : ''}`}
              onClick={() => setFilterTab('accepted')}
            >
              {isGu
                ? `સ્વીકારેલ (${formatNumber(enrichedThreads.filter((t) => t.status === 'Accepted').length, true)})`
                : `Accepted (${enrichedThreads.filter((t) => t.status === 'Accepted').length})`}
            </button>
            <button
              type="button"
              className={`deal-tab-btn ${filterTab === 'completed' ? 'active' : ''}`}
              onClick={() => setFilterTab('completed')}
            >
              {isGu
                ? `પૂર્ણ (${formatNumber(enrichedThreads.filter((t) => t.status === 'Completed').length, true)})`
                : `Done (${enrichedThreads.filter((t) => t.status === 'Completed').length})`}
            </button>
          </div>

          <div className="deal-threads-scroll">
            {loadingList ? (
              <p style={{ padding: 20, textAlign: 'center', color: '#64748b' }}>
                {isGu ? 'વાતચીત લોડ થાય છે...' : 'Loading conversations...'}
              </p>
            ) : filteredThreads.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: '#64748b' }}>
                <p style={{ marginBottom: 10 }}>
                  {isGu ? 'કોઈ ડીલ રૂમ વાતચીત મળી નથી.' : 'No active deal conversations yet.'}
                </p>
                <Link to="/buyer/browse" className="agreement-btn upload-slip-btn" style={{ textDecoration: 'none', display: 'inline-block' }}>
                  {isGu ? '🌾 પાક લોટ્સ શોધો' : '🌾 Browse Crops'}
                </Link>
              </div>
            ) : (
              filteredThreads.map(({ conv, farmer, crop, offer, status }) => {
                const isSelected = String(conv._id) === String(activeThread?.conv?._id);
                const fName = getPersonDisplayName(farmer, lang, 'Farmer', 'ખેડૂત');
                const cName = crop
                  ? getCropDisplayTitle(crop, lang)
                  : isGu
                  ? 'પાક ચર્ચા'
                  : 'Crop Chat';
                const distLabel = getDistrictLabel(farmer?.district || '', lang);
                const rateShow = offer?.counterPricePer20kg || offer?.bidPer20kg || crop?.pricePer20kg;

                return (
                  <div
                    key={conv._id}
                    className={`deal-thread-item ${isSelected ? 'selected-thread' : ''}`}
                    onClick={() => setSelectedConvId(conv._id)}
                  >
                    <div className="thread-avatar-col">
                      <div
                        className={`thread-avatar ${
                          status === 'Accepted' || status === 'Completed'
                            ? 'avatar-green'
                            : status === 'Countered'
                            ? 'avatar-orange'
                            : 'avatar-blue'
                        }`}
                      >
                        {fName.charAt(0).toUpperCase()}
                      </div>
                    </div>

                    <div className="thread-content-col">
                      <div className="thread-top-line">
                        <span className="thread-farmer-name">
                          {fName} {farmer?.verified712 ? '✓' : ''}
                        </span>
                        <span className="thread-time">
                          {formatChatTime(conv.lastMessageAt, isGu)}
                        </span>
                      </div>
                      <div className="thread-sub-location">
                        {distLabel || (isGu ? 'ગુજરાત' : 'Gujarat')}
                      </div>
                      <div className="thread-crop-line">
                        <span className="crop-title">{cName}</span>
                        {offer?.quantity && (
                          <span className="crop-vol">
                            {formatNumber(offer.quantity, isGu)}{' '}
                            {getWeightUnitLabel(offer.quantityUnit || 'quintal', lang)}
                          </span>
                        )}
                      </div>
                      <div className="thread-badge-line">
                        <span
                          className={`thread-status-badge ${
                            status === 'Accepted'
                              ? 'badge-accepted'
                              : status === 'Countered'
                              ? 'badge-counter'
                              : status === 'Completed'
                              ? 'badge-completed'
                              : 'badge-sample'
                          }`}
                        >
                          {translateStatus(status, lang)}
                          {rateShow ? ` • ${formatPrice(rateShow, isGu)}/${isGu ? 'મણ' : '20kg'}` : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Main Deal Room & Chat Panel */}
        <div className="deal-main-panel">
          {!activeThread ? (
            <div className="chat-welcome-notice" style={{ padding: 48, textAlign: 'center' }}>
              <p style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>
                {isGu
                  ? 'ખેડૂતો સાથે ડીલ કરવા માટે કોઈ પાક પસંદ કરીને ઓફર મોકલો.'
                  : 'Place an offer on any farmer crop lot to start live negotiation here.'}
              </p>
              <Link to="/buyer/browse" className="chat-send-btn" style={{ textDecoration: 'none', display: 'inline-block' }}>
                {isGu ? '🌾 બલ્ક પાક માર્કેટ જુઓ' : '🌾 Go to Bulk Marketplace'}
              </Link>
            </div>
          ) : (
            <>
              {/* 1. Farmer Header Bar */}
              <div className="deal-farmer-header">
                <div className="farmer-header-info">
                  <div className="farmer-big-avatar">{activeFarmerName.charAt(0).toUpperCase()}</div>
                  <div className="farmer-header-details">
                    <div className="farmer-title-row">
                      <h2 className="farmer-main-name">{activeFarmerName}</h2>
                      {activeFarmer?.verified712 && (
                        <span className="farmer-land-verified-tag">
                          {isGu ? '🛡️ ૭/૧૨ વેરિફાઇડ ખેડૂત' : '🛡️ 7/12 Verified Farmer'}
                        </span>
                      )}
                      {activeFarmerOnline && (
                        <span className="farmer-land-verified-tag">
                          ● {isGu ? 'ઓનલાઇન' : 'Online'}
                        </span>
                      )}
                    </div>
                    <div className="farmer-meta-row">
                      <span>
                        📍{' '}
                        {[
                          isGu ? activeFarmer?.villageGu || activeFarmer?.village : activeFarmer?.village,
                          getTalukaLabel(activeFarmer?.taluka, activeFarmer?.district, lang),
                          getDistrictLabel(activeFarmer?.district, lang),
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                      {activeFarmer?.mobile && (
                        <>
                          <span className="meta-sep">•</span>
                          <span className="farmer-phone-masked">
                            {formatDigits(activeFarmer.mobile, isGu)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="farmer-header-actions">
                  {activeFarmer?.mobile && (
                    <a href={`tel:${activeFarmer.mobile}`} className="header-action-btn call-btn">
                      📞 {isGu ? 'કોલ કરો' : 'Call'}
                    </a>
                  )}
                  <button
                    type="button"
                    className="header-action-btn profile-btn"
                    onClick={() => setShowFarmerProfileModal(true)}
                  >
                    👤 {isGu ? 'ખેડૂત વિગત' : 'Farmer Info'}
                  </button>
                </div>
              </div>

              {/* 2. Deal Summary & Actions Card */}
              <div className="deal-agreement-card">
                <div className="agreement-top-row">
                  <div className="agreement-title-group">
                    <span className="agreement-icon">📋</span>
                    <div>
                      <h3 className="agreement-title">{activeCropTitle}</h3>
                      <span className="agreement-sub">
                        {activeCrop?.lotId
                          ? `${isGu ? 'લોટ નં.:' : 'Lot ID:'} ${formatDigits(activeCrop.lotId, isGu)}`
                          : activeOffer
                          ? `${isGu ? 'ઓફર નં.:' : 'Offer ID:'} ${formatDigits(activeOffer._id.slice(-6), isGu)}`
                          : isGu
                          ? 'લાઈવ ડીલ રૂમ'
                          : 'Live Deal Room'}
                      </span>
                    </div>
                  </div>
                  <div className="agreement-locked-badge">
                    <span>{translateStatus(activeThread.status, lang)}</span>
                  </div>
                </div>

                <div className="agreement-grid-4cols">
                  <div className="agreement-col">
                    <span className="col-label">{isGu ? 'જથ્થો' : 'Quantity'}</span>
                    <span className="col-main-val">
                      {formatNumber(dealQty, isGu)} {getWeightUnitLabel(dealUnit, lang)}
                    </span>
                  </div>

                  <div className="agreement-col">
                    <span className="col-label">{isGu ? 'બોલી / સંમત ભાવ' : 'Bid / Agreed Rate'}</span>
                    <span className="col-main-val price-gold">
                      {formatPrice(agreedRate, isGu)}{' '}
                      <span className="rate-unit">{isGu ? '/ ૨૦ કિગ્રા' : '/ 20kg'}</span>
                    </span>
                  </div>

                  <div className="agreement-col">
                    <span className="col-label">{isGu ? 'કુલ સોદા મૂલ્ય' : 'Est. Deal Value'}</span>
                    <span className="col-main-val total-green">{formatPrice(totalDealVal, isGu)}</span>
                  </div>

                  <div className="agreement-col">
                    <span className="col-label">{isGu ? 'ચૂકવણી & કાંટા સ્લિપ' : 'Slip & Payment'}</span>
                    <span className="col-sub-pill escrow-pill">
                      {activeOffer?.rtgsPayment?.status === 'Settled'
                        ? isGu
                          ? `✓ આરટીજીએસ પૂર્ણ (${formatDigits(activeOffer.rtgsPayment.utrNumber, true)})`
                          : `✓ Paid (${activeOffer.rtgsPayment.utrNumber})`
                        : activeOffer?.weighbridgeSlip?.slipNumber
                        ? isGu
                          ? `⚖️ સ્લિપ: ${formatDigits(activeOffer.weighbridgeSlip.slipNumber, true)}`
                          : `⚖️ Slip: ${activeOffer.weighbridgeSlip.slipNumber}`
                        : isGu
                        ? 'પ્રક્રિયા બાકી'
                        : 'Awaiting Execution'}
                    </span>
                  </div>
                </div>

                {/* Offer Action Controls */}
                {activeOffer && (
                  <div className="agreement-actions-bar" style={{ flexWrap: 'wrap', gap: 8 }}>
                    {activeOffer.status === 'Countered' && (
                      <>
                        <button
                          type="button"
                          className="agreement-btn process-rtgs-btn"
                          disabled={counterBusy}
                          onClick={() => handleOfferAction('accept')}
                        >
                          ✓{' '}
                          {isGu
                            ? `કાઉન્ટર ભાવ સ્વીકારો (${formatPrice(activeOffer.counterPricePer20kg, true)})`
                            : `Accept Counter (${formatPrice(activeOffer.counterPricePer20kg, false)})`}
                        </button>
                        <button
                          type="button"
                          className="agreement-btn upload-slip-btn"
                          onClick={() => {
                            setCounterRateInput(String(activeOffer.counterPricePer20kg || agreedRate));
                            setShowCounterModal(true);
                          }}
                        >
                          ⇄ {isGu ? 'નવો ભાવ મોકલો' : 'Send New Rate'}
                        </button>
                      </>
                    )}

                    {['Accepted', 'Completed'].includes(activeOffer.status) && (
                      <>
                        <button
                          type="button"
                          className="agreement-btn download-contract-btn"
                          onClick={handleDownloadContract}
                        >
                          📥 {isGu ? 'ડિજિટલ કરાર ડાઉનલોડ' : 'Download Agreement'}
                        </button>
                        <button
                          type="button"
                          className="agreement-btn upload-slip-btn"
                          onClick={openSlipModal}
                        >
                          📄{' '}
                          {activeOffer.weighbridgeSlip?.slipNumber
                            ? isGu
                              ? '✓ વેઇટ સ્લિપ અપડેટ'
                              : '✓ Update Weigh Slip'
                            : isGu
                            ? 'વેઇટ સ્લિપ અપલોડ'
                            : 'Upload Weigh Slip'}
                        </button>
                        {activeOffer.status !== 'Completed' && (
                          <button
                            type="button"
                            className="agreement-btn process-rtgs-btn"
                            onClick={openRtgsModal}
                          >
                            🏛️ {isGu ? 'RTGS ચૂકવણી નોંધો' : 'Record RTGS Settlement'}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* 3. Live Chat Messages Feed */}
              <div className="deal-chat-feed">
                {loadingMsgs ? (
                  <div className="chat-welcome-notice">
                    <span>{isGu ? 'સંદેશા લોડ થઈ રહ્યા છે...' : 'Loading chat history...'}</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="chat-welcome-notice">
                    <span>
                      💬{' '}
                      {isGu
                        ? 'ખેડૂત સાથે સીધી વાતચીત શરૂ કરો...'
                        : 'Start a direct conversation with the farmer...'}
                    </span>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const senderId = String(msg.sender?._id || msg.sender || '');
                    const isMine = senderId === String(user?._id);

                    if (msg.isSystem) {
                      return (
                        <div key={msg._id} className="chat-date-separator">
                          <span>{localizeDealMessage(msg.text, lang)}</span>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={msg._id}
                        className={`chat-bubble-row ${isMine ? 'bubble-trader-row' : 'bubble-farmer-row'}`}
                      >
                        {!isMine && (
                          <div className="chat-avatar-mini">
                            {activeFarmerName.charAt(0).toUpperCase()}
                          </div>
                        )}

                        <div className={`chat-bubble ${isMine ? 'trader-bubble' : 'farmer-bubble'}`}>
                          <div className="bubble-header-row">
                            <span className="bubble-sender-name">
                              {isMine ? (isGu ? 'તમે' : 'You (Trader)') : activeFarmerName}
                            </span>
                            <span className="bubble-timestamp">
                              {formatChatTime(msg.createdAt, isGu)}
                            </span>
                          </div>

                          {msg.text && <p className="bubble-message-text">{localizeDealMessage(msg.text, lang)}</p>}

                          {msg.isDealProposal && msg.dealProposal && (
                            <div className="bubble-status-tag" style={{ marginTop: 6 }}>
                              <span>
                                📋{' '}
                                {formatNumber(msg.dealProposal.quantity || 0, isGu)}{' '}
                                {getWeightUnitLabel(msg.dealProposal.quantityUnit || 'quintal', lang)} @{' '}
                                {formatPrice(msg.dealProposal.pricePer20kg || 0, isGu)}/{isGu ? 'મણ' : '20kg'} •{' '}
                                {translateStatus(msg.dealProposal.status || 'Pending', lang)}
                              </span>
                              {!isMine && msg.dealProposal.status === 'Pending' && (
                                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                                  <button
                                    type="button"
                                    className="quick-chip"
                                    onClick={() => handleDealMsgAction(msg._id, 'accept')}
                                  >
                                    ✓ {isGu ? 'સ્વીકારો' : 'Accept'}
                                  </button>
                                  <button
                                    type="button"
                                    className="quick-chip"
                                    onClick={() => handleDealMsgAction(msg._id, 'reject')}
                                  >
                                    ✕ {isGu ? 'નામંજૂર' : 'Decline'}
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {msg.image && (
                            <div
                              className="chat-attachment-card"
                              style={{ marginTop: 8, cursor: 'pointer' }}
                              onClick={() => setPreviewImgUrl(resolveMediaUrl(msg.image))}
                            >
                              <img
                                src={resolveMediaUrl(msg.image)}
                                alt="Attachment"
                                style={{ maxWidth: 220, borderRadius: 8 }}
                              />
                            </div>
                          )}
                        </div>

                        {isMine && (
                          <div className="chat-avatar-mini trader-avatar-mini">
                            {firmTitle.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* 4. Quick Replies */}
              <div className="deal-quick-replies-bar">
                <span className="quick-label">{isGu ? 'ત્વરિત સંદેશા:' : 'Quick Replies:'}</span>
                <div className="quick-chips-scroll">
                  {(isGu
                    ? [
                        'કાલે સવારે ગાડી મોકલીએ છીએ',
                        'ગુણવત્તા મંજૂર છે',
                        'નજીકના ધર્મકાંટે વજન કરાવીશું',
                        'ડ્રાઇવરનો મોબાઇલ નંબર મોકલું છું',
                        'કૃપા કરીને અંતિમ ભાવ જણાવો',
                        'આભાર, સોદો પાક્કો કરીએ છીએ',
                      ]
                    : [
                        'Sending pickup truck tomorrow morning',
                        'Quality specs approved',
                        'We will do joint digital weighment',
                        'Sharing driver contact shortly',
                        'Please confirm your final rate',
                        'Thank you, confirming this deal',
                      ]
                  ).map((phrase) => (
                    <button
                      type="button"
                      key={phrase}
                      className="quick-chip"
                      onClick={() => handleSendText(phrase)}
                    >
                      {phrase}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Gujarati Transliteration Preview (when typing with ENG keyboard in Gujarati mode) */}
              {isGu && guTyping && inputText.trim() && /[A-Za-z]/.test(inputText) && (
                <div className="chat-typing-preview-strip">
                  <span>
                    ✨ <strong>ગુજરાતી સંદેશ:</strong> {transliterateToGujarati(inputText)}
                  </span>
                </div>
              )}

              {/* 5. Chat Input Bar */}
              <div className="deal-chat-input-bar">
                <button
                  type="button"
                  className="chat-attach-btn"
                  disabled={uploadingFile}
                  title={isGu ? 'ફોટો અથવા સ્લિપ જોડો' : 'Attach image or document'}
                  onClick={() => attachInputRef.current?.click()}
                >
                  {uploadingFile ? '⏳' : '📎'}
                </button>
                <input
                  ref={attachInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handleAttachPhoto(e.target.files?.[0])}
                />
                {isGu && (
                  <button
                    type="button"
                    className={`chat-lang-toggle-btn ${guTyping ? 'active' : ''}`}
                    title={guTyping ? 'ગુજરાતી ટાઇપિંગ ચાલુ છે (બદલવા ક્લિક કરો)' : 'અંગ્રેજી ટાઇપિંગ'}
                    onClick={() => setGuTyping((prev) => !prev)}
                  >
                    {guTyping ? 'અ ગુજરાતી' : 'A Eng'}
                  </button>
                )}
                <input
                  type="text"
                  placeholder={
                    isGu
                      ? guTyping
                        ? `${activeFarmerName}ને ગુજરાતીમાં લખો (દા.ત. hu kale gadi moklu)...`
                        : `${activeFarmerName}ને સંદેશો લખો...`
                      : `Write a message to ${activeFarmerName}...`
                  }
                  value={inputText}
                  onChange={(e) => handleChatInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !sending) handleSendText();
                  }}
                />
                <button
                  type="button"
                  className={`chat-mic-btn ${listening ? 'listening' : ''}`}
                  title={isGu ? 'બોલીને ગુજરાતીમાં લખો' : 'Voice dictation'}
                  onClick={handleVoiceDictation}
                >
                  {listening ? '🔴' : '🎙️'}
                </button>
                <button
                  type="button"
                  className="chat-send-btn"
                  onClick={() => handleSendText()}
                  disabled={sending || !inputText.trim()}
                >
                  {sending ? '...' : isGu ? 'મોકલો ▷' : 'Send ▷'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* --- COUNTER BID MODAL --- */}
      {showCounterModal && activeOffer && (
        <div className="modal-backdrop" onClick={() => setShowCounterModal(false)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>⇄ {isGu ? 'નવો કાઉન્ટર ભાવ મોકલો' : 'Propose New Counter Rate'}</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowCounterModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-form">
              <div className="form-group">
                <label>{isGu ? 'તમારો નવો ભાવ (₹ / મણ - ૨૦ કિગ્રા) *' : 'New Rate (₹ / 20kg) *'}</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={formatDigits(counterRateInput, isGu)}
                  onChange={(e) => setCounterRateInput(cleanNumericInput(e.target.value, true))}
                  placeholder={isGu ? 'દા.ત. ૧૨૫૦' : 'e.g. 1250'}
                  required
                />
              </div>
              <div className="modal-actions-row">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setShowCounterModal(false)}
                >
                  {isGu ? 'રદ કરો' : 'Cancel'}
                </button>
                <button
                  type="button"
                  className="modal-submit-btn"
                  disabled={counterBusy || !counterRateInput}
                  onClick={() => handleOfferAction('counter', counterRateInput)}
                >
                  {isGu ? 'નવો ભાવ મોકલો ▷' : 'Send Counter Bid ▷'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- WEIGHBRIDGE SLIP MODAL --- */}
      {showSlipModal && activeOffer && (
        <div className="modal-backdrop" onClick={() => setShowSlipModal(false)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📄 {isGu ? 'ધર્મકાંટા વેઇટ સ્લિપ અપલોડ કરો' : 'Upload Weighbridge Slip'}</h3>
              <button type="button" className="modal-close-btn" onClick={() => setShowSlipModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmitSlip} className="modal-form">
              <div className="form-group">
                <label>{isGu ? 'નેટ વજન અને એકમ *' : 'Actual Net Weight & Unit *'}</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={formatDigits(slipWeight, isGu)}
                    onChange={(e) => setSlipWeight(cleanNumericInput(e.target.value, true))}
                    placeholder={isGu ? 'દા.ત. ૫૦.૫' : 'e.g. 50.5'}
                    style={{ flex: 1 }}
                    required
                  />
                  <select
                    value={slipWeightUnit}
                    onChange={(e) => setSlipWeightUnit(e.target.value)}
                    className="modal-select"
                    style={{ flex: 1 }}
                  >
                    {WEIGHT_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>
                        {isGu ? u.labelGu : u.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
                <small style={{ color: '#15803d', fontWeight: 600, display: 'block', marginTop: 4 }}>
                  ⚖️ {formatEquivalentWeights(slipWeight, slipWeightUnit, isGu)}
                </small>
              </div>

              <div className="form-group">
                <label>{isGu ? 'ધર્મકાંટા સ્લિપ નંબર *' : 'Weighbridge Serial Number *'}</label>
                <input
                  type="text"
                  value={slipSerial}
                  onChange={(e) => setSlipSerial(e.target.value)}
                  required
                />
              </div>

              <div
                className="file-upload-dropzone"
                style={{ cursor: 'pointer' }}
                onClick={() => slipFileInputRef.current?.click()}
              >
                <span className="dropzone-icon">📤</span>
                <p>
                  {slipFile
                    ? `✓ ${slipFile.name}`
                    : isGu
                    ? 'વેઇટ સ્લિપનો ફોટો / PDF પસંદ કરવા ક્લિક કરો'
                    : 'Click to upload weighbridge slip photo or PDF'}
                </p>
                <input
                  ref={slipFileInputRef}
                  type="file"
                  accept="image/*,.pdf"
                  style={{ display: 'none' }}
                  onChange={(e) => setSlipFile(e.target.files?.[0] || null)}
                />
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setShowSlipModal(false)}
                >
                  {isGu ? 'રદ કરો' : 'Cancel'}
                </button>
                <button type="submit" className="modal-submit-btn" disabled={uploadingSlip}>
                  {uploadingSlip
                    ? isGu
                      ? 'અપલોડ...'
                      : 'Saving...'
                    : isGu
                    ? 'સ્લિપ સેવ કરો ▷'
                    : 'Confirm Slip ▷'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- RTGS PAYMENT MODAL --- */}
      {showRtgsModal && activeOffer && (
        <div className="modal-backdrop" onClick={() => setShowRtgsModal(false)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🏛️ {isGu ? 'RTGS ચૂકવણી વિગતો નોંધો' : 'Record RTGS Settlement Payment'}</h3>
              <button type="button" className="modal-close-btn" onClick={() => setShowRtgsModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmitRtgs} className="modal-form">
              <div className="rtgs-account-box">
                <span className="rtgs-label">{isGu ? 'ખેડૂત:' : 'Farmer:'}</span>
                <h4>{activeFarmerName}</h4>
                <p className="account-masked">{maskAcc(activeFarmer?.bankAccount?.accountNumber, isGu)}</p>
              </div>

              <div className="form-group">
                <label>{isGu ? 'ચૂકવેલ રકમ (₹) *' : 'Settlement Amount (₹) *'}</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={formatDigits(rtgsAmount, isGu)}
                  onChange={(e) => setRtgsAmount(cleanNumericInput(e.target.value, true))}
                  placeholder={isGu ? 'દા.ત. ૨૫૦૦૦' : 'e.g. 25000'}
                  required
                />
              </div>

              <div className="form-group">
                <label>{isGu ? 'બેંક UTR / રેફરન્સ નંબર *' : 'Bank UTR / Reference No. *'}</label>
                <input
                  type="text"
                  value={rtgsUtr}
                  onChange={(e) => setRtgsUtr(e.target.value)}
                  required
                />
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setShowRtgsModal(false)}
                >
                  {isGu ? 'રદ કરો' : 'Cancel'}
                </button>
                <button type="submit" className="modal-submit-btn" disabled={settlingRtgs}>
                  {settlingRtgs
                    ? isGu
                      ? 'પ્રક્રિયા...'
                      : 'Processing...'
                    : isGu
                    ? 'RTGS ચૂકવણી પૂર્ણ કરો ▷'
                    : 'Confirm RTGS Payment ▷'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- IMAGE PREVIEW LIGHTBOX --- */}
      {previewImgUrl && (
        <div className="modal-backdrop" onClick={() => setPreviewImgUrl('')}>
          <div className="image-preview-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📷 {isGu ? 'જોડેલ ફોટો / દસ્તાવેજ' : 'Shared Photo / Document'}</h3>
              <button type="button" className="modal-close-btn" onClick={() => setPreviewImgUrl('')}>
                ✕
              </button>
            </div>
            <div className="modal-preview-body">
              <img src={previewImgUrl} alt="Shared preview" />
            </div>
          </div>
        </div>
      )}

      {/* --- FARMER PROFILE MODAL --- */}
      {showFarmerProfileModal && activeFarmer && (
        <div className="modal-backdrop" onClick={() => setShowFarmerProfileModal(false)}>
          <div className="modal-content-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>👤 {isGu ? 'ખેડૂત પ્રોફાઇલ વિગત' : 'Farmer Profile'}</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowFarmerProfileModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-call-body">
              <div className="farmer-badge-card">
                <div className="farmer-avatar-circle">{activeFarmerName.charAt(0).toUpperCase()}</div>
                <div>
                  <h4>{activeFarmerName}</h4>
                  <p>
                    {[
                      isGu ? activeFarmer.villageGu || activeFarmer.village : activeFarmer.village,
                      getDistrictLabel(activeFarmer.district, lang),
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                  {activeFarmer.verified712 && (
                    <span className="verified-pill">
                      {isGu ? '🛡️ ૭/૧૨ & ૮-અ વેરિફાઇડ' : '🛡️ 7/12 & 8-A Verified'}
                    </span>
                  )}
                </div>
              </div>

              <div className="farmer-profile-stats">
                <div className="p-stat">
                  <span>{isGu ? 'સફળ સોદા:' : 'Completed Deals:'}</span>
                  <strong>{formatNumber(activeFarmer.dealsCount || 0, isGu)}</strong>
                </div>
                <div className="p-stat">
                  <span>{isGu ? 'રેટિંગ:' : 'Rating:'}</span>
                  <strong className="green-txt">★ {formatDigits(activeFarmer.rating || 4.8, isGu)}</strong>
                </div>
              </div>

              {activeFarmer.mobile && (
                <div className="phone-display-box">
                  <span className="phone-label">{isGu ? 'મોબાઇલ નંબર:' : 'Mobile:'}</span>
                  <span className="phone-number">{formatDigits(activeFarmer.mobile, isGu)}</span>
                </div>
              )}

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
