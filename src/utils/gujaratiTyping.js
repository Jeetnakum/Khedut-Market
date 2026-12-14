import { formatDigits } from './numberUtils';

// Exact Gujlish -> Gujarati dictionary for farming & deal-room chat words
const GUJLISH_WORD_DICT = {
  // Pronouns & common verbs
  hu: 'હું',
  hoon: 'હું',
  ame: 'અમે',
  tame: 'તમે',
  tamne: 'તમને',
  tamaro: 'તમારો',
  tamari: 'તમારી',
  tamaru: 'તમારું',
  maro: 'મારો',
  mari: 'મારી',
  maru: 'મારું',
  mane: 'મને',
  apne: 'આપણે',
  chu: 'છું',
  chhu: 'છું',
  chhe: 'છે',
  che: 'છે',
  chho: 'છો',
  cho: 'છો',
  hata: 'હતા',
  hatu: 'હતું',
  hase: 'હશે',
  nathi: 'નથી',
  naa: 'ના',
  na: 'ના',
  haa: 'હા',
  ha: 'હા',
  ok: 'ઓકે',
  okay: 'ઓકે',
  ji: 'જી',
  bhai: 'ભાઈ',
  saheb: 'સાહેબ',
  kaka: 'કાકા',
  mitra: 'મિત્ર',
  namaste: 'નમસ્તે',
  ram: 'રામ',
  jay: 'જય',
  khedut: 'ખેડૂત',
  vepari: 'વેપારી',
  abhar: 'આભાર',
  aabhar: 'આભાર',
  dhanyavad: 'ધન્યવાદ',
  krupa: 'કૃપા',
  karine: 'કરીને',

  // Deal, rate, weight & transport words
  bhav: 'ભાવ',
  bhaav: 'ભાવ',
  rate: 'ભાવ',
  price: 'ભાવ',
  kimat: 'કિંમત',
  paisa: 'પૈસા',
  rupiya: 'રૂપિયા',
  rakam: 'રકમ',
  jattho: 'જથ્થો',
  mal: 'માલ',
  maal: 'માલ',
  pak: 'પાક',
  paak: 'પાક',
  gadi: 'ગાડી',
  gaadi: 'ગાડી',
  truck: 'ટ્રક',
  tempo: 'ટેમ્પો',
  tractor: 'ટ્રેક્ટર',
  driver: 'ડ્રાઇવર',
  number: 'નંબર',
  phone: 'ફોન',
  mobile: 'મોબાઇલ',
  call: 'કોલ',
  kale: 'કાલે',
  kaale: 'કાલે',
  aaje: 'આજે',
  aje: 'આજે',
  atyare: 'અત્યારે',
  savare: 'સવારે',
  savaare: 'સવારે',
  bapore: 'બપોરે',
  sanje: 'સાંજે',
  saanje: 'સાંજે',
  ratre: 'રાત્રે',
  jaldi: 'જલ્દી',
  moklu: 'મોકલું',
  moklo: 'મોકલો',
  moklie: 'મોકલીએ',
  mokli: 'મોકલી',
  moklisu: 'મોકલીશું',
  aavu: 'આવું',
  aavo: 'આવો',
  aavse: 'આવશે',
  karo: 'કરો',
  karu: 'કરું',
  kari: 'કરી',
  karsu: 'કરીશું',
  karso: 'કરશો',
  leso: 'લેશો',
  laine: 'લઈને',
  aapso: 'આપશો',
  aapu: 'આપું',
  aapo: 'આપો',
  rakho: 'રાખો',
  rakhsu: 'રાખીશું',
  thase: 'થશે',
  thay: 'થાય',
  gayu: 'ગયું',
  gayo: 'ગયો',
  final: 'ફાઇનલ',
  pakku: 'પાક્કું',
  pakko: 'પાક્કો',
  deal: 'ડીલ',
  sodo: 'સોદો',
  manjur: 'મંજૂર',
  okchhe: 'મંજૂર છે',
  saro: 'સારો',
  sari: 'સારી',
  saru: 'સારું',
  uttam: 'ઉત્તમ',
  gunvatta: 'ગુણવત્તા',
  quality: 'ગુણવત્તા',
  bhej: 'ભેજ',
  koro: 'કોરો',
  saaf: 'સાફ',
  sarf: 'સાફ',
  vajan: 'વજન',
  kanto: 'કાંટો',
  dharmakanto: 'ધર્મકાંટો',
  dharmkanto: 'ધર્મકાંટો',
  slip: 'સ્લિપ',
  mandi: 'મંડી',
  yard: 'યાર્ડ',
  apmc: 'એપીએમસી',
  gam: 'ગામ',
  gaam: 'ગામ',
  khetar: 'ખેતર',
  farm: 'ખેતર',
  sarve: 'સર્વે',
  baki: 'બાકી',
  ochho: 'ઓછો',
  vadhu: 'વધુ',
  thodo: 'થોડો',
  ketla: 'કેટલા',
  ketlo: 'કેટલો',
  ketlu: 'કેટલું',
  kyare: 'ક્યારે',
  kya: 'ક્યાં',
  kyaa: 'ક્યાં',
  kevi: 'કેવી',
  kevo: 'કેવો',
  kevu: 'કેવું',
  shun: 'શું',
  shu: 'શું',
  pan: 'પણ',
  ane: 'અને',
  ke: 'કે',
  mate: 'માટે',
  sathe: 'સાથે',
  par: 'પર',
  thi: 'થી',
  maa: 'માં',
  ma: 'માં',
  no: 'નો',
  ni: 'ની',
  nu: 'નું',
  taiyar: 'તૈયાર',
  bharai: 'ભરાઈ',
  bardan: 'બારદાન',
  goni: 'ગોણી',
  bori: 'બોરી',
  man: 'મણ',
  quintal: 'ક્વિન્ટલ',
  kilo: 'કિલો',
  kg: 'કિગ્રા',
  ton: 'ટન',
  photo: 'ફોટો',
  rtgs: 'આરટીજીએસ',
  neft: 'એનઇએફટી',
  upi: 'યુપીઆઈ',
  cash: 'રોકડા',
  payment: 'ચૂકવણી',
  hello: 'નમસ્તે',
  hi: 'નમસ્તે',
  please: 'કૃપા કરીને',
  thanks: 'આભાર',
  thank: 'આભાર',
  yes: 'હા',
  wait: 'રાહ જુઓ',
  ready: 'તૈયાર',
  confirm: 'કન્ફર્મ',
  send: 'મોકલો',
  done: 'પૂર્ણ',

  // Common crop names
  kapas: 'કપાસ',
  magfali: 'મગફળી',
  mungfali: 'મગફળી',
  jiru: 'જીરું',
  jeeru: 'જીરું',
  chana: 'ચણા',
  ghau: 'ઘઉં',
  ghav: 'ઘઉં',
  bajri: 'બાજરી',
  juvar: 'જુવાર',
  makai: 'મકાઈ',
  soyabean: 'સોયાબીન',
  eranda: 'એરંડા',
  tal: 'તલ',
  raydo: 'રાયડો',
  dungri: 'ડુંગળી',
  bataka: 'બટાકા',
  tameta: 'ટામેટા',
  marcha: 'મરચા',
  tuver: 'તુવેર',
  mag: 'મગ',
  adad: 'અડદ',
  dangar: 'ડાંગર',
};

