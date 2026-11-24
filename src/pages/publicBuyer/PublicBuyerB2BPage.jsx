import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { formatNumber, formatPrice } from '../../utils/numberUtils';
import toast from 'react-hot-toast';
import './PublicBuyerB2BPage.css';

const B2B_INVOICES_DATA = [
  {
    id: 'KB-INV-2025-0891',
    dateGu: '૧૨ ફેબ્રુઆરી, ૨૦૨૫',
    dateEn: '12 Feb 2025',
    fpoGu: 'રાજેશભાઈ પટેલ (ભાલ કૃષિ સહકારી મંડળી)',
    fpoLocationGu: 'ધંધુકા, અમદાવાદ ગ્રામ્ય • વ્યુ: 01',
    cropGu: 'શરબતી ભાલિયા ઘઉં (ગ્રેડ-A)',
    qtyGu: '૨૦ બોરી (૧,૦૦૦ કિલો / ૧૦ ક્વિન્ટલ)',
    ewayBill: '541890239814',
    hsn: '10019010',
    amount: 42000,
    itcAmount: 2000,
    irnGenerated: true,
    taxableVal: 40000,
    sgst: 1000,
    cgst: 1000,
    cess: 0
  },
  {
    id: 'KB-INV-2025-0865',
    dateGu: '૦૫ ફેબ્રુઆરી, ૨૦૨૫',
    dateEn: '05 Feb 2025',
    fpoGu: 'મગનભાઈ વઘાસિયા (ગીર નેચરલ ફાર્મર્સ)',
    fpoLocationGu: 'વિસાવદર, જૂનાગઢ • વ્યુ: 10',
    cropGu: 'દેશી તુવેર દાળ (અનપોલિશ્ડ)',
    qtyGu: '૫ બોરી (૨૫૦ કિલો)',
    ewayBill: '541898110942',
    hsn: '07136000',
    amount: 36250,
    itcAmount: 1750,
    irnGenerated: true,
    taxableVal: 34500,
    sgst: 875,
    cgst: 875,
    cess: 0
  },
  {
    id: 'KB-INV-2025-0812',
    dateGu: '૨૮ જાન્યુઆરી, ૨૦૨૫',
    dateEn: '28 Jan 2025',
    fpoGu: 'ગોપાલભાઈ પટેલ (ઊંઝા જીરું ઉત્પાદક એસો.)',
    fpoLocationGu: 'ઊંઝા, મહેસાણા • વ્યુ: 02',
    cropGu: 'સ્પેશિયલ બોલ્ડ જીરું (Cumin)',
    qtyGu: '૧૦ બોરી (૫૦૦ કિલો / ૨૫ મણ)',
    ewayBill: '541887002201',
    hsn: '09103930',
    amount: 62500,
    itcAmount: 3000,
    irnGenerated: true,
    taxableVal: 59500,
    sgst: 1500,
    cgst: 1500,
    cess: 0
  },
  {
    id: 'KB-INV-2025-0780',
    dateGu: '૧૬ જાન્યુઆરી, ૨૦૨૫',
    dateEn: '16 Jan 2025',
    fpoGu: 'નરેશભાઈ આહીર (જામનગર એગ્રો કલેક્ટિવ)',
    fpoLocationGu: 'કલાવડ, જામનગર • વ્યુ: 10',
    cropGu: 'જી-૨૦ તેલીબિયાં મગફળી દાણા',
    qtyGu: '૪ બોરી (૨૦૦ કિલો)',
    ewayBill: '541857441280',
    hsn: '12024200',
    amount: 19800,
    itcAmount: 950,
    irnGenerated: true,
    taxableVal: 18850,
    sgst: 475,
    cgst: 475,
    cess: 0
  }
];

