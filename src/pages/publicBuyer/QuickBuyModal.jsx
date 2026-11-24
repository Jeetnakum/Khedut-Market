import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { publicBuyerService } from '../../services/publicBuyerService';
import toast from 'react-hot-toast';
import './QuickBuyModal.css';

const QuickBuyModal = ({ crop, isOpen, onClose, onSuccess }) => {
  const { lang, formatPrice, formatNumber } = useLanguage();
  const isGu = lang === 'gu';

  const [quantity, setQuantity] = useState(1);
  const [unitMode, setUnitMode] = useState('kg'); // 'kg' or 'mann'
  const [kgQuantity, setKgQuantity] = useState(5); // default 5 kg
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [selectedAddressIndex, setSelectedAddressIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !crop) return null;

  const addresses = publicBuyerService.getAddresses();
  const selectedAddr = addresses[selectedAddressIndex] || addresses[0];

  const totalKg = unitMode === 'mann' ? quantity * 20 : kgQuantity;
  const subtotal = unitMode === 'mann' ? quantity * crop.price20kg : Math.round(kgQuantity * crop.pricePerKg);
  const mandiCess = 20;
  const deliveryCharge = totalKg >= 40 ? 0 : 50;
  const totalAmount = subtotal + mandiCess + deliveryCharge;

  const handleQtyChange = (delta) => {
    if (unitMode === 'mann') {
      const next = quantity + delta;
      if (next >= crop.minOrderQty && next <= crop.maxOrderQty) {
        setQuantity(next);
      }
    } else {
      const next = kgQuantity + delta;
      if (next >= 1 && next <= 500) {
        setKgQuantity(next);
      }
    }
  };

  const handleKgInput = (val) => {
    const num = parseInt(val, 10);
    if (!isNaN(num) && num >= 0 && num <= 500) {
      setKgQuantity(num);
    } else if (val === '') {
      setKgQuantity(0);
    }
  };

  const handleConfirmOrder = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      const orderPayload = {
        cropId: crop.id,
        cropNameGu: crop.titleGu,
        cropNameEn: crop.titleEn,
        cropEmoji: crop.imageEmoji,
        farmerNameGu: crop.farmerGu,
        farmerNameEn: crop.farmerEn,
        farmerPhone: crop.farmerPhone,
        quantity: unitMode === 'mann' ? quantity : kgQuantity,
        unitGu: unitMode === 'mann' ? `${quantity} ${crop.unitGu}` : `${kgQuantity} કિલો`,
        unitEn: unitMode === 'mann' ? `${quantity} ${crop.unitEn}` : `${kgQuantity} kg`,
        pricePerUnit: unitMode === 'mann' ? crop.price20kg : crop.pricePerKg,
        subtotal,
        mandiCess,
        deliveryCharge,
        totalAmount,
        paymentMethod: paymentMethod === 'COD' 
          ? 'Cash on Delivery (COD)' 
          : paymentMethod === 'UPI' 
          ? 'UPI (Google Pay / PhonePe)' 
          : 'Net Banking',
        deliveryAddress: selectedAddr ? `${selectedAddr.addressLine}, ${selectedAddr.city} - ${selectedAddr.pincode}` : 'અમદાવાદ',
        deliveryAddressEn: selectedAddr ? `${selectedAddr.addressLineEn || selectedAddr.addressLine}, ${selectedAddr.cityEn || selectedAddr.city} - ${selectedAddr.pincode}` : 'Ahmedabad',
      };

      const placedOrder = publicBuyerService.placeOrder(orderPayload);
      setIsSubmitting(false);
      toast.success(
        isGu
          ? `ઓર્ડર #${placedOrder.id} સફળતાપૂર્વક સ્વીકારાયો! ખેડૂતને જાણ કરી દેવામાં આવી છે. 🎉`
          : `Order #${placedOrder.id} successfully placed! Farmer has been notified. 🎉`,
        { duration: 4000 }
      );
      if (onSuccess) onSuccess(placedOrder);
      onClose();
    }, 600);
  };

  return (
    <div className="qbm-overlay" onClick={onClose}>
      <div className="qbm-modal" onClick={(e) => e.stopPropagation()}>
        
        {/* Modal Header */}
        <div className="qbm-header">
          <div className="qbm-header-left">
            <span className="qbm-header-icon">{crop.imageEmoji}</span>
            <div>
              <h3 className="qbm-title">{isGu ? crop.titleGu : crop.titleEn}</h3>
              <p className="qbm-farmer-meta">
                👨‍🌾 {isGu ? `ખેડૂત: ${crop.farmerGu} (${crop.districtGu})` : `Farmer: ${crop.farmerEn} (${crop.districtEn})`}
                &nbsp;|&nbsp; ⭐ {crop.rating} ({crop.reviewsCount})
              </p>
            </div>
          </div>
          <button className="qbm-close-btn" onClick={onClose}>✕</button>
        </div>

        {/* Modal Body */}
        <div className="qbm-body">

          {/* Price & Quantity Selector */}
          <div className="qbm-section">
            
            {/* Unit Mode Toggle: KG vs Mann */}
            <div className="qbm-unit-toggle">
              <span className="qbm-label">{isGu ? 'જથ્થો કેવી રીતે ખરીદશો?' : 'Buy by:'}</span>
              <div className="qbm-unit-btns">
                <button 
                  type="button" 
                  className={`qbm-unit-btn ${unitMode === 'kg' ? 'active' : ''}`}
                  onClick={() => setUnitMode('kg')}
                >
                  ⚖️ {isGu ? 'કિલોગ્રામ (kg)' : 'Kilograms (kg)'}
                </button>
                <button 
                  type="button" 
                  className={`qbm-unit-btn ${unitMode === 'mann' ? 'active' : ''}`}
                  onClick={() => setUnitMode('mann')}
                >
                  📦 {isGu ? 'મણ (20 kg)' : 'Mann (20 kg)'}
                </button>
              </div>
            </div>

            <div className="qbm-row-between">
              <div>
                <span className="qbm-label">
                  {unitMode === 'kg' 
                    ? (isGu ? 'પ્રતિ કિલો ખેડૂત ભાવ:' : 'Farmer Rate per kg:')
                    : (isGu ? 'પ્રતિ મણ ખેડૂત ભાવ:' : 'Farmer Rate per 20kg:')}
                </span>
                <div className="qbm-price-highlight">
                  {unitMode === 'kg' 
                    ? formatPrice(crop.pricePerKg, isGu, isGu ? '/કિલો' : '/kg')
                    : formatPrice(crop.price20kg, isGu, isGu ? ' / મણ' : ' / 20kg')}
                  {unitMode === 'mann' && (
                    <span className="qbm-per-kg">
                      ({formatPrice(crop.pricePerKg, isGu, isGu ? '/કિલો' : '/kg')})
                    </span>
                  )}
                </div>
              </div>

              {/* Quantity Stepper */}
              <div className="qbm-stepper-box">
                <span className="qbm-label">
                  {unitMode === 'kg'
                    ? (isGu ? 'જથ્થો (કિલોગ્રામ):' : 'Quantity (kg):')
                    : (isGu ? 'જથ્થો (મણ/૨૦ કિલો):' : 'Quantity (Mann/20kg):')}
                </span>
                <div className="qbm-stepper">
                  <button 
                    type="button" 
                    className="qbm-step-btn" 
                    onClick={() => handleQtyChange(unitMode === 'kg' ? -1 : -1)} 
                    disabled={unitMode === 'mann' ? quantity <= crop.minOrderQty : kgQuantity <= 1}
                  >
                    –
                  </button>
                  {unitMode === 'kg' ? (
                    <span className="qbm-qty-display">
                      <input 
                        type="number" 
                        className="qbm-kg-input"
                        value={kgQuantity}
                        onChange={(e) => handleKgInput(e.target.value)}
                        min="1"
                        max="500"
                      />
                      <span className="qbm-qty-unit">{isGu ? 'કિલો' : 'kg'}</span>
                    </span>
                  ) : (
                    <span className="qbm-qty-display">
                      {formatNumber(quantity, isGu)} <span className="qbm-qty-unit">{isGu ? 'મણ' : 'Mann'}</span>
                    </span>
                  )}
                  <button 
                    type="button" 
                    className="qbm-step-btn" 
                    onClick={() => handleQtyChange(unitMode === 'kg' ? 1 : 1)} 
                    disabled={unitMode === 'mann' ? quantity >= crop.maxOrderQty : kgQuantity >= 500}
                  >
                    +
                  </button>
                </div>
                <span className="qbm-total-kg-tag">
                  = {formatNumber(totalKg, isGu)} {isGu ? 'કિ.ગ્રા. વજન' : 'kg Total'}
                </span>
              </div>
            </div>
          </div>

          {/* Delivery Address Selection */}
          <div className="qbm-section">
            <span className="qbm-label">{isGu ? 'ડિલિવરી સરનામું પસંદ કરો:' : 'Select Delivery Address:'}</span>
            <div className="qbm-address-cards">
              {addresses.map((addr, idx) => (
                <label 
                  key={addr.id} 
                  className={`qbm-addr-card ${selectedAddressIndex === idx ? 'selected' : ''}`}
                  onClick={() => setSelectedAddressIndex(idx)}
                >
                  <input 
                    type="radio" 
                    name="qbm_addr" 
                    checked={selectedAddressIndex === idx} 
                    onChange={() => setSelectedAddressIndex(idx)} 
                  />
                  <div className="qbm-addr-info">
                    <div className="qbm-addr-top">
                      <strong>{isGu ? addr.tagGu : addr.tagEn}</strong>
                      {addr.isDefault && <span className="qbm-default-badge">{isGu ? 'પ્રાથમિક' : 'Default'}</span>}
                    </div>
                    <p className="qbm-addr-line">{isGu ? addr.addressLine : (addr.addressLineEn || addr.addressLine)}</p>
                    <span className="qbm-addr-phone">📞 {addr.phone}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Payment Method Selection */}
          <div className="qbm-section">
            <span className="qbm-label">{isGu ? 'ચુકવણી પદ્ધતિ (Payment Mode):' : 'Payment Mode:'}</span>
            <div className="qbm-pay-grid">
              <button 
                type="button" 
                className={`qbm-pay-opt ${paymentMethod === 'UPI' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('UPI')}
              >
                <span className="qbm-pay-icon">⚡</span>
                <span className="qbm-pay-title">{isGu ? 'UPI (Google Pay / PhonePe)' : 'Instant UPI'}</span>
                <span className="qbm-pay-sub">{isGu ? 'ઝડપી અને સુરક્ષિત' : 'Instant & Secure'}</span>
              </button>
              <button 
                type="button" 
                className={`qbm-pay-opt ${paymentMethod === 'COD' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('COD')}
              >
                <span className="qbm-pay-icon">💵</span>
                <span className="qbm-pay-title">{isGu ? 'રોકડ ડિલિવરી (COD)' : 'Cash on Delivery'}</span>
                <span className="qbm-pay-sub">{isGu ? 'ઘરે માલ પહોંચ્યા પછી' : 'Pay when delivered'}</span>
              </button>
            </div>
          </div>

          {/* Bill Summary Breakdown */}
          <div className="qbm-bill-box">
            <div className="qbm-bill-row">
              <span>{unitMode === 'mann' 
                ? (isGu ? `પાક મૂલ્ય (${formatNumber(quantity, isGu)} મણ × ${formatPrice(crop.price20kg, isGu)}):` : `Crop Value (${formatNumber(quantity, isGu)} mann):`)
                : (isGu ? `પાક મૂલ્ય (${formatNumber(kgQuantity, isGu)} કિલો × ${formatPrice(crop.pricePerKg, isGu)}):` : `Crop Value (${formatNumber(kgQuantity, isGu)} kg):`)
              }</span>
              <span className="font-semibold">{formatPrice(subtotal, isGu)}</span>
            </div>
            <div className="qbm-bill-row">
              <span>{isGu ? 'APMC મંડી સેસ તથા વેરીફિકેશન ફી:' : 'Mandi Cess & Verification Fee:'}</span>
              <span>{formatPrice(mandiCess, isGu)}</span>
            </div>
            <div className="qbm-bill-row">
              <span>{isGu ? 'ખેતરથી હોમ ડિલિવરી ચાર્જ:' : 'Farm-to-Door Delivery:'}</span>
              <span>
                {deliveryCharge === 0 ? (
                  <span className="qbm-free-tag">{isGu ? 'મફત (ઑફર)' : 'FREE'}</span>
                ) : (
                  formatPrice(deliveryCharge, isGu)
                )}
              </span>
            </div>
            <div className="qbm-bill-divider"></div>
            <div className="qbm-bill-row total">
              <strong>{isGu ? 'કુલ ચૂકવવાપાત્ર રકમ (Total Amount):' : 'Total Payable Amount:'}</strong>
              <strong className="qbm-total-val">{formatPrice(totalAmount, isGu)}</strong>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="qbm-footer">
          <button type="button" className="qbm-btn-secondary" onClick={onClose} disabled={isSubmitting}>
            {isGu ? 'રદ કરો' : 'Cancel'}
          </button>
          <button 
            type="button" 
            className="qbm-btn-primary" 
            onClick={handleConfirmOrder} 
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <span>{isGu ? 'ઓર્ડર પ્રક્રિયામાં છે...' : 'Processing Order...'}</span>
            ) : (
              <span>
                {isGu ? `ઓર્ડર કન્ફર્મ કરો (${formatPrice(totalAmount, isGu)}) →` : `Confirm Order (${formatPrice(totalAmount, isGu)}) →`}
              </span>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};

export default QuickBuyModal;
