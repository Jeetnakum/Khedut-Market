import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { formatDigits, formatPrice, formatNumber } from '../../utils/numberUtils';
import { GUJARAT_DISTRICTS, getDistrictLabel, getTalukaLabel, getApmcYardLabel } from '../../data/gujaratLocations';
import { getMyCrops, updateCropStatus, deleteCrop } from '../../services/api';
import {
  resolveMediaUrl,
  getCropCategoryFallbackImg,
  formatShortInr,
  getWeightUnitLabel,
  getPackagingLabel,
  convertToQuintals,
  convertToMaunds,
  translateStatus,
  translateGrade,
} from '../../utils/cropConstants';
import toast from 'react-hot-toast';
import './MyCropsPage.css';

const MyCropsPage = () => {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [crops, setCrops] = useState([]);
  const [counts, setCounts] = useState({ all: 0, active: 0, negotiating: 0, paused: 0, draft: 0, sold: 0 });
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('all'); // active, negotiating, sold, draft, all
  const [searchTerm, setSearchTerm] = useState('');
  const [mandiFilter, setMandiFilter] = useState('all');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [busyId, setBusyId] = useState(null);

  const fetchCrops = useCallback(async () => {
    try {
      const res = await getMyCrops();
      if (res.data?.success) {
        setCrops(res.data.crops || []);
        setCounts(res.data.counts || { all: 0, active: 0, negotiating: 0, paused: 0, draft: 0, sold: 0 });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'પાકની યાદી લોડ થઈ શકી નથી' : 'Failed to load crops'));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    let active = true;
    getMyCrops()
      .then((res) => {
        if (!active || !res.data?.success) return;
        setCrops(res.data.crops || []);
        setCounts(res.data.counts || { all: 0, active: 0, negotiating: 0, paused: 0, draft: 0, sold: 0 });
      })
      .catch(() => { })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const stats = useMemo(() => {
    const activeStock = Number(
      crops
        .filter((c) => ['Active', 'In Negotiation'].includes(c.status))
        .reduce((s, c) => s + convertToQuintals(c.remainingQuantity ?? c.quantity ?? 0, c.quantityUnit), 0)
        .toFixed(2)
    );
    const totalViews = crops.reduce((s, c) => s + Number(c.views || 0), 0);
    const activeOffers = crops
      .filter((c) => c.status !== 'Sold')
      .reduce((s, c) => s + Number(c.offersCount || 0), 0);
    const soldValue = Math.round(
      crops
        .filter((c) => c.status === 'Sold')
        .reduce(
          (s, c) =>
            s + convertToMaunds(c.quantity || 0, c.quantityUnit) * Number(c.soldPricePer20kg || c.pricePer20kg || 0),
          0
        )
    );
    return { activeStock, totalViews, activeOffers, soldValue };
  }, [crops]);

  const filteredCrops = useMemo(() => {
    let list = [...crops];

    if (activeTab === 'active') list = list.filter((c) => c.status === 'Active');
    else if (activeTab === 'negotiating') list = list.filter((c) => c.status === 'In Negotiation');
    else if (activeTab === 'sold') list = list.filter((c) => c.status === 'Sold');
    else if (activeTab === 'draft') list = list.filter((c) => c.status === 'Draft' || c.status === 'Paused');

    if (mandiFilter !== 'all') {
      list = list.filter(
        (c) =>
          (c.district || '').toLowerCase().includes(mandiFilter.toLowerCase()) ||
          (c.stockLocation || '').toLowerCase().includes(mandiFilter.toLowerCase())
      );
    }
    if (gradeFilter !== 'all') {
      list = list.filter((c) => (c.grade || '').toLowerCase().includes(gradeFilter.toLowerCase()));
    }
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      list = list.filter(
        (c) =>
          (c.title || '').toLowerCase().includes(q) ||
          (c.titleGu || '').toLowerCase().includes(q) ||
          (c.variety || '').toLowerCase().includes(q) ||
          (c.lotId || '').toLowerCase().includes(q)
      );
    }

    if (sortBy === 'price_high') {
      list.sort((a, b) => (b.pricePer20kg || 0) - (a.pricePer20kg || 0));
    } else if (sortBy === 'views') {
      list.sort((a, b) => (b.views || 0) - (a.views || 0));
    } else {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return list;
  }, [crops, activeTab, mandiFilter, gradeFilter, searchTerm, sortBy]);

  const handleShareWhatsApp = (crop) => {
    const isGu = lang === 'gu';
    const title = isGu ? (crop.titleGu || crop.title) : crop.title;
    const rate = crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5);
    const unitLabel = getWeightUnitLabel(crop.quantityUnit, lang);
    const packLabel = getPackagingLabel(crop.packagingType, lang, true);
    const shareUrl = `${window.location.origin}/listings/${crop._id}`;
    const distLabel = getDistrictLabel(crop.district || '', lang);
    const talLabel = crop.taluka ? getTalukaLabel(crop.taluka, crop.district, lang) : '';
    const vilLabel = isGu ? (crop.villageGu || crop.village) : crop.village;
    const locStr = [vilLabel || talLabel, distLabel].filter(Boolean).join(', ');
    const mapLine =
      crop.coordinates?.lat && crop.coordinates?.lng
        ? `\n${isGu ? 'ખેતર GPS નકશો:' : 'Farm GPS Map:'} https://www.google.com/maps?q=${crop.coordinates.lat},${crop.coordinates.lng}`
        : '';
    const surveyLine = crop.surveyNo
      ? ` (${isGu ? `સર્વે નં. ${formatDigits(crop.surveyNo, true)}` : `Survey ${crop.surveyNo}`})`
      : '';
    const msg = isGu
      ? `કિસાન બજાર પાક લિસ્ટિંગ: ${title} (${crop.lotId || ''})\nજથ્થો: ${formatDigits(crop.quantity, true)} ${unitLabel} (${packLabel})\nઅપેક્ષિત ભાવ: ${formatPrice(rate, true)}/મણ\nસ્થળ: ${locStr}${surveyLine}${mapLine}\nલિંક: ${shareUrl}`
      : `KisanBazaar Crop Listing: ${title} (${crop.lotId || ''})\nQuantity: ${crop.quantity} ${unitLabel} (${packLabel})\nExpected Rate: ₹${rate}/20kg\nLocation: ${locStr}${surveyLine}${mapLine}\nLink: ${shareUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleStatusChange = async (crop, nextStatus) => {
    try {
      setBusyId(crop._id);
      await updateCropStatus(crop._id, nextStatus);
      toast.success(
        nextStatus === 'Sold'
          ? (lang === 'gu' ? `${crop.titleGu || crop.title} વેચાઈ ગયો તરીકે માર્ક થયો! ✓` : `${crop.title} marked as Sold! ✓`)
          : nextStatus === 'Active'
            ? (lang === 'gu' ? 'પાક લાઈવ બજારમાં સક્રિય થયો! 🎉' : 'Listing is now Active! 🎉')
            : (lang === 'gu' ? 'લિસ્ટિંગ સ્ટેટસ અપડેટ થયું' : 'Status updated')
      );
      await fetchCrops();
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'અપડેટ કરવામાં ભૂલ' : 'Failed to update status'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCrop = async (crop) => {
    const ok = window.confirm(
      lang === 'gu'
        ? `શું તમે ખરેખર "${crop.titleGu || crop.title}" ડિલીટ કરવા માંગો છો?`
        : `Delete listing "${crop.title}" permanently?`
    );
    if (!ok) return;
    try {
      setBusyId(crop._id);
      await deleteCrop(crop._id);
      toast.success(lang === 'gu' ? 'લિસ્ટિંગ ડિલીટ થઈ ગઈ' : 'Listing deleted');
      await fetchCrops();
    } catch (err) {
      toast.error(err.response?.data?.message || (lang === 'gu' ? 'ડિલીટ થઈ શક્યું નહીં' : 'Delete failed'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadReceipt = (crop) => {
    const isGu = lang === 'gu';
    const rate = crop.soldPricePer20kg || crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5);
    const maunds = Number(convertToMaunds(crop.quantity || 0, crop.quantityUnit).toFixed(2));
    const unitLabel = getWeightUnitLabel(crop.quantityUnit, lang);
    const total = Math.round(maunds * rate);
    const farmerDisplay = isGu ? (user?.name || user?.nameEn || '') : (user?.nameEn || user?.name || '');
    const cropTitle = isGu ? (crop.titleGu || crop.title) : crop.title;
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${isGu ? 'વેચાણ પાવતી' : 'Receipt'} ${crop.receiptId || crop.lotId}</title>
    <style>body{font-family:Arial,sans-serif;padding:30px;color:#0f172a} .card{max-width:600px;margin:auto;border:2px solid #15803d;border-radius:12px;padding:24px} h2{color:#15803d;margin-top:0} table{width:100%;border-collapse:collapse;margin-top:16px} td{padding:8px 4px;border-bottom:1px solid #e2e8f0}</style></head>
    <body><div class="card"><h2>${isGu ? 'કિસાન બજાર APMC ડિજિટલ વેચાણ પાવતી' : 'KisanBazaar APMC Digital Sale Receipt'}</h2>
    <p><strong>${isGu ? 'પાવતી આઈડી:' : 'Receipt ID:'}</strong> ${crop.receiptId || '#APMC-PAY'} | <strong>${isGu ? 'લોટ નં:' : 'Lot ID:'}</strong> ${crop.lotId}</p>
    <table>
      <tr><td>${isGu ? 'ખેડૂત:' : 'Farmer:'}</td><td><strong>${farmerDisplay} (${user?.farmerId || ''})</strong></td></tr>
      <tr><td>${isGu ? 'પાક:' : 'Crop:'}</td><td><strong>${cropTitle} (${translateGrade(crop.grade, lang)})</strong></td></tr>
      <tr><td>${isGu ? 'જથ્થો:' : 'Quantity:'}</td><td><strong>${formatDigits(crop.quantity, isGu)} ${unitLabel} (${formatDigits(maunds, isGu)} ${isGu ? 'મણ' : 'Maunds'})</strong></td></tr>
      <tr><td>${isGu ? 'અંતિમ ભાવ:' : 'Final Rate:'}</td><td><strong>${formatPrice(rate, isGu)} / ${isGu ? '૨૦ કિગ્રા (મણ)' : '20kg'}</strong></td></tr>
      <tr><td>${isGu ? 'કુલ રકમ:' : 'Total Settlement:'}</td><td><strong>${formatPrice(total, isGu)}</strong></td></tr>
      <tr><td>${isGu ? 'તારીખ:' : 'Date:'}</td><td>${formatDigits(new Date(crop.soldAt || crop.updatedAt).toLocaleDateString(isGu ? 'gu-IN' : 'en-IN'), isGu)}</td></tr>
    </table></div></body></html>`;
    const win = window.open('', '_blank', 'width=700,height=600');
    if (win) {
      win.document.write(html);
      win.document.close();
      win.print();
    }
  };

  const statusClass = (status) => {
    if (status === 'Active') return 'active';
    if (status === 'In Negotiation') return 'negotiating';
    if (status === 'Sold') return 'sold';
    return 'paused';
  };

  return (
    <div className="my-crops-page">
      <div className="mc-container">

        {/* 1. Header Bar */}
        <div className="mc-header-card">
          <div className="mc-header-left">
            <div className="mc-tag-badge">
              🌾 {lang === 'gu' ? 'ખેડૂત લિસ્ટિંગ મેનેજમેન્ટ' : 'Farmer Stock Desk'}
            </div>
            <h1 className="mc-page-title">
              {lang === 'gu' ? 'મારા મુકેલા તમામ પાકની યાદી' : 'My Crop Listings'}
            </h1>
            <p className="mc-page-subtitle">
              {lang === 'gu'
                ? 'તમે વેચવા મૂકેલા પાકનું સીધું સંચાલન કરો. નવા વેપારીઓ સાથે વાતચીત કરો, વ્હોટ્સએપ પર શેર કરી ઝડપથી ઓર્ડર મેળવો અને ઊંચા બજાર ભાવ મેળવો.'
                : 'Directly manage your live stock. Chat with verified buyers, share on WhatsApp for instant bids, and secure highest mandi prices.'}
            </p>
          </div>

          <div className="mc-header-right">
            <Link to="/farmer/add-crop" className="mc-btn-add-crop">
              ⊕ {lang === 'gu' ? 'નવો પાક ઉમેરો' : '+ Add New Crop'}
            </Link>
          </div>
        </div>

        {/* Sub-bar with APMC and Payment status */}
        <div className="mc-sub-status-bar">
          <div className="mss-item">
            <span className="dot green">●</span>
            <span>{getApmcYardLabel(user?.primaryApmc, user?.district || 'Rajkot', lang)}</span>
          </div>
          <div className="mss-item">
            <span className="dot green">●</span>
            <span>
              {user?.bankAccount?.accountNumber
                ? (lang === 'gu' ? 'પેમેન્ટ ખાતું: સક્રિય (ડાયરેક્ટ બેંક એસ્ક્રો)' : 'Payment Account: Active (Direct Bank Escrow)')
                : (lang === 'gu' ? 'પ્રોફાઇલમાં બેંક ખાતું ઉમેરી શકો છો' : 'Bank Account Ready to Configure')}
            </span>
          </div>
        </div>

        {/* 2. 4 Real Stat Badges Row */}
        <div className="mc-stats-grid">
          <div className="mc-stat-badge-box">
            <span className="sb-icon">📦</span>
            <div className="sb-text">
              <span className="sb-label">{lang === 'gu' ? 'કુલ સક્રિય સ્ટોક' : 'Active Stock'}</span>
              <strong className="sb-val">{formatDigits(stats.activeStock, lang === 'gu')} {lang === 'gu' ? 'ક્વિન્ટલ' : 'Qtl'}</strong>
            </div>
          </div>

          <div className="mc-stat-badge-box">
            <span className="sb-icon">👁️</span>
            <div className="sb-text">
              <span className="sb-label">{lang === 'gu' ? 'કુલ વેરિફાઇડ વ્યુઝ' : 'Verified Views'}</span>
              <strong className="sb-val">{formatNumber(stats.totalViews, lang === 'gu')} {lang === 'gu' ? 'વ્યૂઝ' : 'Views'}</strong>
            </div>
          </div>

          <div className="mc-stat-badge-box">
            <span className="sb-icon">📬</span>
            <div className="sb-text">
              <span className="sb-label">{lang === 'gu' ? 'મળેલી ઑફર્સ' : 'Offers Received'}</span>
              <strong className="sb-val text-green-bold">{formatDigits(stats.activeOffers, lang === 'gu')} {lang === 'gu' ? 'ઑફર્સ' : 'Offers'}</strong>
            </div>
          </div>

          <div className="mc-stat-badge-box">
            <span className="sb-icon">💰</span>
            <div className="sb-text">
              <span className="sb-label">{lang === 'gu' ? 'વેચાયેલ કુલ મૂલ્ય' : 'Total Sold Value'}</span>
              <strong className="sb-val">{formatShortInr(stats.soldValue, lang === 'gu')}</strong>
            </div>
          </div>
        </div>

        {/* 3. Status Tabs */}
        <div className="mc-tabs-row">
          <button
            type="button"
            className={`mc-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            📋 {lang === 'gu' ? 'તમામ' : 'All Listings'} <span className="tab-count">{formatDigits(counts.all, lang === 'gu')}</span>
          </button>
          <button
            type="button"
            className={`mc-tab-btn ${activeTab === 'active' ? 'active' : ''}`}
            onClick={() => setActiveTab('active')}
          >
            🌾 {lang === 'gu' ? 'સક્રિય પાક' : 'Active'} <span className="tab-count">{formatDigits(counts.active, lang === 'gu')}</span>
          </button>
          <button
            type="button"
            className={`mc-tab-btn ${activeTab === 'negotiating' ? 'active' : ''}`}
            onClick={() => setActiveTab('negotiating')}
          >
            💬 {lang === 'gu' ? 'વાતચીત ચાલુ' : 'In Negotiation'} <span className="tab-count orange">{formatDigits(counts.negotiating, lang === 'gu')}</span>
          </button>
          <button
            type="button"
            className={`mc-tab-btn ${activeTab === 'draft' ? 'active' : ''}`}
            onClick={() => setActiveTab('draft')}
          >
            📝 {lang === 'gu' ? 'ડ્રાફ્ટ / હોલ્ડ' : 'Draft / Paused'} <span className="tab-count gray">{formatDigits((counts.draft || 0) + (counts.paused || 0), lang === 'gu')}</span>
          </button>
          <button
            type="button"
            className={`mc-tab-btn ${activeTab === 'sold' ? 'active' : ''}`}
            onClick={() => setActiveTab('sold')}
          >
            ✓ {lang === 'gu' ? 'વેચાઈ ગયો' : 'Sold'} <span className="tab-count gray">{formatDigits(counts.sold, lang === 'gu')}</span>
          </button>
        </div>

        {/* 4. Search & Filter Bar */}
        <div className="mc-filter-toolbar">
          <div className="mc-search-box">
            <input
              type="text"
              placeholder={lang === 'gu' ? 'પાકનું નામ, જાત અથવા લોટ નંબર શોધો...' : 'Search crop name, variety, or lot ID...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="mc-search-input"
            />
            <button type="button" className="mc-search-mic">🔍</button>
          </div>

          <div className="mc-select-group">
            <select value={mandiFilter} onChange={(e) => setMandiFilter(e.target.value)} className="mc-filter-select">
              <option value="all">{lang === 'gu' ? 'બધા APMC યાર્ડ (૩૩ જિલ્લા)' : 'All APMC Yards (33 Districts)'}</option>
              {GUJARAT_DISTRICTS.map((d) => (
                <option key={d.district} value={d.district.toLowerCase()}>
                  {lang === 'gu' ? (d.apmcGu || `${d.gu} APMC યાર્ડ`) : (d.apmcEn || `${d.district} APMC`)}
                </option>
              ))}
            </select>

            <select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)} className="mc-filter-select">
              <option value="all">{lang === 'gu' ? 'ગુણવત્તા: બધી' : 'Grade: All'}</option>
              <option value="Grade A">{lang === 'gu' ? 'ગ્રેડ A (ઉત્તમ)' : 'Grade A (Premium)'}</option>
              <option value="Grade B">{lang === 'gu' ? 'ગ્રેડ B (મધ્યમ)' : 'Grade B (Medium)'}</option>
            </select>

            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="mc-filter-select">
              <option value="newest">{lang === 'gu' ? 'નવા મુકેલા પહેલા' : 'Newest First'}</option>
              <option value="price_high">{lang === 'gu' ? 'ભાવ: ઊંચા થી નીચા' : 'Price: High to Low'}</option>
              <option value="views">{lang === 'gu' ? 'સૌથી વધુ વ્યૂઝ' : 'Most Viewed'}</option>
            </select>

            <button
              type="button"
              className="mc-btn-refresh"
              onClick={() => {
                fetchCrops();
                toast.success(lang === 'gu' ? 'ડેટાબેઝમાંથી તાજી યાદી આવી ગઈ' : 'Synced latest crops from MongoDB');
              }}
            >
              ↻
            </button>
          </div>
        </div>

        {/* 5. Crops Cards List */}
        {loading ? (
          <div className="mc-crop-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
            {lang === 'gu' ? 'તમારા પાક લોડ થઈ રહ્યા છે...' : 'Loading your crop listings from MongoDB...'}
          </div>
        ) : filteredCrops.length === 0 ? (
          <div className="mc-crop-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>
              {lang === 'gu' ? 'કોઈ પાક મળ્યો નથી' : 'No crop listings found'}
            </h3>
            <p style={{ color: '#64748b', marginBottom: '1rem' }}>
              {lang === 'gu'
                ? 'તમારો નવો પાક ઉમેરીને સીધા ગુજરાતના વેપારીઓ પાસેથી ભાવ મંગાવો.'
                : 'Add your first crop listing to start receiving direct bids from Gujarat traders.'}
            </p>
            <Link to="/farmer/add-crop" className="mc-btn-add-crop" style={{ display: 'inline-block' }}>
              ⊕ {lang === 'gu' ? '+ નવો પાક ઉમેરો' : '+ Add New Crop'}
            </Link>
          </div>
        ) : (
          <div className="mc-cards-list">
            {filteredCrops.map((crop) => {
              const rate20 = crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5);
              const thumbUrl = resolveMediaUrl(crop.photos?.[0], getCropCategoryFallbackImg(crop.category));
              const cls = statusClass(crop.status);
              const traderDisplay =
                lang === 'gu'
                  ? (crop.highestOffer?.trader?.companyName || crop.highestOffer?.trader?.name || '')
                  : (crop.highestOffer?.trader?.companyNameEn || crop.highestOffer?.trader?.nameEn || crop.highestOffer?.trader?.name || '');

              return (
                <div key={crop._id} className="mc-crop-card">
                  <div className="mc-card-top-row">
                    {/* Left Thumbnail with Grade */}
                    <div className="mc-thumb-wrap">
                      <img
                        src={thumbUrl}
                        alt={crop.titleGu || crop.title}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = getCropCategoryFallbackImg(crop.category);
                        }}
                      />
                      <span className={`mc-card-status-badge ${cls}`}>
                        {crop.status === 'Active' && (lang === 'gu' ? '● સક્રિય' : '● Active')}
                        {crop.status === 'In Negotiation' && (lang === 'gu' ? '💬 વાતચીત ચાલુ' : '💬 In Negotiation')}
                        {crop.status === 'Sold' && (lang === 'gu' ? '✓ વેચાઈ ગયો' : '✓ Sold')}
                        {(crop.status === 'Paused' || crop.status === 'Draft') && `⏸ ${translateStatus(crop.status, lang)}`}
                      </span>
                      <span className="mc-grade-pill">{translateGrade(crop.grade || 'Grade A', lang)}</span>
                    </div>

                    {/* Center Main Info */}
                    <div className="mc-card-center-info">
                      <div className="mc-lot-strip">
                        <span className="mc-lot-id">{crop.lotId}</span>
                        <span className="mc-dot-sep">•</span>
                        <span className="mc-mandi-tag">
                          🏛️ {getDistrictLabel(crop.district, lang)}{' '}
                          {crop.taluka ? `(${getTalukaLabel(crop.taluka, crop.district, lang)})` : ''}
                        </span>
                        {crop.packagingType && (
                          <>
                            <span className="mc-dot-sep">•</span>
                            <span className="mc-mandi-tag">📦 {getPackagingLabel(crop.packagingType, lang, true)}</span>
                          </>
                        )}
                        {crop.coordinates?.lat && crop.coordinates?.lng && (
                          <>
                            <span className="mc-dot-sep">•</span>
                            <a
                              href={`https://www.google.com/maps?q=${crop.coordinates.lat},${crop.coordinates.lng}`}
                              target="_blank"
                              rel="noreferrer"
                              className="mc-mandi-tag"
                              style={{ color: '#15803d', fontWeight: 700, textDecoration: 'underline' }}
                            >
                              📍 {crop.surveyNo ? (lang === 'gu' ? `સર્વે ${formatDigits(crop.surveyNo, true)}` : `Survey ${crop.surveyNo}`) : 'GPS'} ↗
                            </a>
                          </>
                        )}
                        <span className="mc-date-tag">
                          ⏱️ {formatDigits(new Date(crop.createdAt).toLocaleDateString(lang === 'gu' ? 'gu-IN' : 'en-IN'), lang === 'gu')}
                        </span>
                      </div>

                      <h2 className="mc-crop-title">{lang === 'gu' ? (crop.titleGu || crop.title) : crop.title}</h2>
                      <p className="mc-crop-desc">
                        {lang === 'gu' ? (crop.descriptionGu || crop.description || crop.variety) : (crop.description || crop.variety)}
                      </p>

                      {/* 4 Key Metrics Grid */}
                      <div className="mc-metrics-row">
                        <div className="mc-m-col">
                          <span className="mc-m-label">{lang === 'gu' ? 'જથ્થો' : 'Quantity'}</span>
                          <strong className="mc-m-val">
                            {formatDigits(crop.remainingQuantity ?? crop.quantity, lang === 'gu')}{' '}
                            {getWeightUnitLabel(crop.quantityUnit, lang)}
                          </strong>
                        </div>

                        <div className="mc-m-col">
                          <span className="mc-m-label">{lang === 'gu' ? 'અપેક્ષિત ભાવ' : 'Expected Rate'}</span>
                          <strong className="mc-m-val text-green-bold">
                            {formatPrice(rate20, lang === 'gu')} {lang === 'gu' ? '/ મણ' : '/ 20kg'}
                          </strong>
                        </div>

                        <div className="mc-m-col">
                          <span className="mc-m-label">{lang === 'gu' ? 'વ્યૂઝ' : 'Views'}</span>
                          <strong className="mc-m-val">{formatDigits(crop.views || 0, lang === 'gu')}</strong>
                        </div>

                        <div className="mc-m-col">
                          <span className="mc-m-label">{lang === 'gu' ? 'ઓફર્સ' : 'Offers'}</span>
                          <span className={`mc-offers-pill ${crop.status === 'In Negotiation' ? 'orange' : 'green'}`}>
                            {formatDigits(crop.offersCount || 0, lang === 'gu')} {lang === 'gu' ? 'ઑફર્સ' : 'Offers'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons Row */}
                  <div className="mc-card-actions-bar">
                    <div className="mc-ca-left">
                      {crop.status !== 'Sold' && (
                        <button
                          type="button"
                          className="mc-btn-whatsapp"
                          onClick={() => handleShareWhatsApp(crop)}
                        >
                          <span className="wa-icon">📱</span> {lang === 'gu' ? 'WhatsApp પર શેર કરો' : 'Share on WhatsApp'}
                        </button>
                      )}

                      {(crop.status === 'Active' || crop.status === 'In Negotiation') && (
                        <button
                          type="button"
                          className={crop.status === 'In Negotiation' ? 'mc-btn-chat' : 'mc-btn-offers'}
                          onClick={() => navigate('/farmer/messages')}
                        >
                          {crop.status === 'In Negotiation'
                            ? (lang === 'gu' ? '💬 ચેટ / વાતચીત જુઓ' : '💬 View Chat & Counter')
                            : (lang === 'gu' ? `📬 ઓફર્સ જુઓ (${formatDigits(crop.offersCount || 0, true)})` : `📬 View Offers (${crop.offersCount || 0})`)}
                        </button>
                      )}

                      {(crop.status === 'Draft' || crop.status === 'Paused') && (
                        <button
                          type="button"
                          className="mc-btn-offers"
                          disabled={busyId === crop._id}
                          onClick={() => handleStatusChange(crop, 'Active')}
                        >
                          ▶ {lang === 'gu' ? 'લાઈવ પબ્લિશ કરો' : 'Activate & Publish'}
                        </button>
                      )}

                      {crop.status === 'Sold' && (
                        <>
                          <button
                            type="button"
                            className="mc-btn-receipt"
                            onClick={() => handleDownloadReceipt(crop)}
                          >
                            📄 {lang === 'gu' ? 'વેચાણ પાવતી ડાઉનલોડ' : 'Download Receipt'}
                          </button>
                          <button
                            type="button"
                            className="mc-btn-relist"
                            onClick={() => navigate('/farmer/add-crop')}
                          >
                            ↻ {lang === 'gu' ? 'ફરી લિસ્ટ કરો' : 'Relist Stock'}
                          </button>
                        </>
                      )}
                    </div>

                    <div className="mc-ca-right">
                      {crop.status !== 'Sold' && (
                        <>
                          <Link to={`/farmer/edit-crop/${crop._id}`} className="mc-btn-edit">
                            ✏️ {lang === 'gu' ? 'એડિટ કરો' : 'Edit Listing'}
                          </Link>
                          <button
                            type="button"
                            className="mc-btn-mark-sold"
                            disabled={busyId === crop._id}
                            onClick={() => handleStatusChange(crop, 'Sold')}
                          >
                            ✓ {lang === 'gu' ? 'વેચાઈ ગયો' : 'Mark Sold'}
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="mc-btn-more"
                        disabled={busyId === crop._id}
                        onClick={() => handleDeleteCrop(crop)}
                        title={lang === 'gu' ? 'લિસ્ટિંગ ડિલીટ કરો' : 'Delete listing'}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  {/* Highest Real Offer Banner */}
                  {crop.highestOffer && crop.status !== 'Sold' && (
                    <div className={`mc-card-banner ${crop.status === 'In Negotiation' ? 'orange-banner' : 'green-banner'}`}>
                      <span>
                        ⭐ <strong>{lang === 'gu' ? 'સૌથી ઊંચી ઑફર:' : 'Highest Bid:'}</strong>{' '}
                        {formatPrice(crop.highestOffer.bidPer20kg, lang === 'gu')}/{lang === 'gu' ? 'મણ' : '20kg'}{' '}
                        {traderDisplay ? `(${traderDisplay})` : ''}
                      </span>
                      <Link to="/farmer/messages" className="banner-link">
                        {lang === 'gu' ? 'ડીલ રૂમમાં નિર્ણય લો →' : 'Open Deal Room →'}
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* 6. Summary Footer */}
        <div className="mc-pagination-bar">
          <span className="pg-count-text">
            {lang === 'gu'
              ? `કુલ ${formatDigits(counts.all, true)} માંથી ${formatDigits(filteredCrops.length, true)} પાક દર્શાવ્યા છે`
              : `Showing ${filteredCrops.length} of ${counts.all} crops`}
          </span>
        </div>

        {/* 7. Bottom Help Banner */}
        <div className="mc-support-banner">
          <div className="sb-inner-left">
            <span className="sb-big-icon">📞</span>
            <div>
              <h3 className="sb-title">
                {lang === 'gu' ? 'પાકના સારા ભાવ મેળવવામાં મુશ્કેલી પડે છે?' : 'Difficulty getting right prices for your crops?'}
              </h3>
              <p className="sb-desc">
                {lang === 'gu'
                  ? 'અમારા જિલ્લા APMC સહાયક ખેડૂત મિત્ર સાથે નિઃશુલ્ક વાત કરો. અમે તમને યોગ્ય વેપારી સામે લાઈવ સોદો કરવામાં મદદ કરીશું.'
                  : 'Speak with our dedicated APMC district agri-officer for free. We help you negotiate directly with verified millers.'}
              </p>
            </div>
          </div>
          <a href="tel:1800543388" className="sb-btn-tollfree">
            📞 {lang === 'gu' ? 'ટોલ-ફ્રી: ૧૮૦૦-૫૪૩-૩૮૮' : 'Toll-Free: 1800-543-388'}
          </a>
        </div>

      </div>
    </div>
  );
};

export default MyCropsPage;