const INDEP_VOWELS = [
  ['ai', 'ઐ'],
  ['au', 'ઔ'],
  ['aa', 'આ'],
  ['ee', 'ઈ'],
  ['ii', 'ઈ'],
  ['oo', 'ઊ'],
  ['uu', 'ઊ'],
  ['ri', 'ઋ'],
  ['a', 'અ'],
  ['i', 'ઇ'],
  ['u', 'ઉ'],
  ['e', 'એ'],
  ['o', 'ઓ'],
];

const MATRAS = [
  ['ai', 'ૈ'],
  ['au', 'ૌ'],
  ['aa', 'ા'],
  ['ee', 'ી'],
  ['ii', 'ી'],
  ['oo', 'ૂ'],
  ['uu', 'ૂ'],
  ['a', ''],
  ['i', 'િ'],
  ['u', 'ુ'],
  ['e', 'ે'],
  ['o', 'ો'],
];

const CONSONANTS = [
  ['ksh', 'ક્ષ'],
  ['gny', 'જ્ઞ'],
  ['chh', 'છ'],
  ['shh', 'ષ'],
  ['kh', 'ખ'],
  ['gh', 'ઘ'],
  ['ch', 'ચ'],
  ['jh', 'ઝ'],
  ['th', 'થ'],
  ['dh', 'ધ'],
  ['ph', 'ફ'],
  ['bh', 'ભ'],
  ['sh', 'શ'],
  ['ng', 'ંગ'],
  ['k', 'ક'],
  ['g', 'ગ'],
  ['c', 'ચ'],
  ['j', 'જ'],
  ['t', 'ત'],
  ['d', 'દ'],
  ['n', 'ન'],
  ['p', 'પ'],
  ['f', 'ફ'],
  ['b', 'બ'],
  ['m', 'મ'],
  ['y', 'ય'],
  ['r', 'ર'],
  ['l', 'લ'],
  ['v', 'વ'],
  ['w', 'વ'],
  ['s', 'સ'],
  ['h', 'હ'],
  ['z', 'ઝ'],
  ['q', 'ક'],
  ['x', 'ક્સ'],
];

