import { formatNumber, formatDigits } from './numberUtils';

// Complete Gujarat crop catalog (225+ crops across 11 groups) — Most Popular Gujarat APMC Crops first, bilingual EN/GU
// Prices are indicative per-quintal reference rates; farmer always edits the final asking rate.

const GROUP_META = [
  { key: 'popular', en: 'Most Popular Gujarat Crops', gu: '⭐ મુખ્ય અને સૌથી વધુ વેચાતા પાક', icon: '⭐', img: '/crops/groundnut.jpg' },
  { key: 'cereals', en: 'Cereals & Millets', gu: 'અનાજ', icon: '🌾', img: '/crops/wheat.jpg' },
  { key: 'pulses', en: 'Pulses & Lentils', gu: 'કઠોળ અને દાળ', icon: '🫘', img: '/crops/groundnut.jpg' },
  { key: 'oilseeds', en: 'Oilseeds', gu: 'તેલીબિયાં', icon: '🥜', img: '/crops/mustard.jpg' },
  { key: 'vegetables', en: 'Vegetables', gu: 'શાકભાજી', icon: '🥬', img: '/crops/cotton.jpg' },
  { key: 'fruits', en: 'Fruits', gu: 'ફળો', icon: '🥭', img: '/crops/sesame.jpg' },
  { key: 'spices', en: 'Spices', gu: 'મસાલા પાક', icon: '🌶️', img: '/crops/cumin.jpg' },
  { key: 'cash', en: 'Cash Crops', gu: 'રોકડિયા પાક', icon: '💰', img: '/crops/cotton.jpg' },
  { key: 'medicinal', en: 'Medicinal & Aromatic', gu: 'ઔષધીય પાક', icon: '🌿', img: '/crops/cumin.jpg' },
  { key: 'flowers', en: 'Flowers', gu: 'ફૂલોની ખેતી', icon: '🌸', img: '/crops/sesame.jpg' },
  { key: 'fodder', en: 'Fodder & Straw Crops', gu: 'પશુચારા અને પાલો/કડબ', icon: '🐄', img: '/crops/wheat.jpg' },
];

