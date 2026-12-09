import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { publicBuyerService } from '../../services/publicBuyerService';
import {
  getUserProfile,
  updateProfile,
  getAddresses,
  addAddress as addAddressApi,
  deleteAddress as deleteAddressApi,
  setDefaultAddress as setDefaultAddressApi,
} from '../../services/api';
import QuickBuyModal from './QuickBuyModal';
import toast from 'react-hot-toast';
import './PublicBuyerProfilePage.css';

const PublicBuyerProfilePage = () => {
  const { user, updateUser } = useAuth();
  const { lang, formatPrice } = useLanguage();
  const isGu = lang === 'gu';

  const [addresses, setAddresses] = useState(() => user?.addresses || publicBuyerService.getAddresses());
  const [crops] = useState(publicBuyerService.getCrops());
  const [savedIds, setSavedIds] = useState(publicBuyerService.getSavedIds());

  // Form states for profile
  const [fullName, setFullName] = useState(user?.name || 'રમેશભાઈ કાંતિલાલ શાહ');
  const [buyerType, setBuyerType] = useState(user?.buyerType || 'family');
  const [phone, setPhone] = useState(user?.mobile || '9876543210');
  const [city, setCity] = useState(user?.city || 'અમદાવાદ (Ahmedabad)');
  const [pincode, setPincode] = useState(user?.pincode || '382350');
  const [saving, setSaving] = useState(false);

  // Add Address Modal
  const [isAddAddrOpen, setIsAddAddrOpen] = useState(false);
  const [newTag, setNewTag] = useState('ઘર (Home)');
  const [newName, setNewName] = useState(user?.name || 'રમેશભાઈ શાહ');
  const [newPhone, setNewPhone] = useState(user?.mobile || '9876543210');
  const [newAddressLine, setNewAddressLine] = useState('');
  const [newCity, setNewCity] = useState('અમદાવાદ');
  const [newPincode, setNewPincode] = useState('382350');

  // Quick Buy Modal
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const [profRes, addrRes] = await Promise.all([getUserProfile(), getAddresses()]);
        const u = profRes.data?.user;
        if (active && u) {
          setFullName(u.name || '');
          setBuyerType(u.buyerType || 'family');
          setPhone(u.mobile || '');
          setCity(u.city || u.district || '');
          setPincode(u.pincode || '');
          updateUser(u);
        }
        if (active && Array.isArray(addrRes.data?.addresses)) {
          setAddresses(addrRes.data.addresses);
        }
      } catch {
        /* fallback safely */
      }
    };
    loadData();
    return () => { active = false; };
  }, [updateUser]);

  const savedCropsList = crops.filter(c => savedIds.includes(c.id));

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await updateProfile({
        name: fullName.trim(),
        nameEn: fullName.trim(),
        buyerType,
        city,
        pincode,
      });
      if (res.data?.user) {
        updateUser(res.data.user);
      }
      toast.success(isGu ? 'પ્રોફાઇલ વિગતો MongoDB માં સફળતાપૂર્વક સેવ થઈ! ✅' : 'Profile saved to MongoDB! ✅');
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'પ્રોફાઇલ સેવ કરવામાં ભૂલ' : 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleAddNewAddress = async (e) => {
    e.preventDefault();
    if (!newAddressLine.trim()) {
      toast.error(isGu ? 'કૃપા કરીને સંપૂર્ણ સરનામું દાખલ કરો' : 'Please enter full address');
      return;
    }
    const newAddrObj = {
      tagGu: newTag,
      tagEn: newTag,
      recipientName: newName,
      recipientNameEn: newName,
      phone: newPhone,
      addressLine: newAddressLine,
      addressLineEn: newAddressLine,
      city: newCity,
      cityEn: newCity,
      pincode: newPincode,
      state: 'Gujarat',
    };
    try {
      const res = await addAddressApi(newAddrObj);
      if (Array.isArray(res.data?.addresses)) {
        setAddresses(res.data.addresses);
      }
      setIsAddAddrOpen(false);
      setNewAddressLine('');
      toast.success(isGu ? 'નવું ડિલિવરી સરનામું MongoDB માં ઉમેરાયું! 📍' : 'New delivery address saved to MongoDB! 📍');
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'સરનામું ઉમેરવામાં ભૂલ' : 'Failed to add address'));
    }
  };

  const handleDeleteAddress = async (id) => {
    if (window.confirm(isGu ? 'શું તમે આ સરનામું હટાવવા માંગો છો?' : 'Delete this address?')) {
      try {
        const res = await deleteAddressApi(id);
        if (Array.isArray(res.data?.addresses)) {
          setAddresses(res.data.addresses);
        }
        toast.success(isGu ? 'સરનામું હટાવી દેવામાં આવ્યું' : 'Address removed');
      } catch (err) {
        toast.error(err.response?.data?.message || (isGu ? 'હટાવવામાં ભૂલ' : 'Failed to delete address'));
      }
    }
  };

  const handleSetDefault = async (id) => {
    try {
      const res = await setDefaultAddressApi(id);
      if (Array.isArray(res.data?.addresses)) {
        setAddresses(res.data.addresses);
      }
      toast.success(isGu ? 'પ્રાથમિક સરનામું સેટ થઈ ગયું' : 'Set as default address');
    } catch (err) {
      toast.error(err.response?.data?.message || (isGu ? 'અપડેટ કરવામાં ભૂલ' : 'Failed to set default'));
    }
  };

  const handleRemoveSavedCrop = (cropId) => {
    const updated = publicBuyerService.toggleSave(cropId);
    setSavedIds(updated);
    toast(isGu ? 'યાદીમાંથી દૂર કર્યો' : 'Removed from saved crops');
  };

  return (
    <div className="pbpr-page">
      
      {/* Header */}
      <div className="pbpr-header">
        <div className="pbpr-breadcrumbs">
          <Link to="/public-buyer/dashboard">🏠 {isGu ? 'ડેશબોર્ડ' : 'Dashboard'}</Link>
          <span>/</span>
          <span>{isGu ? 'પ્રોફાઇલ અને સરનામાં' : 'Profile & Addresses'}</span>
        </div>
        <h1 className="pbpr-title">
          👤 {isGu ? 'ખરીદદાર પ્રોફાઇલ અને ડિલિવરી સેટિંગ્સ' : 'Buyer Profile & Delivery Settings'}
        </h1>
        <p className="pbpr-sub">
          {isGu 
            ? 'તમારી વ્યક્તિગત વિગતો, ગ્રાહક પ્રકાર અને ડિલિવરી સરનામાંનું સંચાલન કરો.' 
            : 'Manage personal profile, buyer role category, and saved delivery destinations.'}
        </p>
      </div>

      <div className="pbpr-grid">
        
        {/* Left Column: Profile Form */}
        <div className="pbpr-card">
          <div className="pbpr-card-header">
            <h3>⚙️ {isGu ? 'વ્યક્તિગત પ્રોફાઇલ માહિતી' : 'Personal Profile Information'}</h3>
            <span className="pbpr-verified-badge">🛡️ {isGu ? 'ચકાસાયેલ ખાતું' : 'Verified Account'}</span>
          </div>

          <form onSubmit={handleSaveProfile} className="pbpr-form">
            
            {/* Buyer Type Selection */}
            <div className="pbpr-field">
              <label className="pbpr-label">{isGu ? 'તમારો ખરીદદાર પ્રકાર (Buyer Category):' : 'Buyer Category:'}</label>
              <div className="pbpr-type-selector">
                <button 
                  type="button" 
                  className={`pbpr-type-btn ${buyerType === 'family' ? 'active' : ''}`}
                  onClick={() => setBuyerType('family')}
                >
                  🏡 {isGu ? 'કુટુંબ / ઘર વપરાશ' : 'Family / Household'}
                </button>
                <button 
                  type="button" 
                  className={`pbpr-type-btn ${buyerType === 'retailer' ? 'active' : ''}`}
                  onClick={() => setBuyerType('retailer')}
                >
                  🏪 {isGu ? 'કરિયાણા સ્ટોર / દુકાનદાર' : 'Retailer / Kirana Store'}
                </button>
                <button 
                  type="button" 
                  className={`pbpr-type-btn ${buyerType === 'hotel' ? 'active' : ''}`}
                  onClick={() => setBuyerType('hotel')}
                >
                  🍽️ {isGu ? 'હોટેલ / રેસ્ટોરન્ટ' : 'Hotel / Restaurant'}
                </button>
              </div>
            </div>

            {/* Name */}
            <div className="pbpr-field">
              <label className="pbpr-label">{isGu ? 'પૂરું નામ (Full Name):' : 'Full Name:'}</label>
              <input 
                type="text" 
                className="pbpr-input" 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            {/* Mobile (Readonly) */}
            <div className="pbpr-field">
              <label className="pbpr-label">{isGu ? 'મોબાઇલ નંબર (OTP ચકાસાયેલ):' : 'Registered Mobile Number:'}</label>
              <div className="pbpr-input-with-badge">
                <input 
                  type="text" 
                  className="pbpr-input disabled" 
                  value={`+91 ${phone}`} 
                  disabled 
                />
                <span className="pbpr-in-badge">✓ {isGu ? 'ચકાસાયેલ' : 'Verified'}</span>
              </div>
            </div>

            {/* City & Pincode */}
            <div className="pbpr-2grid">
              <div className="pbpr-field">
                <label className="pbpr-label">{isGu ? 'શહેર / જિલ્લો:' : 'City / District:'}</label>
                <input 
                  type="text" 
                  className="pbpr-input" 
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>

              <div className="pbpr-field">
                <label className="pbpr-label">{isGu ? 'પિનકોડ:' : 'Pincode:'}</label>
                <input 
                  type="text" 
                  className="pbpr-input" 
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                />
              </div>
            </div>

            {/* Member Since Badge */}
            <div className="pbpr-member-badge">
              <span>📅 {isGu ? 'કિસાન બજાર સભ્ય પદ:' : 'KisanBazaar Member Since:'}</span>
              <strong>{isGu ? 'ફેબ્રુઆરી ૨૦૨૫ (૧ વર્ષથી વધુ)' : 'February 2025 (Active)'}</strong>
            </div>

            <button type="submit" className="pbpr-btn-save" disabled={saving}>
              💾 {saving ? (isGu ? 'સેવ થાય છે...' : 'Saving...') : (isGu ? 'પ્રોફાઇલ સાચવો (Save Changes)' : 'Save Changes')}
            </button>

          </form>
        </div>

        {/* Right Column: Saved Delivery Addresses */}
        <div className="pbpr-card">
          <div className="pbpr-card-header">
            <div>
              <h3>📍 {isGu ? 'સાચવેલ ડિલિવરી સરનામાં' : 'Saved Delivery Addresses'}</h3>
              <p className="pbpr-card-sub">{isGu ? 'ખેતરેથી માલ પહોંચાડવા માટેનું સ્થળ' : 'Destinations for farm delivery'}</p>
            </div>
            <button 
              type="button" 
              className="pbpr-btn-add-addr"
              onClick={() => setIsAddAddrOpen(true)}
            >
              ➕ {isGu ? 'નવું સરનામું' : 'Add New'}
            </button>
          </div>

          <div className="pbpr-addr-list">
            {addresses.map((addr) => {
              const addrKey = addr._id || addr.id;
              return (
              <div key={addrKey} className={`pbpr-addr-item ${addr.isDefault ? 'default' : ''}`}>
                <div className="pbpr-addr-item-top">
                  <div className="flex items-center gap-2">
                    <strong className="pbpr-addr-tag">{isGu ? addr.tagGu : addr.tagEn}</strong>
                    {addr.isDefault && (
                      <span className="pbpr-default-tag">{isGu ? 'પ્રાથમિક' : 'Default'}</span>
                    )}
                  </div>
                  <div className="pbpr-addr-actions">
                    {!addr.isDefault && (
                      <button 
                        type="button" 
                        className="pbpr-addr-btn set-def"
                        onClick={() => handleSetDefault(addrKey)}
                      >
                        {isGu ? 'પ્રાથમિક બનાવો' : 'Set Default'}
                      </button>
                    )}
                    <button 
                      type="button" 
                      className="pbpr-addr-btn delete"
                      onClick={() => handleDeleteAddress(addrKey)}
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                <p className="pbpr-addr-recip">
                  👤 {isGu ? addr.recipientName : (addr.recipientNameEn || addr.recipientName)} • 📞 {addr.phone}
                </p>

                <p className="pbpr-addr-full">
                  {isGu ? addr.addressLine : (addr.addressLineEn || addr.addressLine)}, {isGu ? addr.city : (addr.cityEn || addr.city)} - {addr.pincode}
                </p>
              </div>
              );
            })}
          </div>

          {/* Quick Help box */}
          <div className="pbpr-delivery-guarantee">
            <span className="text-xl">🚚</span>
            <div>
              <strong>{isGu ? 'સુરક્ષિત પેકિંગ અને પરિવહન ગેરંટી' : 'Safe Farm-to-Door Dispatch'}</strong>
              <p>{isGu ? 'ખેડૂત દ્વારા સીધી પ્રમાણિત બોરીમાં પેકિંગ, જીપીએસ ટ્રેકિંગ વાહન દ્વારા ડિલિવરી.' : 'Dispatched in authentic farm-graded jute bags with live digital tracking.'}</p>
            </div>
          </div>
        </div>

      </div>

      {/* Bookmarked / Wishlist Crops Section */}
      <div className="pbpr-saved-crops-section">
        <div className="pbpr-sec-header">
          <div>
            <h2>❤️ {isGu ? 'તમારી પસંદગી યાદીમાં સેવ કરેલા પાક' : 'Your Wishlist / Saved Crops'}</h2>
            <p className="text-sm text-gray-500">{isGu ? 'તમે સાચવેલા પાકનું લાઈવ ભાવ સ્ટેટસ' : 'Live rates of crops you have bookmarked'}</p>
          </div>
          <Link to="/public-buyer/browse" className="text-green-700 font-bold text-sm">
            {isGu ? 'વધુ પાક શોધો →' : 'Discover More Crops →'}
          </Link>
        </div>

        {savedCropsList.length === 0 ? (
          <div className="pbpr-saved-empty">
            <span>🤍</span>
            <p>{isGu ? 'હાલમાં કોઈ પાક સેવ કરેલો નથી. બજારમાંથી પાક સેવ કરવા હાર્ટ આઈકન પર ક્લિક કરો.' : 'No saved crops in wishlist. Click the heart icon on any crop to bookmark.'}</p>
          </div>
        ) : (
          <div className="pbpr-saved-grid">
            {savedCropsList.map((crop) => (
              <div key={crop.id} className="pbpr-saved-card">
                <div className="pbpr-saved-img" style={{ background: crop.colorGradient }}>
                  <span className="text-4xl">{crop.imageEmoji}</span>
                  <button 
                    type="button" 
                    className="pbpr-saved-remove"
                    onClick={() => handleRemoveSavedCrop(crop.id)}
                    title="Remove from saved"
                  >
                    ✕
                  </button>
                </div>
                <div className="pbpr-saved-body">
                  <h4>{isGu ? crop.titleGu : crop.titleEn}</h4>
                  <p className="text-xs text-gray-500">
                    👨‍🌾 {isGu ? crop.farmerGu : crop.farmerEn} ({isGu ? crop.districtGu : crop.districtEn})
                  </p>
                  <div className="pbpr-saved-price">
                    <strong>{formatPrice(crop.price20kg, isGu, isGu ? ' / મણ' : ' / 20kg')}</strong>
                    <span className="text-xs text-gray-500">({formatPrice(crop.pricePerKg, isGu, isGu ? '/કિલો' : '/kg')})</span>
                  </div>
                  <button 
                    type="button" 
                    className="pbpr-saved-buy-btn"
                    onClick={() => {
                      setSelectedCrop(crop);
                      setIsBuyModalOpen(true);
                    }}
                  >
                    🛒 {isGu ? 'હમણાં ખરીદો' : 'Buy Now'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Address Modal */}
      {isAddAddrOpen && (
        <div className="pbpr-modal-overlay" onClick={() => setIsAddAddrOpen(false)}>
          <div className="pbpr-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="pbpr-modal-header">
              <h3>📍 {isGu ? 'નવું ડિલિવરી સરનામું ઉમેરો' : 'Add New Delivery Address'}</h3>
              <button className="pbpr-modal-close" onClick={() => setIsAddAddrOpen(false)}>✕</button>
            </div>

            <form onSubmit={handleAddNewAddress} className="pbpr-modal-form">
              <div className="pbpr-field">
                <label className="pbpr-label">{isGu ? 'સરનામાનો પ્રકાર (Label):' : 'Address Label:'}</label>
                <select 
                  className="pbpr-input"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                >
                  <option value="ઘર (Home)">{isGu ? 'ઘર (Home)' : 'Home'}</option>
                  <option value="દુકાન (Shop / Retail Store)">{isGu ? 'દુકાન (Shop / Retail Store)' : 'Shop / Store'}</option>
                  <option value="ગોડાઉન (Warehouse)">{isGu ? 'ગોડાઉન (Warehouse)' : 'Warehouse'}</option>
                  <option value="અન્ય (Other)">{isGu ? 'અન્ય (Other)' : 'Other'}</option>
                </select>
              </div>

              <div className="pbpr-2grid">
                <div className="pbpr-field">
                  <label className="pbpr-label">{isGu ? 'મેળવનારનું નામ:' : 'Recipient Name:'}</label>
                  <input 
                    type="text" 
                    className="pbpr-input" 
                    value={newName} 
                    onChange={(e) => setNewName(e.target.value)} 
                    required 
                  />
                </div>
                <div className="pbpr-field">
                  <label className="pbpr-label">{isGu ? 'સંપર્ક નંબર:' : 'Contact Phone:'}</label>
                  <input 
                    type="tel" 
                    className="pbpr-input" 
                    value={newPhone} 
                    onChange={(e) => setNewPhone(e.target.value)} 
                    required 
                  />
                </div>
              </div>

              <div className="pbpr-field">
                <label className="pbpr-label">{isGu ? 'સંપૂર્ણ સરનામું (ફ્લેટ નં, સોસાયટી, રોડ):' : 'Full Address (House, Street, Area):'}</label>
                <textarea 
                  className="pbpr-input textarea" 
                  rows={3}
                  value={newAddressLine}
                  onChange={(e) => setNewAddressLine(e.target.value)}
                  placeholder={isGu ? 'દા.ત. B-402, સૂર્યમ રેસિડેન્સી, નિકોલ રોડ' : 'e.g. B-402, Suryam Residency, Nikol Road'}
                  required
                />
              </div>

              <div className="pbpr-2grid">
                <div className="pbpr-field">
                  <label className="pbpr-label">{isGu ? 'શહેર:' : 'City:'}</label>
                  <input 
                    type="text" 
                    className="pbpr-input" 
                    value={newCity} 
                    onChange={(e) => setNewCity(e.target.value)} 
                    required 
                  />
                </div>
                <div className="pbpr-field">
                  <label className="pbpr-label">{isGu ? 'પિનકોડ:' : 'Pincode:'}</label>
                  <input 
                    type="text" 
                    className="pbpr-input" 
                    value={newPincode} 
                    onChange={(e) => setNewPincode(e.target.value)} 
                    required 
                  />
                </div>
              </div>

              <div className="pbpr-modal-footer">
                <button type="button" className="pbpr-btn-cancel" onClick={() => setIsAddAddrOpen(false)}>
                  {isGu ? 'રદ કરો' : 'Cancel'}
                </button>
                <button type="submit" className="pbpr-btn-submit">
                  {isGu ? 'સરનામું સેવ કરો →' : 'Save Address →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Buy Modal */}
      {isBuyModalOpen && (
        <QuickBuyModal 
          crop={selectedCrop}
          isOpen={isBuyModalOpen}
          onClose={() => setIsBuyModalOpen(false)}
          onSuccess={() => {}}
        />
      )}

    </div>
  );
};

export default PublicBuyerProfilePage;
