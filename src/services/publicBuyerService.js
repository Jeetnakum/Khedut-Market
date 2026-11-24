// ============================================================
// publicBuyerService.js — Public Buyer (Consumer/Retailer) Service
// Handles mock data, order placement, tracking, persistence in localStorage
// ============================================================

const STORAGE_KEYS = {
  CROPS: 'kb_public_buyer_crops',
  ORDERS: 'kb_public_buyer_orders',
  SAVED: 'kb_public_buyer_saved',
  ADDRESSES: 'kb_public_buyer_addresses',
  PROFILE: 'kb_public_buyer_profile',
};

// Initial realistic crops available directly from farmers for general public and retailers
export const INITIAL_PUBLIC_CROPS = [
  {
    id: 'PUB-CROP-101',
    titleGu: 'શરબતી ભાલ સુવર્ણ ઘઉં (ટુકડા)',
    titleEn: 'Sharbati Bhal Golden Wheat',
    category: 'grain',
    categoryGu: 'અનાજ',
    categoryEn: 'Grains',
    variety: 'Sharbati Bhal-1',
    price20kg: 980,
    pricePerKg: 49,
    minOrderQty: 1, // in 20kg mann or bags
    maxOrderQty: 25,
    availableQty: 48,
    unitGu: 'મણ (૨૦ કિ.ગ્રા.)',
    unitEn: 'Mann (20 kg)',
    farmerGu: 'રમેશભાઈ કાનજીભાઈ પટેલ',
    farmerEn: 'Rameshbhai K. Patel',
    farmerPhone: '+91 98254 78210',
    villageGu: 'નવાગઢ',
    villageEn: 'Navagadh',
    talukaGu: 'જેતપુર',
    talukaEn: 'Jetpur',
    districtGu: 'રાજકોટ',
    districtEn: 'Rajkot',
    apmcGu: 'ગોંડલ APMC માન્ય',
    apmcEn: 'Gondal APMC Certified',
    rating: 4.9,
    reviewsCount: 38,
    verified712: true,
    organic: true,
    badgeGu: 'ખેતરેથી સીધું ૧૦૦% શુદ્ધ',
    badgeEn: '100% Farm Fresh & Pure',
    harvestDateGu: '૧૫ દિવસ પહેલા (નવો પાક)',
    harvestDateEn: '15 days ago (Fresh Harvest)',
    deliveryDaysGu: '૨ થી ૩ દિવસમાં હોમ ડિલિવરી',
    deliveryDaysEn: 'Home delivery in 2-3 days',
    imageEmoji: '🌾',
    colorGradient: 'linear-gradient(135deg, #fef3c7, #fde68a)',
    descriptionGu: 'ભાલ પ્રદેશના પ્રખ્યાત સુવર્ણ શરબતી ઘઉં. કોઈપણ રસાયણ વગર કુદરતી રીતે પકવેલ. રોટલી એકદમ મુલાયમ અને સ્વાદિષ્ટ બને છે.',
    descriptionEn: 'Renowned Golden Sharbati Wheat from the Bhal region. Grown naturally without harsh chemicals. Yields extremely soft and flavorful rotis.',
  },
  {
    id: 'PUB-CROP-102',
    titleGu: 'સૌરાષ્ટ્ર દેશી G-20 મગફળી (તેલ તથા શેકવા માટે)',
    titleEn: 'Saurashtra Desi G-20 Groundnut',
    category: 'oilseed',
    categoryGu: 'તેલીબિયાં',
    categoryEn: 'Oilseeds',
    variety: 'G-20 Bold Pods',
    price20kg: 1380,
    pricePerKg: 69,
    minOrderQty: 1,
    maxOrderQty: 20,
    availableQty: 32,
    unitGu: 'મણ (૨૦ કિ.ગ્રા.)',
    unitEn: 'Mann (20 kg)',
    farmerGu: 'કાંતિભાઈ સોલંકી',
    farmerEn: 'Kantibhai Solanki',
    farmerPhone: '+91 98790 32155',
    villageGu: 'બિલખા',
    villageEn: 'Bilkha',
    talukaGu: 'જૂનાગઢ',
    talukaEn: 'Junagadh',
    districtGu: 'જૂનાગઢ',
    districtEn: 'Junagadh',
    apmcGu: 'જૂનાગઢ APMC માન્ય',
    apmcEn: 'Junagadh APMC Certified',
    rating: 4.8,
    reviewsCount: 52,
    verified712: true,
    organic: false,
    badgeGu: 'ગીરની લાલ જમીનનો પાક',
    badgeEn: 'Grown in Red Soil of Gir',
    harvestDateGu: '૧૦ દિવસ પહેલા',
    harvestDateEn: '10 days ago',
    deliveryDaysGu: '૨ દિવસમાં ડિલિવરી',
    deliveryDaysEn: 'Delivery in 2 days',
    imageEmoji: '🥜',
    colorGradient: 'linear-gradient(135deg, #fef9c3, #fef08a)',
    descriptionGu: 'જૂનાગઢ ગીરની લાલ જમીનની ઉત્તમ G-20 મગફળી. મોટા દાણા, ૫૨% થી વધુ કુદરતી તેલનું પ્રમાણ. ઘરઘરાઉ સીંગતેલ કે શેકીને ખાવા માટે શ્રેષ્ઠ.',
    descriptionEn: 'Premium G-20 groundnuts grown in the fertile red soils of Gir Junagadh. Bold kernels with 52%+ natural oil content.',
  },
  {
    id: 'PUB-CROP-103',
    titleGu: 'વાસદ દેશી તુવેર દાળ (ઓઈલ ફ્રી - કુદરતી)',
    titleEn: 'Vasad Desi Tuver Dal (Unpolished)',
    category: 'pulse',
    categoryGu: 'કઠોળ',
    categoryEn: 'Pulses',
    variety: 'Desi Vasad Special',
    price20kg: 2400,
    pricePerKg: 120,
    minOrderQty: 1, // 1 mann (20kg) or 5kg packaging
    maxOrderQty: 15,
    availableQty: 28,
    unitGu: 'મણ (૨૦ કિ.ગ્રા.)',
    unitEn: 'Mann (20 kg)',
    farmerGu: 'હસમુખભાઈ ચૌહાણ',
    farmerEn: 'Hasmukhbhai Chauhan',
    farmerPhone: '+91 97233 41029',
    villageGu: 'વાસદ',
    villageEn: 'Vasad',
    talukaGu: 'આણંદ',
    talukaEn: 'Anand',
    districtGu: 'આણંદ',
    districtEn: 'Anand',
    apmcGu: 'આણંદ APMC પ્રમાણિત',
    apmcEn: 'Anand APMC Certified',
    rating: 4.9,
    reviewsCount: 64,
    verified712: true,
    organic: true,
    badgeGu: '૧૦૦% અનપોલિશ્ડ દેશી દાળ',
    badgeEn: '100% Unpolished Desi Dal',
    harvestDateGu: '૨ અઠવાડિયા પહેલા',
    harvestDateEn: '2 weeks ago',
    deliveryDaysGu: '૧ થી ૨ દિવસમાં ડિલિવરી',
    deliveryDaysEn: 'Delivery in 1-2 days',
    imageEmoji: '🫘',
    colorGradient: 'linear-gradient(135deg, #fed7aa, #fdba74)',
    descriptionGu: 'ગુજરાતની સુપ્રસિદ્ધ વાસદની અનપોલિશ્ડ દેશી તુવેર દાળ. કોઈ પણ રંગ કે તેલનું પોલિશ નથી. પચવામાં હળવી અને ઉત્કૃષ્ટ સુગંધ.',
    descriptionEn: 'Famous Vasad unpolished desi toor dal. 100% free from chemical colors and artificial oil polish. Easy to digest and nutrient rich.',
  },
  {
    id: 'PUB-CROP-104',
    titleGu: 'ઊંઝા સ્પેશિયલ આબુ-રોડ દેશી જીરૂ',
    titleEn: 'Unjha Special Abu-Road Desi Cumin',
    category: 'spice',
    categoryGu: 'મસાલા',
    categoryEn: 'Spices',
    variety: 'Abu-Road Machine Cleaned',
    price20kg: 5400,
    pricePerKg: 270,
    minOrderQty: 1,
    maxOrderQty: 10,
    availableQty: 18,
    unitGu: 'મણ (૨૦ કિ.ગ્રા.)',
    unitEn: 'Mann (20 kg)',
    farmerGu: 'કાનજીભાઈ ચૌધરી',
    farmerEn: 'Kanjibhai Chaudhary',
    farmerPhone: '+91 94280 33119',
    villageGu: 'બ્રાહ્મણવાડા',
    villageEn: 'Brahmanwada',
    talukaGu: 'ઊંઝા',
    talukaEn: 'Unjha',
    districtGu: 'મહેસાણા',
    districtEn: 'Mehsana',
    apmcGu: 'ઊંઝા ગંજબજાર પ્રમાણિત',
    apmcEn: 'Unjha Mandi Certified',
    rating: 4.9,
    reviewsCount: 88,
    verified712: true,
    organic: true,
    badgeGu: 'ઊંઝા એક્સપોર્ટ ગ્રેડ',
    badgeEn: 'Unjha Export Grade',
    harvestDateGu: 'આ મહિનાનો તાજો પાક',
    harvestDateEn: 'Fresh Harvest This Month',
    deliveryDaysGu: '૨ થી ૩ દિવસમાં ડિલિવરી',
    deliveryDaysEn: 'Delivery in 2-3 days',
    imageEmoji: '🌿',
    colorGradient: 'linear-gradient(135deg, #dcfce7, #bbf7d0)',
    descriptionGu: 'વિશ્વ પ્રસિદ્ધ ઊંઝા ગંજબજાર સ્પેશિયલ દેશી જીરૂ. મશીન ક્લીન, કચરા વગરનું, ૧૦૦% સુગંધિત તેલયુક્ત દાણા. ઘર વપરાશ અને મસાલા માટે આદર્શ.',
    descriptionEn: 'World renowned Unjha mandi special desi cumin seeds. Fully machine-cleaned, bold aromatic seeds with high natural essential oil.',
  },
  {
    id: 'PUB-CROP-105',
    titleGu: 'સફેદ કાઠિયાવાડી સુગંધિત તલ',
    titleEn: 'Saurashtra White Sesame Seeds',
    category: 'oilseed',
    categoryGu: 'તેલીબિયાં',
    categoryEn: 'Oilseeds',
    variety: 'Guj-Til-1 White',
    price20kg: 2950,
    pricePerKg: 147.5,
    minOrderQty: 1,
    maxOrderQty: 12,
    availableQty: 24,
    unitGu: 'મણ (૨૦ કિ.ગ્રા.)',
    unitEn: 'Mann (20 kg)',
    farmerGu: 'ધીરુભાઈ રાદડિયા',
    farmerEn: 'Dhirubhai Radadiya',
    farmerPhone: '+91 98242 19022',
    villageGu: 'સાવરકુંડલા',
    villageEn: 'Savarkundla',
    talukaGu: 'સાવરકુંડલા',
    talukaEn: 'Savarkundla',
    districtGu: 'અમરેલી',
    districtEn: 'Amreli',
    apmcGu: 'અમરેલી APMC માન્ય',
    apmcEn: 'Amreli APMC Certified',
    rating: 4.7,
    reviewsCount: 29,
    verified712: true,
    organic: false,
    badgeGu: 'શુદ્ધ સફેદ મીઠા તલ',
    badgeEn: 'Pure Sweet White Sesame',
    harvestDateGu: '૧ મહિનો પહેલા',
    harvestDateEn: '1 month ago',
    deliveryDaysGu: '૨ દિવસમાં ડિલિવરી',
    deliveryDaysEn: 'Delivery in 2 days',
    imageEmoji: '⚪',
    colorGradient: 'linear-gradient(135deg, #f1f5f9, #e2e8f0)',
    descriptionGu: 'અમરેલી જિલ્લાના સફેદ અને મીઠા તલ. શિયાળુ પાક, તલવટ, ચીકી તથા તેલ માટે સર્વશ્રેષ્ઠ ગુણવત્તા.',
    descriptionEn: 'Amreli district sweet white sesame seeds. Cleaned and dried under sun, optimal for sweets, snacks, and edible oil extraction.',
  },
  {
    id: 'PUB-CROP-106',
    titleGu: 'ગુજરાત-૧૭ સુગંધી બાસમતી રાઇસ (ચોખા)',
    titleEn: 'Gujarat-17 Aromatic Rice (Chawal)',
    category: 'grain',
    categoryGu: 'અનાજ',
    categoryEn: 'Grains',
    variety: 'GR-17 Long Grain',
    price20kg: 1480,
    pricePerKg: 74,
    minOrderQty: 1,
    maxOrderQty: 20,
    availableQty: 40,
    unitGu: 'મણ (૨૦ કિ.ગ્રા.)',
    unitEn: 'Mann (20 kg)',
    farmerGu: 'મનસુખભાઈ પટેલ',
    farmerEn: 'Mansukhbhai Patel',
    farmerPhone: '+91 98251 77201',
    villageGu: 'માતર',
    villageEn: 'Matar',
    talukaGu: 'ખેડા',
    talukaEn: 'Kheda',
    districtGu: 'ખેડા',
    districtEn: 'Kheda',
    apmcGu: 'નડિયાદ APMC માન્ય',
    apmcEn: 'Nadiad APMC Certified',
    rating: 4.8,
    reviewsCount: 45,
    verified712: true,
    organic: true,
    badgeGu: 'કુદરતી નર્મદા જળ સિંચિત',
    badgeEn: 'Irrigated with Narmada Waters',
    harvestDateGu: '૨૦ દિવસ પહેલા',
    harvestDateEn: '20 days ago',
    deliveryDaysGu: '૨ થી ૩ દિવસમાં ડિલિવરી',
    deliveryDaysEn: 'Delivery in 2-3 days',
    imageEmoji: '🍚',
    colorGradient: 'linear-gradient(135deg, #ecfdf5, #d1fae5)',
    descriptionGu: 'ખેડા ચરોતરના નર્મદાના નીરથી પકવેલ GR-17 સુગંધિત ચોખા. રાંધ્યા પછી લાંબા, છૂટા અને મનમોહક સુગંધ આપનારા.',
    descriptionEn: 'Charotar region aromatic GR-17 long grain rice cultivated with fresh river water. Cooked grains remain long and non-sticky.',
  },
  {
    id: 'PUB-CROP-107',
    titleGu: 'ડીસા સ્પેશિયલ ચંદ્રમુખી બટાટા (સ્ટોરેજ ફ્રી)',
    titleEn: 'Deesa Chandramukhi Fresh Potatoes',
    category: 'vegetable',
    categoryGu: 'શાકભાજી',
    categoryEn: 'Vegetables',
    variety: 'Chandramukhi A-Grade',
    price20kg: 420,
    pricePerKg: 21,
    minOrderQty: 1,
    maxOrderQty: 30,
    availableQty: 60,
    unitGu: 'મણ (૨૦ કિ.ગ્રા.)',
    unitEn: 'Mann (20 kg)',
    farmerGu: 'ભીખાભાઈ માળી',
    farmerEn: 'Bhikhabhai Mali',
    farmerPhone: '+91 94082 11944',
    villageGu: 'રામસણ',
    villageEn: 'Ramsan',
    talukaGu: 'ડીસા',
    talukaEn: 'Deesa',
    districtGu: 'બનાસકાંઠા',
    districtEn: 'Banaskantha',
    apmcGu: 'ડીસા બટાટા યાર્ડ પ્રમાણિત',
    apmcEn: 'Deesa Mandi Certified',
    rating: 4.7,
    reviewsCount: 33,
    verified712: true,
    organic: false,
    badgeGu: 'ડીસાના સુપ્રસિદ્ધ તાજા બટાટા',
    badgeEn: 'Direct from Deesa Potato Capital',
    harvestDateGu: 'ગઈકાલે જ ખોદેલા તાજા',
    harvestDateEn: 'Freshly harvested yesterday',
    deliveryDaysGu: '૧ થી ૨ દિવસમાં ડિલિવરી',
    deliveryDaysEn: 'Delivery in 1-2 days',
    imageEmoji: '🥔',
    colorGradient: 'linear-gradient(135deg, #fef3c7, #fde68a)',
    descriptionGu: 'બનાસકાંઠા ડીસાના તાજા ચંદ્રમુખી બટાટા. કોલ્ડ સ્ટોરેજના નહીં પણ સીધા ખેતરથી તાજા. રસોઈ, વેફર્સ અને શાક માટે એકદમ પરફેક્ટ.',
    descriptionEn: 'Farm-fresh Chandramukhi potatoes directly from Deesa. Non-cold-storage, crisp, perfect for curries and snacks.',
  },
  {
    id: 'PUB-CROP-108',
    titleGu: 'મહુવા સ્પેશિયલ ગુલાબી-લાલ ડુંગળી',
    titleEn: 'Mahuva Special Pink-Red Onions',
    category: 'vegetable',
    categoryGu: 'શાકભાજી',
    categoryEn: 'Vegetables',
    variety: 'Mahuva Red Bold',
    price20kg: 560,
    pricePerKg: 28,
    minOrderQty: 1,
    maxOrderQty: 25,
    availableQty: 50,
    unitGu: 'મણ (૨૦ કિ.ગ્રા.)',
    unitEn: 'Mann (20 kg)',
    farmerGu: 'રાજેશભાઈ ગોહિલ',
    farmerEn: 'Rajeshbhai Gohil',
    farmerPhone: '+91 98255 60199',
    villageGu: 'તલગાજરડા',
    villageEn: 'Talgajarda',
    talukaGu: 'મહુવા',
    talukaEn: 'Mahuva',
    districtGu: 'ભાવનગર',
    districtEn: 'Bhavnagar',
    apmcGu: 'મહુવા યાર્ડ માન્ય',
    apmcEn: 'Mahuva Mandi Certified',
    rating: 4.8,
    reviewsCount: 41,
    verified712: true,
    organic: false,
    badgeGu: 'લાંબા સમય સુધી ટકી રહે તેવી ડુંગળી',
    badgeEn: 'Long Shelf-Life Farm Onions',
    harvestDateGu: '૫ દિવસ પહેલા',
    harvestDateEn: '5 days ago',
    deliveryDaysGu: '૨ દિવસમાં ડિલિવરી',
    deliveryDaysEn: 'Delivery in 2 days',
    imageEmoji: '🧅',
    colorGradient: 'linear-gradient(135deg, #fce7f3, #fbcfe8)',
    descriptionGu: 'મહુવા પંથકની ઉત્કૃષ્ટ ગુલાબી લાલ ડુંગળી. સૂકી, કડક પતરીવાળી, જે ૪ થી ૬ મહિના સુધી ઘરમાં બગડ્યા વગર સાચવી શકાય છે.',
    descriptionEn: 'Mahuva pink-red onions known for high pungency and dry thick outer skin. Stores safely at home for months without spoilage.',
  },
];