// Row format: "English name|ગુજરાતી નામ|price per quintal (INR)"
const RAW = {
  popular: [
    'Cotton|કપાસ|8600',
    'Groundnut|મગફળી|7200',
    'Mandvo (Groundnut)|માંડવો|7150',
    'Cumin|જીરૂ|27000',
    'Wheat|ઘઉં|4800',
    'Sesame|તલ|13250',
    'Castor|એરંડા|6200',
    'Mustard|રાયડો|5600',
    'Onion|ડુંગળી|1800',
    'Potato|બટાકા|1500',
    'Garlic (Dry)|લસણ|12000',
    'Chickpea (Chana)|ચણા|5500',
    'Pigeon Pea (Tuver)|તુવેર|7500',
    'Green Gram (Mung)|મગ|8000',
    'Pearl Millet (Bajra)|બાજરી|2400',
    'Rice (Paddy)|ડાંગર|2300',
    'Fennel|વરિયાળી|9000',
    'Coriander Seeds|ધાણા|7500',
    'Mango|કેરી|5000',
    'Banana|કેળાં|1800',
    'Isabgol (Psyllium)|ઇસબગુલ|12000',
    'Sugarcane|શેરડી|350',
  ],
  cereals: [
    'Lokwan Wheat|લોકવન ઘઉં|3100', 'Bhalia Wheat|ભાલિયા ટુકડા ઘઉં|4900', 'Kamod / Jirasar Rice|કમોદ / જીરાસર ચોખા|4500',
    'Black Rice|કાળી ડાંગર|8000', 'Maize|મકાઈ|2100', 'Sorghum (Jowar)|જુવાર|3200', 'Red Jowar|લાલ જુવાર|3400',
    'Barley|જવ|2000', 'Finger Millet (Ragi)|નાગલી|3800', 'Foxtail Millet (Kang)|કાંગ|4000', 'Kodo Millet (Banti)|કોદરા / બંટી|3500',
    'Little Millet (Samo)|સામો|4000', 'Kutki Millet|કુટકી|4000', 'Proso Millet (Chena)|ચેના|3800',
    'Oats|ઓટ્સ|2200', 'Triticale|ટ્રિટિકેલ|2300',
  ],
  pulses: [
    'Black Gram (Urad)|અડદ|7500', 'Desi Chickpea|દેશી ચણા|5300', 'Kabuli Chana|કાબુલી ચણા (છોલે)|8500',
    'Lentil (Masoor)|મસૂર|6500', 'Moth Bean (Math)|મઠ|7000', 'Cowpea (Chowli)|ચોળી|6000',
    'Horse Gram (Kulthi)|કુલથી|5500', 'Green Peas|વટાણા|4500', 'Dry Peas|સૂકા વટાણા|4000', 'Grass Pea (Khesari)|ખેસારી|4000',
    'Kidney Beans (Rajma)|રાજમા|9000', 'Field Bean (Val)|વાલ|6000', 'Broad Bean (Bakla)|બાકલા|5500',
  ],
  oilseeds: [
    'Mandvi (Peanuts)|માંડવી|7100', 'Summer Groundnut (TG-37A / G-9)|મગફળી - ઉનાળુ (TG-37A / G-9)|6900',
    'Groundnut Kernel (Singdana)|મગફળી - સીંગદાણા (ફોલેલી)|10500', 'Black Sesame|કાળા તલ|14500',
    'Rapeseed (Rai)|રાઈ|6000', 'Soybean|સોયાબીન|4600', 'Sunflower Seed|સૂર્યમુખી|6200',
    'Safflower (Kardi)|કરડી|5500', 'Niger Seed (Ramtil)|રામતલ|7000', 'Linseed (Flax)|અળસી|6500',
    'Coconut|નાળિયેર|3000', 'Oil Palm|ઓઇલ પામ|1800',
  ],
  vegetables: [
    'Tomato|ટામેટાં|2000', 'White Onion (Mahuva)|સફેદ ડુંગળી (મહુવા)|2000', 'Brinjal|રીંગણ|2200', 'Okra (Bhindi)|ભીંડા|3500',
    'Bottle Gourd (Dudhi)|દૂધી|1500', 'Ridge Gourd (Turiya)|તુરીયા|3000', 'Sponge Gourd (Galka)|ગલકા|3000', 'Bitter Gourd (Karela)|કારેલા|3500',
    'Spiny Gourd (Kankoda)|કંકોડા|8500', 'Wild Melon (Chibhda)|ચીભડા|2500', 'Elephant Foot Yam (Suran)|સૂરણ|3500', 'Purple Yam (Ratalu)|રતાળુ|4500',
    'Gunda (Cordia)|ગુંદા|5500', 'Kerda|કેરડા|9000', 'Pumpkin|કોળું|1500', 'Cucumber|કાકડી|2000', 'Carrot|ગાજર|2500',
    'Radish|મૂળો|1500', 'Beetroot|બીટ|2000', 'Cauliflower|ફૂલકોબી|2500', 'Cabbage|કોબીજ|1200', 'Capsicum|શિમલા મરચાં|4000',
    'Green Chilli|લીલા મરચાં|4500', 'Spinach|પાલક|1500', 'Fenugreek Leaves (Methi)|મેથી|2000', 'Coriander Leaves|કોથમીર|3000',
    'Garlic (Fresh)|લીલું લસણ|9000', 'Ginger (Fresh)|આદુ|6000', 'Sweet Potato|શક્કરિયાં|2500', 'Colocasia (Arbi)|અરબી|4000',
    'Drumstick (Saragvo)|સરગવો|5000', 'Cluster Beans (Guar)|ગુવાર|4500', 'French Beans (Farasbi)|ફણસી|5000', 'Flat Beans (Papdi)|પાપડી|4000',
    'Long Beans (Chora)|ચોળા ફળી|4500', 'Pointed Gourd (Parval)|પરવળ|5000', 'Snake Gourd (Padval)|પડવળ|3000',
    'Ivy Gourd (Tindora)|ટીંડોળા|3500', 'Round Gourd (Tinda)|ટિંડા|4000', 'Ash Gourd|ભોળું કોળું|1500',
    'Kohlrabi|ગાંઠ કોબી|2000', 'Turnip|સલગમ|1500', 'Lettuce|લેટ્યુસ|3500', 'Broccoli|બ્રોકોલી|5000', 'Green Peas (Fresh)|લીલા વટાણા|5500',
    'Amaranth (Tandaljo)|તાંદળજો|2000', 'Spring Onion|લીલી ડુંગળી|3000', 'Celery|સેલરી|4000', 'Asparagus|શતાવરી|15000',
    'Chayote (Chow Chow)|ચાયોટ|2500', 'Raw Banana|કાચાં કેળાં|2500', 'Raw Papaya|કાચું પપૈયું|1500', 'Mushroom|મશરૂમ|12000',
    'Dill Leaves (Suva Bhaji)|સુવા ભાજી|2000', 'Malabar Spinach (Poi)|પોઈની ભાજી|2000', 'Bathua (Chil)|ચીલ|1500',
    'Parsley|પાર્સલી|4000', 'Leek|લીક|4000', 'Mustard Greens (Rai Bhaji)|રાઈની ભાજી|1800',
  ],
  fruits: [
    'Kesar Mango (Gir)|કેસર કેરી (ગીર)|6500', 'Alphonso / Rajapuri Mango|હાફૂસ / રાજાપુરી કેરી|5500',
    'Papaya|પપૈયું|1500', 'Guava|જામફળ|3000', 'Sapota (Chikoo)|ચીકુ|3500', 'Pomegranate|દાડમ|8000',
    'Orange|નારંગી|4000', 'Sweet Lime (Mosambi)|મોસંબી|3500', 'Lemon|લીંબુ|5000', 'Watermelon|તરબૂચ|1200', 'Muskmelon (Teti)|ટેટી|2000',
    'Grapes|દ્રાક્ષ|6000', 'Dates (Khajur)|ખજૂર|8000', 'Custard Apple (Sitafal)|સીતાફળ|6000', 'Ramphal|રામફળ|5000',
    'Jujube (Ber)|બોર|3000', 'Apple Ber|એપલ બોર|3500', 'Rayan (Khirni)|રાયણ|6000', 'Falsa|ફાલસા|8000', 'Tadgola (Ice Apple)|તાડગોળા / ગલેલી|4500',
    'Amla (Gooseberry)|આમળાં|3500', 'Jamun|જાંબુ|8000', 'Fig (Anjeer)|અંજીર|10000', 'Jackfruit|ફણસ|2500', 'Coconut (Fruit)|નાળિયેર|3000',
    'Dragon Fruit|ડ્રેગન ફ્રૂટ|12000', 'Strawberry|સ્ટ્રોબેરી|15000', 'Cashew|કાજુ|12000', 'Bael|બીલી|3000', 'Star Fruit (Kamrakh)|કમરખ|4000',
    'Tamarind|આંબલી|6000', 'Pineapple|અનાનસ|3000', 'Mulberry (Shetoor)|શેતૂર|6000', 'Avocado|એવોકાડો|12000', 'Peach|આડૂ|7000',
    'Plum|આલુબુખારા|6000', 'Wood Apple (Kawath)|કવઠ|2500', 'Passion Fruit|પેશન ફ્રૂટ|10000', 'Karonda|કરમદા|4000',
  ],
  spices: [
    'Dry Red Chilli|સૂકાં મરચાં|15000', 'Gondal Reshampatto Chilli|ગોંડલ રેશમપટ્ટો મરચું|18000',
    'Fenugreek Seeds (Methi)|મેથી દાણા|5500', 'Ajwain (Carom)|અજમો|12000', 'Turmeric|હળદર|13000', 'Ginger (Dry)|સૂંઠ / આદુ|14000',
    'Black Pepper|કાળા મરી|60000', 'Cardamom|એલચી|150000', 'Clove|લવિંગ|80000', 'Cinnamon|તજ|40000', 'Mace (Javantri)|જાવંત્રી|140000',
    'Poppy Seeds (Khaskhas)|ખસખસ|85000', 'Fox Nuts (Makhana)|મખાના|65000', 'Dill Seeds (Suva)|સુવાદાણા|7000',
    'Nigella (Kalonji)|કલોંજી|20000', 'Nutmeg|જાયફળ|50000', 'Asafoetida (Hing)|હિંગ|100000', 'Saffron|કેસર|3000000',
    'Curry Leaves|મીઠો લીમડો|4000', 'Bay Leaf|તમાલપત્ર|8000',
  ],
  cash: [
    'Tobacco|તમાકુ|9000', 'Guar Seed|ગુવાર બીજ|5200', 'Indigo (Neel)|નીલ|8000',
  ],
  medicinal: [
    'Aloe Vera|કુંવારપાઠું|1500', 'Ashwagandha|અશ્વગંધા|20000', 'Senna (Sonamukhi)|સોનામુખી|3000', 'Tulsi (Holy Basil)|તુલસી|4000',
    'Lemongrass|લીંબુ ઘાસ|2500', 'Palmarosa|પાલમારોસા|3000', 'Vetiver (Khus)|વાળ / ખસ|6000', 'Mint (Pudina)|ફુદીનો|3500', 'Stevia|સ્ટીવિયા|8000',
    'Shatavari|શતાવરી|15000', 'Kalmegh|કાલમેઘ|6000', 'Safed Musli|સફેદ મૂસળી|60000', 'Brahmi|બ્રાહ્મી|10000', 'Giloy|ગળો|6000',
    'Sarpagandha|સર્પગંધા|20000', 'Eucalyptus|નીલગિરી|800', 'Patchouli|પચૌલી|5000',
  ],
  flowers: [
    'Rose|ગુલાબ|8000', 'Marigold|ગલગોટો|4000', 'Jasmine (Chameli)|ચમેલી|15000', 'Arabian Jasmine (Mogra)|મોગરો|20000', 'Tuberose (Rajnigandha)|રજનીગંધા|10000',
    'Chrysanthemum (Sevanti)|સેવંતી|6000', 'Gerbera|જરબેરા|12000', 'Gladiolus|ગ્લેડિયોલસ|10000', 'Lotus|કમળ|8000', 'Hibiscus (Jasud)|જાસૂદ|5000',
    'Lily|લીલી|12000', 'Sunflower (Flower)|સૂર્યમુખી (ફૂલ)|4000', 'Crossandra (Aboli)|અબોલી|15000', 'Aster|એસ્ટર|6000', 'Bougainvillea|બોગનવેલ|4000', 'Orchid|ઓર્કિડ|40000',
  ],
  fodder: [
    'Groundnut Straw (Palo)|મગફળીનો પાલો|650', 'Jowar Kadab (Dry Fodder)|જુવાર કડબ|750', 'Bajra Kadab|બાજરી કડબ|600', 'Wheat Straw (Bhusa)|ઘઉંનું ભૂસું / કુશકા|450',
    'Fodder Sorghum|લીલી જુવાર ચારો|400', 'Fodder Maize|ચારાનો મકાઈ|450', 'Berseem|બરસીમ|500', 'Lucerne (Rajko)|રજકો|700',
    'Napier Grass|નેપિયર ઘાસ|350', 'Guinea Grass|ગીની ઘાસ|350', 'Fodder Oats|ચારા માટેના ઓટ્સ|450', 'Fodder Cowpea|ચારા માટેની ચોળી|500',
    'Stylo Grass|સ્ટાયલો ઘાસ|400', 'Para Grass|પારા ઘાસ|350', 'Hybrid Napier|હાઇબ્રિડ નેપિયર|400', 'Sudan Grass|સુદાન ઘાસ|400',
  ],
};

