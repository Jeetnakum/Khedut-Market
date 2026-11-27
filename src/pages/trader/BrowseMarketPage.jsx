import { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { formatNumber, formatPrice, formatDigits } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import traderService from '../../services/traderService';
import './BrowseMarketPage.css';

const BrowseMarketPage = () => {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const { user } = useAuth();
  const isGu = lang === 'gu';

  // Load crops from traderService
  const [crops, setCrops] = useState(() => traderService.getCrops());
  const [watchlist, setWatchlist] = useState(() => traderService.getWatchlist());

  useEffect(() => {
    setCrops(traderService.getCrops());
    setWatchlist(traderService.getWatchlist());
  }, [lang]);

  // Filter States - Default completely clear so all crops are visible
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMinVolume, setSelectedMinVolume] = useState(''); // Empty by default to show all crops
  const [certifications, setCertifications] = useState({
    land712: false,
    moistureLab: false,
    npopOrganic: false,
    singleFarm: false,
  });
  const [harvestDate, setHarvestDate] = useState('all'); // all, 15days, month, godown
  const [districts, setDistricts] = useState({
    Rajkot: false,
    Gondal: false,
    Jamnagar: false,
    Mehsana: false,
    Amreli: false,
    Banaskantha: false,
  });
  const [weighment, setWeighment] = useState({
    farm: false,
    apmc: false,
  });
  const [sortBy, setSortBy] = useState('qty_desc'); // qty_desc, price_asc, price_desc, latest

  // Quick Offer Modal
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [quickOfferPrice, setQuickOfferPrice] = useState(1700);
  const [quickVolume, setQuickVolume] = useState(350);

  // Toggle watchlist helper
  const handleToggleBookmark = (crop) => {
    const isSaved = traderService.isInWatchlist(crop.id);
    if (isSaved) {
      traderService.removeFromWatchlist(crop.id);
      setWatchlist(traderService.getWatchlist());
      toast.success(isGu ? 'વોચલિસ્ટમાંથી દૂર કર્યો' : 'Removed from Watchlist');
    } else {
      traderService.addToWatchlist(crop);
      setWatchlist(traderService.getWatchlist());
      toast.success(isGu ? '⭐ પાક વોચલિસ્ટમાં સેવ થયો!' : '⭐ Crop saved to Watchlist!');
    }
  };

  const handleResetFilters = () => {
    setSelectedMinVolume('');
    setCertifications({ land712: false, moistureLab: false, npopOrganic: false, singleFarm: false });
    setHarvestDate('all');
    setDistricts({ Rajkot: false, Gondal: false, Jamnagar: false, Mehsana: false, Amreli: false, Banaskantha: false });
    setWeighment({ farm: false, apmc: false });
    setSearchQuery('');
    setSortBy('qty_desc');
    toast.success(isGu ? 'ફિલ્ટર્સ રીસેટ કર્યા, બધા પાક ઉપલબ્ધ' : 'Filters reset, all crops displayed');
  };

  // Filter & Sort Logic
  const filteredCrops = useMemo(() => {
    let result = [...crops];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (c) =>
          c.nameGu?.toLowerCase().includes(q) ||
          c.nameEn?.toLowerCase().includes(q) ||
          c.farmer?.name?.toLowerCase().includes(q) ||
          c.farmer?.district?.toLowerCase().includes(q)
      );
    }

    // Minimum Volume
    if (selectedMinVolume) {
      const minV = Number(selectedMinVolume);
      result = result.filter((c) => (c.volumeQtl || 0) >= minV);
    }

    // Certifications
    if (certifications.npopOrganic) {
      result = result.filter((c) => c.gradeTag?.includes('Organic') || c.grade?.includes('Organic'));
    }

    // District filters if any selected
    const activeDistricts = Object.keys(districts).filter((d) => districts[d]);
    if (activeDistricts.length > 0) {
      const dGuMap = {
        Rajkot: 'રાજકોટ', Gondal: 'ગોંડલ', Jamnagar: 'જામનગર',
        Mehsana: 'મહેસાણા', Amreli: 'અમરેલી', Banaskantha: 'બનાસકાંઠા'
      };
      result = result.filter((c) =>
        activeDistricts.some((ad) => {
          const gu = dGuMap[ad] || ad;
          return (
            c.farmer?.district?.includes(ad) || c.farmer?.district?.includes(gu) ||
            c.farmer?.taluka?.includes(ad) || c.farmer?.taluka?.includes(gu) ||
            c.nameGu?.includes(ad) || c.nameGu?.includes(gu) ||
            c.nameEn?.toLowerCase().includes(ad.toLowerCase())
          );
        })
      );
    }

    // Sorting
    if (sortBy === 'qty_desc') {
      result.sort((a, b) => (b.volumeQtl || 0) - (a.volumeQtl || 0));
    } else if (sortBy === 'price_asc') {
      result.sort((a, b) => (a.farmerAskMan || 0) - (b.farmerAskMan || 0));
    } else if (sortBy === 'price_desc') {
      result.sort((a, b) => (b.farmerAskMan || 0) - (a.farmerAskMan || 0));
    } else if (sortBy === 'latest') {
      result.sort((a, b) => (a.daysListed || 0) - (b.daysListed || 0));
    }

    return result;
  }, [crops, searchQuery, selectedMinVolume, certifications, districts, sortBy]);

  const handleOpenQuickOffer = (crop) => {
    setSelectedCrop(crop);
    setQuickOfferPrice(crop.farmerAskMan ? crop.farmerAskMan - 20 : 1700);
    setQuickVolume(crop.volumeQtl || 350);
    setShowOfferModal(true);
  };

  const handleSubmitQuickOffer = (e) => {
    e.preventDefault();
    if (selectedCrop) {
      traderService.createDealOffer({
        cropId: selectedCrop.id,
        lotId: `#${selectedCrop.id}`,
        cropGu: selectedCrop.nameGu,
        cropEn: selectedCrop.nameEn,
        commodity: selectedCrop.commodity,
        grade: selectedCrop.grade,
        volumeQtl: quickVolume,
        offerPriceMan: quickOfferPrice,
        farmerAskMan: selectedCrop.farmerAskMan,
        farmer: selectedCrop.farmer,
      });
      setShowOfferModal(false);
      toast.success(
        isGu
          ? `✅ ઑફર ₹${quickOfferPrice}/મણ સફળતાપૂર્વક મોકલાઈ!`
          : `✅ Offer of ₹${quickOfferPrice}/20kg submitted successfully!`
      );
      navigate('/buyer/messages');
    }
  };

  return (
    <div className="bmp-page">
      {/* 1. Header Banner */}
      <div className="bmp-header">
        <div className="bmp-sub-bread">
          {isGu
            ? 'B2B બલ્ક ટ્રેડિંગ પોર્ટલ / મિલર્સ અને પ્રોસેસર્સ માટે વિશેષ'
            : 'B2B Bulk Crop Procurement Engine / For Millers & Processors'}
        </div>
        <div className="bmp-title-bar">
          <div className="bmp-title-left">
            <h1 className="bmp-title">{isGu ? 'મોટા જથ્થામાં પાક બજાર' : 'Bulk Crop Marketplace'}</h1>
            <span className="bmp-tag-verified">{isGu ? 'લાઇવ વેરિફાઇડ લોટ્સ' : 'Live Verified Lots'}</span>
          </div>
          <div className="bmp-top-stats">
            <span className="bmp-stat-pill">
              {isGu ? '📦 કુલ ઉપલબ્ધ જથ્થો:' : '📦 Total Available:'} <strong>{isGu ? '૪૮,૫૦૦+ ક્વિન્ટલ' : '48,500+ Quintals'}</strong>
            </span>
            <span className="bmp-stat-pill text-green">
              {isGu ? '✓ પ્રમાણિત ખેડૂતો:' : '✓ Verified Farmers:'} <strong>{isGu ? '૭/૧૨ અને ૮-અ માન્ય' : '7/12 & 8-A Approved'}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* 2. Top Summary & Sort Strip */}
      <div className="bmp-action-strip">
        <div className="bmp-count-wrap">
          <span className="bmp-count-dot"></span>
          <strong className="bmp-count-num">{isGu ? '૩૪૮' : '348'}</strong>
          <span className="bmp-count-text">
            {isGu ? 'બલ્ક લિસ્ટિંગ્સ ઉપલબ્ધ' : 'Bulk Listings Active'}
          </span>
        </div>

        {/* Search Input Box */}
        <div className="bmp-search-box">
          <span className="bmp-sb-icon">🔍</span>
          <input
            type="text"
            placeholder={isGu ? 'પાક, ખેડૂત અથવા યાર્ડ શોધો...' : 'Search crop, farmer or mandi...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bmp-sb-input"
          />
          {searchQuery && (
            <button
              type="button"
              className="bmp-sb-clear"
              onClick={() => setSearchQuery('')}
            >
              ✕
            </button>
          )}
        </div>

        {/* Sort Dropdown */}
        <div className="bmp-sort-wrap">
          <label htmlFor="bmpSort">{isGu ? 'ક્રમ ગોઠવો:' : 'Sort By:'}</label>
          <select
            id="bmpSort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bmp-sort-select"
          >
            <option value="qty_desc">{isGu ? 'જથ્થો: વધુથી ઓછો' : 'Highest Quantity First'}</option>
            <option value="price_asc">{isGu ? 'ભાવ: ઓછાથી વધુ' : 'Price: Low to High'}</option>
            <option value="price_desc">{isGu ? 'ભાવ: વધુથી ઓછો' : 'Price: High to Low'}</option>
            <option value="latest">{isGu ? 'તાજા લિસ્ટિંગ્સ' : 'Latest Added'}</option>
          </select>
        </div>
      </div>

      {/* 3. Main Split Layout */}
      <div className="bmp-layout">
        {/* ================= LEFT SIDEBAR: FILTERS ================= */}
        <aside className="bmp-sidebar">
          <div className="bmp-sb-header">
            <h3>{isGu ? 'બલ્ક ફિલ્ટર્સ' : 'Bulk Filters'}</h3>
            <button
              type="button"
              className="bmp-btn-reset"
              onClick={handleResetFilters}
            >
              {isGu ? 'રીસેટ કરો' : 'Reset'}
            </button>
          </div>

          {/* Section 1: Bulk Quantity */}
          <div className="bmp-filter-sec">
            <h4 className="bmp-fs-title">
              {isGu ? 'જથ્થો' : 'Bulk Quantity'} <small className="text-muted">{isGu ? 'ક્વિન્ટલ' : 'Quintals'}</small>
            </h4>
            <div className="bmp-radio-group">
              <label className={`bmp-radio-item ${selectedMinVolume === '' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="volume"
                  value=""
                  checked={selectedMinVolume === ''}
                  onChange={() => setSelectedMinVolume('')}
                />
                <span className="bmp-opt-dot"></span>
                <span className="bmp-opt-text">{isGu ? 'બધા જથ્થા (બધા પાક)' : 'All Volumes (All Crops)'}</span>
              </label>

              <label className={`bmp-radio-item ${selectedMinVolume === '100' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="volume"
                  value="100"
                  checked={selectedMinVolume === '100'}
                  onChange={() => setSelectedMinVolume(selectedMinVolume === '100' ? '' : '100')}
                />
                <span className="bmp-opt-dot"></span>
                <span className="bmp-opt-text">{isGu ? '૧૦૦+ ક્વિન્ટલથી વધુ' : '100+ Quintals'}</span>
                {selectedMinVolume === '100' && (
                  <span className="bmp-opt-tag">{isGu ? 'પસંદ કરેલ' : 'Selected'}</span>
                )}
              </label>

              <label className={`bmp-radio-item ${selectedMinVolume === '250' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="volume"
                  value="250"
                  checked={selectedMinVolume === '250'}
                  onChange={() => setSelectedMinVolume(selectedMinVolume === '250' ? '' : '250')}
                />
                <span className="bmp-opt-dot"></span>
                <span className="bmp-opt-text">{isGu ? '૨૫૦+ ક્વિન્ટલ' : '250+ Quintals'}</span>
                <span className="bmp-opt-badge">{isGu ? '૧૪૪ લોટ' : '144 lots'}</span>
              </label>

              <label className={`bmp-radio-item ${selectedMinVolume === '500' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="volume"
                  value="500"
                  checked={selectedMinVolume === '500'}
                  onChange={() => setSelectedMinVolume(selectedMinVolume === '500' ? '' : '500')}
                />
                <span className="bmp-opt-dot"></span>
                <span className="bmp-opt-text">{isGu ? '૫૦૦+ ક્વિન્ટલ' : '500+ Quintals'}</span>
                <span className="bmp-opt-badge">{isGu ? '૬૮ લોટ' : '68 lots'}</span>
              </label>

              <label className={`bmp-radio-item ${selectedMinVolume === '1000' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="volume"
                  value="1000"
                  checked={selectedMinVolume === '1000'}
                  onChange={() => setSelectedMinVolume(selectedMinVolume === '1000' ? '' : '1000')}
                />
                <span className="bmp-opt-dot"></span>
                <span className="bmp-opt-text">{isGu ? '૧૦૦૦+ ક્વિન્ટલ' : '1,000+ Quintals'}</span>
                <span className="bmp-opt-badge">{isGu ? '૧૯ લોટ' : '19 lots'}</span>
              </label>
            </div>
          </div>

          {/* Section 2: Certification & Lab Testing */}
          <div className="bmp-filter-sec">
            <h4 className="bmp-fs-title">{isGu ? 'સર્ટિફિકેશન / લેબ ટેસ્ટિંગ' : 'Certification & Lab Testing'}</h4>
            <div className="bmp-checkbox-group">
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={certifications.land712}
                  onChange={(e) => setCertifications({ ...certifications, land712: e.target.checked })}
                />
                <span>{isGu ? '✓ ૭/૧૨ વેરિફાઇડ ખેડૂત' : '✓ 7/12 Land Record Verified'}</span>
              </label>
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={certifications.moistureLab}
                  onChange={(e) => setCertifications({ ...certifications, moistureLab: e.target.checked })}
                />
                <span>{isGu ? '✓ લેબ ભેજ ટેસ્ટેડ (< ૮%)' : '✓ Lab Moisture Tested (< 8%)'}</span>
              </label>
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={certifications.npopOrganic}
                  onChange={(e) => setCertifications({ ...certifications, npopOrganic: e.target.checked })}
                />
                <span>{isGu ? 'NPOP ઓર્ગેનિક સર્ટિફાઇડ' : 'NPOP Organic Certified'}</span>
              </label>
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={certifications.singleFarm}
                  onChange={(e) => setCertifications({ ...certifications, singleFarm: e.target.checked })}
                />
                <span>{isGu ? 'સિંગલ ફાર્મ લોટ' : 'Single Farm Lot'}</span>
              </label>
            </div>
          </div>

          {/* Section 3: Harvest Date */}
          <div className="bmp-filter-sec">
            <h4 className="bmp-fs-title">{isGu ? 'હાર્વેસ્ટ તારીખ' : 'Harvest Date'}</h4>
            <div className="bmp-radio-group">
              <label className="bmp-chk-item">
                <input
                  type="radio"
                  name="harvest"
                  checked={harvestDate === '15days'}
                  onChange={() => setHarvestDate('15days')}
                />
                <span>{isGu ? 'છેલ્લા ૧૫ દિવસનો તાજો પાક' : 'Fresh Harvest (Last 15 Days)'}</span>
              </label>
              <label className="bmp-chk-item">
                <input
                  type="radio"
                  name="harvest"
                  checked={harvestDate === 'month'}
                  onChange={() => setHarvestDate('month')}
                />
                <span>{isGu ? 'આ મહિનાનો પાક' : 'Harvested This Month'}</span>
              </label>
              <label className="bmp-chk-item">
                <input
                  type="radio"
                  name="harvest"
                  checked={harvestDate === 'godown'}
                  onChange={() => setHarvestDate('godown')}
                />
                <span>{isGu ? 'ગોડાઉન સ્ટોક (ડ્રાય સ્ટોરેજ)' : 'Godown Stock (Dry Stored)'}</span>
              </label>
            </div>
          </div>

          {/* Section 4: District Filter */}
          <div className="bmp-filter-sec">
            <h4 className="bmp-fs-title">{isGu ? 'જિલ્લા ફિલ્ટર' : 'Select District'}</h4>
            <div className="bmp-dist-grid">
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={districts.Rajkot}
                  onChange={(e) => setDistricts({ ...districts, Rajkot: e.target.checked })}
                />
                <span>{isGu ? 'રાજકોટ' : 'Rajkot'}</span>
              </label>
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={districts.Gondal}
                  onChange={(e) => setDistricts({ ...districts, Gondal: e.target.checked })}
                />
                <span>{isGu ? 'ગોંડલ' : 'Gondal'}</span>
              </label>
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={districts.Jamnagar}
                  onChange={(e) => setDistricts({ ...districts, Jamnagar: e.target.checked })}
                />
                <span>{isGu ? 'જામનગર' : 'Jamnagar'}</span>
              </label>
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={districts.Mehsana}
                  onChange={(e) => setDistricts({ ...districts, Mehsana: e.target.checked })}
                />
                <span>{isGu ? 'મહેસાણા' : 'Mehsana'}</span>
              </label>
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={districts.Amreli}
                  onChange={(e) => setDistricts({ ...districts, Amreli: e.target.checked })}
                />
                <span>{isGu ? 'અમરેલી' : 'Amreli'}</span>
              </label>
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={districts.Banaskantha}
                  onChange={(e) => setDistricts({ ...districts, Banaskantha: e.target.checked })}
                />
                <span>{isGu ? 'બનાસકાંઠા' : 'Banaskantha'}</span>
              </label>
            </div>
          </div>

          {/* Section 5: Weighment Facilities */}
          <div className="bmp-filter-sec">
            <h4 className="bmp-fs-title">{isGu ? 'વજન અને તોલમાપ સુવિધા' : 'Weighment & Facilities'}</h4>
            <div className="bmp-checkbox-group">
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={weighment.farm}
                  onChange={(e) => setWeighment({ ...weighment, farm: e.target.checked })}
                />
                <span>{isGu ? 'ખેતરે તોલમાપ ઉપલબ્ધ' : 'Farm Gate Weighment Available'}</span>
              </label>
              <label className="bmp-chk-item">
                <input
                  type="checkbox"
                  checked={weighment.apmc}
                  onChange={(e) => setWeighment({ ...weighment, apmc: e.target.checked })}
                />
                <span>{isGu ? 'નજીકના APMC કાંટે' : 'Nearest APMC Weighbridge'}</span>
              </label>
            </div>
          </div>

          {/* Apply Button */}
          <button
            type="button"
            className="bmp-btn-apply-filters"
            onClick={() => toast.success(isGu ? 'ફિલ્ટર્સ સફળતાપૂર્વક લાગુ કર્યા!' : 'Filters applied successfully!')}
          >
            {isGu ? '✓ ફિલ્ટર્સ લાગુ કરો' : '✓ Apply Filters'}
          </button>
        </aside>

        {/* ================= RIGHT MAIN: LISTING CARDS ================= */}
        <main className="bmp-listings-main">
          {filteredCrops.length === 0 ? (
            <div className="bmp-empty-box">
              <span className="bmp-empty-icon">🌾</span>
              <h3>{isGu ? 'કોઈ પાક લિસ્ટિંગ મળ્યો નથી' : 'No crop listings found'}</h3>
              <p>{isGu ? 'તમારા ફિલ્ટર્સ બદલીને અથવા રીસેટ કરીને ફરીથી પ્રયત્ન કરો.' : 'Try adjusting or resetting your filter criteria.'}</p>
              <button
                type="button"
                className="bmp-btn-reset-empty"
                onClick={handleResetFilters}
              >
                {isGu ? 'ફિલ્ટર્સ રીસેટ કરો' : 'Reset Filters'}
              </button>
            </div>
          ) : (
            <div className="bmp-cards-list">
              {filteredCrops.map((crop) => {
                const isSaved = traderService.isInWatchlist(crop.id);
                const title = isGu ? crop.nameGu : (crop.nameEn || crop.nameGu);
                const farmerTitle = isGu ? (crop.farmer?.name || 'ખેડૂત') : (crop.farmer?.nameEn || crop.farmer?.name || 'Farmer');
                const taluka = isGu ? (crop.farmer?.taluka || '') : (crop.farmer?.talukaEn || crop.farmer?.taluka || '');
                const district = isGu ? (crop.farmer?.district || '') : (crop.farmer?.districtEn || crop.farmer?.district || '');

                return (
                  <div key={crop.id} className="bmp-crop-card">
                    {/* Left Thumbnail with Badge */}
                    <div className="bmp-cc-img-wrap">
                      <img
                        src={crop.images?.[0] || '/crops/cotton.jpg'}
                        alt={title}
                        className="bmp-cc-img"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/crops/cotton.jpg';
                        }}
                      />
                      <span className="bmp-cc-badge">
                        {isGu
                          ? (crop.gradeTagGu || crop.gradeTag || crop.grade)
                          : (crop.gradeTagEn || (crop.gradeTag || crop.grade).replace('(ઉત્તમ)', '(Premium)').replace('(સુપર પ્રીમિયમ)', '(Super Premium)'))}
                      </span>
                      <div className="bmp-cc-loc-tag">
                        📍 {taluka}, {district}
                      </div>
                    </div>

                    {/* Right Info Section */}
                    <div className="bmp-cc-content">
                      {/* Top Header of Card */}
                      <div className="bmp-cc-head">
                        <div>
                          <h2 className="bmp-cc-title">
                            <Link to={`/buyer/crop/${crop.id}`} className="bmp-cc-title-link">
                              {title}
                            </Link>
                          </h2>
                          <p className="bmp-cc-farmer-line">
                            {farmerTitle} • <span className="text-green">
                              {isGu ? `✓ ${crop.farmer?.landVerified || '૭/૧૨ પ્રમાણિત'}` : `✓ ${crop.farmer?.landVerifiedEn || '7/12 Land Record Verified'}`}
                            </span>
                          </p>
                        </div>

                        {/* Price box */}
                        <div className="bmp-cc-price-box">
                          <span className="bmp-cc-price-lbl">{isGu ? 'અપેક્ષિત ભાવ' : 'Expected Rate'}</span>
                          <strong className="bmp-cc-price-val">
                            {formatPrice(crop.farmerAskMan || 1720, isGu)}{' '}
                            <small>{isGu ? '/ મણ (૨૦ કિગ્રા)' : '/ 20 kg (Man)'}</small>
                          </strong>
                          <span className="bmp-cc-price-qtl">
                            {formatPrice(crop.farmerAskQtl || 8600, isGu)} {isGu ? '/ ક્વિન્ટલ' : '/ Quintal'}
                          </span>
                        </div>
                      </div>

                      {/* 4-Cell Details Grid */}
                      <div className="bmp-cc-grid">
                        <div className="bmp-grid-cell">
                          <span className="bmp-cell-lbl">{isGu ? 'કુલ જથ્થો' : 'Bulk Volume'}</span>
                          <strong className="bmp-cell-val text-green">
                            {formatNumber(crop.volumeQtl, isGu)} {isGu ? 'ક્વિન્ટલ' : 'Qtl'} ({formatNumber(crop.volumeMan, isGu)} {isGu ? 'મણ' : 'Man'})
                          </strong>
                        </div>
                        <div className="bmp-grid-cell">
                          <span className="bmp-cell-lbl">{isGu ? 'હાર્વેસ્ટ તારીખ' : 'Harvest Date'}</span>
                          <strong className="bmp-cell-val">{isGu ? crop.harvestDate : (crop.harvestDateEn || formatDigits(crop.harvestDate, false))}</strong>
                        </div>
                        <div className="bmp-grid-cell">
                          <span className="bmp-cell-lbl">{isGu ? 'લેબ ભેજ' : 'Lab Moisture'}</span>
                          <strong className="bmp-cell-val text-green">
                            {formatDigits(crop.quality?.moisture || (isGu ? '૭.૪%' : '7.4%'), isGu)} <small>{isGu ? '(માનક સ્તર < ૮%)' : '(< 8% Standard)'}</small>
                          </strong>
                        </div>
                        <div className="bmp-grid-cell">
                          <span className="bmp-cell-lbl">{isGu ? 'સ્ટેપલ / વિશેષતા' : 'Staple / Specs'}</span>
                          <strong className="bmp-cell-val">
                            {isGu
                              ? formatDigits(crop.quality?.stapleLength || crop.quality?.oilContent || crop.quality?.purity || 'પ્રીમિયમ ગ્રેડ', true)
                              : (crop.quality?.stapleLengthEn || crop.quality?.oilContentEn || (crop.quality?.oilContent ? formatDigits(crop.quality.oilContent.replace('હાઇ ઓઇલ કન્ટેન્ટ', 'High Oil Content').replace('ઓઇલ કન્ટેન્ટ', 'Oil Content'), false) : null) || crop.quality?.purityEn || crop.quality?.stapleLength || 'Premium Grade')}
                          </strong>
                        </div>
                      </div>

                      {/* Facilities / Logistics Highlights */}
                      <div className="bmp-cc-facilities">
                        <span className="bmp-fac-item">
                          🚛 {isGu ? crop.transportAccess : (crop.transportAccessEn || 'Heavy Truck Accessible')}
                        </span>
                        <span className="bmp-fac-item">
                          ⚖️ {isGu ? crop.weighmentLocation : (crop.weighmentLocationEn || 'Weighment Scale Available')}
                        </span>
                      </div>

                      {/* Action Buttons Row */}
                      <div className="bmp-cc-actions">
                        <button
                          type="button"
                          className="bmp-btn-make-offer"
                          onClick={() => handleOpenQuickOffer(crop)}
                        >
                          ✉️ {isGu ? 'ઓફર મોકલો' : 'Make Offer'}
                        </button>
                        <Link
                          to={`/buyer/crop/${crop.id}`}
                          className="bmp-btn-view-details"
                        >
                          👁️ {isGu ? 'વિગત જુઓ' : 'View Details'}
                        </Link>
                        <button
                          type="button"
                          className={`bmp-btn-bookmark ${isSaved ? 'saved' : ''}`}
                          onClick={() => handleToggleBookmark(crop)}
                        >
                          {isSaved
                            ? (isGu ? '✓ સેવ કરેલ' : '✓ Saved')
                            : (isGu ? '🔖 સેવ કરો' : '🔖 Bookmark')}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Strip */}
          <div className="bmp-pagination">
            <span className="bmp-pg-info">
              {isGu
                ? 'દર્શાવી રહ્યા છીએ: ૧ થી ૪ / કુલ ૩૪૮ બલ્ક લોટ્સ'
                : 'Showing: 1 to 4 of 348 bulk lots'}
            </span>
            <div className="bmp-pg-btns">
              <button type="button" className="bmp-pg-btn" disabled>
                {isGu ? '< પાછળ' : '< Prev'}
              </button>
              <button type="button" className="bmp-pg-btn active">{isGu ? '૧' : '1'}</button>
              <button type="button" className="bmp-pg-btn">{isGu ? '૨' : '2'}</button>
              <button type="button" className="bmp-pg-btn">{isGu ? '૩' : '3'}</button>
              <span className="bmp-pg-dots">...</span>
              <button type="button" className="bmp-pg-btn">{isGu ? '૮૭' : '87'}</button>
              <button type="button" className="bmp-pg-btn">
                {isGu ? 'આગળ >' : 'Next >'}
              </button>
            </div>
          </div>

          {/* Bottom Custom Procurement Banner */}
          <div className="bmp-mill-banner">
            <div className="bmp-mb-icon">🏭</div>
            <div className="bmp-mb-text">
              <h4>
                {isGu
                  ? 'મોટી મિલ અથવા પ્રોસેસિંગ પ્લાન્ટ માટે કસ્ટમ ખરીદી કરવી છે?'
                  : 'Looking for custom procurement for large mills or processing plants?'}
              </h4>
              <p>
                {isGu
                  ? 'અમારા બલ્ક ટ્રેડિંગ એક્સપર્ટ સાથે સીધી વાત કરો: વેરહાઉસ ઇન્સ્પેક્શન, એસ્ક્રો પેમેન્ટ્સ અને રિવર્સ ઓક્શન સુવિધા.'
                  : 'Speak directly with our bulk procurement desk: Warehouse inspection, escrow security, and reverse auction.'}
              </p>
            </div>
            <a href="tel:1800543388" className="bmp-mb-phone">
              📞 {isGu ? 'ટોલ-ફ્રી: ૧૮૦૦-૫૪૩-૩૮૮' : 'Toll-Free: 1800-543-388'}
            </a>
          </div>
        </main>
      </div>

      {/* Quick Offer Modal */}
      {showOfferModal && selectedCrop && (
        <div className="bmp-modal-overlay" onClick={() => setShowOfferModal(false)}>
          <div className="bmp-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="bmp-modal-header">
              <h3>
                ✉️ {isGu
                  ? `${selectedCrop.nameGu} માટે ઝડપી ભાવ પ્રસ્તાવ`
                  : `Quick Offer for ${selectedCrop.nameEn || selectedCrop.nameGu}`}
              </h3>
              <button
                type="button"
                className="bmp-modal-close"
                onClick={() => setShowOfferModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmitQuickOffer} className="bmp-modal-form">
              <p className="bmp-mf-sub">
                {isGu ? 'ખેડૂત:' : 'Farmer:'} <strong>{isGu ? selectedCrop.farmer?.name : (selectedCrop.farmer?.nameEn || selectedCrop.farmer?.name)}</strong> • {isGu ? 'પૂછેલ ભાવ:' : 'Ask Rate:'}{' '}
                <strong className="text-green">{formatPrice(selectedCrop.farmerAskMan, isGu)}/{isGu ? 'મણ' : '20kg'}</strong>
              </p>
              <div className="bmp-mf-group">
                <label>
                  {isGu ? 'તમારો ઓફર ભાવ (₹/મણ - ૨૦ કિગ્રા):' : 'Your Offer Price (₹/20kg):'}
                </label>
                <input
                  type="number"
                  value={quickOfferPrice}
                  onChange={(e) => setQuickOfferPrice(Number(e.target.value) || 0)}
                  className="bmp-mf-input"
                  required
                />
              </div>
              <div className="bmp-mf-group">
                <label>
                  {isGu ? 'જથ્થો (ક્વિન્ટલ):' : 'Volume (Quintals):'}
                </label>
                <input
                  type="number"
                  value={quickVolume}
                  onChange={(e) => setQuickVolume(Number(e.target.value) || 0)}
                  className="bmp-mf-input"
                  required
                />
              </div>
              <div className="bmp-mf-total">
                <span>{isGu ? 'અંદાજિત સોદા મૂલ્ય:' : 'Est. Deal Value:'}</span>
                <strong>{formatPrice((quickVolume * 5) * quickOfferPrice, isGu)}</strong>
              </div>
              <div className="bmp-modal-actions">
                <button
                  type="button"
                  className="bmp-btn-modal-cancel"
                  onClick={() => setShowOfferModal(false)}
                >
                  {isGu ? 'રદ કરો' : 'Cancel'}
                </button>
                <button type="submit" className="bmp-btn-modal-submit">
                  {isGu ? '▶ ઓફર સબમિટ કરો' : '▶ Submit Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BrowseMarketPage;
