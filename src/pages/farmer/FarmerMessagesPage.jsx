import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  getConversations,
  getMessages,
  sendMessage,
  respondToDealMessage,
  uploadSingleFile,
} from '../../services/api';
import { getSocket } from '../../services/socket';
import { formatDigits, formatPrice, cleanNumericInput } from '../../utils/numberUtils';
import {
  resolveMediaUrl,
  getWeightUnitLabel,
  convertToMaunds,
  translateCropName,
  translateStatus,
  localizeDealMessage,
} from '../../utils/cropConstants';
import {
  transliterateToGujarati,
  transliterateCompletedWordsToGujarati,
  formatChatTime,
} from '../../utils/gujaratiTyping';
import { getDistrictLabel } from '../../data/gujaratLocations';
import toast from 'react-hot-toast';
import './FarmerMessagesPage.css';

const FarmerMessagesPage = () => {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(searchParams.get('conv') || '');
  const [messages, setMessages] = useState([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const [activeFilter, setActiveFilter] = useState('all'); // all, new_offer, accepted
  const [searchQuery, setSearchQuery] = useState('');
  const [inputText, setInputText] = useState('');
  const [guTyping, setGuTyping] = useState(true);
  const [sending, setSending] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [counterEditRate, setCounterEditRate] = useState('');
  const [showCounterInput, setShowCounterInput] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [typingConv, setTypingConv] = useState(false);

  const attachInputRef = useRef(null);
  const streamEndRef = useRef(null);
  const typingTimerRef = useRef(null);

  const getOtherParticipant = useCallback(
    (conv) => {
      if (!conv?.participants) return null;
      return conv.participants.find((p) => String(p._id) !== String(user?._id)) || conv.participants[0];
    },
    [user?._id]
  );

  const loadConversations = useCallback(async () => {
    try {
      const res = await getConversations();
      const list = res.data?.conversations || [];
      setConversations(list);
      const requestedConv = searchParams.get('conv');
      if (requestedConv && list.some((c) => c._id === requestedConv)) {
        setActiveConvId(requestedConv);
      } else {
        setActiveConvId((prev) => prev || list[0]?._id || '');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'ચેટ યાદી લોડ થઈ શકી નથી' : 'Failed to load conversations'));
    } finally {
      setLoadingConvs(false);
    }
  }, [searchParams, lang]);

  useEffect(() => {
    let active = true;
    getConversations()
      .then((res) => {
        if (!active) return;
        const list = res.data?.conversations || [];
        setConversations(list);
        const requestedConv = searchParams.get('conv');
        if (requestedConv && list.some((c) => c._id === requestedConv)) {
          setActiveConvId(requestedConv);
        } else {
          setActiveConvId((prev) => prev || list[0]?._id || '');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingConvs(false);
      });
    return () => { active = false; };
  }, [searchParams]);

  const loadMessagesForActive = useCallback(async (convId) => {
    if (!convId) {
      setMessages([]);
      return;
    }
    try {
      const res = await getMessages(convId);
      setMessages(res.data?.messages || []);
    } catch {
      setMessages([]);
    } finally {
      setLoadingMsgs(false);
    }
  }, []);

  useEffect(() => {
    if (!activeConvId) return;
    let active = true;
    getMessages(activeConvId)
      .then((res) => {
        if (active) setMessages(res.data?.messages || []);
      })
      .catch(() => {
        if (active) setMessages([]);
      })
      .finally(() => {
        if (active) setLoadingMsgs(false);
      });
    return () => { active = false; };
  }, [activeConvId]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    streamEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeConvId]);

  // Real-time Socket.io integration
  useEffect(() => {
    if (!user?._id) return;
    const socket = getSocket();

    socket.emit('userOnline', user._id);
    if (activeConvId) {
      socket.emit('joinConversation', activeConvId);
    }

    const handleNewMessage = (incoming) => {
      const incomingConvId = String(incoming.conversation);
      if (incomingConvId === String(activeConvId)) {
        setMessages((prev) => (prev.some((m) => m._id === incoming._id) ? prev : [...prev, incoming]));
      }
      setConversations((prev) =>
        prev.map((c) =>
          String(c._id) === incomingConvId
            ? {
                ...c,
                lastMessage: incoming.text || (incoming.image ? '📷 Photo' : c.lastMessage),
                lastMessageAt: incoming.createdAt || new Date().toISOString(),
                ...(incoming.isDealProposal ? { latestProposalMessage: incoming } : {}),
              }
            : c
        )
      );
    };

    const handleDealUpdated = (payload) => {
      if (String(payload.conversationId) === String(activeConvId)) {
        loadMessagesForActive(activeConvId);
      }
      loadConversations();
    };

    const handleOnlineUsers = (ids) => setOnlineUserIds(Array.isArray(ids) ? ids : []);
    const handleTyping = ({ userId }) => {
      if (String(userId) !== String(user?._id)) setTypingConv(true);
    };
    const handleStopTyping = () => setTypingConv(false);

    socket.on('newMessage', handleNewMessage);
    socket.on('dealUpdated', handleDealUpdated);
    socket.on('onlineUsers', handleOnlineUsers);
    socket.on('userTyping', handleTyping);
    socket.on('userStoppedTyping', handleStopTyping);

    return () => {
      socket.off('newMessage', handleNewMessage);
      socket.off('dealUpdated', handleDealUpdated);
      socket.off('onlineUsers', handleOnlineUsers);
      socket.off('userTyping', handleTyping);
      socket.off('userStoppedTyping', handleStopTyping);
    };
  }, [user?._id, activeConvId, loadMessagesForActive, loadConversations]);

  const activeConv = conversations.find((c) => c._id === activeConvId) || null;
  const activeTrader = activeConv ? getOtherParticipant(activeConv) : null;

  // Latest active deal proposal in current conversation
  const activeProposalMsg =
    [...messages].reverse().find((m) => m.isDealProposal) || activeConv?.latestProposalMessage || null;

  const handleInputTyping = (val) => {
    const nextVal = lang === 'gu' && guTyping ? transliterateCompletedWordsToGujarati(val) : val;
    setInputText(nextVal);
    if (!activeConvId || !user?._id) return;
    const socket = getSocket();
    socket.emit('typing', { conversationId: activeConvId, userId: user._id });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('stopTyping', { conversationId: activeConvId, userId: user._id });
    }, 1200);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const raw = inputText.trim();
    const finalTxt = lang === 'gu' && guTyping ? transliterateToGujarati(raw).trim() : raw;
    if (!finalTxt || !activeConvId) return;
    try {
      setSending(true);
      const res = await sendMessage(activeConvId, { text: finalTxt });
      const msg = res.data?.message;
      if (msg) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      }
      setInputText('');
      getSocket().emit('stopTyping', { conversationId: activeConvId, userId: user?._id });
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'સંદેશ મોકલાયો નથી' : 'Failed to send'));
    } finally {
      setSending(false);
    }
  };

  const handleAttachPhoto = async (file) => {
    if (!file || !activeConvId) return;
    try {
      setUploadingImg(true);
      const up = await uploadSingleFile(file, 'chat');
      const imgUrl = up.data?.file?.url;
      if (imgUrl) {
        const res = await sendMessage(activeConvId, {
          text: inputText.trim() || (lang === 'gu' ? '📷 પાકનો ફોટો' : '📷 Shared Crop Photo'),
          image: imgUrl,
        });
        const msg = res.data?.message;
        if (msg) {
          setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
        }
        setInputText('');
        toast.success(lang === 'gu' ? 'ફોટો ચેટમાં મોકલાયો!' : 'Photo sent!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'ફોટો અપલોડ નિષ્ફળ' : 'Photo upload failed'));
    } finally {
      setUploadingImg(false);
    }
  };

  const handleProposalAction = async (action, counterVal) => {
    if (!activeProposalMsg?._id) return;
    try {
      const payload = { action };
      if (action === 'counter') {
        const num = Number(counterVal || counterEditRate);
        if (!num || num <= 0) {
          toast.error(lang === 'gu' ? 'સાચો કાઉન્ટર ભાવ લખો' : 'Enter valid counter rate');
          return;
        }
        payload.counterPricePer20kg = num;
      }
      await respondToDealMessage(activeProposalMsg._id, payload);
      toast.success(
        action === 'accept'
          ? (lang === 'gu' ? 'ઑફર સ્વીકારાઈ! APMC ડિજિટલ કોન્ટ્રાક્ટ બની ગયો. 🎉' : 'Offer Accepted! Digital contract generated. 🎉')
          : action === 'counter'
          ? (lang === 'gu' ? 'તમારો કાઉન્ટર ભાવ વેપારીને મોકલાયો!' : 'Counter offer sent!')
          : (lang === 'gu' ? 'ઑફર નામંજૂર કરાઈ' : 'Offer declined')
      );
      setShowCounterInput(false);
      await Promise.all([loadMessagesForActive(activeConvId), loadConversations()]);
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'ક્રિયા નિષ્ફળ ગઈ' : 'Action failed'));
    }
  };

  const getConvBadge = (conv) => {
    const pStatus = conv.latestProposalMessage?.dealProposal?.status;
    if (conv.status === 'Deal Done' || pStatus === 'Accepted') {
      return { cls: 'green', txt: lang === 'gu' ? '✓ ડીલ સ્વીકારાઈ' : '✓ Deal Accepted' };
    }
    if (pStatus === 'Rejected') {
      return { cls: 'gray', txt: lang === 'gu' ? '✕ નામંજૂર' : '✕ Declined' };
    }
    if (pStatus === 'Pending' || pStatus === 'Countered') {
      const rate = conv.latestProposalMessage?.dealProposal?.pricePer20kg;
      return {
        cls: 'orange',
        txt: rate
          ? (lang === 'gu' ? `નવી ઑફર ${formatPrice(rate, true)}` : `Bid ₹${rate}/20kg`)
          : (lang === 'gu' ? 'વાતચીત ચાલુ' : 'Negotiating'),
      };
    }
    return { cls: 'gray', txt: lang === 'gu' ? 'ચેટ ચાલુ' : 'Chat Active' };
  };

  const filteredConversations = conversations.filter((conv) => {
    const badge = getConvBadge(conv);
    if (activeFilter === 'new_offer' && badge.cls !== 'orange') return false;
    if (activeFilter === 'accepted' && badge.cls !== 'green') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const other = getOtherParticipant(conv);
      const textBlob = [
        other?.companyName,
        other?.companyNameEn,
        other?.name,
        other?.nameEn,
        other?.district,
        conv.crop?.title,
        conv.crop?.titleGu,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return textBlob.includes(q);
    }
    return true;
  });

  const activeBid20 =
    activeProposalMsg?.dealProposal?.pricePer20kg ||
    Math.round((activeProposalMsg?.dealProposal?.pricePerQuintal || 0) / 5);

  return (
    <div className="farmer-messages-page">
      <div className="fm-container">

        {/* Hidden Chat Attachment Input */}
        <input
          ref={attachInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => { handleAttachPhoto(e.target.files?.[0]); e.target.value = ''; }}
        />

        {/* Top Header Bar */}
        <div className="fm-top-header">
          <div className="fm-th-left">
            <Link to="/farmer/dashboard" className="fm-back-btn">←</Link>
            <div>
              <div className="fm-th-title-row">
                <h1 className="fm-th-title">
                  {lang === 'gu' ? 'ડીલ રૂમ અને લાઈવ વાતચીત' : 'Live Deal Room & Negotiation Center'}
                </h1>
                <span className="fm-active-deals-badge">
                  {lang === 'gu' ? `સક્રિય ચેટ્સ: ${formatDigits(conversations.length, true)}` : `Active Threads: ${conversations.length}`}
                </span>
              </div>
              <p className="fm-th-sub">
                {lang === 'gu'
                  ? 'વેપારીઓ સાથે સીધી રિયલ-ટાઇમ વાતચીત, ઑફર સ્વીકાર અને APMC સુરક્ષા.'
                  : 'Real-time negotiation with verified traders & live APMC deal confirmation.'}
              </p>
            </div>
          </div>

          <div className="fm-th-right">
            <span className="fm-secure-pill">
              🛡️ {lang === 'gu' ? '૧૦૦% ચૂકવણી સુરક્ષા: ૨૪ કલાકમાં RTGS' : '100% Payment Escrow Protection'}
            </span>
          </div>
        </div>

        {loadingConvs ? (
          <div className="fm-chat-layout" style={{ padding: '3rem', textAlign: 'center', display: 'block' }}>
            {lang === 'gu' ? 'તમારી વાતચીત લોડ થઈ રહી છે...' : 'Loading Deal Room conversations from MongoDB...'}
          </div>
        ) : conversations.length === 0 ? (
          <div className="fm-chat-layout" style={{ padding: '3rem', textAlign: 'center', display: 'block' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>
              {lang === 'gu' ? 'હજી સુધી કોઈ ચેટ શરૂ થઈ નથી' : 'No Conversations Yet'}
            </h3>
            <p style={{ color: '#64748b', marginBottom: '1rem' }}>
              {lang === 'gu'
                ? 'તમારા પાક માટે વેપારીને ઓફર મોકલો અથવા વેપારી ડિરેક્ટરીમાંથી સીધી ચેટ શરૂ કરો.'
                : 'Start negotiating by visiting the Verified Traders Directory or wait for bids on your active crop listings.'}
            </p>
            <Link to="/farmer/traders" className="pr-btn-accept" style={{ textDecoration: 'none', display: 'inline-block', padding: '10px 20px', borderRadius: '8px' }}>
              🏭 {lang === 'gu' ? 'વેપારીઓ શોધો' : 'Browse Verified Traders'}
            </Link>
          </div>
        ) : (
          <div className="fm-chat-layout">

            {/* LEFT SIDEBAR: Conversations List */}
            <div className="fm-sidebar">
              <div className="fm-search-wrap">
                <input
                  type="text"
                  placeholder={lang === 'gu' ? 'વેપારી અથવા પાક શોધો...' : 'Search trader or crop...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="fm-search-input"
                />
              </div>

              <div className="fm-filter-pills-row">
                <button type="button" className={`f-pill ${activeFilter === 'all' ? 'active' : ''}`} onClick={() => setActiveFilter('all')}>
                  {lang === 'gu' ? `બધા (${formatDigits(conversations.length, true)})` : `All (${conversations.length})`}
                </button>
                <button type="button" className={`f-pill ${activeFilter === 'new_offer' ? 'active' : ''}`} onClick={() => setActiveFilter('new_offer')}>
                  {lang === 'gu' ? 'નવી ઑફર' : 'Pending'}
                </button>
                <button type="button" className={`f-pill ${activeFilter === 'accepted' ? 'active' : ''}`} onClick={() => setActiveFilter('accepted')}>
                  {lang === 'gu' ? 'સ્વીકારેલ' : 'Accepted'}
                </button>
              </div>

              <div className="fm-threads-list">
                {filteredConversations.map((conv) => {
                  const other = getOtherParticipant(conv);
                  const traderName = lang === 'gu'
                    ? (other?.companyName || other?.name || 'વેપારી')
                    : (other?.companyNameEn || other?.nameEn || other?.name || 'Trader');
                  const badge = getConvBadge(conv);
                  const initial = traderName.charAt(0).toUpperCase();

                  return (
                    <div
                      key={conv._id}
                      className={`fm-thread-item ${conv._id === activeConvId ? 'selected' : ''}`}
                      onClick={() => {
                        setActiveConvId(conv._id);
                        setShowCounterInput(false);
                      }}
                    >
                      <div className="ti-avatar">{initial}</div>

                      <div className="ti-info">
                        <div className="ti-top">
                          <strong className="ti-name">{traderName}</strong>
                          <span className="ti-time">
                            {formatChatTime(conv.lastMessageAt, lang === 'gu')}
                          </span>
                        </div>

                        <span className="ti-sub">{getDistrictLabel(other?.district || 'Gujarat', lang)} • {other?.apmcLicense || 'APMC'}</span>
                        {conv.crop && (
                          <span className="ti-crop">
                            {lang === 'gu' ? (conv.crop.titleGu || conv.crop.title) : conv.crop.title}
                          </span>
                        )}

                        <div className="ti-bottom">
                          <span className={`ti-badge ${badge.cls}`}>{badge.txt}</span>
                        </div>

                        <p className="ti-preview">{localizeDealMessage(conv.lastMessage || '', lang)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT CHAT & NEGOTIATION PANEL */}
            {activeConv && (
              <div className="fm-chat-panel">

                {/* Thread Header */}
                <div className="fm-cp-header">
                  <div className="cph-left">
                    <div className="cph-avatar">
                      {(activeTrader?.companyNameEn || activeTrader?.name || 'T').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="cph-name-row">
                        <strong className="cph-title">
                          {lang === 'gu'
                            ? (activeTrader?.companyName || activeTrader?.name)
                            : (activeTrader?.companyNameEn || activeTrader?.nameEn || activeTrader?.name)}
                        </strong>
                        {activeTrader?.isVerified && (
                          <span className="cph-verified-badge">🛡️ {lang === 'gu' ? 'વેરિફાઇડ બાયર' : 'Verified Buyer'}</span>
                        )}
                      </div>
                      <span className="cph-sub-text">
                        {getDistrictLabel(activeTrader?.district || 'Gujarat', lang)} • ⭐ {formatDigits(activeTrader?.rating || 4.8, lang === 'gu')} ({formatDigits(activeTrader?.dealsCount || 0, lang === 'gu')} {lang === 'gu' ? 'સોદા' : 'deals'})
                        {onlineUserIds.includes(String(activeTrader?._id)) && (
                          <span style={{ color: '#16a34a', fontWeight: 700, marginLeft: '8px' }}>● {lang === 'gu' ? 'ઓનલાઇન' : 'Online'}</span>
                        )}
                        {typingConv && (
                          <span style={{ color: '#0284c7', marginLeft: '8px' }}>{lang === 'gu' ? 'ટાઇપ કરી રહ્યા છે...' : 'typing...'}</span>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="cph-right">
                    {activeTrader?.mobile && (
                      <a href={`tel:${activeTrader.mobile}`} className="cph-btn-call">
                        📞 {lang === 'gu' ? '+૯૧' : '+91'} {formatDigits(activeTrader.mobile, lang === 'gu')}
                      </a>
                    )}
                  </div>
                </div>

                {/* STICKY DEAL PROPOSAL CARD */}
                {activeProposalMsg?.dealProposal && (
                  <div className={`fm-proposal-card ${activeProposalMsg.dealProposal.status === 'Accepted' ? 'accepted' : ''}`}>
                    <div className="pr-top-strip">
                      <div className="pr-ts-left">
                        <span className="pr-icon">🤝</span>
                        <div>
                          <strong>
                            {lang === 'gu'
                              ? `ડીલ પ્રસ્તાવ ${formatDigits(activeProposalMsg.dealProposal.proposalCode || '', true)}`
                              : `Deal Proposal ${activeProposalMsg.dealProposal.proposalCode || ''}`}
                          </strong>
                        </div>
                      </div>

                      <span className={`pr-status-pill ${activeProposalMsg.dealProposal.status === 'Accepted' ? 'accepted' : 'review'}`}>
                        {translateStatus(activeProposalMsg.dealProposal.status, lang)}
                      </span>
                    </div>

                    <div className="pr-data-grid">
                      <div className="pr-d-col">
                        <span className="pr-lbl">{lang === 'gu' ? 'પાક / જથ્થો:' : 'Crop & Quantity:'}</span>
                        <strong className="pr-val">
                          {lang === 'gu'
                            ? (activeConv.crop?.titleGu || translateCropName(activeProposalMsg.dealProposal.cropName || activeConv.crop?.title || 'Crop', 'gu'))
                            : translateCropName(activeProposalMsg.dealProposal.cropName || activeConv.crop?.title || 'Crop', 'en')}{' '}
                          ({formatDigits(activeProposalMsg.dealProposal.quantity, lang === 'gu')}{' '}
                          {getWeightUnitLabel(
                            activeProposalMsg.dealProposal.quantityUnit || activeConv.crop?.quantityUnit,
                            lang
                          )}
                          )
                        </strong>
                      </div>

                      <div className="pr-d-col">
                        <span className="pr-lbl">{lang === 'gu' ? 'પ્રસ્તાવિત ભાવ:' : 'Proposed Bid:'}</span>
                        <div className="pr-bid-highlight">
                          <strong>{formatPrice(activeBid20, lang === 'gu')} / {lang === 'gu' ? 'મણ' : '20kg'}</strong>
                        </div>
                      </div>

                      <div className="pr-d-col">
                        <span className="pr-lbl">{lang === 'gu' ? 'કુલ ડીલ રકમ:' : 'Total Deal Value:'}</span>
                        <strong className="pr-val-total">
                          {formatPrice(
                            activeProposalMsg.dealProposal.totalAmount ||
                              Math.round(
                                activeBid20 *
                                  convertToMaunds(
                                    activeProposalMsg.dealProposal.quantity || 0,
                                    activeProposalMsg.dealProposal.quantityUnit || activeConv.crop?.quantityUnit
                                  )
                              ),
                            lang === 'gu'
                          )}
                        </strong>
                      </div>

                      <div className="pr-d-col">
                        <span className="pr-lbl">{lang === 'gu' ? 'ડિલિવરી / વજન:' : 'Delivery & Weighment:'}</span>
                        <strong className="pr-val">
                          {activeProposalMsg.dealProposal.deliveryTerms || (lang === 'gu' ? 'ખેતર ઝાંપે ડિલિવરી' : 'Farm Gate')}
                        </strong>
                        <span className="pr-weigh">
                          {activeProposalMsg.dealProposal.paymentTerms || (lang === 'gu' ? '૨૪ કલાકમાં RTGS ચુકવણી' : '24-Hr RTGS')}
                        </span>
                      </div>
                    </div>

                    {/* Inline Counter Input */}
                    {showCounterInput && (
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', margin: '10px 0', flexWrap: 'wrap' }}>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={formatDigits(counterEditRate, lang === 'gu')}
                          onChange={(e) => setCounterEditRate(cleanNumericInput(e.target.value, true))}
                          placeholder={lang === 'gu' ? 'તમારો ભાવ ₹/મણ લખો' : 'Your counter ₹/20kg'}
                          style={{ padding: '7px 12px', borderRadius: '6px', border: '1px solid #15803d', flex: '1 1 160px', minWidth: 0 }}
                        />
                        <button type="button" className="pr-btn-accept" onClick={() => handleProposalAction('counter', counterEditRate)}>
                          {lang === 'gu' ? 'કાઉન્ટર મોકલો' : 'Send Counter'}
                        </button>
                        <button type="button" className="pr-btn-reject" onClick={() => setShowCounterInput(false)}>
                          ✕
                        </button>
                      </div>
                    )}

                    {/* Decision Buttons (Only when Pending or Countered) */}
                    {['Pending', 'Countered'].includes(activeProposalMsg.dealProposal.status) && (
                      <div className="pr-actions-row">
                        <button type="button" className="pr-btn-reject" onClick={() => handleProposalAction('reject')}>
                          ✕ {lang === 'gu' ? 'નામંજૂર' : 'Reject'}
                        </button>
                        <button
                          type="button"
                          className="pr-btn-counter"
                          onClick={() => {
                            setCounterEditRate(String(activeBid20 + 20));
                            setShowCounterInput(true);
                          }}
                        >
                          ⇄ {lang === 'gu' ? 'સામે નવો ભાવ આપો' : 'Counter Offer'}
                        </button>
                        <button type="button" className="pr-btn-accept" onClick={() => handleProposalAction('accept')}>
                          ✓ {lang === 'gu' ? 'ઑફર સ્વીકારો' : 'Accept Deal'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Chat Messages Stream */}
                <div className="fm-messages-stream">
                  {loadingMsgs ? (
                    <div style={{ textAlign: 'center', padding: '1rem', color: '#64748b' }}>
                      {lang === 'gu' ? 'સંદેશાઓ લોડ થઈ રહ્યા છે...' : 'Loading messages...'}
                    </div>
                  ) : (
                    messages.map((msg) => {
                      if (msg.isSystem) {
                        return (
                          <div key={msg._id} className="msg-system-bubble">
                            <span>{localizeDealMessage(msg.text, lang)}</span>
                            <span className="msg-sys-time">
                              {formatChatTime(msg.createdAt, lang === 'gu')}
                            </span>
                          </div>
                        );
                      }

                      const senderId = String(msg.sender?._id || msg.sender || '');
                      const isMine = senderId === String(user?._id);

                      return (
                        <div key={msg._id} className={`msg-bubble-wrap ${isMine ? 'farmer' : 'trader'}`}>
                          <div className="msg-bubble">
                            <span className="msg-sender-name">
                              {isMine
                                ? (lang === 'gu' ? 'તમે (ખેડૂત)' : 'You (Farmer)')
                                : (lang === 'gu'
                                    ? (msg.sender?.companyName || msg.sender?.name || 'વેપારી')
                                    : (msg.sender?.companyNameEn || msg.sender?.nameEn || msg.sender?.name || 'Trader'))}
                            </span>
                            {msg.image && (
                              <img
                                src={resolveMediaUrl(msg.image)}
                                alt="attachment"
                                style={{ maxWidth: '220px', borderRadius: '8px', margin: '6px 0', display: 'block' }}
                              />
                            )}
                            {msg.text && <p className="msg-text">{localizeDealMessage(msg.text, lang)}</p>}
                            <span className="msg-time">
                              {formatChatTime(msg.createdAt, lang === 'gu')}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={streamEndRef} />
                </div>

                {/* Quick Counter Chips */}
                {activeBid20 > 0 && (
                  <div className="fm-quick-counter-bar">
                    <span className="qc-label">{lang === 'gu' ? 'ઝડપી કાઉન્ટર ભાવ:' : 'Quick Counter:'}</span>
                    {[15, 25, 40].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        className="qc-chip"
                        onClick={() => handleProposalAction('counter', activeBid20 + delta)}
                      >
                        {formatPrice(activeBid20 + delta, lang === 'gu')} / {lang === 'gu' ? 'મણ' : '20kg'}
                      </button>
                    ))}
                  </div>
                )}

                {lang === 'gu' && guTyping && inputText.trim() && /[A-Za-z]/.test(inputText) && (
                  <div style={{ background: '#f0fdf4', borderTop: '1px solid #bbf7d0', color: '#166534', padding: '5px 14px', fontSize: 12.5 }}>
                    ✨ <strong>ગુજરાતી સંદેશ:</strong> {transliterateToGujarati(inputText)}
                  </div>
                )}

                {/* Chat Input Form */}
                <form onSubmit={handleSendMessage} className="fm-input-bar">
                  <button
                    type="button"
                    className="btn-attach"
                    disabled={uploadingImg}
                    onClick={() => attachInputRef.current?.click()}
                    title={lang === 'gu' ? 'ફોટો અપલોડ કરો' : 'Attach crop photo'}
                  >
                    {uploadingImg ? '⏳' : '📎'}
                  </button>
                  {lang === 'gu' && (
                    <button
                      type="button"
                      onClick={() => setGuTyping((p) => !p)}
                      style={{
                        background: guTyping ? '#dcfce7' : '#f8fafc',
                        border: `1px solid ${guTyping ? '#16a34a' : '#cbd5e1'}`,
                        color: guTyping ? '#166534' : '#334155',
                        borderRadius: 8,
                        padding: '6px 10px',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {guTyping ? 'અ ગુજરાતી' : 'A Eng'}
                    </button>
                  )}
                  <input
                    type="text"
                    placeholder={
                      lang === 'gu'
                        ? guTyping
                          ? 'ગુજરાતીમાં લખો (દા.ત. ha bhav manjur che)...'
                          : 'સંદેશ લખો...'
                        : 'Type message...'
                    }
                    value={inputText}
                    onChange={(e) => handleInputTyping(e.target.value)}
                    className="fm-chat-input"
                  />
                  <button type="submit" className="btn-send" disabled={sending || !inputText.trim()}>
                    {sending ? '...' : (lang === 'gu' ? 'મોકલો →' : 'Send →')}
                  </button>
                </form>

              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FarmerMessagesPage;
