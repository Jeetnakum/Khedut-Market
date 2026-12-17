import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { formatNumber, formatPrice } from '../../utils/numberUtils';
import { getDistrictLabel, getTalukaLabel } from '../../data/gujaratLocations';
import {
  getCropDisplayTitle,
  getPersonDisplayName,
  translateGrade,
  getWeightUnitLabel,
  resolveMediaUrl,
  getCropCategoryFallbackImg,
} from '../../utils/cropConstants';
import './FeaturedCrops.css';

const FeaturedCrops = ({ crops = [], totalActiveCount = 0, loading = false }) => {
  const { lang } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const isGu = lang === 'gu';

  const sellTarget = isAuthenticated && user?.role === 'farmer' ? '/farmer/add-crop' : '/login';

  return (
    <section className="featured-pdf1">
      <div className="featured-pdf1__inner">
        {/* Top Header Row */}
        <div className="featured-pdf1__header">
          <div>
            <div className="featured-pdf1__badge">
              🌟 {isGu ? 'લાઈવ ખેડૂત લિસ્ટિંગ્સ' : 'Live Farmer Listings'}
            </div>
            <h2 className="featured-pdf1__title">
              {isGu ? 'તાજા ઉપલબ્ધ પાક' : 'Top Featured Crops'}
            </h2>
            <p className="featured-pdf1__sub">
              {isGu
                ? 'ગુજરાતના ખેડૂતો દ્વારા સીધા વેચાણ માટે મૂકેલા તાજા અને ચકાસાયેલા પાક.'
                : 'Directly listed fresh quality crops from farmers across Gujarat.'}
            </p>
          </div>

          <Link to="/listings" className="featured-pdf1__view-all">
            {isGu
              ? `તમામ ${formatNumber(totalActiveCount, true)} પાક જુઓ →`
              : `View All ${formatNumber(totalActiveCount, false)} Crops →`}
          </Link>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 16px', color: '#64748b', fontWeight: 600 }}>
            {isGu ? 'લાઈવ પાક લોટ્સ લોડ થઈ રહ્યા છે...' : 'Loading live crop listings from MongoDB...'}
          </div>
        ) : crops.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '40px 20px',
              background: '#f8fafc',
              borderRadius: '14px',
              border: '1px dashed #cbd5e1',
            }}
          >
            <p style={{ fontSize: 16, fontWeight: 700, color: '#334155', marginBottom: 12 }}>
              {isGu ? 'હાલમાં કોઈ સક્રિય પાક લિસ્ટિંગ નથી.' : 'No active crop listings right now.'}
            </p>
            <Link
              to={sellTarget}
              className="fc-card__detail-btn"
              style={{ display: 'inline-flex', padding: '10px 20px' }}
            >
              <span>{isGu ? '+ તમારો પાક વેચાણ માટે મૂકો' : '+ List Your Crop Now'}</span>
            </Link>
          </div>
        ) : (
          <div className="featured-pdf1__grid">
            {crops.map((crop) => {
              const title = getCropDisplayTitle(crop, lang);
              const fallbackImg = getCropCategoryFallbackImg(crop.category);
              const imgUrl = resolveMediaUrl(crop.photos?.[0], fallbackImg);
              const qty = crop.remainingQuantity ?? crop.quantity ?? 0;
              const unitLbl = getWeightUnitLabel(crop.quantityUnit || 'quintal', lang);
              const vil = isGu ? crop.villageGu || crop.village : crop.village;
              const tal = getTalukaLabel(crop.taluka, crop.district, lang);
              const dist = getDistrictLabel(crop.district, lang);
              const locText = [vil || tal, dist].filter(Boolean).join(', ') || (isGu ? 'ગુજરાત' : 'Gujarat');
              const farmerName = getPersonDisplayName(crop.farmer, lang, 'Farmer', 'ખેડૂત');
              const is712 = Boolean(crop.farmer?.verified712);
              const rate20 = crop.pricePer20kg || Math.round((crop.pricePerQuintal || 0) / 5);

              return (
                <div key={crop._id} className="fc-card">
                  <div className="fc-card__image-wrap">
                    <img
                      src={imgUrl}
                      alt={title}
                      className="fc-card__image"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = fallbackImg;
                      }}
                    />
                    <span className="fc-card__badge">
                      ● {translateGrade(crop.grade, lang)}
                    </span>
                    <span className="fc-card__qty-pill">
                      {isGu ? `જથ્થો: ${formatNumber(qty, true)} ${unitLbl}` : `Qty: ${formatNumber(qty, false)} ${unitLbl}`}
                    </span>
                  </div>

                  <div className="fc-card__body">
                    <h3 className="fc-card__title">{title}</h3>

                    <div className="fc-card__location">📍 {locText}</div>

                    <div className="fc-card__farmer-row">
                      <span className="fc-card__farmer-name">
                        {isGu ? `ખેડૂત: ${farmerName}` : `Farmer: ${farmerName}`}
                      </span>
                      <span className="fc-card__verified-badge">
                        ✓ {is712 ? (isGu ? '૭/૧૨ પ્રમાણિત' : '7/12 Verified') : (isGu ? 'ચકાસાયેલ ખેડૂત' : 'Verified Farmer')}
                      </span>
                    </div>

                    <div className="fc-card__price-row">
                      <div className="fc-card__price-block">
                        <span className="fc-card__price-label">
                          {isGu ? 'અપેક્ષિત ભાવ:' : 'Asking Price:'}
                        </span>
                        <div className="fc-card__price">
                          {formatPrice(rate20, isGu)}{' '}
                          <span className="fc-card__price-unit">{isGu ? '/ મણ' : '/ 20kg'}</span>
                        </div>
                      </div>

                      <Link to={`/listings/${crop._id}`} className="fc-card__detail-btn">
                        <span>{isGu ? 'વિગતો જુઓ' : 'View Details'}</span>
                        <span>→</span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedCrops;