// Keep clean primary Gujarati crop names & stable IDs for core Gujarat APMC crops
const FEATURED = {
  Wheat: { id: 'wheat', nameGu: 'ઘઉં', nameEn: 'Wheat', variety: 'સોનેરી / લોકવન / ભાલિયા ઘઉં', varietyEn: 'Bhalia & Lokwan Wheat', price20: 960, img: '/crops/wheat.jpg', aliases: 'ghau gehu wheat bhalia' },
  Cumin: { id: 'cumin', nameGu: 'જીરૂ', nameEn: 'Cumin', variety: 'મશીન ક્લીન બોલ્ડ (ઊંઝા ક્વોલિટી)', varietyEn: 'Machine Clean Bold Cumin', price20: 5400, img: '/crops/cumin.jpg', aliases: 'jiru jeeru jeera unjha' },
  Groundnut: { id: 'groundnut', nameGu: 'મગફળી', nameEn: 'Groundnut', variety: 'જામનગરી જી-૨૦ / બોલ્ડ ૪૮% તેલ', varietyEn: 'G-20 Bold Groundnut', price20: 1440, img: '/crops/groundnut.jpg', aliases: 'magfali mungfali mandvo mandvi sing singdana peanut g20 g-20' },
  'Mandvo (Groundnut)': { id: 'mandvo', nameGu: 'માંડવો', nameEn: 'Mandvo (Groundnut)', variety: 'સૌરાષ્ટ્ર દેશી / જી-૨૦ માંડવો', varietyEn: 'Saurashtra Mandvo Groundnut', price20: 1430, img: '/crops/groundnut.jpg', aliases: 'mandvo mandvi magfali groundnut peanut' },
  'Mandvi (Peanuts)': { id: 'oilseeds-mandvi', nameGu: 'માંડવી', nameEn: 'Mandvi (Peanuts)', variety: 'સૌરાષ્ટ્ર માંડવી / મગફળી', varietyEn: 'Mandvi Peanut', price20: 1420, img: '/crops/groundnut.jpg', aliases: 'mandvi mandvo magfali peanut' },
  'Summer Groundnut (TG-37A / G-9)': { id: 'oilseeds-summer-groundnut', nameGu: 'મગફળી - ઉનાળુ (TG-37A / G-9)', nameEn: 'Groundnut - Summer (TG-37A / G-9)', variety: 'ઉનાળુ પિયત જી-૯ / જી-૩૭', varietyEn: 'Summer Irrigated Groundnut', price20: 1380, img: '/crops/groundnut.jpg', aliases: 'magfali mungfali mandvo unalu groundnut' },
  'Groundnut Kernel (Singdana)': { id: 'oilseeds-groundnut-kernel', nameGu: 'મગફળી - સીંગદાણા (ફોલેલી)', nameEn: 'Groundnut Kernel (Shelled Singdana)', variety: 'ફોલેલા એક્સપોર્ટ સીંગદાણા', varietyEn: 'Bold Shelled Kernel', price20: 2100, img: '/crops/groundnut.jpg', aliases: 'magfali singdana sing dana peanut kernel' },
  Mustard: { id: 'mustard', nameGu: 'રાયડો', nameEn: 'Mustard', variety: 'બનાસકાંઠા હાઈ-ઓઈલ રાયડો', varietyEn: 'High Oil Pungency Mustard', price20: 1120, img: '/crops/mustard.jpg', aliases: 'raydo raido sarsav mustard' },
  Sesame: { id: 'sesame', nameGu: 'તલ', nameEn: 'Sesame', variety: 'સુપર વ્હાઈટ નિકાસ ગુણવત્તા તલ', varietyEn: 'Sortex Super White Sesame', price20: 2650, img: '/crops/sesame.jpg', aliases: 'tal til safed sesame' },
  Castor: { id: 'castor', nameGu: 'એરંડા', nameEn: 'Castor', variety: 'દિવેલા / એરંડા (GCH-7 હાઈ ઓઈલ)', varietyEn: 'GCH-7 High Oil Castor', price20: 1240, img: '/crops/mustard.jpg', aliases: 'eranda divela castor' },
  Cotton: { id: 'cotton', nameGu: 'કપાસ', nameEn: 'Cotton', variety: 'સૌરાષ્ટ્ર શંકર-૬ હાઇબ્રિડ કપાસ', varietyEn: 'Saurashtra Shankar-6 Cotton', price20: 1720, img: '/crops/cotton.jpg', aliases: 'kapas kapaas cotton shankar 6' },
  Onion: { id: 'vegetables-onion', nameGu: 'ડુંગળી', nameEn: 'Onion', variety: 'લાલ / નાસિક પત્તી ડુંગળી', varietyEn: 'Fresh Red Onion', price20: 360, img: '/crops/cotton.jpg', aliases: 'dungri dungli kanda onion' },
};

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const CROP_GROUPS = GROUP_META.map((g) => ({
  ...g,
  crops: RAW[g.key].map((row) => {
    const [en, gu, priceQ] = row.split('|');
    const feat = FEATURED[en];
    const price20 = feat?.price20 ?? Math.max(10, Math.round(Number(priceQ) / 5));
    const lowerEn = en.toLowerCase();
    const resolvedCategory =
      lowerEn.includes('mandvo') || lowerEn.includes('mandvi') || lowerEn.includes('groundnut')
        ? 'Groundnut'
        : en;
    const resolvedImg =
      feat?.img ??
      (resolvedCategory === 'Groundnut'
        ? '/crops/groundnut.jpg'
        : lowerEn.includes('wheat')
        ? '/crops/wheat.jpg'
        : lowerEn.includes('sesame')
        ? '/crops/sesame.jpg'
        : g.img);
    return {
      id: feat?.id ?? `${g.key}-${slug(en)}`,
      group: g.key,
      groupEn: g.en,
      groupGu: g.gu,
      category: resolvedCategory,
      nameEn: feat?.nameEn ?? en,
      nameGu: feat?.nameGu ?? gu,
      aliases: feat?.aliases ?? '',
      variety: feat?.variety ?? 'સામાન્ય / પ્રમાણિત જાત',
      varietyEn: feat?.varietyEn ?? 'Standard Grade',
      defaultPrice20kg: price20,
      fallbackApmc20kg: Math.round(price20 * 0.97),
      img: resolvedImg,
    };
  }),
}));

export const CROP_OPTIONS = CROP_GROUPS.flatMap((g) => g.crops);

export const TOTAL_CROPS_COUNT = CROP_OPTIONS.length;

export function resolveMediaUrl(url, fallbackImg = '/crops/cotton.jpg') {
  if (!url) return fallbackImg;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
    return url;
  }
  if (url.startsWith('/uploads/')) {
    if (import.meta.env.DEV) return url;
    const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');
    return `${base}${url}`;
  }
  return url;
}

export function getCropCategoryFallbackImg(category) {
  const q = String(category || '').toLowerCase();
  const match = CROP_OPTIONS.find((c) => c.category.toLowerCase() === q);
  return match?.img || '/crops/cotton.jpg';
}

export function formatShortInr(amount, isGu = false) {
  const num = Number(amount || 0);
  if (num >= 100000) {
    const lakhs = (num / 100000).toFixed(1).replace(/\.0$/, '');
    return isGu ? `₹${formatDigits(lakhs, true)} લાખ` : `₹${lakhs} Lakh`;
  }
  if (num >= 1000) {
    return `₹${formatNumber(num, isGu)}`;
  }
  return `₹${formatDigits(num, isGu)}`;
}