function phoneticWordToGu(rawWord) {
  const w = rawWord.toLowerCase();
  if (GUJLISH_WORD_DICT[w]) return GUJLISH_WORD_DICT[w];

  let out = '';
  let i = 0;

  while (i < w.length) {
    let matched = false;

    for (const [pat, guCons] of CONSONANTS) {
      if (w.startsWith(pat, i)) {
        i += pat.length;
        let vowelMatched = false;

        // Check anusvara / nasal 'n'/'m' right after short 'a' vs directly
        for (const [vPat, matra] of MATRAS) {
          if (w.startsWith(vPat, i)) {
            out += guCons + matra;
            i += vPat.length;
            vowelMatched = true;
            break;
          }
        }

        if (!vowelMatched) {
          out += guCons;
        }
        matched = true;
        break;
      }
    }

    if (matched) continue;

    for (const [vPat, guV] of INDEP_VOWELS) {
      if (w.startsWith(vPat, i)) {
        out += guV;
        i += vPat.length;
        matched = true;
        break;
      }
    }

    if (!matched) {
      out += w[i];
      i += 1;
    }
  }

  return out;
}

/**
 * Converts Latin words + ASCII digits to Gujarati script & digits,
 * preserving punctuation, URLs, and already-Gujarati characters.
 */
export function transliterateToGujarati(input) {
  const str = String(input || '');
  if (!str) return '';

  // Tokenize keeping whitespace, punctuation, and symbols intact
  const tokens = str.split(/([A-Za-z]+|\d+)/);
  return tokens
    .map((tok) => {
      if (!tok) return tok;
      if (/^[A-Za-z]+$/.test(tok)) return phoneticWordToGu(tok);
      if (/^\d+$/.test(tok)) return formatDigits(tok, true);
      return tok;
    })
    .join('');
}

/**
 * Converts ONLY completed Latin words followed by whitespace or punctuation,
 * so the active word being typed does not jump mid-syllable.
 */
export function transliterateCompletedWordsToGujarati(input) {
  const str = String(input || '');
  if (!str) return '';
  return str.replace(/([A-Za-z]+)([\s.,!?])/g, (_, word, tail) => `${phoneticWordToGu(word)}${tail}`).replace(/\d+/g, (d) => formatDigits(d, true));
}

/**
 * Formats a Date/ISO timestamp cleanly without leaking English "pm"/"am" in Gujarati mode.
 */
export function formatChatTime(dateVal, isGu = false) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';

  if (!isGu) {
    return d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).toUpperCase();
  }

  const h24 = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const h12 = h24 % 12 || 12;
  const hStr = String(h12).padStart(2, '0');
  let period = 'સવારે';
  if (h24 >= 12 && h24 < 16) period = 'બપોરે';
  else if (h24 >= 16 && h24 < 20) period = 'સાંજે';
  else if (h24 >= 20 || h24 < 4) period = 'રાત્રે';

  return `${period} ${formatDigits(`${hStr}:${m}`, true)}`;
}
