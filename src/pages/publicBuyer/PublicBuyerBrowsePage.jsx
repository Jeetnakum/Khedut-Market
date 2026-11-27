import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { publicBuyerService } from '../../services/publicBuyerService';
import QuickBuyModal from './QuickBuyModal';
import toast from 'react-hot-toast';
import './PublicBuyerBrowsePage.css';

const DISTRICTS_LIST = [
  { val: 'all', gu: 'બધા જિલ્લા (All Gujarat)', en: 'All Gujarat' },
  { val: 'Rajkot', gu: 'રાજકોટ (Rajkot)', en: 'Rajkot' },
  { val: 'Junagadh', gu: 'જૂનાગઢ (Junagadh)', en: 'Junagadh' },
  { val: 'Anand', gu: 'આણંદ (Anand)', en: 'Anand' },
  { val: 'Mehsana', gu: 'મહેસાણા / ઊંઝા (Mehsana)', en: 'Mehsana' },
  { val: 'Amreli', gu: 'અમરેલી (Amreli)', en: 'Amreli' },
  { val: 'Kheda', gu: 'ખેડા / નડિયાદ (Kheda)', en: 'Kheda' },
  { val: 'Banaskantha', gu: 'બનાસકાંઠા / ડીસા (Banaskantha)', en: 'Banaskantha' },
  { val: 'Bhavnagar', gu: 'ભાવનગર / મહુવા (Bhavnagar)', en: 'Bhavnagar' },
];