// Complete Gujarat Agricultural Weight & Market Units
export const WEIGHT_UNITS = [
  {
    value: 'quintal',
    labelGu: 'ક્વિન્ટલ (૧૦૦ કિગ્રા)',
    labelEn: 'Quintal (100 Kg)',
    shortGu: 'ક્વિન્ટલ',
    shortEn: 'Qtl',
    kgFactor: 100,
    quintalFactor: 1,
  },
  {
    value: 'maund',
    labelGu: 'મણ (૨૦ કિગ્રા)',
    labelEn: 'Maund / Man (20 Kg)',
    shortGu: 'મણ',
    shortEn: 'Maund',
    kgFactor: 20,
    quintalFactor: 0.2,
  },
  {
    value: 'kg',
    labelGu: 'કિલોગ્રામ (કિગ્રા)',
    labelEn: 'Kilogram (Kg)',
    shortGu: 'કિગ્રા',
    shortEn: 'Kg',
    kgFactor: 1,
    quintalFactor: 0.01,
  },
  {
    value: 'ton',
    labelGu: 'ટન (૧,૦૦૦ કિગ્રા)',
    labelEn: 'Metric Ton (1,000 Kg)',
    shortGu: 'ટન',
    shortEn: 'Ton',
    kgFactor: 1000,
    quintalFactor: 10,
  },
  {
    value: 'bags',
    labelGu: 'બોરી / ગુણી (૫૦ કિગ્રા)',
    labelEn: 'Bag / Gunny (50 Kg)',
    shortGu: 'બોરી',
    shortEn: 'Bags (50kg)',
    kgFactor: 50,
    quintalFactor: 0.5,
  },
  {
    value: 'katta',
    labelGu: 'કટ્ટા (૩૦ કિગ્રા)',
    labelEn: 'Katta / Bag (30 Kg)',
    shortGu: 'કટ્ટા',
    shortEn: 'Katta (30kg)',
    kgFactor: 30,
    quintalFactor: 0.3,
  },
  {
    value: 'crate',
    labelGu: 'કેરેટ / બોક્સ (૨૦ કિગ્રા)',
    labelEn: 'Crate / Box (20 Kg)',
    shortGu: 'કેરેટ',
    shortEn: 'Crates (20kg)',
    kgFactor: 20,
    quintalFactor: 0.2,
  },
  {
    value: 'khandi',
    labelGu: 'ખાંડી (૨૦ મણ / ૪૦૦ કિગ્રા)',
    labelEn: 'Khandi (400 Kg)',
    shortGu: 'ખાંડી',
    shortEn: 'Khandi',
    kgFactor: 400,
    quintalFactor: 4,
  },
  {
    value: 'gram',
    labelGu: 'ગ્રામ',
    labelEn: 'Gram (g)',
    shortGu: 'ગ્રામ',
    shortEn: 'g',
    kgFactor: 0.001,
    quintalFactor: 0.00001,
  },
];

export function getWeightUnitMeta(unit) {
  return WEIGHT_UNITS.find((u) => u.value === unit) || WEIGHT_UNITS[0];
}

export function getWeightUnitLabel(unit, lang = 'gu', full = false) {
  const meta = getWeightUnitMeta(unit);
  const isGu = lang === 'gu';
  if (full) return isGu ? meta.labelGu : meta.labelEn;
  return isGu ? meta.shortGu : meta.shortEn;
}

export function convertToKg(qty, unit = 'quintal') {
  const num = Number(qty || 0);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num * getWeightUnitMeta(unit).kgFactor;
}

export function convertToQuintals(qty, unit = 'quintal') {
  const num = Number(qty || 0);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num * getWeightUnitMeta(unit).quintalFactor;
}

export function convertToMaunds(qty, unit = 'quintal') {
  return convertToKg(qty, unit) / 20;
}

function cleanNum(val, isGu = false) {
  const num = val >= 100 ? Math.round(val) : Number(val.toFixed(2));
  return formatNumber(num, isGu);
}

export function formatEquivalentWeights(qty, unit = 'quintal', isGu = false) {
  const totalKg = convertToKg(qty, unit);
  if (totalKg <= 0) return isGu ? 'જથ્થો દાખલ કરો' : 'Enter quantity';

  if (totalKg < 1) {
    return isGu ? `≈ ${cleanNum(totalKg, true)} કિગ્રા` : `≈ ${cleanNum(totalKg, false)} Kg`;
  }

  const parts = [];
  if (unit !== 'kg') {
    parts.push(isGu ? `${cleanNum(totalKg, true)} કિગ્રા` : `${cleanNum(totalKg, false)} Kg`);
  }
  if (unit !== 'maund' && totalKg >= 5) {
    parts.push(isGu ? `${cleanNum(totalKg / 20, true)} મણ` : `${cleanNum(totalKg / 20, false)} Maund`);
  }
  if (unit !== 'quintal' && totalKg >= 20) {
    parts.push(isGu ? `${cleanNum(totalKg / 100, true)} ક્વિન્ટલ` : `${cleanNum(totalKg / 100, false)} Qtl`);
  }
  if (unit !== 'ton' && totalKg >= 1000) {
    parts.push(isGu ? `${cleanNum(totalKg / 1000, true)} ટન` : `${cleanNum(totalKg / 1000, false)} Ton`);
  } else if (unit !== 'bags' && totalKg >= 50 && parts.length < 3) {
    parts.push(isGu ? `${cleanNum(totalKg / 50, true)} બોરી` : `${cleanNum(totalKg / 50, false)} Bags`);
  }

  return `≈ ${parts.slice(0, 3).join(' • ')}`;
}

