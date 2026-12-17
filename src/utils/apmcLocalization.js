import { translateCropName } from './cropConstants';
import { formatDigits } from './numberUtils';

/**
 * Pure Gujarati translations for all 98+ AGMARKNET commodities returned by data.gov.in.
 * When lang === 'gu', renders strictly in pure Gujarati without English parentheticals.
 */
const AGMARKNET_COMMODITY_GU = [
  [/cummin|cumin|jeera/i, 'જીરૂ'],
  [/groundnut\s*\(split\)/i, 'મગફળી ફાડા'],
  [/ground\s*nut\s*seed/i, 'મગફળી દાણા'],
  [/ground\s*nut|groundnut/i, 'મગફળી'],
  [/cotton\s*seed/i, 'કપાસિયા'],
  [/cotton/i, 'કપાસ'],
  [/kabuli\s*chana|chickpeas-white/i, 'કાબુલી ચણા'],
  [/gram\s*raw|chholia/i, 'લીલા ચણા (જિંજરા)'],
  [/bengal\s*gram|gram\(whole\)|chickpea/i, 'ચણા'],
  [/green\s*gram|moong/i, 'મગ'],
  [/black\s*gram|urd/i, 'અડદ'],
  [/arhar|tur|red\s*gram/i, 'તુવેર'],
  [/pegeon\s*pea|pigeon\s*pea|arhar\s*fali/i, 'લીલી તુવેર શિંગ'],
  [/castor/i, 'એરંડા'],
  [/sesamum|sesame|gingelly|til/i, 'તલ'],
  [/soyabean|soybean/i, 'સોયાબીન'],
  [/mustard/i, 'રાયડો'],
  [/wheat/i, 'ઘઉં'],
  [/paddy\s*\(fine/i, 'ડાંગર (બારીક/જીરાસર)'],
  [/paddy|rice/i, 'ડાંગર'],
  [/bajra|pearl\s*millet|cumbu/i, 'બાજરી'],
  [/maize/i, 'મકાઈ'],
  [/jowar|sorghum/i, 'જુવાર'],
  [/millets/i, 'શ્રી અન્ન (મિલેટ્સ)'],
  [/rajgir/i, 'રાજગરો'],
  [/onion\s*green/i, 'લીલી ડુંગળી'],
  [/onion/i, 'ડુંગળી'],
  [/sweet\s*potato/i, 'શક્કરિયા'],
  [/potato/i, 'બટાકા'],
  [/dry\s*chillies|chillies/i, 'સૂકા મરચા'],
  [/green\s*chill?i/i, 'લીલા મરચા'],
  [/capsicum/i, 'કેપ્સિકમ (સિમલા મરચા)'],
  [/garlic/i, 'લસણ'],
  [/corri?ander\s*\(leaves\)/i, 'લીલા ધાણા (કોથમીર)'],
  [/corri?ander\s*seed/i, 'ધાણા (સૂકા)'],
  [/ajwan/i, 'અજમો'],
  [/soanf|fennel|variyali/i, 'વરિયાળી'],
  [/isabgol/i, 'ઇસબગુલ'],
  [/suva|dill\s*seed/i, 'સુવા દાણા'],
  [/methi\s*seeds/i, 'મેથી દાણા'],
  [/methi\s*\(leaves\)/i, 'મેથીની ભાજી'],
  [/turmeric/i, 'લીલી હળદર'],
  [/ginger/i, 'લીલું આદુ'],
  [/mint|pudina/i, 'ફુદીનો'],
  [/spinach/i, 'પાલક ભાજી'],
  [/tomato/i, 'ટામેટા'],
  [/banana\s*-\s*green/i, 'કાચા કેળા'],
  [/banana/i, 'કેળા'],
  [/brinjal/i, 'રીંગણ'],
  [/cabbage/i, 'કોબીજ'],
  [/cauliflower/i, 'ફ્લાવર'],
  [/carrot/i, 'ગાજર'],
  [/radd?ish/i, 'મૂળા'],
  [/beetroot/i, 'બીટ'],
  [/bhindi|ladies\s*finger/i, 'ભીંડા'],
  [/lemon/i, 'લીંબુ'],
  [/apple/i, 'સફરજન'],
  [/grapes/i, 'દ્રાક્ષ'],
  [/chikoos|sapota/i, 'ચીકુ'],
  [/guava/i, 'જામફળ'],
  [/mango/i, 'કેરી'],
  [/mousambi|sweet\s*lime/i, 'મોસંબી'],
  [/orange/i, 'સંતરા'],
  [/papaya\s*\(raw\)/i, 'કાચા પપૈયા'],
  [/papaya/i, 'પપૈયા'],
  [/pineapple/i, 'અનાનસ'],
  [/pomegranate/i, 'દાડમ'],
  [/seetap[ah]l/i, 'સીતાફળ'],
  [/ber\(|zizyphus/i, 'બોર'],
  [/water\s*melon/i, 'તડબૂચ'],
  [/tender\s*coconut/i, 'તરોફા નાળિયેર'],
  [/bottle\s*gourd/i, 'દૂધી'],
  [/bitter\s*gourd/i, 'કારેલા'],
  [/ridge\s*guard|ridgegourd|tori/i, 'તુરિયા'],
  [/sponge\s*gourd/i, 'ગલકા'],
  [/snake\s*guard|snakegourd/i, 'પંડોળા'],
  [/pointed\s*gourd|parval/i, 'પરવળ'],
  [/little\s*gourd|kundru/i, 'ટીંડોળા'],
  [/tinda/i, 'ટીંડા'],
  [/pumpkin/i, 'કોળું'],
  [/cucumbar|cucumber|kheera/i, 'કાકડી'],
  [/long\s*melon|kakri/i, 'કાકડી (ચીભડું)'],
  [/drumstick/i, 'સરગવાની શિંગ'],
  [/elephant\s*yam|suran/i, 'સૂરણ'],
  [/yam\s*\(ratalu\)/i, 'રતાળુ'],
  [/surat\s*beans|papadi/i, 'સુરતી પાપડી'],
  [/indian\s*beans|seam/i, 'વાલોળ પાપડી'],
  [/french\s*beans|frasbean/i, 'ફણસી (ફ્રેન્ચ બીન્સ)'],
  [/cowpea/i, 'ચોળી'],
  [/guar\s*seed/i, 'ગુવાર બીજ'],
  [/cluster\s*beans|^guar$/i, 'ગુવાર'],
  [/beans/i, 'બીન્સ (શિંગો)'],
  [/pea\s*pod|peas\s*wet/i, 'લીલા વટાણા'],
  [/kulthi|horse\s*gram/i, 'કળથી'],
  [/mataki/i, 'મઠ'],
  [/moath\s*dal/i, 'મઠ દાળ'],
  [/other\s*pulses/i, 'અન્ય કઠોળ'],
];

const VARIETY_MAP_GU = [
  [/^local$/i, 'લોકલ'],
  [/^other$/i, 'અન્ય'],
  [/^average\s*\(whole\)$/i, 'સરેરાશ (આખા)'],
  [/^average$/i, 'સરેરાશ'],
  [/^desi\s*\(whole\)$/i, 'દેશી (આખા)'],
  [/^desh?i$/i, 'દેશી'],
  [/^desh?i\s*red$/i, 'દેશી લાલ'],
  [/^desh?i\s*white$/i, 'દેશી સફેદ'],
  [/^hybrid\/local$/i, 'હાઇબ્રિડ / લોકલ'],
  [/^hybrid\s*red.*$/i, 'હાઇબ્રિડ લાલ'],
  [/^hybrid$/i, 'હાઇબ્રિડ'],
  [/^shanker\s*6.*$/i, 'શંકર-૬ (૩૦mm)'],
  [/^narma\s*bt\s*cotton$/i, 'નરમા બી.ટી. કપાસ'],
  [/^cotton\s*\(ginned\)$/i, 'રૂ (જીન કરેલ)'],
  [/^cotton\s*\(unginned\)$/i, 'કપાસ (કાચો)'],
  [/^co-2\s*\(unginned\)$/i, 'સી.ઓ.-૨ કપાસ'],
  [/^h\.b\s*\(unginned\)$/i, 'H.B કપાસ'],
  [/^h\.y\.4\s*\(unginned\)$/i, 'H.Y.૪ કપાસ'],
  [/^rch-2$/i, 'RCH-૨ કપાસ'],
  [/^g20$/i, 'G-૨૦'],
  [/^jl-24$/i, 'JL-૨૪'],
  [/^bold$/i, 'બોલ્ડ (મોટા દાણા)'],
  [/^lokwan\s*gujrat$/i, 'લોકવન ગુજરાત'],
  [/^lokwan$/i, 'લોકવન'],
  [/^sharbati$/i, 'શરબતી'],
  [/^sonalika$/i, 'સોનાલિકા'],
  [/^kalyan$/i, 'કલ્યાણ'],
  [/^pissi$/i, 'પિસ્સી'],
  [/^147\s*average$/i, '૧૪૭ સરેરાશ'],
  [/^2189\s*no\.\s*2$/i, '૨૧૮૯ નં. ૨'],
  [/^white\s*\(safed\)$/i, 'સફેદ'],
  [/^white\s*\(whole\)$/i, 'સફેદ (આખા)'],
  [/^white$/i, 'સફેદ'],
  [/^yellow$/i, 'પીળો'],
  [/^black$/i, 'કાળો'],
  [/^green\s*\(whole\)$/i, 'લીલા (આખા)'],
  [/^green$/i, 'લીલો'],
  [/^whole$/i, 'આખા'],
  [/^seed$/i, 'બીજ'],
  [/^nasik$/i, 'નાસિક'],
  [/^medium\s*fine$/i, 'મધ્યમ બારીક'],
  [/^medium$/i, 'મધ્યમ'],
  [/^round\/long$/i, 'ગોળ / લાંબુ'],
  [/^round$/i, 'ગોળ'],
  [/^rajkot\s*t-9$/i, 'રાજકોટ T-૯'],
  [/^african\s*sarson$/i, 'આફ્રિકન સરસવ'],
  [/^banana\s*-\s*green$/i, 'કાચા કેળા'],
  [/^banana\s*-\s*ripe$/i, 'પાકા કેળા'],
  [/^mango\s*-\s*raw-ripe$/i, 'કાચી-પાકી કેરી'],
  [/^jowar\s*\(\s*white\)$/i, 'સફેદ જુવાર'],
  [/^paddy\s*fine$/i, 'બારીક ડાંગર'],
  [/^paddy$/i, 'ડાંગર'],
  [/^ground\s*nut\s*seed$/i, 'મગફળી દાણા'],
  [/^groundnut\s*\(split\)$/i, 'મગફળી ફાડા'],
  [/^g[uw]a+r$/i, 'ગુવાર'],
  [/^a-1,\s*green$/i, 'A-૧ લીલા'],
  [/^amruthapani$/i, 'અમૃતપાણી'],
  [/^arkasheela\s*mattigulla$/i, 'મટ્ટીગુલ્લા'],
  [/^balli\/habbu$/i, 'બલ્લી/હબ્બુ'],
];

const GRADE_MAP_GU = {
  faq: 'સરેરાશ (FAQ)',
  'non-faq': 'નોન-FAQ',
  'grade a': 'ગ્રેડ અ',
  'grade b': 'ગ્રેડ બ',
  'grade range-3': 'ગ્રેડ-૩',
  large: 'મોટું',
  medium: 'મધ્યમ',
  local: 'લોકલ',
};

export function getApmcCommodityLabel(rawCommodity, lang = 'gu') {
  const raw = String(rawCommodity || '').trim();
  if (!raw) return '';
  if (lang !== 'gu') return raw;
  for (const [re, guName] of AGMARKNET_COMMODITY_GU) {
    if (re.test(raw)) return guName;
  }
  const t = translateCropName(raw, 'gu');
  return t && t !== raw ? t : raw;
}

export function getApmcVarietyLabel(rawVariety, rawCommodity = '', lang = 'gu') {
  const v = String(rawVariety || '').trim();
  if (!v) return '';
  if (lang !== 'gu') return v;
  if (rawCommodity && v.toLowerCase() === String(rawCommodity).trim().toLowerCase()) {
    return '';
  }
  for (const [re, guVar] of VARIETY_MAP_GU) {
    if (re.test(v)) return guVar;
  }
  // Fallback: check commodity table (since Agmarknet often repeats commodity in variety field)
  for (const [re, guName] of AGMARKNET_COMMODITY_GU) {
    if (re.test(v)) return guName;
  }
  return formatDigits(v, true);
}

export function getApmcGradeLabel(rawGrade, lang = 'gu') {
  const g = String(rawGrade || 'FAQ').trim();
  if (lang !== 'gu') return g;
  return GRADE_MAP_GU[g.toLowerCase()] || formatDigits(g, true);
}