// Initial realistic customer orders
export const INITIAL_ORDERS = [
  {
    id: 'ORD-KB-8821',
    date: '૨૦ નવેમ્બર ૨૦૨૬',
    dateEn: '20 Nov 2026',
    cropId: 'PUB-CROP-101',
    cropNameGu: 'શરબતી ભાલ સુવર્ણ ઘઉં (ટુકડા)',
    cropNameEn: 'Sharbati Bhal Golden Wheat',
    cropEmoji: '🌾',
    farmerNameGu: 'રમેશભાઈ કાનજીભાઈ પટેલ',
    farmerNameEn: 'Rameshbhai K. Patel',
    farmerPhone: '+91 98254 78210',
    quantity: 2,
    unitGu: 'મણ (૪૦ કિ.ગ્રા.)',
    unitEn: 'Mann (40 kg)',
    pricePerUnit: 980,
    subtotal: 1960,
    mandiCess: 20,
    deliveryCharge: 0, // Free delivery promo
    totalAmount: 1980,
    paymentMethod: 'UPI (Google Pay)',
    paymentStatus: 'paid',
    deliveryStatus: 'delivered', // 'pending', 'confirmed', 'dispatched', 'delivered', 'cancelled'
    deliveryAddress: 'B-402, સૂર્યમ રેસિડેન્સી, નિકોલ-નરોડા રોડ, અમદાવાદ - ૩૮૨૩૫૦',
    deliveryAddressEn: 'B-402, Suryam Residency, Nikol-Naroda Road, Ahmedabad - 382350',
    trackingTimeline: [
      { step: 1, titleGu: 'ઓર્ડર સ્વીકારાયો', titleEn: 'Order Placed', time: '૨૦ નવેમ્બર, ૧૦:૧૫ AM', done: true },
      { step: 2, titleGu: 'ખેડૂતે માન્ય કર્યો', titleEn: 'Farmer Accepted', time: '૨૦ નવેમ્બર, ૧૧:૩૦ AM', done: true },
      { step: 3, titleGu: 'ખેતરેથી પેકિંગ અને રવાના', titleEn: 'Dispatched from Farm', time: '૨૧ નવેમ્બર, ૦૨:૦૦ PM', done: true },
      { step: 4, titleGu: 'સફળતાપૂર્વક ડિલિવરી પૂર્ણ', titleEn: 'Delivered Successfully', time: '૨૨ નવેમ્બર, ૦૪:૪૫ PM', done: true },
    ],
  },
  {
    id: 'ORD-KB-8822',
    date: '૨૨ નવેમ્બર ૨૦૨૬',
    dateEn: '22 Nov 2026',
    cropId: 'PUB-CROP-102',
    cropNameGu: 'સૌરાષ્ટ્ર દેશી G-20 મગફળી',
    cropNameEn: 'Saurashtra Desi G-20 Groundnut',
    cropEmoji: '🥜',
    farmerNameGu: 'કાંતિભાઈ સોલંકી',
    farmerNameEn: 'Kantibhai Solanki',
    farmerPhone: '+91 98790 32155',
    quantity: 1,
    unitGu: 'મણ (૨૦ કિ.ગ્રા.)',
    unitEn: 'Mann (20 kg)',
    pricePerUnit: 1380,
    subtotal: 1380,
    mandiCess: 20,
    deliveryCharge: 50,
    totalAmount: 1450,
    paymentMethod: 'Cash on Delivery (COD)',
    paymentStatus: 'pending',
    deliveryStatus: 'dispatched',
    deliveryAddress: 'B-402, સૂર્યમ રેસિડેન્સી, નિકોલ-નરોડા રોડ, અમદાવાદ - ૩૮૨૩૫૦',
    deliveryAddressEn: 'B-402, Suryam Residency, Nikol-Naroda Road, Ahmedabad - 382350',
    trackingTimeline: [
      { step: 1, titleGu: 'ઓર્ડર સ્વીકારાયો', titleEn: 'Order Placed', time: '૨૨ નવેમ્બર, ૦૯:૦૦ AM', done: true },
      { step: 2, titleGu: 'ખેડૂતે બોરી પેક કરી', titleEn: 'Farmer Packed', time: '૨૨ નવેમ્બર, ૦૪:૩૦ PM', done: true },
      { step: 3, titleGu: 'ટ્રાન્સપોર્ટમાં રવાના (અમદાવાદ તરફ)', titleEn: 'In Transit to Ahmedabad', time: '૨૩ નવેમ્બર, ૦૮:૦૦ AM', done: true },
      { step: 4, titleGu: 'આજે સાંજ સુધીમાં ડિલિવરી', titleEn: 'Expected Delivery Today', time: 'અંદાજિત ૨૪ નવેમ્બર, ૦૬:૦૦ PM', done: false },
    ],
  },
  {
    id: 'ORD-KB-8823',
    date: '૨૪ નવેમ્બર ૨૦૨૬',
    dateEn: '24 Nov 2026',
    cropId: 'PUB-CROP-103',
    cropNameGu: 'વાસદ દેશી તુવેર દાળ (ઓઈલ ફ્રી)',
    cropNameEn: 'Vasad Desi Tuver Dal (Unpolished)',
    cropEmoji: '🫘',
    farmerNameGu: 'હસમુખભાઈ ચૌહાણ',
    farmerNameEn: 'Hasmukhbhai Chauhan',
    farmerPhone: '+91 97233 41029',
    quantity: 1,
    unitGu: 'મણ (૨૦ કિ.ગ્રા.)',
    unitEn: 'Mann (20 kg)',
    pricePerUnit: 2400,
    subtotal: 2400,
    mandiCess: 20,
    deliveryCharge: 0,
    totalAmount: 2420,
    paymentMethod: 'UPI (PhonePe)',
    paymentStatus: 'paid',
    deliveryStatus: 'confirmed',
    deliveryAddress: 'B-402, સૂર્યમ રેસિડેન્સી, નિકોલ-નરોડા રોડ, અમદાવાદ - ૩૮૨૩૫૦',
    deliveryAddressEn: 'B-402, Suryam Residency, Nikol-Naroda Road, Ahmedabad - 382350',
    trackingTimeline: [
      { step: 1, titleGu: 'ઓર્ડર પ્રાપ્ત થયો', titleEn: 'Order Received', time: '૨૪ નવેમ્બર, ૦૮:૩૦ AM', done: true },
      { step: 2, titleGu: 'ખેડૂતે ઓર્ડર સ્વીકાર્યો', titleEn: 'Farmer Confirmed Order', time: '૨૪ નવેમ્બર, ૦૯:૧૫ AM', done: true },
      { step: 3, titleGu: 'પેકિંગ અને ચકાસણી', titleEn: 'Quality Check & Packing', time: 'પ્રક્રિયામાં છે...', done: false },
      { step: 4, titleGu: 'ડિલિવરી', titleEn: 'Delivery', time: 'અંદાજિત ૨૬ નવેમ્બર', done: false },
    ],
  },
];