// Complete Gujarat Agricultural Packaging Catalog (39 options across 4 groups, ordered by weight)
export const PACKAGING_GROUPS = [
  {
    key: 'bags',
    icon: '📦',
    gu: 'ગુણી, બોરી અને કટ્ટા (અનાજ / કઠોળ / તેલીબિયાં / મસાલા)',
    en: 'Bags, Gunny Sacks & Katta (Grains / Pulses / Spices)',
    options: [
      {
        value: 'pouch_1kg',
        labelGu: '૧ કિગ્રા સીલબંધ પેકેટ / પાઉચ',
        labelEn: '1kg Sealed Retail Packet / Pouch',
        shortGu: '૧ કિગ્રા પેકેટ',
        shortEn: '1kg Packet',
        unitKg: 1,
        unitGu: 'પેકેટ',
        unitEn: 'Packets',
      },
      {
        value: 'pouch_5kg',
        labelGu: '૫ કિગ્રા સીલબંધ પાઉચ / રિટેલ પેક',
        labelEn: '5kg Sealed Consumer Pouch / Pack',
        shortGu: '૫ કિગ્રા પેક',
        shortEn: '5kg Pack',
        unitKg: 5,
        unitGu: 'પેકેટ',
        unitEn: 'Packs',
      },
      {
        value: 'retail_10kg',
        labelGu: '૧૦ કિગ્રા કાપડ / HDPE બેગ (બિયારણ / રિટેલ)',
        labelEn: '10kg Cloth / HDPE Seed & Retail Bag',
        shortGu: '૧૦ કિગ્રા બેગ',
        shortEn: '10kg Bag',
        unitKg: 10,
        unitGu: 'બેગ',
        unitEn: 'Bags',
      },
      {
        value: '15kg_katta',
        labelGu: '૧૫ કિગ્રા નાના કટ્ટા / બિયારણ બોરી',
        labelEn: '15kg Small Katta / Seed Bag',
        shortGu: '૧૫ કિગ્રા કટ્ટા',
        shortEn: '15kg Katta',
        unitKg: 15,
        unitGu: 'કટ્ટા',
        unitEn: 'Katta',
      },
      {
        value: '20kg_bag',
        labelGu: '૨૦ કિગ્રા (૧ મણ) કટ્ટા / PP બોરી',
        labelEn: '20kg (1 Maund) Katta / PP Woven Bag',
        shortGu: '૨૦ કિગ્રા (૧ મણ) બોરી',
        shortEn: '20kg (1 Maund) Bag',
        unitKg: 20,
        unitGu: 'બોરી',
        unitEn: 'Bags',
      },
      {
        value: '20kg_jute',
        labelGu: '૨૦ કિગ્રા (૧ મણ) શણની નાની ગુણી / બારદાન',
        labelEn: '20kg (1 Maund) Small Jute Gunny Bag',
        shortGu: '૨૦ કિગ્રા શણ ગુણી',
        shortEn: '20kg Jute Bag',
        unitKg: 20,
        unitGu: 'ગુણી',
        unitEn: 'Jute Bags',
      },
      {
        value: 'mesh_20kg',
        labelGu: '૨૦ કિગ્રા (૧ મણ) જાળીદાર બેગ (શાકભાજી / ડુંગળી / લીંબુ)',
        labelEn: '20kg (1 Maund) Vegetable Mesh Net Bag',
        shortGu: '૨૦ કિગ્રા જાળી બેગ',
        shortEn: '20kg Mesh Bag',
        unitKg: 20,
        unitGu: 'જાળી બેગ',
        unitEn: 'Mesh Bags',
      },
      {
        value: '25kg_katta',
        labelGu: '૨૫ કિગ્રા નાના કટ્ટા / બોરી',
        labelEn: '25kg Small Katta / Bag',
        shortGu: '૨૫ કિગ્રા કટ્ટા',
        shortEn: '25kg Katta',
        unitKg: 25,
        unitGu: 'કટ્ટા',
        unitEn: 'Katta',
      },
      {
        value: 'mesh_25kg',
        labelGu: '૨૫ કિગ્રા જાળીદાર બેગ (શાકભાજી / લીંબુ)',
        labelEn: '25kg Vegetable Mesh Net Bag',
        shortGu: '૨૫ કિગ્રા જાળી બેગ',
        shortEn: '25kg Mesh Bag',
        unitKg: 25,
        unitGu: 'જાળી બેગ',
        unitEn: 'Mesh Bags',
      },
      {
        value: '30kg_katta',
        labelGu: '૩૦ કિગ્રા કટ્ટા / મધ્યમ બોરી',
        labelEn: '30kg Katta / Medium Bag',
        shortGu: '૩૦ કિગ્રા કટ્ટા',
        shortEn: '30kg Katta',
        unitKg: 30,
        unitGu: 'કટ્ટા',
        unitEn: 'Katta',
      },
      {
        value: '35kg_groundnut',
        labelGu: '૩૫ કિગ્રા મગફળી ભરતી બોરી',
        labelEn: '35kg Standard Groundnut Bag',
        shortGu: '૩૫ કિગ્રા મગફળી બોરી',
        shortEn: '35kg Groundnut Bag',
        unitKg: 35,
        unitGu: 'બોરી',
        unitEn: 'Bags',
      },
      {
        value: '40kg_bag',
        labelGu: '૪૦ કિગ્રા (૨ મણ) મધ્યમ બોરી / ગુણી',
        labelEn: '40kg (2 Maund) Medium Gunny / PP Bag',
        shortGu: '૪૦ કિગ્રા બોરી',
        shortEn: '40kg Bag',
        unitKg: 40,
        unitGu: 'બોરી',
        unitEn: 'Bags',
      },
      {
        value: '50kg_bag',
        labelGu: '૫૦ કિગ્રા શણની ગુણી / બારદાન',
        labelEn: '50kg Jute Gunny Bag (Bardana)',
        shortGu: '૫૦ કિગ્રા શણ ગુણી',
        shortEn: '50kg Jute Bag',
        unitKg: 50,
        unitGu: 'ગુણી',
        unitEn: 'Bags',
      },
      {
        value: 'pp_50kg',
        labelGu: '૫૦ કિગ્રા પ્લાસ્ટિક / PP વણેલી બોરી',
        labelEn: '50kg PP Woven Plastic Sack',
        shortGu: '૫૦ કિગ્રા PP બોરી',
        shortEn: '50kg PP Sack',
        unitKg: 50,
        unitGu: 'બોરી',
        unitEn: 'Sacks',
      },
      {
        value: 'mesh_50kg',
        labelGu: '૫૦ કિગ્રા જાળીદાર બેગ (ડુંગળી / બટાટા / લસણ)',
        labelEn: '50kg Leno Mesh Net Bag (Onion / Potato / Garlic)',
        shortGu: '૫૦ કિગ્રા જાળી બેગ',
        shortEn: '50kg Mesh Bag',
        unitKg: 50,
        unitGu: 'જાળી બેગ',
        unitEn: 'Mesh Bags',
      },
      {
        value: 'jute_60kg',
        labelGu: '૬૦ કિગ્રા (૩ મણ) મોટી બારદાન ગુણી (જીરૂ / વરિયાળી / એરંડા)',
        labelEn: '60kg (3 Maund) Heavy Jute Bag (Cumin / Castor / Spices)',
        shortGu: '૬૦ કિગ્રા બારદાન ગુણી',
        shortEn: '60kg Heavy Jute Bag',
        unitKg: 60,
        unitGu: 'ગુણી',
        unitEn: 'Bags',
      },
      {
        value: 'jute_75kg',
        labelGu: '૭૫ કિગ્રા મોટી અનાજ ગુણી',
        labelEn: '75kg Large Grain Gunny Sack',
        shortGu: '૭૫ કિગ્રા ગુણી',
        shortEn: '75kg Gunny Sack',
        unitKg: 75,
        unitGu: 'ગુણી',
        unitEn: 'Sacks',
      },
      {
        value: 'jute_80kg',
        labelGu: '૮૦ કિગ્રા (૪ મણ) ભારે અનાજ ગુણી',
        labelEn: '80kg (4 Maund) Heavy Grain Gunny Sack',
        shortGu: '૮૦ કિગ્રા ગુણી',
        shortEn: '80kg Gunny Sack',
        unitKg: 80,
        unitGu: 'ગુણી',
        unitEn: 'Sacks',
      },
      {
        value: 'jute_100kg',
        labelGu: '૧૦૦ કિગ્રા (૧ ક્વિન્ટલ) આખી મોટી ગુણી',
        labelEn: '100kg (1 Quintal) Full Gunny Sack',
        shortGu: '૧૦૦ કિગ્રા ગુણી',
        shortEn: '100kg Quintal Sack',
        unitKg: 100,
        unitGu: 'ગુણી',
        unitEn: 'Sacks',
      },
    ],
  },
  {
    key: 'crates',
    icon: '🧺',
    gu: 'કેરેટ, કાર્ટન બોક્સ અને ટોપલી (ફળો અને શાકભાજી)',
    en: 'Plastic Crates, Carton Boxes & Baskets (Fruits & Vegetables)',
    options: [
      {
        value: 'box_5kg',
        labelGu: '૫ કિગ્રા એક્સપોર્ટ / ગિફ્ટ ફ્રૂટ બોક્સ',
        labelEn: '5kg Export / Gift Fruit Carton Box',
        shortGu: '૫ કિગ્રા એક્સપોર્ટ બોક્સ',
        shortEn: '5kg Export Box',
        unitKg: 5,
        unitGu: 'બોક્સ',
        unitEn: 'Boxes',
      },
      {
        value: 'box_10kg',
        labelGu: '૧૦ કિગ્રા કાર્ટન બોક્સ (કેસર કેરી / દાડમ / ડ્રેગન ફ્રૂટ)',
        labelEn: '10kg Corrugated Fruit Box (Mango / Pomegranate)',
        shortGu: '૧૦ કિગ્રા ફ્રૂટ બોક્સ',
        shortEn: '10kg Fruit Box',
        unitKg: 10,
        unitGu: 'બોક્સ',
        unitEn: 'Boxes',
      },
      {
        value: 'wooden_15kg',
        labelGu: '૧૫ કિગ્રા લાકડાની પેટી (ફળ પેકિંગ)',
        labelEn: '15kg Wooden Fruit Box / Peti',
        shortGu: '૧૫ કિગ્રા લાકડાની પેટી',
        shortEn: '15kg Wooden Box',
        unitKg: 15,
        unitGu: 'પેટી',
        unitEn: 'Wooden Boxes',
      },
      {
        value: 'basket_15kg',
        labelGu: '૧૫ કિગ્રા વાંસની ટોપલી / ટોકરી',
        labelEn: '15kg Traditional Bamboo Basket (Tokri)',
        shortGu: '૧૫ કિગ્રા વાંસ ટોપલી',
        shortEn: '15kg Bamboo Basket',
        unitKg: 15,
        unitGu: 'ટોપલી',
        unitEn: 'Baskets',
      },
      {
        value: 'crate_20kg',
        labelGu: '૨૦ કિગ્રા (૧ મણ) પ્લાસ્ટિક કેરેટ (ટામેટા / મરચાં / શાકભાજી)',
        labelEn: '20kg (1 Maund) Returnable Plastic Crate (Vegetables / Fruits)',
        shortGu: '૨૦ કિગ્રા પ્લાસ્ટિક કેરેટ',
        shortEn: '20kg Plastic Crate',
        unitKg: 20,
        unitGu: 'કેરેટ',
        unitEn: 'Crates',
      },
      {
        value: 'box_20kg',
        labelGu: '૨૦ કિગ્રા (૧ મણ) માસ્ટર કાર્ટન બોક્સ (કેળા / પપૈયા)',
        labelEn: '20kg (1 Maund) Master Corrugated Carton (Banana / Papaya)',
        shortGu: '૨૦ કિગ્રા કાર્ટન બોક્સ',
        shortEn: '20kg Carton Box',
        unitKg: 20,
        unitGu: 'બોક્સ',
        unitEn: 'Boxes',
      },
      {
        value: 'crate_25kg',
        labelGu: '૨૫ કિગ્રા હેવી પ્લાસ્ટિક કેરેટ',
        labelEn: '25kg Heavy Duty Plastic Crate',
        shortGu: '૨૫ કિગ્રા કેરેટ',
        shortEn: '25kg Crate',
        unitKg: 25,
        unitGu: 'કેરેટ',
        unitEn: 'Crates',
      },
    ],
  },
  {
    key: 'bales',
    icon: '🧵',
    gu: 'ભારી, ગાંસડી અને પોટલી (કપાસ / ઘાસચારો / ફૂલ)',
    en: 'Bales, Bundles & Cloth Wraps (Cotton / Fodder / Flowers)',
    options: [
      {
        value: 'flower_5kg',
        labelGu: '૫ કિગ્રા ફૂલોની પોટલી / આઈસ બોક્સ પેકિંગ',
        labelEn: '5kg Fresh Flower Cloth Potli / Ice Box',
        shortGu: '૫ કિગ્રા ફૂલ પોટલી',
        shortEn: '5kg Flower Pack',
        unitKg: 5,
        unitGu: 'પોટલી',
        unitEn: 'Packs',
      },
      {
        value: '20kg_bale',
        labelGu: '૨૦ કિગ્રા (૧ મણ) પ્રમાણિત ગાંસડી / ભારી',
        labelEn: '20kg (1 Maund) Certified Bale / Bundle',
        shortGu: '૨૦ કિગ્રા ગાંસડી / ભારી',
        shortEn: '20kg Bale',
        unitKg: 20,
        unitGu: 'ભારી',
        unitEn: 'Bales',
      },
      {
        value: 'fodder_25kg',
        labelGu: '૨૫ કિગ્રા ઘાસચારાની ભારી / પૂળા (રજકો / કડબ)',
        labelEn: '25kg Fodder Bundle / Sheaf (Pula)',
        shortGu: '૨૫ કિગ્રા ચારા ભારી',
        shortEn: '25kg Fodder Bundle',
        unitKg: 25,
        unitGu: 'ભારી/પૂળા',
        unitEn: 'Bundles',
      },
      {
        value: 'cotton_bhar_40kg',
        labelGu: '૪૦ કિગ્રા (૨ મણ) કપાસની ભારી / પલ્લી (કાપડ બાંધેલ)',
        labelEn: '40kg (2 Maund) Raw Cotton Cloth Bundle (Bhar / Palli)',
        shortGu: '૪૦ કિગ્રા કપાસ ભારી',
        shortEn: '40kg Cotton Bhar',
        unitKg: 40,
        unitGu: 'ભારી',
        unitEn: 'Bundles',
      },
      {
        value: 'cotton_bale_170kg',
        labelGu: '૧૭૦ કિગ્રા પ્રમાણિત પ્રેસ્ડ રૂ ગાંસડી',
        labelEn: '170kg Standard Pressed Cotton Bale',
        shortGu: '૧૭૦ કિગ્રા રૂ ગાંસડી',
        shortEn: '170kg Cotton Bale',
        unitKg: 170,
        unitGu: 'ગાંસડી',
        unitEn: 'Bales',
      },
    ],
  },
  {
    key: 'bulk',
    icon: '🚜',
    gu: 'લુઝ / ખુલ્લો માલ અને ડ્રમ/ટીન (ટ્રોલી / ટ્રક / ગોડાઉન)',
    en: 'Loose Bulk & Containers (Tractor Trolley / Truck / Drums)',
    options: [
      {
        value: 'tin_15kg',
        labelGu: '૧૫ કિગ્રા મેટલ ટીન / ડબ્બો',
        labelEn: '15kg Sealed Metal Tin / Dabba',
        shortGu: '૧૫ કિગ્રા ડબ્બો / ટીન',
        shortEn: '15kg Metal Tin',
        unitKg: 15,
        unitGu: 'ડબ્બા',
        unitEn: 'Tins',
      },
      {
        value: 'can_20kg',
        labelGu: '૨૦ કિગ્રા (૧ મણ) પ્લાસ્ટિક બકેટ / ડબ્બો / કેન (ગોળ / મધ)',
        labelEn: '20kg (1 Maund) Food-Grade Bucket / Can',
        shortGu: '૨૦ કિગ્રા બકેટ / કેન',
        shortEn: '20kg Bucket / Can',
        unitKg: 20,
        unitGu: 'કેન/બકેટ',
        unitEn: 'Cans',
      },
      {
        value: 'drum_50kg',
        labelGu: '૫૦ કિગ્રા ફૂડ-ગ્રેડ પ્લાસ્ટિક ડ્રમ / કેન (ગોળ / પ્રવાહી)',
        labelEn: '50kg Food-Grade HDPE Drum / Can',
        shortGu: '૫૦ કિગ્રા ડ્રમ / કેન',
        shortEn: '50kg HDPE Drum',
        unitKg: 50,
        unitGu: 'ડ્રમ',
        unitEn: 'Drums',
      },
      {
        value: 'loose_tractor',
        labelGu: 'લુઝ / ખુલ્લો માલ — ટ્રેક્ટર ટ્રોલી લોડ',
        labelEn: 'Loose Bulk — Tractor Trolley Load',
        shortGu: 'લુઝ (ટ્રેક્ટર ટ્રોલી)',
        shortEn: 'Loose (Tractor Trolley)',
        unitKg: null,
        vehicleKg: 2500,
        vehicleGu: 'ટ્રેક્ટર ટ્રોલી',
        vehicleEn: 'Tractor Trolleys',
      },
      {
        value: 'loose_pickup',
        labelGu: 'લુઝ / ખુલ્લો માલ — છોટા હાથી / બોલેરો પિકઅપ',
        labelEn: 'Loose Bulk — Pickup Van / Bolero Load',
        shortGu: 'લુઝ (પિકઅપ વાન)',
        shortEn: 'Loose (Pickup Van)',
        unitKg: null,
        vehicleKg: 1500,
        vehicleGu: 'પિકઅપ વાન',
        vehicleEn: 'Pickup Loads',
      },
      {
        value: 'loose_truck',
        labelGu: 'લુઝ / ખુલ્લો માલ — મોટી ટ્રક / આઈસર લોડ',
        labelEn: 'Loose Bulk — Full Truck / Eicher Load',
        shortGu: 'લુઝ (ટ્રક લોડ)',
        shortEn: 'Loose (Truckload)',
        unitKg: null,
        vehicleKg: 10000,
        vehicleGu: 'ટ્રક લોડ',
        vehicleEn: 'Truckloads',
      },
      {
        value: 'loose',
        labelGu: 'લુઝ / ખેતર કે ગોડાઉન પર ખુલ્લો ઢગલો',
        labelEn: 'Loose Crop Heap at Farm / Godown',
        shortGu: 'લુઝ / ખુલ્લો માલ',
        shortEn: 'Loose / Bulk Heap',
        unitKg: null,
      },
      {
        value: 'cold_export',
        labelGu: 'વેક્યુમ / કોલ્ડ-સ્ટોરેજ એક્સપોર્ટ પેકિંગ',
        labelEn: 'Vacuum / Cold-Chain Export Grade Packaging',
        shortGu: 'કોલ્ડ-ચેઈન એક્સપોર્ટ પેક',
        shortEn: 'Cold-Chain Export Pack',
        unitKg: null,
      },
    ],
  },
];