const PublicBuyerBrowsePage = () => {
  const { lang, formatPrice, formatNumber } = useLanguage();
  const isGu = lang === 'gu';

  const [crops] = useState(publicBuyerService.getCrops());
  const [savedIds, setSavedIds] = useState(publicBuyerService.getSavedIds());

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDistrict, setSelectedDistrict] = useState('all');
  const [organicOnly, setOrganicOnly] = useState(false);
  const [sortBy, setSortBy] = useState('featured');

  // Quick Buy Modal
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleToggleSave = (cropId, e) => {
    e.stopPropagation();
    const updated = publicBuyerService.toggleSave(cropId);
    setSavedIds(updated);
    if (updated.includes(cropId)) {
      toast.success(isGu ? 'પાક તમારી પસંદગી યાદીમાં ઉમેરાયો! ❤️' : 'Added to wishlist! ❤️');
    } else {
      toast(isGu ? 'યાદીમાંથી દૂર કર્યો' : 'Removed from wishlist');
    }
  };

  const filteredCrops = useMemo(() => {
    return crops.filter((crop) => {
      // Category filter
      if (selectedCategory !== 'all' && crop.category !== selectedCategory) {
        return false;
      }
      // District filter
      if (selectedDistrict !== 'all') {
        const cropDistEn = crop.districtEn.toLowerCase();
        const selDist = selectedDistrict.toLowerCase();
        if (!cropDistEn.includes(selDist)) return false;
      }
      // Organic filter
      if (organicOnly && !crop.organic) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = crop.titleGu.toLowerCase().includes(q) || crop.titleEn.toLowerCase().includes(q);
        const matchFarmer = crop.farmerGu.toLowerCase().includes(q) || crop.farmerEn.toLowerCase().includes(q);
        const matchDist = crop.districtGu.toLowerCase().includes(q) || crop.districtEn.toLowerCase().includes(q);
        const matchVariety = crop.variety.toLowerCase().includes(q);
        if (!matchTitle && !matchFarmer && !matchDist && !matchVariety) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'price_asc') return a.price20kg - b.price20kg;
      if (sortBy === 'price_desc') return b.price20kg - a.price20kg;
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'stock') return b.availableQty - a.availableQty;
      return 0; // featured default
    });
  }, [crops, selectedCategory, selectedDistrict, organicOnly, searchQuery, sortBy]);

  return (
    <div className="pbb-page">
      
      {/* Page Header */}
      <div className="pbb-header">
        <div className="pbb-breadcrumbs">
          <Link to="/public-buyer/dashboard">🏠 {isGu ? 'ડેશબોર્ડ' : 'Dashboard'}</Link>
          <span>/</span>
          <span>{isGu ? 'પાક બજાર (ખરીદી)' : 'Browse Market'}</span>
        </div>
        <div className="pbb-title-row">
          <div>
            <h1 className="pbb-title">
              🌾 {isGu ? 'ખેતરેથી સીધા પાકની ખરીદી બજાર' : 'Buy Directly from Gujarat Farmers'}
            </h1>
            <p className="pbb-sub">
              {isGu 
                ? 'કોઈપણ વચેટિયા વગર સાચા ખેડૂત પાસેથી સીધા જથ્થાબંધ કે છૂટક ભાવે ઘઉં, મગફળી, તુવેર દાળ, જીરૂ, ચોખા ખરીદો.' 
                : 'Procure pure grains, pulses, spices, and oilseeds directly from verified APMC-linked farmers.'}
            </p>
          </div>
          <div className="pbb-count-pill">
            {formatNumber(filteredCrops.length, isGu)} {isGu ? 'પાક ઉપલબ્ધ' : 'Crops Available'}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="pbb-controls-panel">
        
        {/* Search Input */}
        <div className="pbb-search-wrapper">
          <span className="pbb-search-icon">🔍</span>
          <input 
            type="text"
            className="pbb-search-input"
            placeholder={isGu ? 'પાકનું નામ, જાત, ખેડૂતનું નામ અથવા જિલ્લો શોધો...' : 'Search crop name, variety, farmer or district...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button className="pbb-clear-search" onClick={() => setSearchQuery('')}>✕</button>
          )}
        </div>

        {/* Filters Row */}
        <div className="pbb-filters-row">
          
          {/* Category Dropdown */}
          <div className="pbb-filter-group">
            <label className="pbb-flabel">{isGu ? 'શ્રેણી (Category):' : 'Category:'}</label>
            <select 
              className="pbb-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="all">{isGu ? 'તમામ કેટેગરી' : 'All Categories'}</option>
              <option value="grain">{isGu ? 'અનાજ (ઘઉં / ચોખા)' : 'Grains'}</option>
              <option value="pulse">{isGu ? 'કઠોળ (તુવેર દાળ)' : 'Pulses'}</option>
              <option value="spice">{isGu ? 'મસાલા (જીરૂ / તલ)' : 'Spices'}</option>
              <option value="oilseed">{isGu ? 'તેલીબિયાં (મગફળી)' : 'Oilseeds'}</option>
              <option value="vegetable">{isGu ? 'શાકભાજી (બટાટા / ડુંગળી)' : 'Vegetables'}</option>
            </select>
          </div>

          {/* District Dropdown */}
          <div className="pbb-filter-group">
            <label className="pbb-flabel">{isGu ? 'જિલ્લો (District):' : 'District:'}</label>
            <select 
              className="pbb-select"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
            >
              {DISTRICTS_LIST.map((d) => (
                <option key={d.val} value={d.val}>
                  {isGu ? d.gu : d.en}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By Dropdown */}
          <div className="pbb-filter-group">
            <label className="pbb-flabel">{isGu ? 'ક્રમબદ્ધ (Sort):' : 'Sort by:'}</label>
            <select 
              className="pbb-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="featured">{isGu ? 'લોકપ્રિય (Featured)' : 'Featured'}</option>
              <option value="price_asc">{isGu ? 'ભાવ: ઓછો થી વધુ' : 'Price: Low to High'}</option>
              <option value="price_desc">{isGu ? 'ભાવ: વધુ થી ઓછો' : 'Price: High to Low'}</option>
              <option value="rating">{isGu ? 'ખેડૂત રેટિંગ' : 'Farmer Rating'}</option>
              <option value="stock">{isGu ? 'ઉપલબ્ધ જથ્થો' : 'Stock Available'}</option>
            </select>
          </div>

          {/* Organic Checkbox */}
          <label className="pbb-organic-toggle">
            <input 
              type="checkbox" 
              checked={organicOnly}
              onChange={(e) => setOrganicOnly(e.target.checked)}
            />
            <span>🌱 {isGu ? 'ફક્ત ઓર્ગેનિક પાક' : 'Organic Only'}</span>
          </label>

        </div>

      </div>

      {/* Grid of Results */}
      {filteredCrops.length === 0 ? (
        <div className="pbb-empty-state">
          <span className="pbb-empty-icon">🌾</span>
          <h3>{isGu ? 'કોઈ પાક મળ્યો નથી' : 'No Crops Found'}</h3>
          <p>{isGu ? 'કૃપા કરીને સર્ચ કીવર્ડ અથવા ફિલ્ટર્સ બદલીને ફરી પ્રયાસ કરો.' : 'Try adjusting your search query or clear the applied filters.'}</p>
          <button 
            type="button" 
            className="pbb-btn-reset"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setSelectedDistrict('all');
              setOrganicOnly(false);
              setSortBy('featured');
            }}
          >
            {isGu ? 'બધા ફિલ્ટર હટાવો' : 'Reset All Filters'}
          </button>
        </div>
      ) : (
        <div className="pbb-crops-grid">
          {filteredCrops.map((crop) => {
            const isSaved = savedIds.includes(crop.id);
            const cropImage = crop.image || (
              crop.category === 'grain' || crop.titleEn?.toLowerCase().includes('wheat') ? '/crops/wheat.jpg' :
              crop.category === 'oilseed' || crop.titleEn?.toLowerCase().includes('groundnut') ? '/crops/groundnut.jpg' :
              crop.category === 'spice' || crop.titleEn?.toLowerCase().includes('cumin') ? '/crops/cumin.jpg' :
              crop.titleEn?.toLowerCase().includes('sesame') ? '/crops/sesame.jpg' :
              crop.titleEn?.toLowerCase().includes('cotton') ? '/crops/cotton.jpg' :
              '/crops/wheat.jpg'
            );
            return (
              <div key={crop.id} className="pbb-crop-card">
                
                {/* Media Image Header */}
                <div className="pbb-crop-img-wrap">
                  <img
                    src={cropImage}
                    alt={crop.titleGu}
                    className="pbb-crop-real-img"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/crops/wheat.jpg';
                    }}
                  />
                  <span className="pbb-crop-badge">{isGu ? crop.badgeGu : crop.badgeEn}</span>
                  {crop.organic && (
                    <span className="pbb-crop-organic">🌱 {isGu ? 'ઓર્ગેનિક' : 'Organic'}</span>
                  )}
                  <button 
                    type="button" 
                    className={`pbb-crop-heart ${isSaved ? 'saved' : ''}`}
                    onClick={(e) => handleToggleSave(crop.id, e)}
                  >
                    {isSaved ? '❤️' : '🤍'}
                  </button>
                </div>

                {/* Card Content */}
                <div className="pbb-crop-content">
                  
                  <div className="pbb-crop-meta-top">
                    <span className="pbb-crop-cat-tag">
                      {isGu ? crop.categoryGu : crop.categoryEn}
                    </span>
                    <span className="pbb-crop-variety">
                      {crop.variety}
                    </span>
                  </div>

                  <h3 className="pbb-crop-title">
                    {isGu ? crop.titleGu : crop.titleEn}
                  </h3>

                  <p className="pbb-crop-desc">
                    {isGu ? crop.descriptionGu : crop.descriptionEn}
                  </p>

                  {/* Farmer Details */}
                  <div className="pbb-farmer-box">
                    <span className="pbb-farmer-ico">👨‍🌾</span>
                    <div className="pbb-farmer-meta">
                      <strong className="pbb-fname">{isGu ? crop.farmerGu : crop.farmerEn}</strong>
                      <span className="pbb-floc">📍 {isGu ? `${crop.villageGu}, ${crop.districtGu}` : `${crop.villageEn}, ${crop.districtEn}`}</span>
                    </div>
                    <span className="pbb-rating-pill">⭐ {crop.rating}</span>
                  </div>

                  {/* Price Row */}
                  <div className="pbb-price-container">
                    <div>
                      <span className="pbb-p-lbl">{isGu ? 'ખેડૂત ભાવ પ્રતિ મણ:' : 'Farmer Rate per 20kg:'}</span>
                      <div className="pbb-p-val">
                        {formatPrice(crop.price20kg, isGu, isGu ? ' / મણ' : ' / 20kg')}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="pbb-kg-rate">
                        {formatPrice(crop.pricePerKg, isGu, isGu ? '/કિલો' : '/kg')}
                      </span>
                      <div className="pbb-stock-avail">
                        {formatNumber(crop.availableQty, isGu)} {isGu ? 'મણ સ્ટોક' : 'mann left'}
                      </div>
                    </div>
                  </div>

                  {/* Delivery & Mandi Assurance */}
                  <div className="pbb-bottom-meta">
                    <span>🚚 {isGu ? crop.deliveryDaysGu : crop.deliveryDaysEn}</span>
                    <span>🛡️ {isGu ? crop.apmcGu : crop.apmcEn}</span>
                  </div>

                  {/* Buy Button */}
                  <button 
                    type="button" 
                    className="pbb-btn-order"
                    onClick={() => {
                      setSelectedCrop(crop);
                      setIsModalOpen(true);
                    }}
                  >
                    🛒 {isGu ? 'ઓર્ડર કરો (Buy Now)' : 'Order & Buy Now'}
                  </button>

                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Quick Buy Modal */}
      {isModalOpen && (
        <QuickBuyModal 
          crop={selectedCrop}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            // refresh data
          }}
        />
      )}

    </div>
  );
};

export default PublicBuyerBrowsePage;