export const INITIAL_ADDRESSES = [
  {
    id: 'ADDR-1',
    isDefault: true,
    tagGu: 'ઘર (કુટુંબ સરનામું)',
    tagEn: 'Home (Family)',
    recipientName: 'રમેશભાઈ કે. શાહ',
    recipientNameEn: 'Rameshbhai K. Shah',
    phone: '9876543210',
    addressLine: 'B-402, સૂર્યમ રેસિડેન્સી, નિકોલ-નરોડા રોડ, નિકોલ',
    addressLineEn: 'B-402, Suryam Residency, Nikol-Naroda Road, Nikol',
    city: 'અમદાવાદ',
    cityEn: 'Ahmedabad',
    pincode: '382350',
    state: 'ગુજરાત (Gujarat)',
  },
  {
    id: 'ADDR-2',
    isDefault: false,
    tagGu: 'દુકાન / કરિયાણા સ્ટોર',
    tagEn: 'Retail Shop / Store',
    recipientName: 'શ્રીજી કિરાણા ભંડાર (રમેશભાઈ)',
    recipientNameEn: 'Shreeji Kirana Store (Ramesh)',
    phone: '9876543210',
    addressLine: 'દુકાન નં. ૭, શ્રીજી શોપિંગ સેન્ટર, કૃષ્ણનગર બસ સ્ટેન્ડ પાસે',
    addressLineEn: 'Shop No. 7, Shreeji Shopping Center, Nr Krishnanagar Bus Stand',
    city: 'અમદાવાદ',
    cityEn: 'Ahmedabad',
    pincode: '382345',
    state: 'ગુજરાત (Gujarat)',
  },
];