export const PACKAGING_OPTIONS = PACKAGING_GROUPS.flatMap((g) => g.options);

export function getPackagingMeta(value) {
  return PACKAGING_OPTIONS.find((p) => p.value === value) || PACKAGING_OPTIONS[0];
}

export function getPackagingLabel(value, lang = 'gu', short = false) {
  const meta = getPackagingMeta(value);
  const isGu = lang === 'gu';
  if (short) return isGu ? meta.shortGu : meta.shortEn;
  return isGu ? meta.labelGu : meta.labelEn;
}

export function getDefaultPackagingForCrop(crop) {
  if (!crop) return '50kg_bag';
  const cat = String(crop.category || '').toLowerCase();
  const grp = String(crop.group || '').toLowerCase();

  if (cat.includes('cotton')) return 'cotton_bhar_40kg';
  if (cat.includes('sugarcane')) return 'loose_tractor';
  if (cat.includes('groundnut')) return '35kg_groundnut';
  if (cat.includes('onion') || cat.includes('potato') || cat.includes('garlic')) return 'mesh_50kg';
  if (cat.includes('mango') || cat.includes('pomegranate') || cat.includes('dragon')) return 'box_10kg';
  if (cat.includes('banana') || cat.includes('papaya')) return 'box_20kg';
  if (cat.includes('cumin') || cat.includes('fennel') || cat.includes('castor') || cat.includes('coriander')) {
    return 'jute_60kg';
  }

  if (grp === 'fruits') return 'box_10kg';
  if (grp === 'vegetables') return 'crate_20kg';
  if (grp === 'spices') return 'jute_60kg';
  if (grp === 'flowers') return 'flower_5kg';
  if (grp === 'fodder') return 'fodder_25kg';
  if (grp === 'medicinal') return 'pp_50kg';
  return '50kg_bag';
}