const PublicBuyerB2BPage = () => {
  const { lang, formatPrice, formatNumber } = useLanguage();
  const isGu = lang === 'gu';

  const [activeInvoice, setActiveInvoice] = useState(B2B_INVOICES_DATA[0]);
  const [filterMonth, setFilterMonth] = useState('feb_2025');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredInvoices = B2B_INVOICES_DATA.filter(inv => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      inv.id.toLowerCase().includes(q) ||
      inv.cropGu.toLowerCase().includes(q) ||
      inv.fpoGu.toLowerCase().includes(q)
    );
  });

  const handleDownloadXml = () => {
    toast.success(isGu ? 'Tally XML ફાઈલ એક્સપોર્ટ થઈ ગઈ છે! 📥' : 'Tally XML exported! 📥');
  };

  const handleDownloadGstReport = () => {
    toast.success(isGu ? 'GSTR-2B ITC રીપોર્ટ ડાઉનલોડ થઈ ગયો! 📑' : 'GSTR-2B ITC Report downloaded! 📑');
  };

  const handleReorder = (itemTitle, amount) => {
    toast.success(
      isGu
        ? `✅ ${itemTitle} નો બલ્ક ઓર્ડર સફળ! GST ઇનવોઇસ જનરેટ થઈ ગયું છે.`
        : `✅ Bulk order placed for ${itemTitle}! GST invoice generated.`
    );
  };

  const handleGenerateCaLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText('https://kisanbazaar.gujarat.gov.in/ca-portal/auth-token-shreenathji-8492');
      toast.success(isGu ? 'CA સીધો પોર્ટલ એક્સેસ લિંક કોપી થઈ ગઈ છે! 🔗' : 'CA direct access link copied! 🔗');
    }
  };

  return (
    <div className="kb-b2b-page">
      
      {/* Top Banner & Profile Header */}
      <div className="kb-b2b-topbar">
        <div className="kb-b2b-container">
          <div className="kb-b2b-profile-card">
            <div className="kb-bpc-left">
              <div className="kb-bpc-icon">🏬</div>
              <div className="kb-bpc-info">
                <div className="kb-bpc-name-row">
                  <h1 className="kb-bpc-name">
                    {isGu ? 'શ્રીનાથજી પ્રોવિઝન સ્ટોર' : 'Shreenathji Provision Store'}
                  </h1>
                  <span className="kb-bpc-verified-chip">
                    ✓ {isGu ? 'વેરિફાઇડ કરિયાણા વેપારી (B2B)' : 'Verified Retailer (B2B)'}
                  </span>
                </div>
                <p className="kb-bpc-owner">
                  {isGu 
                    ? 'પ્રોપ્રાઈટર: જીતેન્દ્રભાઈ શાહ | દુકાન નં. ૧૨, શ્યામલ રોડ, જીવરાજ પાર્ક, અમદાવાદ - ૩૮૦૦૫૧' 
                    : 'Proprietor: Jitendrabhai Shah | Shop 12, Shyamal Rd, Jivraj Park, Ahmedabad - 380051'}
                </p>
                <div className="kb-bpc-tax-row">
                  <span>GSTIN: <strong>24AABCS5678Q1Z4</strong></span>
                  <span className="kb-bpc-dot">•</span>
                  <span>FSSAI: <strong>10722026000422</strong></span>
                  <span className="kb-bpc-dot">•</span>
                  <span className="text-green-700 font-semibold">{isGu ? 'ગુજરાત APMC એકમ હેઠળ રજિસ્ટર્ડ' : 'Gujarat APMC Registered'}</span>
                </div>
              </div>
            </div>

            <div className="kb-bpc-right">
              <div className="kb-bpc-itc-badge">
                <span className="kb-itc-icon">🏛️</span>
                <div>
                  <strong>{isGu ? 'GSTR-2B ITC રિકન્સિલેશન સક્રિય' : 'GSTR-2B ITC Reconciliation Active'}</strong>
                  <p>{isGu ? 'તાજેતરનું સિંક: આજે ૧૧:૪૨ AM' : 'Last sync: Today 11:42 AM'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="kb-b2b-container">
        
        {/* 4 B2B Metrics */}
        <div className="kb-b2b-metrics-grid">
          
          <div className="kb-metric-card">
            <div className="kb-mc-top">
              <span className="kb-mc-title">{isGu ? 'કુલ ખરીદેલો પાક સ્ટોક' : 'Total Purchased Crops'}</span>
              <span className="kb-mc-icon-pill green">📦</span>
            </div>
            <div className="kb-mc-val">
              {formatNumber(2150, isGu)} {isGu ? 'કિલો' : 'kg'}
            </div>
            <p className="kb-mc-sub">{isGu ? '૬૫ રદ ગુણી / બોરી ડિલિવર્ડ વ્યાપાર માટે' : '65 bags delivered directly for retail'}</p>
          </div>

          <div className="kb-metric-card">
            <div className="kb-mc-top">
              <span className="kb-mc-title">{isGu ? 'કુલ GST ઇનપુટ ટેક્સ ક્રેડિટ (ITC)' : 'Total GST Input Tax Credit'}</span>
              <span className="kb-mc-icon-pill blue">🏛️</span>
            </div>
            <div className="kb-mc-val text-blue-700">
              {formatPrice(18450, isGu)}
            </div>
            <p className="kb-mc-sub">{isGu ? '૧૦૦% ક્લેઈમ યોગ્ય (GSTR-2B મેચ)' : '100% Claimable GSTR-2B Match'}</p>
          </div>

          <div className="kb-metric-card">
            <div className="kb-mc-top">
              <span className="kb-mc-title">{isGu ? 'મંડીમાંથી ડાયરેક્ટ બચત (Mandi Direct)' : 'Direct Mandi Savings'}</span>
              <span className="kb-mc-icon-pill orange">💰</span>
            </div>
            <div className="kb-mc-val text-amber-700">
              {formatPrice(74200, isGu)}
            </div>
            <p className="kb-mc-sub">{isGu ? 'વચેટિયા વગર ૧૪.૨% નફો વધ્યો' : '14.2% higher margins without middlemen'}</p>
          </div>

          <div className="kb-metric-card">
            <div className="kb-mc-top">
              <span className="kb-mc-title">{isGu ? 'છેલ્લા ૩૦ દિવસના બિલ્સ' : 'Last 30 Days Invoices'}</span>
              <span className="kb-mc-icon-pill purple">📑</span>
            </div>
            <div className="kb-mc-val text-purple-700">
              {formatNumber(8, isGu)} {isGu ? 'ઇનવોઇસ' : 'Invoices'}
            </div>
            <p className="kb-mc-sub">{isGu ? 'તમામ પેઇડ & ડિજિટલ સહી થયેલ' : 'All Paid & Digitally Signed'}</p>
          </div>

        </div>

        {/* Filter and Export Bar */}
        <div className="kb-b2b-filter-bar">
          <div className="kb-bfb-left">
            <select 
              className="kb-select-month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
            >
              <option value="feb_2025">{isGu ? 'ફેબ્રુઆરી ૨૦૨૫ (ચાલુ માસ)' : 'February 2025 (Current)'}</option>
              <option value="jan_2025">{isGu ? 'જાન્યુઆરી ૨૦૨૫' : 'January 2025'}</option>
              <option value="q4_2024">{isGu ? 'છેલ્લું ત્રિમાસિક (Q4)' : 'Last Quarter (Q4)'}</option>
            </select>

            <div className="kb-filter-pills">
              <button 
                type="button" 
                className={`kb-fp-btn ${filterStatus === 'all' ? 'active' : ''}`}
                onClick={() => setFilterStatus('all')}
              >
                {isGu ? 'તમામ (૮)' : 'All (8)'}
              </button>
              <button 
                type="button" 
                className={`kb-fp-btn ${filterStatus === 'paid' ? 'active' : ''}`}
                onClick={() => setFilterStatus('paid')}
              >
                {isGu ? 'પેઇડ (૮)' : 'Paid (8)'}
              </button>
              <button 
                type="button" 
                className={`kb-fp-btn ${filterStatus === 'itc' ? 'active' : ''}`}
                onClick={() => setFilterStatus('itc')}
              >
                {isGu ? 'ITC ક્લેઇમ્ડ' : 'ITC Claimed'}
              </button>
            </div>

            <div className="kb-search-invoices">
              <span className="kb-si-icon">🔍</span>
              <input 
                type="text" 
                placeholder={isGu ? 'ઇનવોઇસ નં, પાક કે ખેડૂત...' : 'Invoice no, crop or farmer...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="kb-bfb-right">
            <button type="button" className="kb-btn-tally" onClick={handleDownloadXml}>
              📥 {isGu ? 'Tally XML એક્સપોર્ટ' : 'Tally XML Export'}
            </button>
            <button type="button" className="kb-btn-gst-rep" onClick={handleDownloadGstReport}>
              📑 {isGu ? 'GST એકાઉન્ટિંગ રિપોર્ટ' : 'GST Accounting Report'}
            </button>
          </div>
        </div>

        {/* Main Grid: Left (Invoice List) | Right (Official Tax E-Invoice Preview) */}
        <div className="kb-b2b-main-grid">
          
          {/* LEFT: Invoices List */}
          <div className="kb-invoices-column">
            <div className="kb-ic-top-row">
              <h3 className="kb-ic-heading">
                {isGu ? 'બલ્ક ટેક્સ ઇ-ઇનવોઇસ લિસ્ટ' : 'Bulk Tax E-Invoice List'}
              </h3>
              <span className="kb-ic-count">{formatNumber(filteredInvoices.length, isGu)} {isGu ? 'ઇનવોઇસ ઉપલબ્ધ' : 'available'}</span>
            </div>
            <p className="kb-ic-sub">
              {isGu ? 'સરકારી ઈ-વે બિલ સાથે લિંક થયેલી સત્તાવાર જીએસટી પાવતીઓ' : 'Official GST invoices linked with Govt E-Way Bills'}
            </p>

            <div className="kb-invoices-list">
              {filteredInvoices.map((inv) => (
                <div 
                  key={inv.id} 
                  className={`kb-inv-item-card ${activeInvoice.id === inv.id ? 'active' : ''}`}
                  onClick={() => setActiveInvoice(inv)}
                >
                  <div className="kb-iic-top">
                    <div className="kb-iic-id-row">
                      <span className="kb-iic-id">{inv.id}</span>
                      <span className="kb-iic-date">{inv.dateGu}</span>
                      {inv.irnGenerated && (
                        <span className="kb-iic-irn-badge">{isGu ? 'IRN જનરેટેડ' : 'IRN Generated'}</span>
                      )}
                    </div>
                    <div className="kb-iic-amount-col">
                      <div className="kb-iic-amount">{formatPrice(inv.amount, isGu)}</div>
                      <div className="kb-iic-itc">{isGu ? `GST સહિત (ITC: ${formatPrice(inv.itcAmount, isGu)})` : `Inc. GST (ITC: ${formatPrice(inv.itcAmount, false)})`}</div>
                    </div>
                  </div>

                  <div className="kb-iic-body">
                    <div className="kb-iic-farmer-col">
                      <span className="kb-iic-lbl">{isGu ? 'ખેડૂત સંઘ / જૂથ:' : 'Farmer FPO / Group:'}</span>
                      <p className="kb-iic-fpo">{inv.fpoGu}</p>
                      <span className="kb-iic-fpo-loc">{inv.fpoLocationGu}</span>
                    </div>

                    <div className="kb-iic-crop-col">
                      <span className="kb-iic-lbl">{isGu ? 'જથ્થો અને પાક વિગત:' : 'Crop & Quantity:'}</span>
                      <p className="kb-iic-crop-name">{inv.cropGu}</p>
                      <span className="kb-iic-crop-qty">{inv.qtyGu}</span>
                    </div>
                  </div>

                  <div className="kb-iic-bottom">
                    <div className="kb-iic-eway">
                      <span>e-વે બિલ નં: <strong>{inv.ewayBill}</strong></span>
                      <span className="kb-iic-sep">•</span>
                      <span>HSN: <strong>{inv.hsn}</strong></span>
                    </div>
                    <div className="kb-iic-actions">
                      <button 
                        type="button" 
                        className="kb-iic-btn-prev"
                        onClick={(e) => { e.stopPropagation(); setActiveInvoice(inv); }}
                      >
                        👁️ {isGu ? 'પ્રીવ્યૂ' : 'Preview'}
                      </button>
                      <button 
                        type="button" 
                        className="kb-iic-btn-dl"
                        onClick={(e) => { e.stopPropagation(); toast.success(isGu ? `ઇનવોઇસ #${inv.id} PDF ડાઉનલોડ શરૂ થઈ!` : `Invoice #${inv.id} downloading!`); }}
                      >
                        ⬇ PDF
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: Official Gujarat Govt GST E-Invoice Preview */}
          <div className="kb-preview-column">
            <div className="kb-tax-invoice-sheet">
              
              {/* Header */}
              <div className="kb-tis-top">
                <div className="kb-tis-govt">
                  <div className="kb-tis-emblem">🏛️</div>
                  <div>
                    <span className="kb-tis-govt-name">{isGu ? 'ગુજરાત સરકાર GST ટેક્સ ઇનવોઇસ' : 'Govt of Gujarat GST Tax Invoice'}</span>
                    <h2 className="kb-tis-main-title">{isGu ? 'ટેક્સ ઇ-ઇનવોઇસ / પાવતી' : 'TAX E-INVOICE / RECEIPT'}</h2>
                    <span className="kb-tis-act">{isGu ? 'નિયમ ૪૮, CGST/SGST એક્ટ ૨૦૧૭ અન્વયે' : 'Rule 48, CGST/SGST Act 2017'}</span>
                  </div>
                </div>

                {/* QR Code */}
                <div className="kb-tis-qr-box">
                  <svg width="70" height="70" viewBox="0 0 100 100" fill="none">
                    <rect width="100" height="100" fill="#ffffff" stroke="#000000" strokeWidth="2"/>
                    {/* Corner squares */}
                    <rect x="8" y="8" width="28" height="28" fill="#000000" />
                    <rect x="14" y="14" width="16" height="16" fill="#ffffff" />
                    <rect x="18" y="18" width="8" height="8" fill="#000000" />

                    <rect x="64" y="8" width="28" height="28" fill="#000000" />
                    <rect x="70" y="14" width="16" height="16" fill="#ffffff" />
                    <rect x="74" y="18" width="8" height="8" fill="#000000" />

                    <rect x="8" y="64" width="28" height="28" fill="#000000" />
                    <rect x="14" y="70" width="16" height="16" fill="#ffffff" />
                    <rect x="18" y="74" width="8" height="8" fill="#000000" />

                    {/* QR Code Dots */}
                    <rect x="42" y="10" width="8" height="8" fill="#000000" />
                    <rect x="52" y="22" width="6" height="6" fill="#000000" />
                    <rect x="44" y="34" width="12" height="6" fill="#000000" />
                    <rect x="10" y="44" width="6" height="12" fill="#000000" />
                    <rect x="22" y="50" width="10" height="8" fill="#000000" />
                    <rect x="40" y="48" width="20" height="10" fill="#000000" />
                    <rect x="66" y="44" width="8" height="14" fill="#000000" />
                    <rect x="78" y="52" width="12" height="6" fill="#000000" />
                    <rect x="44" y="66" width="10" height="10" fill="#000000" />
                    <rect x="60" y="70" width="8" height="18" fill="#000000" />
                    <rect x="76" y="68" width="14" height="10" fill="#000000" />
                    <rect x="80" y="84" width="10" height="8" fill="#000000" />
                  </svg>
                  <span className="kb-qr-tag">NIC IRN VERIFIED</span>
                </div>
              </div>

              {/* IRN Reference */}
              <div className="kb-tis-irn-box">
                <div>
                  <span className="kb-irn-lbl">{isGu ? 'IRN (ઇનવોઇસ રેફરન્સ નં):' : 'IRN Reference:'}</span>
                  <div className="kb-irn-hash">04a7bd134a6efc1048674902c460d3ef5120410f0ad7302f35d034425cecbba21</div>
                </div>
                <div className="kb-ack-col">
                  <span>Ack No: <strong>122510064102</strong></span>
                  <span>Ack Date: <strong>12-Feb-2025</strong></span>
                </div>
              </div>

              {/* Seller & Buyer 2-Column Box */}
              <div className="kb-tis-parties">
                <div className="kb-party-col">
                  <span className="kb-party-tag">{isGu ? 'વેચનાર (ખેડૂત સંઘ):' : 'Seller (Farmer FPO):'}</span>
                  <h4 className="kb-party-name">{isGu ? 'ભાલ કૃષિ ઉત્પાદક સહકારી મંડળી' : 'Bhal Farmers Producer Co-op'}</h4>
                  <p className="kb-party-addr">{isGu ? 'ધંધુકા એગ્રો સેન્ટર, અમદાવાદ (ગુ.)' : 'Dhandhuka Agro Centre, Ahmedabad'}</p>
                  <div className="kb-party-gst">GSTIN: <strong>24AAAFB1842R1Z2</strong></div>
                </div>

                <div className="kb-party-col">
                  <span className="kb-party-tag">{isGu ? 'ગ્રાહક (વેરિફાઇડ કરિયાણા સ્ટોર):' : 'Buyer (Retail Kirana Store):'}</span>
                  <h4 className="kb-party-name">{isGu ? 'શ્રીનાથજી પ્રોવિઝન સ્ટોર' : 'Shreenathji Provision Store'}</h4>
                  <p className="kb-party-addr">{isGu ? 'જીવરાજ પાર્ક, અમદાવાદ - ૩૮૦૦૫૧' : 'Jivraj Park, Ahmedabad - 380051'}</p>
                  <div className="kb-party-gst">GSTIN: <strong>24AABCS5678Q1Z4</strong></div>
                </div>
              </div>

              {/* Item Line Detail */}
              <div className="kb-tis-items-table">
                <div className="kb-tit-row header">
                  <span className="col-desc">{isGu ? 'પાકની વિગત / HSN' : 'Item Description / HSN'}</span>
                  <span className="col-qty">{isGu ? 'જથ્થો / કરપાત્ર મૂલ્ય' : 'Qty / Taxable Val'}</span>
                </div>
                <div className="kb-tit-row body">
                  <div className="col-desc">
                    <strong>{activeInvoice.cropGu}</strong>
                    <div className="text-xs text-gray-500">HSN: {activeInvoice.hsn} | {activeInvoice.qtyGu}</div>
                  </div>
                  <div className="col-qty">
                    <strong>{formatPrice(activeInvoice.taxableVal, isGu)}</strong>
                  </div>
                </div>
              </div>

              {/* Taxes Math */}
              <div className="kb-tis-calc-rows">
                <div className="kb-tcr-row">
                  <span>{isGu ? 'કુલ કરપાત્ર રકમ (Taxable Value):' : 'Total Taxable Value:'}</span>
                  <strong>{formatPrice(activeInvoice.taxableVal, isGu)}</strong>
                </div>
                <div className="kb-tcr-row">
                  <span>{isGu ? 'SGST (૨.૫% - ગુજરાત રાજ્ય જીએસટી):' : 'SGST (2.5% - Gujarat SGST):'}</span>
                  <span className="text-green-700 font-semibold">+ {formatPrice(activeInvoice.sgst, isGu)}</span>
                </div>
                <div className="kb-tcr-row">
                  <span>{isGu ? 'CGST (૨.૫% - કેન્દ્રીય જીએસટી):' : 'CGST (2.5% - Central CGST):'}</span>
                  <span className="text-green-700 font-semibold">+ {formatPrice(activeInvoice.cgst, isGu)}</span>
                </div>
                <div className="kb-tcr-row muted">
                  <span>{isGu ? 'ગુજરાત મંડી સેસ / APMC ફી (ખેડૂત છૂટ):' : 'APMC Mandi Cess (Exempted):'}</span>
                  <span>{isGu ? '₹૦.૦૦ (મુક્ત)' : '₹0.00 (Exempt)'}</span>
                </div>
                
                <div className="kb-tcr-total">
                  <span>{isGu ? 'કુલ ચૂકવેલ રકમ (ચોખ્ખી રકમ):' : 'Total Amount Paid:'}</span>
                  <strong className="kb-tcr-total-val">{formatPrice(activeInvoice.amount, isGu)}</strong>
                </div>
              </div>

              {/* APMC Legal Exemption Rule Box */}
              <div className="kb-tis-law-note">
                ⚖️ {isGu 
                  ? 'ગુજરાત APMC કિસાન નિયમ અનુસાર ખેડૂતો પાસેથી સીધી ખરીદી પર જીએસટી છૂટ રજિસ્ટર્ડ કરિયાણા સ્ટોર્સ માટે ITC માન્ય છે. આ પાવતી પર કાયદેસર ₹૨,૦૦૦ ની ઇનપુટ ટેક્સ ક્રેડિટ GSTR-2B માં ક્લેઇમ કરી શકાય છે.' 
                  : 'Eligible for 100% ITC under Gujarat APMC direct farm purchase scheme.'}
              </div>

              {/* Digital Seal */}
              <div className="kb-tis-seal-row">
                <div className="kb-tis-seal">
                  <span className="kb-seal-tick">✓</span>
                  <div>
                    <strong>{isGu ? 'કિસાન બજાર લેબ વેરિફાઇડ' : 'KisanBazaar Lab Verified'}</strong>
                    <p>{isGu ? 'ખાદ્ય અધિકૃત પેનલ ટેસ્ટેડ' : 'Certified Food Testing Panel'}</p>
                  </div>
                </div>
                <div className="kb-tis-sign">
                  <div className="kb-sign-text">Digitally Signed by Govt Portal</div>
                  <div className="kb-sign-stamp">{isGu ? 'ડિજિટલ વેરિફાઇડ સહી' : 'Digitally Signed'}</div>
                  <div className="kb-sign-date">12-FEB-2025 11:34:02 IST</div>
                </div>
              </div>

              {/* Invoice Actions */}
              <div className="kb-tis-actions">
                <button 
                  type="button" 
                  className="kb-tis-btn print"
                  onClick={() => window.print()}
                >
                  🖨️ {isGu ? 'પ્રિન્ટ કરો' : 'Print'}
                </button>
                <button 
                  type="button" 
                  className="kb-tis-btn ca"
                  onClick={() => toast.success(isGu ? 'ઇનવોઇસ CA ને ઇમેઇલ થઈ ગયું છે!' : 'Invoice emailed to CA!')}
                >
                  ✉️ {isGu ? 'CA ને મોકલો' : 'Email to CA'}
                </button>
                <button 
                  type="button" 
                  className="kb-tis-btn pdf"
                  onClick={() => toast.success(isGu ? 'સહીવાળી PDF ડાઉનલોડ થઈ ગઈ!' : 'Signed PDF downloaded!')}
                >
                  ⬇ {isGu ? 'સહીવાળી PDF' : 'Signed PDF'}
                </button>
              </div>

            </div>
          </div>

        </div>

        {/* Quick Re-Order Section */}
        <div className="kb-b2b-reorder-section">
          <div className="kb-rs-header">
            <div className="kb-rs-title-wrap">
              <span className="kb-rs-icon">📦</span>
              <div>
                <h3 className="kb-rs-title">
                  {isGu ? 'નવી બોરીઓનો જથ્થો મંગાવો (ક્વિક રી-ઓર્ડર)' : 'Quick Bulk Re-Order for Kirana'}
                </h3>
                <p className="kb-rs-sub">
                  {isGu ? 'કરિયાણા સ્ટોર માટે સ્પેશિયલ હોલસેલ રેટ • ૧ ક્વિન્ટલથી ખેડૂત પાસેથી સીધો માલ દુકાન પર પહોંચશે' : 'Special Wholesale B2B Rates • Direct farm delivery to your store in 50kg bags'}
                </p>
              </div>
            </div>
            <span className="kb-rs-instant-tag">
              ⚡ {isGu ? 'GST ઇનવોઇસ તરત જનરેટ થશે' : 'Instant GST Invoice'}
            </span>
          </div>

          <div className="kb-reorder-grid">
            
            {/* Card 1: Bhalia Wheat */}
            <div className="kb-ro-card">
              <div className="kb-ro-top">
                <span className="kb-ro-tag">{isGu ? 'ટોપ સેલર' : 'Top Seller'}</span>
                <span className="kb-ro-qty-badge">{isGu ? '૨૦ બોરી' : '20 Bags'}</span>
              </div>
              <h4 className="kb-ro-name">{isGu ? 'શરબતી ભાલિયા ઘઉં' : 'Sharbati Bhalia Wheat'}</h4>
              <div className="kb-ro-specs">
                <div>{isGu ? 'પેકિંગ સાઇઝ:' : 'Pack Size:'} <strong>૫૦ કિ.ગ્રા. પ્રતિ બોરી</strong></div>
                <div>{isGu ? 'હોલસેલ રેટ:' : 'Wholesale Rate:'} <strong className="text-green-700">₹૧,૮૨૦ / બોરી</strong></div>
                <div>{isGu ? 'અપેક્ષિત ડિલિવરી:' : 'Est. Delivery:'} <span>૨૪ થી ૩૬ કલાકમાં</span></div>
              </div>
              <button 
                type="button" 
                className="kb-ro-btn"
                onClick={() => handleReorder('શરબતી ભાલિયા ઘઉં (૨૦ બોરી)', 36400)}
              >
                🛒 {isGu ? '૨૦ બોરી ઓર્ડર કરો (₹૩૬,૪૦૦)' : 'Order 20 Bags (₹36,400)'}
              </button>
            </div>

            {/* Card 2: Desi Tuver Dal */}
            <div className="kb-ro-card">
              <div className="kb-ro-top">
                <span className="kb-ro-tag organic">{isGu ? 'ગીર ઓર્ગેનિક' : 'Gir Organic'}</span>
                <span className="kb-ro-qty-badge">{isGu ? '૫ બોરી' : '5 Bags'}</span>
              </div>
              <h4 className="kb-ro-name">{isGu ? 'દેશી તુવેર દાળ અનપોલિશ્ડ' : 'Desi Tuver Dal Unpolished'}</h4>
              <div className="kb-ro-specs">
                <div>{isGu ? 'પેકિંગ સાઇઝ:' : 'Pack Size:'} <strong>૫૦ કિ.ગ્રા. પ્રતિ બોરી</strong></div>
                <div>{isGu ? 'હોલસેલ રેટ:' : 'Wholesale Rate:'} <strong className="text-green-700">₹૬,૧૫૦ / બોરી</strong></div>
                <div>{isGu ? 'અપેક્ષિત ડિલિવરી:' : 'Est. Delivery:'} <span>આવતીકાલે સાંજ સુધી</span></div>
              </div>
              <button 
                type="button" 
                className="kb-ro-btn"
                onClick={() => handleReorder('દેશી તુવેર દાળ (૫ બોરી)', 30750)}
              >
                🛒 {isGu ? '૫ બોરી ઓર્ડર કરો (₹૩૦,૭૫૦)' : 'Order 5 Bags (₹30,750)'}
              </button>
            </div>

            {/* Card 3: Bold Cumin */}
            <div className="kb-ro-card">
              <div className="kb-ro-top">
                <span className="kb-ro-tag gold">{isGu ? 'ઊંઝા સ્પેશિયલ ગ્રેડ-1' : 'Unjha Grade-1'}</span>
                <span className="kb-ro-qty-badge">{isGu ? '૧૦ બોરી' : '10 Bags'}</span>
              </div>
              <h4 className="kb-ro-name">{isGu ? 'સ્પેશિયલ બોલ્ડ જીરું (Cumin)' : 'Special Bold Cumin Seed'}</h4>
              <div className="kb-ro-specs">
                <div>{isGu ? 'પેકિંગ સાઇઝ:' : 'Pack Size:'} <strong>૫૦ કિ.ગ્રા. બોરી (૨.૫ મણ)</strong></div>
                <div>{isGu ? 'હોલસેલ રેટ:' : 'Wholesale Rate:'} <strong className="text-green-700">₹૬,૧૦૦ / બોરી</strong></div>
                <div>{isGu ? 'અપેક્ષિત ડિલિવરી:' : 'Est. Delivery:'} <span>૪૮ કલાકમાં</span></div>
              </div>
              <button 
                type="button" 
                className="kb-ro-btn"
                onClick={() => handleReorder('સ્પેશિયલ બોલ્ડ જીરું (૧૦ બોરી)', 61000)}
              >
                🛒 {isGu ? '૧૦ બોરી ઓર્ડર કરો (₹૬૧,૦૦૦)' : 'Order 10 Bags (₹61,000)'}
              </button>
            </div>

          </div>
        </div>

        {/* Bottom CA / Accountant Direct Access Banner */}
        <div className="kb-ca-access-banner">
          <div className="kb-cab-left">
            <span className="kb-cab-icon">💼</span>
            <div>
              <h4 className="kb-cab-title">
                {isGu ? 'તમારા CA અથવા એકાઉન્ટન્ટ માટે સીધો પોર્ટલ એક્સેસ આપો' : 'Provide Direct Portal Access to your CA or Accountant'}
              </h4>
              <p className="kb-cab-desc">
                {isGu 
                  ? 'દર મહિને જીએસટી રિટર્ન ભરવા માટે ઇનવોઇસ ડાઉનલોડ કરવાની ઝંઝટમાંથી મુક્તિ. એકાઉન્ટન્ટ સીધા જ Tally અને JSON ફોર્મેટમાં બિલ ડાઉનલોડ કરી શકશે.'
                  : 'Zero hassle for monthly GST filing. Your CA can directly fetch JSON, XML and PDF invoices from this portal.'}
              </p>
            </div>
          </div>

          <button type="button" className="kb-cab-btn" onClick={handleGenerateCaLink}>
            {isGu ? 'CA એક્સેસ લિંક જનરેટ કરો →' : 'Generate CA Access Link →'}
          </button>
        </div>

      </div>

    </div>
  );
};

export default PublicBuyerB2BPage;
