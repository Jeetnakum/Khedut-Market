import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { publicBuyerService } from '../../services/publicBuyerService';
import toast from 'react-hot-toast';
import './PublicBuyerOrdersPage.css';

const PublicBuyerOrdersPage = () => {
  const { lang, formatPrice, formatNumber } = useLanguage();
  const isGu = lang === 'gu';

  const [orders, setOrders] = useState(publicBuyerService.getOrders());
  const [filterTab, setFilterTab] = useState('all'); // 'all', 'active', 'delivered', 'cancelled'
  const [activeTrackingOrder, setActiveTrackingOrder] = useState(null);

  const filteredOrders = orders.filter((o) => {
    if (filterTab === 'active') {
      return o.deliveryStatus === 'pending' || o.deliveryStatus === 'confirmed' || o.deliveryStatus === 'dispatched';
    }
    if (filterTab === 'delivered') {
      return o.deliveryStatus === 'delivered';
    }
    if (filterTab === 'cancelled') {
      return o.deliveryStatus === 'cancelled';
    }
    return true;
  });

  const handleCancelOrder = (orderId) => {
    if (window.confirm(isGu ? 'શું તમે ખરેખર આ ઓર્ડર રદ કરવા માંગો છો?' : 'Are you sure you want to cancel this order?')) {
      const updated = publicBuyerService.cancelOrder(orderId);
      setOrders(updated);
      toast.success(isGu ? 'ઓર્ડર રદ કરવામાં આવ્યો છે.' : 'Order has been cancelled.');
    }
  };

  const handleDownloadInvoice = (order) => {
    toast.success(
      isGu
        ? `ઓર્ડર #${order.id} નું ડિજિટલ બિલ / પહોંચ ડાઉનલોડ થઈ ગયું છે! 📄`
        : `Digital receipt for #${order.id} downloaded! 📄`
    );
  };

  return (
    <div className="pbo-page">
      
      {/* Header */}
      <div className="pbo-header">
        <div className="pbo-breadcrumbs">
          <Link to="/public-buyer/dashboard">🏠 {isGu ? 'ડેશબોર્ડ' : 'Dashboard'}</Link>
          <span>/</span>
          <span>{isGu ? 'મારા ઓર્ડર' : 'My Orders'}</span>
        </div>
        <div className="pbo-title-row">
          <div>
            <h1 className="pbo-title">📦 {isGu ? 'મારા પાક ઓર્ડર્સ અને ડિલિવરી ટ્રેકિંગ' : 'My Crop Orders & Delivery Tracking'}</h1>
            <p className="pbo-sub">
              {isGu 
                ? 'તમારા તમામ ઓર્ડરનું લાઈવ સ્ટેટસ જુઓ, ખેડૂતનો સંપર્ક કરો અને બિલ ડાઉનલોડ કરો.' 
                : 'Track farm-to-door deliveries in real time, view invoices, and communicate with farmers.'}
            </p>
          </div>
          <Link to="/public-buyer/browse" className="pbo-btn-new-order">
            ➕ {isGu ? 'નવી ખરીદી કરો' : 'Shop New Crops'}
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="pbo-tabs-bar">
        <button 
          type="button" 
          className={`pbo-tab ${filterTab === 'all' ? 'active' : ''}`}
          onClick={() => setFilterTab('all')}
        >
          {isGu ? 'તમામ ઓર્ડર (' : 'All Orders ('}{formatNumber(orders.length, isGu)}{')'}
        </button>
        <button 
          type="button" 
          className={`pbo-tab ${filterTab === 'active' ? 'active' : ''}`}
          onClick={() => setFilterTab('active')}
        >
          ⏳ {isGu ? 'સક્રિય / રવાના (' : 'In-Transit / Active ('}
          {formatNumber(orders.filter(o => o.deliveryStatus === 'pending' || o.deliveryStatus === 'confirmed' || o.deliveryStatus === 'dispatched').length, isGu)}
          {')'}
        </button>
        <button 
          type="button" 
          className={`pbo-tab ${filterTab === 'delivered' ? 'active' : ''}`}
          onClick={() => setFilterTab('delivered')}
        >
          ✅ {isGu ? 'વિતરિત પૂર્ણ (' : 'Delivered ('}
          {formatNumber(orders.filter(o => o.deliveryStatus === 'delivered').length, isGu)}
          {')'}
        </button>
        <button 
          type="button" 
          className={`pbo-tab ${filterTab === 'cancelled' ? 'active' : ''}`}
          onClick={() => setFilterTab('cancelled')}
        >
          ✕ {isGu ? 'રદ થયેલ (' : 'Cancelled ('}
          {formatNumber(orders.filter(o => o.deliveryStatus === 'cancelled').length, isGu)}
          {')'}
        </button>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="pbo-empty-state">
          <span className="pbo-empty-icon">📭</span>
          <h3>{isGu ? 'આ શ્રેણીમાં કોઈ ઓર્ડર નથી' : 'No Orders Found in this Tab'}</h3>
          <p>{isGu ? 'ખેડૂતો પાસેથી તાજા અને શુદ્ધ પાક ખરીદવા માટે બજાર પેજ જુઓ.' : 'Browse the live farm marketplace to place your first direct order.'}</p>
          <Link to="/public-buyer/browse" className="pbo-btn-shop">
            {isGu ? 'પાક બજાર જુઓ →' : 'Browse Marketplace →'}
          </Link>
        </div>
      ) : (
        <div className="pbo-orders-list">
          {filteredOrders.map((ord) => {
            const canCancel = ord.deliveryStatus === 'pending' || ord.deliveryStatus === 'confirmed';
            return (
              <div key={ord.id} className="pbo-order-card">
                
                {/* Order Top Bar */}
                <div className="pbo-card-top">
                  <div className="pbo-card-top-left">
                    <span className="pbo-ord-id">#{ord.id}</span>
                    <span className="pbo-ord-date">📅 {isGu ? ord.date : (ord.dateEn || ord.date)}</span>
                  </div>
                  <div className="pbo-card-top-right">
                    <span className={`pbo-status-pill ${ord.deliveryStatus}`}>
                      {ord.deliveryStatus === 'delivered' ? (isGu ? '✅ સફળતાપૂર્વક વિતરિત' : 'Delivered') :
                       ord.deliveryStatus === 'dispatched' ? (isGu ? '🚚 રવાના (રસ્તામાં)' : 'In Transit') :
                       ord.deliveryStatus === 'confirmed' ? (isGu ? '⏳ ખેડૂતે સ્વીકાર્યો' : 'Confirmed') :
                       (isGu ? 'રદ થયેલ' : 'Cancelled')}
                    </span>
                    <span className={`pbo-pay-pill ${ord.paymentStatus}`}>
                      {ord.paymentStatus === 'paid' ? (isGu ? '✓ ચૂકવાઈ ગયું' : 'Paid') : (isGu ? 'બાકી (COD)' : 'COD')}
                    </span>
                  </div>
                </div>

                {/* Order Main Content */}
                <div className="pbo-card-content">
                  
                  {/* Left: Crop & Farmer */}
                  <div className="pbo-crop-info">
                    <span className="pbo-crop-emoji">{ord.cropEmoji}</span>
                    <div>
                      <h3 className="pbo-crop-name">
                        {isGu ? ord.cropNameGu : ord.cropNameEn}
                      </h3>
                      <p className="pbo-farmer-text">
                        👨‍🌾 {isGu ? `ખેડૂત: ${ord.farmerNameGu}` : `Farmer: ${ord.farmerNameEn}`}
                      </p>
                      <p className="pbo-addr-text">
                        📍 <strong>{isGu ? 'ડિલિવરી સરનામું:' : 'Delivery Address:'}</strong> {isGu ? ord.deliveryAddress : (ord.deliveryAddressEn || ord.deliveryAddress)}
                      </p>
                    </div>
                  </div>

                  {/* Middle: Quantity & Bill Summary */}
                  <div className="pbo-order-summary">
                    <div className="pbo-sum-row">
                      <span>{isGu ? 'જથ્થો:' : 'Quantity:'}</span>
                      <strong>{isGu ? ord.unitGu : ord.unitEn}</strong>
                    </div>
                    <div className="pbo-sum-row">
                      <span>{isGu ? 'ભાવ પ્રતિ મણ:' : 'Rate:'}</span>
                      <span>{formatPrice(ord.pricePerUnit, isGu)}</span>
                    </div>
                    <div className="pbo-sum-row">
                      <span>{isGu ? 'APMC મંડી ફી:' : 'Mandi Cess:'}</span>
                      <span>{formatPrice(ord.mandiCess || 20, isGu)}</span>
                    </div>
                    <div className="pbo-sum-row">
                      <span>{isGu ? 'હોમ ડિલિવરી:' : 'Delivery:'}</span>
                      <span>{ord.deliveryCharge === 0 ? (isGu ? 'મફત' : 'FREE') : formatPrice(ord.deliveryCharge, isGu)}</span>
                    </div>
                    <div className="pbo-sum-divider"></div>
                    <div className="pbo-sum-row total">
                      <span>{isGu ? 'કુલ રકમ:' : 'Total Amount:'}</span>
                      <span className="pbo-total-highlight">{formatPrice(ord.totalAmount, isGu)}</span>
                    </div>
                    <span className="pbo-pay-mode-lbl">
                      💳 {ord.paymentMethod}
                    </span>
                  </div>

                </div>

                {/* Visual Tracking Bar */}
                {ord.deliveryStatus !== 'cancelled' && (
                  <div className="pbo-tracking-bar">
                    <div className="pbo-track-title-row">
                      <span className="pbo-t-lbl">🚚 {isGu ? 'ડિલિવરી પ્રગતિ:' : 'Delivery Status:'}</span>
                      <button 
                        type="button" 
                        className="pbo-btn-track-full"
                        onClick={() => setActiveTrackingOrder(ord)}
                      >
                        {isGu ? 'વિગતવાર ટ્રેકિંગ જુઓ →' : 'View Full Timeline →'}
                      </button>
                    </div>

                    <div className="pbo-track-nodes">
                      {ord.trackingTimeline.map((step, idx) => (
                        <div key={idx} className={`pbo-track-node ${step.done ? 'done' : 'pending'}`}>
                          <div className="pbo-node-circle">
                            {step.done ? '✓' : idx + 1}
                          </div>
                          <div className="pbo-node-text">
                            <span className="pbo-node-title">{isGu ? step.titleGu : step.titleEn}</span>
                            <span className="pbo-node-time">{step.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Card Action Buttons */}
                <div className="pbo-card-actions">
                  <div className="pbo-actions-left">
                    <a 
                      href={`tel:${ord.farmerPhone}`} 
                      className="pbo-action-btn phone"
                      title={isGu ? 'ખેડૂત સાથે સીધી વાત કરો' : 'Call Farmer Directly'}
                    >
                      📞 {isGu ? 'ખેડૂતને કૉલ કરો' : 'Call Farmer'}
                    </a>
                    <a 
                      href={`https://wa.me/${ord.farmerPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(isGu ? `નમસ્તે, કિસાન બજાર ઓર્ડર #${ord.id} બાબતે પૂછવું છે.` : `Hello, inquiring about KisanBazaar order #${ord.id}.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pbo-action-btn wa"
                    >
                      💬 WhatsApp
                    </a>
                  </div>

                  <div className="pbo-actions-right">
                    <button 
                      type="button" 
                      className="pbo-action-btn invoice"
                      onClick={() => handleDownloadInvoice(ord)}
                    >
                      📄 {isGu ? 'બિલ ડાઉનલોડ' : 'Download Invoice'}
                    </button>

                    {canCancel && (
                      <button 
                        type="button" 
                        className="pbo-action-btn cancel"
                        onClick={() => handleCancelOrder(ord.id)}
                      >
                        ✕ {isGu ? 'ઓર્ડર રદ કરો' : 'Cancel Order'}
                      </button>
                    )}
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Tracking Modal */}
      {activeTrackingOrder && (
        <div className="pbo-modal-overlay" onClick={() => setActiveTrackingOrder(null)}>
          <div className="pbo-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="pbo-modal-header">
              <div>
                <h3>🚚 {isGu ? 'ઓર્ડર લાઈવ ટ્રેકિંગ' : 'Live Order Tracking'}</h3>
                <span className="font-mono text-sm text-green-700">#{activeTrackingOrder.id}</span>
              </div>
              <button className="pbo-modal-close" onClick={() => setActiveTrackingOrder(null)}>✕</button>
            </div>

            <div className="pbo-modal-body">
              <div className="pbo-modal-crop-meta">
                <span className="text-3xl">{activeTrackingOrder.cropEmoji}</span>
                <div>
                  <strong>{isGu ? activeTrackingOrder.cropNameGu : activeTrackingOrder.cropNameEn}</strong>
                  <p className="text-sm text-gray-500">
                    👨‍🌾 {isGu ? activeTrackingOrder.farmerNameGu : activeTrackingOrder.farmerNameEn} • {isGu ? activeTrackingOrder.unitGu : activeTrackingOrder.unitEn}
                  </p>
                </div>
              </div>

              <div className="pbo-modal-timeline">
                {activeTrackingOrder.trackingTimeline.map((step, idx) => (
                  <div key={idx} className={`pbo-timeline-item ${step.done ? 'completed' : 'pending'}`}>
                    <div className="pbo-tl-bullet">{step.done ? '✓' : idx + 1}</div>
                    <div className="pbo-tl-content">
                      <div className="font-bold text-gray-900">{isGu ? step.titleGu : step.titleEn}</div>
                      <div className="text-xs text-gray-500">{step.time}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pbo-modal-delivery-addr">
                <span className="text-xs font-bold text-gray-500 uppercase">{isGu ? 'ડિલિવરી સ્થળ:' : 'Destination Address:'}</span>
                <p className="text-sm text-gray-800 mt-1">
                  {isGu ? activeTrackingOrder.deliveryAddress : (activeTrackingOrder.deliveryAddressEn || activeTrackingOrder.deliveryAddress)}
                </p>
              </div>
            </div>

            <div className="pbo-modal-footer">
              <button className="pbo-modal-btn-close" onClick={() => setActiveTrackingOrder(null)}>
                {isGu ? 'બંધ કરો' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default PublicBuyerOrdersPage;