export function formatPackageCountHint(qty, quantityUnit = 'quintal', packagingValue = '50kg_bag', isGu = false) {
  const totalKg = convertToKg(qty, quantityUnit);
  const meta = getPackagingMeta(packagingValue);

  if (totalKg <= 0) {
    return isGu ? 'APMC વેબ્રિજ કાંટા સુગમ' : 'Standard APMC weighbridge compatible';
  }

  if (meta.unitKg && totalKg >= meta.unitKg * 0.5) {
    const count = Math.max(1, Math.ceil(totalKg / meta.unitKg));
    return isGu
      ? `📦 અંદાજે ${formatNumber(count, true)} ${meta.unitGu} (દરેક ${formatDigits(meta.unitKg, true)} કિગ્રા)`
      : `📦 Approx. ${formatNumber(count, false)} ${meta.unitEn} (${meta.unitKg} Kg each)`;
  }

  if (meta.vehicleKg) {
    const loads = Math.max(1, Number((totalKg / meta.vehicleKg).toFixed(1)));
    return isGu
      ? `🚜 અંદાજે ${formatDigits(loads, true)} ${meta.vehicleGu} • વેબ્રિજ કાંટા સુગમ`
      : `🚜 Approx. ${loads} ${meta.vehicleEn} • Weighbridge ready`;
  }

  return isGu ? '⚖️ APMC વેબ્રિજ / ઇલેક્ટ્રોનિક કાંટા સુગમ' : '⚖️ Standard APMC weighbridge compatible';
}

function translateSingleCrop(token, lang = 'gu') {
  const trimmed = String(token || '').trim();
  if (!trimmed) return '';
  const q = trimmed.toLowerCase();
  const match =
    CROP_OPTIONS.find(
      (c) =>
        c.nameEn.toLowerCase() === q ||
        c.category.toLowerCase() === q ||
        c.nameGu === trimmed ||
        c.id === q
    ) ||
    CROP_OPTIONS.find(
      (c) =>
        q.includes(c.category.toLowerCase()) ||
        c.nameEn.toLowerCase().includes(q)
    );
  if (match) {
    return lang === 'gu' ? match.nameGu : match.nameEn;
  }
  return trimmed;
}

export function translateCropName(nameOrList, lang = 'gu') {
  const raw = String(nameOrList || '').trim();
  if (!raw) return '';
  if (raw.includes(',')) {
    return raw
      .split(',')
      .map((part) => translateSingleCrop(part, lang))
      .filter(Boolean)
      .join(', ');
  }
  return translateSingleCrop(raw, lang);
}

const STATUS_LABELS = {
  Active: { gu: 'સક્રિય', en: 'Active' },
  'In Negotiation': { gu: 'વાતચીત ચાલુ', en: 'In Negotiation' },
  Sold: { gu: 'વેચાઈ ગયો', en: 'Sold' },
  Paused: { gu: 'અસ્થાયી બંધ', en: 'Paused' },
  Draft: { gu: 'ડ્રાફ્ટ', en: 'Draft' },
  Pending: { gu: 'પેન્ડિંગ', en: 'Pending' },
  Countered: { gu: 'કાઉન્ટર ઑફર', en: 'Countered' },
  Accepted: { gu: 'સ્વીકારેલ', en: 'Accepted' },
  Rejected: { gu: 'નામંજૂર', en: 'Rejected' },
  Cancelled: { gu: 'રદ કરેલ', en: 'Cancelled' },
  Completed: { gu: 'પૂર્ણ થયેલ', en: 'Completed' },
  'Deal Done': { gu: 'ડીલ પૂર્ણ', en: 'Deal Done' },
};

export function translateStatus(status, lang = 'gu') {
  const s = STATUS_LABELS[status];
  if (!s) return status || '';
  return lang === 'gu' ? s.gu : s.en;
}

export function translateGrade(grade, lang = 'gu') {
  const g = String(grade || 'Grade A').trim();
  if (lang !== 'gu') return g;
  if (g === 'Grade A+') return 'ગ્રેડ A+ (સુપર ઉત્તમ)';
  if (g === 'Grade A') return 'ગ્રેડ A (ઉત્તમ)';
  if (g === 'Grade B') return 'ગ્રેડ B (મધ્યમ)';
  return g;
}

const HAS_GU_RE = /[\u0A80-\u0AFF]/;

export function getCropDisplayTitle(crop, lang = 'gu') {
  if (!crop) return lang === 'gu' ? 'પાક લોટ' : 'Crop Lot';
  const isGu = lang === 'gu';
  if (isGu) {
    const guCandidate = crop.titleGu || translateCropName(crop.category || crop.title, 'gu');
    return formatDigits(guCandidate || 'પાક લોટ', true);
  }
  const enCandidate =
    crop.title && !HAS_GU_RE.test(crop.title)
      ? crop.title
      : translateCropName(crop.category || crop.titleGu || crop.title, 'en');
  return formatDigits(enCandidate || 'Crop Lot', false);
}

export function getPersonDisplayName(person, lang = 'gu', fallbackEn = 'Farmer', fallbackGu = 'ખેડૂત') {
  if (!person) return lang === 'gu' ? fallbackGu : fallbackEn;
  const raw =
    lang === 'gu'
      ? person.name || person.proprietor || person.nameEn || fallbackGu
      : person.nameEn || person.proprietorEn || person.name || fallbackEn;
  return formatDigits(raw, lang === 'gu');
}

const QUICK_REPLY_PAIRS = [
  ['Sending pickup truck tomorrow morning', 'કાલે સવારે ગાડી મોકલીએ છીએ'],
  ['Quality specs approved', 'ગુણવત્તા મંજૂર છે'],
  ['We will do joint digital weighment', 'નજીકના ધર્મકાંટે વજન કરાવીશું'],
  ['Sharing driver contact shortly', 'ડ્રાઇવરનો મોબાઇલ નંબર મોકલું છું'],
  ['Please confirm your final rate', 'કૃપા કરીને અંતિમ ભાવ જણાવો'],
  ['Thank you, confirming this deal', 'આભાર, સોદો પાક્કો કરીએ છીએ'],
];

const UNIT_WORD_GU_TO_EN = [
  ['ક્વિન્ટલ', 'Quintal'],
  ['મણ', '20kg'],
  ['કિગ્રા', 'Kg'],
  ['કિલો', 'Kg'],
  ['ટન', 'Ton'],
  ['બોરી', 'Bags'],
];

