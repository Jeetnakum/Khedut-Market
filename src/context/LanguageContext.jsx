import { createContext, useContext, useState, useCallback } from 'react';
import {
  toGuDigits,
  toEnDigits,
  formatDigits,
  formatNumber,
  formatPrice,
} from '../utils/numberUtils';

/* ============================================================
   LANGUAGE CONTEXT — Gujarati ↔ English
   Usage:
     const { lang, t, toggleLang, setLanguage, formatNumber, formatPrice, formatDigits } = useLanguage();
     lang === 'gu' | 'en'
     t('key')  → returns translated string
     formatPrice(1720) → '₹૧,૭૨૦' (gu) or '₹1,720' (en)
     formatNumber(350) → '૩૫૦' (gu) or '350' (en)
     formatDigits('7.4%') → '૭.૪%' (gu) or '7.4%' (en)
   ============================================================ */

export const TRANSLATIONS = {
  /* ======== NAVBAR ======== */
  home:        { gu: 'મુખ્ય પેજ',   en: 'Home' },
  marketplace: { gu: 'બજાર પાક',   en: 'Marketplace' },
  apmcRates:   { gu: 'મંડી ભાવ',    en: 'APMC Rates' },
  about:       { gu: 'અમારા વિશે',  en: 'About' },
  helpline:    { gu: 'સહાયતા',      en: 'Helpline' },
  dashboard:   { gu: 'ડેશબોર્ડ',    en: 'Dashboard' },
  login:       { gu: 'લૉગ ઇન',      en: 'Login' },
  register:    { gu: 'નોંધણી',      en: 'Register' },
  logout:      { gu: 'લૉગઆઉટ',     en: 'Logout' },
  sellCrop:    { gu: '+ પાક વેચો',  en: '+ Sell Crop' },

  /* ======== COMMON ======== */
  loading:      { gu: 'લોડ થઈ રહ્યું છે...', en: 'Loading...' },
  noData:       { gu: 'કોઈ ડેટા મળ્યો નથી', en: 'No data found' },
  price:        { gu: 'ભાવ',          en: 'Price' },
  quantity:     { gu: 'જથ્થો',       en: 'Quantity' },
  location:     { gu: 'સ્થળ',        en: 'Location' },
  date:         { gu: 'તારીખ',       en: 'Date' },
  status:       { gu: 'સ્થિતિ',      en: 'Status' },
  actions:      { gu: 'ક્રિયાઓ',    en: 'Actions' },
  save:         { gu: 'સાચવો',       en: 'Save' },
  cancel:       { gu: 'રદ કરો',      en: 'Cancel' },
  delete:       { gu: 'દૂર કરો',     en: 'Delete' },
  edit:         { gu: 'સંપાદિત કરો', en: 'Edit' },
  add:          { gu: 'ઉમેરો',       en: 'Add' },
  search:       { gu: 'શોધો',        en: 'Search' },
  back:         { gu: 'પાછળ',       en: 'Back' },
  next:         { gu: 'આગળ',         en: 'Next' },
  yes:          { gu: 'હા',           en: 'Yes' },
  no:           { gu: 'ના',           en: 'No' },
  total:        { gu: 'કુલ',          en: 'Total' },
  messages:     { gu: 'સંદેશ',       en: 'Messages' },
  profile:      { gu: 'પ્રોફાઇલ',   en: 'Profile' },
  settings:     { gu: 'સેટિંગ્સ',    en: 'Settings' },
  crops:        { gu: 'પાક',          en: 'Crops' },
  farmer:       { gu: 'ખેડૂત',       en: 'Farmer' },
  trader:       { gu: 'વેપારી',      en: 'Trader' },
  admin:        { gu: 'એડ્મિન',      en: 'Admin' },
  submit:       { gu: 'સબમિટ',       en: 'Submit' },
  filter:       { gu: 'ફિલ્ટર',     en: 'Filter' },
  sortBy:       { gu: 'ક્રમ',       en: 'Sort By' },
};

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(
    () => localStorage.getItem('km_lang') || 'gu'
  );

  const toggleLang = useCallback(() => {
    setLang(prev => {
      const next = prev === 'gu' ? 'en' : 'gu';
      localStorage.setItem('km_lang', next);
      return next;
    });
  }, []);

  const setLanguage = useCallback((newLang) => {
    if (newLang === 'gu' || newLang === 'en') {
      localStorage.setItem('km_lang', newLang);
      setLang(newLang);
    }
  }, []);

  /* t('key') → translated string */
  const t = useCallback((key) => {
    const entry = TRANSLATIONS[key];
    if (!entry) return key;
    return entry[lang] ?? entry['en'];
  }, [lang]);

  const isGu = lang === 'gu';

  const fnFormatNumber = useCallback((num, possibleIsGu) => {
    const useGu = typeof possibleIsGu === 'boolean' ? possibleIsGu : isGu;
    return formatNumber(num, useGu);
  }, [isGu]);

  const fnFormatPrice = useCallback((num, unitOrIsGu = '', possibleUnit = '') => {
    if (typeof unitOrIsGu === 'boolean') {
      return formatPrice(num, unitOrIsGu, typeof possibleUnit === 'string' ? possibleUnit : '');
    }
    return formatPrice(num, isGu, typeof unitOrIsGu === 'string' ? unitOrIsGu : '');
  }, [isGu]);

  const fnFormatDigits = useCallback((val, possibleIsGu) => {
    const useGu = typeof possibleIsGu === 'boolean' ? possibleIsGu : isGu;
    return formatDigits(val, useGu);
  }, [isGu]);

  return (
    <LanguageContext.Provider value={{
      lang,
      isGu,
      toggleLang,
      setLanguage,
      t,
      formatNumber: fnFormatNumber,
      formatPrice: fnFormatPrice,
      formatDigits: fnFormatDigits,
      toGuDigits,
      toEnDigits
    }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
export default LanguageContext;
