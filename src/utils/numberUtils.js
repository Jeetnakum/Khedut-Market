/* ============================================================
   NUMBER & CURRENCY UTILITIES FOR GUJARATI ↔ ENGLISH
   Ensures 100% consistent digits across Gujarati (૦-૯) and English (0-9)
   ============================================================ */

const GU_DIGITS = ['૦', '૧', '૨', '૩', '૪', '૫', '૬', '૭', '૮', '૯'];
const GU_TO_EN = {
  '૦': '0', '૧': '1', '૨': '2', '૩': '3', '૪': '4',
  '૫': '5', '૬': '6', '૭': '7', '૮': '8', '૯': '9'
};

/**
 * Converts English or mixed digits into pure Gujarati digits (૦-૯)
 */
export const toGuDigits = (val) => {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/[૦-૯]/g, (d) => GU_TO_EN[d] || d)
    .replace(/[0-9]/g, (d) => GU_DIGITS[Number(d)]);
};

/**
 * Converts Gujarati digits (૦-૯) into standard English digits (0-9)
 */
export const toEnDigits = (val) => {
  if (val === null || val === undefined) return '';
  return String(val).replace(/[૦-૯]/g, (d) => GU_TO_EN[d] || d);
};

/**
 * Transforms any string or number so all embedded digits match the target language
 */
export const formatDigits = (val, isGu) => {
  if (val === null || val === undefined) return '';
  return isGu ? toGuDigits(val) : toEnDigits(val);
};

/**
 * Formats a number with Indian comma grouping (en-IN) and converts to Gujarati digits if isGu is true.
 * e.g. 1720 -> '૧,૭૨૦' (gu) or '1,720' (en)
 */
export const formatNumber = (num, isGu) => {
  if (num === null || num === undefined || num === '') return '';
  const cleanStr = toEnDigits(num);
  const parsed = Number(cleanStr);
  if (isNaN(parsed)) return formatDigits(num, isGu);
  const formattedEn = parsed.toLocaleString('en-IN');
  return isGu ? toGuDigits(formattedEn) : formattedEn;
};

/**
 * Formats a currency value with ₹ symbol and optional unit.
 * e.g. formatPrice(1720, true, '/મણ') -> '₹૧,૭૨૦/મણ'
 *      formatPrice(1720, false, '/20kg') -> '₹1,720/20kg'
 */
export const formatPrice = (num, isGu = false, unit = '') => {
  const cleanIsGu = typeof isGu === 'boolean' ? isGu : (typeof isGu === 'string' && isGu === 'gu');
  const formatted = formatNumber(num, cleanIsGu);
  if (!formatted) return '';
  const safeUnit = typeof unit === 'string' ? unit : '';
  return `₹${formatted}${safeUnit}`;
};

/**
 * Normalizes a localized numeric input string (Gujarati or English digits) into clean ASCII digits.
 */
export const cleanNumericInput = (val, allowDecimal = true) => {
  const en = toEnDigits(val ?? '');
  if (!allowDecimal) return en.replace(/\D/g, '');
  const stripped = en.replace(/[^\d.]/g, '');
  const dotIdx = stripped.indexOf('.');
  if (dotIdx === -1) return stripped;
  return stripped.slice(0, dotIdx + 1) + stripped.slice(dotIdx + 1).replace(/\./g, '');
};