const UNIT_WORD_EN_TO_GU = [
  [/\bQuintals?\b/gi, 'ક્વિન્ટલ'],
  [/\b20\s?kg\b/gi, 'મણ'],
  [/\bMaunds?\b/gi, 'મણ'],
  [/\bKg\b/gi, 'કિગ્રા'],
  [/\bTons?\b/gi, 'ટન'],
  [/\bBags?\b/gi, 'બોરી'],
];

export function localizeDealMessage(text, lang = 'gu') {
  const raw = String(text || '').trim();
  if (!raw) return '';
  const isGu = lang === 'gu';

  if (isGu) {
    let out = raw;
    for (const [enPhrase, guPhrase] of QUICK_REPLY_PAIRS) {
      if (out.toLowerCase() === enPhrase.toLowerCase()) {
        return formatDigits(guPhrase, true);
      }
    }

    out = out
      .replace(/Offer of ₹([\d,]+)\/20kg accepted! Legal APMC digital contract generated\.?/i, '₹$1/મણ ની ઑફર સ્વીકારાઈ! ડિજિટલ APMC કરાર તૈયાર થયો છે.')
      .replace(/Counter offer proposed at ₹([\d,]+)\/20kg\.?/i, 'નવો કાઉન્ટર ભાવ ₹$1/મણ પ્રસ્તાવિત કર્યો છે.')
      .replace(/This deal proposal has been declined\.?/i, 'આ સોદાનો પ્રસ્તાવ નામંજૂર થયો છે.')
      .replace(/Trader cancelled this bid offer\.?/i, 'વેપારીએ આ બોલી ઓફર રદ કરી છે.')
      .replace(/Offer declined\.?/i, 'ઑફર નામંજૂર થઈ.')
      .replace(/Weighbridge Slip #([^\s]+) \(([\d.]+) Qtl\) uploaded\.?/i, 'ધર્મકાંટા સ્લિપ #$1 ($2 ક્વિન્ટલ) અપલોડ થઈ.')
      .replace(/Weighbridge Slip #([^\s]+) uploaded\.?/i, 'ધર્મકાંટા સ્લિપ #$1 અપલોડ થઈ.')
      .replace(/RTGS Payment of ₹([\d,]+) settled \(UTR: ([^)]+)\)\. Deal Completed!/i, '₹$1 ની આરટીજીએસ ચૂકવણી પૂર્ણ થઈ (યુટીઆર: $2). સોદો સંપન્ન!')
      .replace(/Placed offer of ₹([\d,]+)\/20kg for ([\d.]+) ([^.]+)\.?/i, '₹$1/મણ ના ભાવે $2 $3 માટે ઓફર મૂકેલ છે.')
      .replace(/Offer from Watchlist:\s*([\d.]+) ([^@]+) @ ₹([\d,]+)\/20kg/i, 'વોચલિસ્ટ પરથી ઓફર: $1 $2 @ ₹$3/મણ')
      .replace(/Formal Offer for (.+?) \(([\d.]+) ([^)]+)\) at ₹([\d,]+)\/20kg\s*•\s*(.+)/i, '$1 ($2 $3) માટે ₹$4/મણ નો ઓફર પ્રસ્તાવ • $5')
      .replace(/Deal Accepted:\s*₹([\d,]+)\/20kg/i, 'ડીલ સ્વીકારેલ: ₹$1/મણ')
      .replace(/Deal Proposal Sent/i, 'સોદાનો પ્રસ્તાવ મોકલાયો')
      .replace(/Shared file:\s*(.+)/i, 'ફાઇલ મોકલી: $1')
      .replace(/Shared Crop Photo/i, 'પાકનો ફોટો મોકલ્યો')
      .replace(/Farm Gate Pickup/gi, 'ખેતર ઝાંપે ઉપાડ')
      .replace(/Mill \/ Yard Delivery/gi, 'મિલ / યાર્ડ પહોંચ');

    for (const [re, guUnit] of UNIT_WORD_EN_TO_GU) {
      out = out.replace(re, guUnit);
    }

    return formatDigits(out, true);
  }

  // English mode: normalize Gujarati digits & translate Gujarati templates/quick replies back to English
  let out = formatDigits(raw, false);

  for (const [enPhrase, guPhrase] of QUICK_REPLY_PAIRS) {
    if (out === guPhrase) {
      return enPhrase;
    }
  }

  out = out
    .replace(/₹([\d,]+)\/મણ ની ઑફર સ્વીકારાઈ! ડિજિટલ (?:APMC|એપીએમસી) કરાર તૈયાર થયો છે\.?/i, 'Offer of ₹$1/20kg accepted! Legal APMC digital contract generated.')
    .replace(/નવો કાઉન્ટર ભાવ ₹([\d,]+)\/મણ પ્રસ્તાવિત કર્યો છે\.?/i, 'Counter offer proposed at ₹$1/20kg.')
    .replace(/આ સોદાનો પ્રસ્તાવ નામંજૂર થયો છે\.?/i, 'This deal proposal has been declined.')
    .replace(/વેપારીએ આ બોલી ઓફર રદ કરી છે\.?/i, 'Trader cancelled this bid offer.')
    .replace(/ઑફર નામંજૂર થઈ\.?/i, 'Offer declined.')
    .replace(/ધર્મકાંટા સ્લિપ #([^\s]+) \(([\d.]+) ક્વિન્ટલ\) અપલોડ થઈ\.?/i, 'Weighbridge Slip #$1 ($2 Qtl) uploaded.')
    .replace(/ધર્મકાંટા સ્લિપ #([^\s]+) અપલોડ થઈ\.?/i, 'Weighbridge Slip #$1 uploaded.')
    .replace(/₹([\d,]+) ની (?:RTGS|આરટીજીએસ) ચૂકવણી પૂર્ણ થઈ \((?:UTR|યુટીઆર):\s*([^)]+)\)\.\s*સોદો સંપન્ન!?/i, 'RTGS Payment of ₹$1 settled (UTR: $2). Deal Completed!')
    .replace(/₹([\d,]+)\/મણ ના ભાવે ([\d.]+) ([^\s]+) માટે ઓફર મૂકેલ છે\.?/i, 'Placed offer of ₹$1/20kg for $2 $3.')
    .replace(/(.+?) માટે ([\d.]+) (.+?) નો ભાવ પ્રસ્તાવ ₹([\d,]+)\/(?:મણ|૨૦ કિગ્રા|20 કિગ્રા) મોકલેલ છે\.?/i, 'Placed offer of ₹$4/20kg for $2 $3 ($1).')
    .replace(/વોચલિસ્ટ પરથી ઓફર:\s*([\d.]+) ([^@]+?) @ ₹([\d,]+)\/(?:મણ|૨૦ કિગ્રા|20 કિગ્રા)/i, 'Offer from Watchlist: $1 $2 @ ₹$3/20kg')
    .replace(/(.+?) \(([\d.]+) ([^)]+)\) માટે ₹([\d,]+)\/(?:મણ|20 કિગ્રા|૨૦ કિગ્રા) નો ઓફર પ્રસ્તાવ\s*•\s*(.+)/i, 'Formal Offer for $1 ($2 $3) at ₹$4/20kg • $5')
    .replace(/ડીલ સ્વીકારેલ:\s*₹([\d,]+)\/મણ/i, 'Deal Accepted: ₹$1/20kg')
    .replace(/સોદાનો પ્રસ્તાવ મોકલાયો/i, 'Deal Proposal Sent')
    .replace(/ફાઇલ મોકલી:\s*(.+)/i, 'Shared file: $1')
    .replace(/પાકનો ફોટો મોકલ્યો/i, 'Shared Crop Photo')
    .replace(/પાકનો ફોટો/i, 'Shared Crop Photo')
    .replace(/ફાર્મ ગેટ ઉપાડ/g, 'Farm Gate Pickup')
    .replace(/ખેતર ઝાંપે ઉપાડ/g, 'Farm Gate Pickup')
    .replace(/મિલ \/ યાર્ડ પહોંચ/g, 'Mill / Yard Delivery');

  for (const [guUnit, enUnit] of UNIT_WORD_GU_TO_EN) {
    out = out.replace(new RegExp(guUnit, 'g'), enUnit);
  }

  return formatDigits(out, false);
}