// Helper to get from localStorage with fallback
const getStorageItem = (key, fallback) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    return fallback;
  }
};

const setStorageItem = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.error('Storage save error:', e);
  }
};

export const publicBuyerService = {
  // Crops
  getCrops: () => {
    const stored = getStorageItem(STORAGE_KEYS.CROPS, INITIAL_PUBLIC_CROPS);
    return stored.map(c => {
      if (!c.image) {
        if (c.category === 'grain' || (c.id && c.id.includes('101')) || (c.id && c.id.includes('wheat'))) c.image = '/crops/wheat.jpg';
        else if (c.category === 'oilseed' || (c.id && c.id.includes('102')) || (c.id && c.id.includes('groundnut'))) c.image = '/crops/groundnut.jpg';
        else if (c.category === 'spice' || (c.id && c.id.includes('104')) || (c.id && c.id.includes('cumin'))) c.image = '/crops/cumin.jpg';
        else if (c.id && (c.id.includes('105') || c.id.includes('sesame'))) c.image = '/crops/sesame.jpg';
        else if (c.id && (c.id.includes('106') || c.id.includes('cotton'))) c.image = '/crops/cotton.jpg';
        else if (c.id && (c.id.includes('107') || c.id.includes('mustard'))) c.image = '/crops/mustard.jpg';
        else c.image = '/crops/wheat.jpg';
      }
      return c;
    });
  },

  getCropById: (id) => {
    const crops = publicBuyerService.getCrops();
    return crops.find(c => c.id === id) || null;
  },

  // Orders
  getOrders: () => {
    return getStorageItem(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
  },

  getOrderById: (id) => {
    const orders = publicBuyerService.getOrders();
    return orders.find(o => o.id === id) || null;
  },

  placeOrder: (orderPayload) => {
    const orders = publicBuyerService.getOrders();
    const newId = `ORD-KB-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    const dateFormattedGu = `${now.getDate()} નવેમ્બર ૨૦૨૬`;
    const dateFormattedEn = `${now.getDate()} Nov 2026`;

    const newOrder = {
      id: newId,
      date: dateFormattedGu,
      dateEn: dateFormattedEn,
      cropId: orderPayload.cropId,
      cropNameGu: orderPayload.cropNameGu,
      cropNameEn: orderPayload.cropNameEn,
      cropEmoji: orderPayload.cropEmoji || '🌾',
      farmerNameGu: orderPayload.farmerNameGu,
      farmerNameEn: orderPayload.farmerNameEn,
      farmerPhone: orderPayload.farmerPhone || '+91 98254 78210',
      quantity: orderPayload.quantity,
      unitGu: orderPayload.unitGu,
      unitEn: orderPayload.unitEn,
      pricePerUnit: orderPayload.pricePerUnit,
      subtotal: orderPayload.subtotal,
      mandiCess: orderPayload.mandiCess || 20,
      deliveryCharge: orderPayload.deliveryCharge || 0,
      totalAmount: orderPayload.totalAmount,
      paymentMethod: orderPayload.paymentMethod || 'UPI',
      paymentStatus: orderPayload.paymentMethod === 'Cash on Delivery (COD)' ? 'pending' : 'paid',
      deliveryStatus: 'confirmed',
      deliveryAddress: orderPayload.deliveryAddress,
      deliveryAddressEn: orderPayload.deliveryAddressEn,
      trackingTimeline: [
        { step: 1, titleGu: 'ઓર્ડર સ્વીકારાયો', titleEn: 'Order Placed', time: 'હમણાં જ (Just now)', done: true },
        { step: 2, titleGu: 'ખેડૂતને સૂચના મોકલાઈ', titleEn: 'Farmer Notified', time: 'પ્રક્રિયા ચાલુ', done: true },
        { step: 3, titleGu: 'પેકિંગ અને રવાના', titleEn: 'Packing & Dispatch', time: 'અંદાજિત ૨૪ કલાકમાં', done: false },
        { step: 4, titleGu: 'ડિલિવરી', titleEn: 'Doorstep Delivery', time: '૨ થી ૩ દિવસ', done: false },
      ],
    };

    const updated = [newOrder, ...orders];
    setStorageItem(STORAGE_KEYS.ORDERS, updated);
    return newOrder;
  },

  cancelOrder: (orderId) => {
    const orders = publicBuyerService.getOrders();
    const updated = orders.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          deliveryStatus: 'cancelled',
          cancelledAt: 'હમણાં રદ કરવામાં આવ્યો',
        };
      }
      return o;
    });
    setStorageItem(STORAGE_KEYS.ORDERS, updated);
    return updated;
  },

  // Saved / Wishlist
  getSavedIds: () => {
    return getStorageItem(STORAGE_KEYS.SAVED, ['PUB-CROP-101', 'PUB-CROP-104']);
  },

  toggleSave: (cropId) => {
    const saved = publicBuyerService.getSavedIds();
    let updated;
    if (saved.includes(cropId)) {
      updated = saved.filter(id => id !== cropId);
    } else {
      updated = [...saved, cropId];
    }
    setStorageItem(STORAGE_KEYS.SAVED, updated);
    return updated;
  },

  // Addresses
  getAddresses: () => {
    return getStorageItem(STORAGE_KEYS.ADDRESSES, INITIAL_ADDRESSES);
  },

  addAddress: (addr) => {
    const addresses = publicBuyerService.getAddresses();
    const newAddr = {
      ...addr,
      id: `ADDR-${Date.now()}`,
      isDefault: addresses.length === 0,
    };
    const updated = [...addresses, newAddr];
    setStorageItem(STORAGE_KEYS.ADDRESSES, updated);
    return updated;
  },

  deleteAddress: (id) => {
    const addresses = publicBuyerService.getAddresses();
    const updated = addresses.filter(a => a.id !== id);
    setStorageItem(STORAGE_KEYS.ADDRESSES, updated);
    return updated;
  },

  setDefaultAddress: (id) => {
    const addresses = publicBuyerService.getAddresses();
    const updated = addresses.map(a => ({
      ...a,
      isDefault: a.id === id,
    }));
    setStorageItem(STORAGE_KEYS.ADDRESSES, updated);
    return updated;
  },

  // Stats calculation
  getStats: () => {
    const orders = publicBuyerService.getOrders();
    const crops = publicBuyerService.getCrops();
    const activeOrders = orders.filter(o => o.deliveryStatus === 'pending' || o.deliveryStatus === 'confirmed' || o.deliveryStatus === 'dispatched').length;
    const totalSpent = orders
      .filter(o => o.deliveryStatus !== 'cancelled')
      .reduce((acc, curr) => acc + (curr.totalAmount || 0), 0);
    // Estimated 18% savings compared to retail market intermediate middlemen
    const savingsEstimate = Math.round(totalSpent * 0.18);

    return {
      totalOrders: orders.length,
      activeOrders,
      totalSpent,
      savingsEstimate,
      availableCropsCount: crops.length,
    };
  },
};
