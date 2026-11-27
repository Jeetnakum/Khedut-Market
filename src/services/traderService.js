// ============================================================
// traderService.js — Full-featured Data Service & Persistence
// For KisanBazaar Vepari (Trader / Buyer) Portal
// ============================================================

const STORAGE_KEYS = {
  CROPS: 'kb_trader_crops',
  WATCHLIST: 'kb_trader_watchlist',
  DEALS: 'kb_trader_deals',
  DEMANDS: 'kb_trader_demands',
  PROFILE: 'kb_trader_profile',
  MESSAGES: 'kb_trader_messages',
};

// --- INITIAL SEED DATA MATCHING THE PDF EXACTLY ---

export const INITIAL_CROPS = [
  {
    id: 'LOT-KB-9042',
    nameGu: 'સૌરાષ્ટ્ર શંકર-૬ સુપર કપાસ',
    nameEn: 'Saurashtra Shankar-6 Cotton',
    commodity: 'cotton',
    variety: 'Shankar-6',
    grade: 'Grade A (સુપર પ્રીમિયમ)',
    gradeTag: 'Grade A (ઉત્તમ)',
    gradeTagGu: 'Grade A (ઉત્તમ)',
    gradeTagEn: 'Grade A (Premium)',
    farmer: {
      name: 'રમેશભાઈ કાનજીભાઈ પટેલ',
      nameEn: 'Rameshbhai Kanjibhai Patel',
      verified: true,
      landVerified: '7/12 & 8-A વેરિફાઇડ ખેડૂત',
      landVerifiedEn: '7/12 & 8-A Land Record Verified',
      village: 'નવાગઢ',
      villageEn: 'Navagadh',
      taluka: 'જેતપુર',
      talukaEn: 'Jetpur',
      district: 'રાજકોટ',
      districtEn: 'Rajkot',
      highwayDist: '૨.૫ કિમી (મોટા ૧૬-વ્હીલર ટ્રક આવી શકે તેવો પાકો ડામર રોડ)',
      memberSince: 'છેલ્લા ૩ વર્ષથી (૪૯ સફળ સોદા)',
      rating: 4.9,
      phone: '+91 98254 78210',
      avatar: 'રપ',
    },
    sampleLocation: 'ગોંડલ યાર્ડ માન્યતા',
    images: [
      '/crops/cotton.jpg',
      '/crops/cotton.jpg',
      '/crops/cotton.jpg',
      '/crops/cotton.jpg',
      '/crops/cotton.jpg',
    ],
    quality: {
      grade: 'Grade A પ્રીમિયમ',
      gradeSub: 'સુપર વ્હાઇટ કલર',
      stapleLength: '29.5 mm',
      stapleLengthEn: '29.5 mm',
      stapleSub: 'સ્પિનિંગ માટે ઉત્તમ',
      micronaire: '3.8 MIC',
      micronaireSub: 'પરફેક્ટ ફાઇબર પરિપક્વતા',
      moisture: '7.2%',
      moistureSub: 'સ્ટાન્ડર્ડ (< 8.5% થી ઓછું)',
      trash: '< 2.0%',
      trashSub: 'નહિવત પાન-ડાખળી',
      strength: '29.2 g/tex',
      strengthSub: 'હાઇ ટેન્સાઇલ ક્ષમતા',
      labReportNo: '#GND-LAB-2025-8841',
      labDate: '૧૨ ફેબ્રુઆરી ૨૦૨૫',
      labInspector: 'ભાવેશભાઈ દ્વારા પ્રમાણિત',
    },
    volumeQtl: 350,
    volumeMan: 1750,
    farmerAskMan: 1720,
    farmerAskQtl: 8600,
    apmcPriceMan: 1680,
    harvestDate: '૧૨ જાન્યુઆરી ૨૦૨૫ (તાજો પાક)',
    harvestDateEn: '12 January 2025 (Fresh Crop)',
    harvestType: 'તાજો પાક (Fresh)',
    transportAccess: 'ટ્રાન્સપોર્ટ વાહન પહોંચ માર્ગ ઉપલબ્ધ (Heavy Truck Accessible)',
    transportAccessEn: 'Heavy Truck Accessible',
    weighmentAtFarm: true,
    weighmentLocation: 'ખેતરે તોલમાપ કાંટો ઉપલબ્ધ',
    weighmentLocationEn: 'Weighment Scale Available',
    instantLoading: true,
    priceChange: -20,
    oldPrice: 1740,
    daysListed: 2,
  },
  {
    id: 'GND-4081',
    nameGu: 'જામનગરી જી-૨૦ બોલ્ડ મગફળી',
    nameEn: 'Jamnagari G-20 Bold Peanuts',
    commodity: 'groundnut',
    variety: 'G-20 Bold',
    grade: 'Grade A (ઉત્તમ)',
    gradeTag: 'Grade A (ઉત્તમ)',
    gradeTagGu: 'Grade A (ઉત્તમ)',
    gradeTagEn: 'Grade A (Premium)',
    farmer: {
      name: 'મનજીભાઈ આહિર',
      nameEn: 'Manjibhai Aahir',
      verified: true,
      landVerified: '૭/૧૨ વેરિફાઇડ ખેડૂત',
      landVerifiedEn: '7/12 Land Record Verified',
      village: 'જામજોધપુર',
      villageEn: 'Jamjodhpur',
      taluka: 'જામજોધપુર',
      talukaEn: 'Jamjodhpur',
      district: 'જામનગર',
      districtEn: 'Jamnagar',
      highwayDist: '૧.૨ કિમી',
      memberSince: '૨ વર્ષથી (૨૬ સોદા)',
      rating: 4.8,
      phone: '+91 98254 66789',
      avatar: 'મઆ',
    },
    sampleLocation: 'જામજોધપુર યાર્ડ',
    images: ['/crops/groundnut.jpg'],
    quality: {
      grade: 'Grade A બોલ્ડ',
      oilContent: '૪૮.૫% હાઇ ઓઇલ કન્ટેન્ટ',
      oilContentEn: '48.5% High Oil Content',
      moisture: '6.5%',
      size: '૪૦-૫૦ કાઉન્ટ મોટા દાણા',
      trash: '< 1.5%',
      labReportNo: '#JMD-LAB-9921',
    },
    volumeQtl: 500,
    volumeMan: 2500,
    farmerAskMan: 1380,
    farmerAskQtl: 6900,
    apmcPriceMan: 1370,
    harvestDate: '૧૮ જાન્યુઆરી ૨૦૨૫',
    harvestDateEn: '18 January 2025',
    harvestType: 'તાજો પાક',
    transportAccess: 'ટ્રાન્સપોર્ટ વાહન સીધા ખેતરે ઉપલબ્ધ',
    transportAccessEn: 'Direct Farm Transport Available',
    weighmentAtFarm: false,
    weighmentLocation: 'APMC કાંટો જામજોધપુર યાર્ડ',
    weighmentLocationEn: 'Nearest APMC Weighbridge',
    instantLoading: true,
    priceChange: 0,
    daysListed: 3,
  },
  {
    id: 'UNJ-9124',
    nameGu: 'ઊંઝા સ્પેશિયલ બોલ્ડ જીરૂ (Machine Clean)',
    nameEn: 'Unjha Special Bold Cumin (Machine Clean)',
    commodity: 'cumin',
    variety: 'Machine Clean Jeera',
    grade: 'Machine Clean 99.5%',
    gradeTag: 'Machine Clean',
    gradeTagGu: 'Machine Clean',
    gradeTagEn: 'Machine Clean',
    farmer: {
      name: 'ઇશ્વરભાઈ પટેલ / મહેશભાઈ પટેલ',
      nameEn: 'Ishwarbhai Patel',
      verified: true,
      landVerified: 'સિંગલ ફાર્મ ડાયરેક્ટ',
      landVerifiedEn: 'Single Farm Direct Lot',
      village: 'ઊંઝા',
      villageEn: 'Unjha',
      taluka: 'ઊંઝા',
      talukaEn: 'Unjha',
      district: 'મહેસાણા',
      districtEn: 'Mehsana',
      highwayDist: '૦.૫ કિમી (યાર્ડ નજીક)',
      memberSince: '૪ વર્ષથી (૫૮ સોદા)',
      rating: 4.95,
      phone: '+91 98254 33211',
      avatar: 'ઇપ',
    },
    sampleLocation: 'ઊંઝા APMC ગોડાઉન નં. ૪',
    images: ['/crops/cumin.jpg'],
    quality: {
      grade: 'સોર્ટેક્સ મશીન ક્લીન',
      purity: '૯૯.૫% પ્યોરિટી',
      purityEn: '99.5% Purity',
      moisture: '7.0%',
      packing: '૫૦ Kg ગની બેગ નવા બારદાન',
      certification: 'Export Quality (FSSAI અનુરૂપ)',
      labReportNo: '#UNJ-LAB-3310',
    },
    volumeQtl: 160,
    volumeMan: 800,
    volumeBags: 200,
    farmerAskMan: 5550,
    farmerAskQtl: 27750,
    apmcPriceMan: 5450,
    harvestDate: '૫ ફેબ્રુઆરી ૨૦૨૫',
    harvestDateEn: '05 February 2025',
    harvestType: 'રેડી સ્ટોક',
    transportAccess: 'ઊંઝા યાર્ડ પાસે રેડી ડિસ્પેચ',
    transportAccessEn: 'Direct Mandi Dispatch',
    weighmentAtFarm: false,
    weighmentLocation: 'ઊંઝા APMC સરકારી કાંટો',
    weighmentLocationEn: 'Unjha APMC Weighbridge',
    instantLoading: true,
    priceChange: 65,
    daysListed: 1,
  },
  {
    id: 'BHL-7712',
    nameGu: 'ભાલિયા ટુકડા ઘઉં (GI Tagged Organic)',
    nameEn: 'Bhalia Tukda Wheat (GI Tagged Organic)',
    commodity: 'wheat',
    variety: 'Bhalia Dawoodkhani',
    grade: 'GI Tagged Organic',
    gradeTag: 'GI Tagged Organic',
    gradeTagGu: 'GI Tagged Organic',
    gradeTagEn: 'GI Tagged Organic',
    farmer: {
      name: 'વિક્રમસિંહ ગોહિલ',
      nameEn: 'Vikramsinh Gohil',
      verified: true,
      landVerified: 'NPOP ઓર્ગેનિક સર્ટિફાઇડ લોટ',
      landVerifiedEn: 'NPOP Organic Certified',
      village: 'ધંધૂકા',
      villageEn: 'Dhandhuka',
      taluka: 'ધંધૂકા',
      talukaEn: 'Dhandhuka',
      district: 'અમદાવાદ',
      districtEn: 'Ahmedabad',
      highwayDist: '૩ કિમી',
      memberSince: '૨ વર્ષથી (૧૪ સોદા)',
      rating: 4.85,
      phone: '+91 98254 11223',
      avatar: 'વિગો',
    },
    sampleLocation: 'ધંધૂકા ગોડાઉન',
    images: ['/crops/wheat.jpg'],
    quality: {
      grade: 'NPOP INDIA સંપૂર્ણ સેન્દ્રીય',
      protein: '૧૪.૨% પ્રીમિયમ આટા ગ્રેડ',
      proteinEn: '14.2% Premium Atta Grade',
      moisture: '8.0%',
      packing: '૫૦ Kg બેગ',
      labReportNo: '#BHL-ORG-4401',
    },
    volumeQtl: 150,
    volumeMan: 750,
    volumeBags: 300,
    farmerAskMan: 980,
    farmerAskQtl: 4900,
    apmcPriceMan: 960,
    harvestDate: '૧૦ જાન્યુઆરી ૨૦૨૫',
    harvestDateEn: '10 January 2025',
    harvestType: 'ગોડાઉન સ્ટોક (Dry Stored)',
    transportAccess: 'ટ્રેક્ટર/ટ્રક સીધા લોડિંગની સુવિધા ઉપલબ્ધ',
    transportAccessEn: 'Tractor/Truck Loading Available',
    weighmentAtFarm: true,
    weighmentLocation: 'વજન કાંટો હાજર',
    weighmentLocationEn: 'Weighbridge on Site',
    instantLoading: true,
    priceChange: 0,
    daysListed: 5,
  },
  {
    id: 'SES-3190',
    nameGu: 'કાળા તલ એક્સપોર્ટ ગ્રેડ (Black Sesame Export Grade)',
    nameEn: 'Black Sesame Export Grade (Z-Black)',
    commodity: 'sesame',
    variety: 'Z-Black Export',
    grade: 'Z-Black Export Grade',
    gradeTag: 'ઝેડ-બ્લેક',
    farmer: {
      name: 'બાલુભાઈ કોળી',
      nameEn: 'Balubhai Koli',
      verified: true,
      landVerified: '૭/૧૨ પ્રમાણિત',
      village: 'તળાજા',
      taluka: 'તળાજા',
      district: 'ભાવનગર',
      highwayDist: '૧ કિમી',
      memberSince: '૧ વર્ષથી',
      rating: 4.7,
      phone: '+91 98254 99887',
      avatar: 'બાકો',
    },
    sampleLocation: 'ભાવનગર માર્કેટ યાર્ડ',
    images: ['/crops/sesame.jpg'],
    quality: {
      grade: '૯૯.૮% સોર્ટેક્સ ક્લીન',
      purity: '૯૯.૮%',
      moisture: '6.2%',
      packing: 'નવી ગની બેગ',
    },
    volumeQtl: 80,
    volumeMan: 400,
    farmerAskMan: 2950,
    farmerAskQtl: 14750,
    apmcPriceMan: 2900,
    harvestDate: '૨૮ જાન્યુઆરી ૨૦૨૫',
    harvestDateEn: '28 January 2025',
    harvestType: 'સ્ટોક સક્રિય',
    transportAccess: 'તળાજા હાઇવે પાસે',
    weighmentAtFarm: false,
    weighmentLocation: 'તળાજા માર્કેટ યાર્ડ કાંટો',
    instantLoading: true,
    priceChange: 0,
    daysListed: 4,
  },
  {
    id: 'WHT-5501',
    nameGu: 'દેશી ટુકડા ઘઉં (Desi Tukda Wheat)',
    nameEn: 'Desi Tukda Wheat',
    commodity: 'wheat',
    variety: 'Tukda',
    grade: 'Grade B (સામાન્ય)',
    gradeTag: 'વેચાઈ ગયો (Sold Out)',
    farmer: {
      name: 'શામજીભાઈ ભરવાડ',
      nameEn: 'Shamjibhai Bharwad',
      verified: true,
      landVerified: '૭/૧૨ પ્રમાણિત',
      village: 'ધંધૂકા',
      taluka: 'ધંધૂકા',
      district: 'અમદાવાદ',
      phone: '+91 98254 00112',
      avatar: 'શાભ',
    },
    sampleLocation: 'ધંધૂકા યાર્ડ',
    images: ['/crops/wheat.jpg'],
    volumeQtl: 200,
    volumeMan: 1000,
    volumeBags: 400,
    farmerAskMan: 585,
    farmerAskQtl: 2925,
    apmcPriceMan: 580,
    soldOut: true,
    soldPrice: 585,
    priceChange: 0,
    daysListed: 8,
  },
];

// --- INITIAL WATCHLIST ---
export const INITIAL_WATCHLIST = [
  {
    id: 'COT-7729',
    cropId: 'LOT-KB-9042',
    nameGu: 'સૌરાષ્ટ્ર શંકર-૬ કપાસ',
    nameEn: 'Saurashtra Shankar-6 Cotton',
    commodity: 'cotton',
    farmerGu: 'રમેશભાઈ પટેલ',
    farmerEn: 'Rameshbhai Patel',
    locationGu: 'જેતપુર (રાજકોટ APMC અંતર્ગત)',
    locationEn: 'Jetpur (Under Rajkot APMC)',
    volumeGu: '૩૫૦ ક્વિન્ટલ (આશરે ૧,૭૫૦ મણ)',
    volumeEn: '350 Quintals (~1,750 Man)',
    currentPrice: 1720,
    oldPrice: 1740,
    priceDrop: -20,
    totalValLakh: '₹૩૦.૧૦ લાખ',
    totalValLakhEn: '₹30.10 Lakh',
    statusTag: 'ભાવ ઘટાડો: -₹૨૦/મણ (PRICE SLASHED)',
    statusTagEn: 'Price Dropped: -₹20/man (PRICE SLASHED)',
    statusType: 'drop',
    quickInfo: 'તુરંત ડિલિવરી રેડી • સ્ટેપલ લંબાઈ: ૨૯.૫ mm',
    quickInfoEn: 'Ready for delivery • Staple Length: 29.5 mm',
    verified: true,
    phone: '+91 98254 78210',
    dateAdded: '૧૫ ફેબ્રુઆરી ૨૦૨૫',
    dateAddedEn: '15 February 2025',
  },
  {
    id: 'GND-4081',
    cropId: 'GND-4081',
    nameGu: 'જી-૨૦ મગફળી બોલ્ડ (G-20 Bold Peanuts)',
    nameEn: 'G-20 Bold Peanuts',
    commodity: 'groundnut',
    farmerGu: 'કાનજીભાઈ આહિર',
    farmerEn: 'Kanjibhai Aahir',
    locationGu: 'ગોંડલ (ગોંડલ માર્કેટ યાર્ડ)',
    locationEn: 'Gondal (Gondal Market Yard)',
    volumeGu: '૨૫૦ ક્વિન્ટલ (૧,૨૫૦ મણ)',
    volumeEn: '250 Quintals (1,250 Man)',
    currentPrice: 1350,
    oldPrice: 1350,
    priceDrop: 0,
    totalValLakh: '₹૧૭.૦૦ લાખ',
    totalValLakhEn: '₹17.00 Lakh',
    statusTag: '૧ ઑફર અંડર નેગોશિએશન',
    statusTagEn: '1 Offer Under Negotiation',
    statusType: 'negotiation',
    quickInfo: 'ઓઇલ કન્ટેન્ટ: ૪૮% • યાર્ડ ડિલિવરી',
    quickInfoEn: 'Oil Content: 48% • Yard Delivery',
    verified: true,
    phone: '+91 98254 66789',
    dateAdded: '૧૪ ફેબ્રુઆરી ૨૦૨૫',
    dateAddedEn: '14 February 2025',
  },
  {
    id: 'UNJ-9124',
    cropId: 'UNJ-9124',
    nameGu: 'ઊંઝા દેશી જીરૂ (Unjha Desi Cumin Seed)',
    nameEn: 'Unjha Desi Cumin Seed',
    commodity: 'cumin',
    farmerGu: 'મહેશભાઈ પટેલ',
    farmerEn: 'Maheshbhai Patel',
    locationGu: 'ઊંઝા (મહેસાણા)',
    locationEn: 'Unjha (Mehsana)',
    volumeGu: '૧૨૦ ગુણી (૬૦ ક્વિન્ટલ / ૩૦૦ મણ)',
    volumeEn: '120 Bags (60 Qtl / 300 Man)',
    currentPrice: 5450,
    oldPrice: 5385,
    priceDrop: +65,
    totalValLakh: '₹૨૬.૩૫ લાખ',
    totalValLakhEn: '₹26.35 Lakh',
    statusTag: 'સ્ટોક સક્રિય • ૯૯.૫% મશીન ક્લીન',
    statusTagEn: 'Active Stock • 99.5% Machine Clean',
    statusType: 'active',
    quickInfo: 'લેબ ટેસ્ટિંગ રિપોર્ટ ઉપલબ્ધ',
    quickInfoEn: 'Lab test report available',
    verified: true,
    phone: '+91 98254 33211',
    dateAdded: '૧૩ ફેબ્રુઆરી ૨૦૨૫',
    dateAddedEn: '13 February 2025',
  },
  {
    id: 'WHT-5501',
    cropId: 'WHT-5501',
    nameGu: 'દેશી ટુકડા ઘઉં (Desi Tukda Wheat)',
    nameEn: 'Desi Tukda Wheat',
    commodity: 'wheat',
    farmerGu: 'શામજીભાઈ ભરવાડ',
    farmerEn: 'Shamjibhai Bharwad',
    locationGu: 'ધંધૂકા (અમદાવાદ જિલ્લો)',
    locationEn: 'Dhandhuka (Ahmedabad District)',
    volumeGu: '૪૦૦ બોરી (૨૦૦ ક્વિન્ટલ)',
    volumeEn: '400 Bags (200 Quintals)',
    currentPrice: 585,
    oldPrice: 585,
    priceDrop: 0,
    totalValLakh: '₹૫.૮૫ લાખ',
    totalValLakhEn: '₹5.85 Lakh',
    statusTag: 'વેચાઈ ગયો (Sold Out)',
    statusTagEn: 'Sold Out',
    statusType: 'sold',
    quickInfo: 'આજે સવારે ૧૧:૩૦ કલાકે સોદો પૂર્ણ',
    quickInfoEn: 'Deal closed today at 11:30 AM',
    verified: true,
    phone: '+91 98254 00112',
    dateAdded: '૧૦ ફેબ્રુઆરી ૨૦૨૫',
    dateAddedEn: '10 February 2025',
  },
  {
    id: 'SES-3190',
    cropId: 'SES-3190',
    nameGu: 'કાળા તલ એક્સપોર્ટ ગ્રેડ (Black Sesame Export Grade)',
    nameEn: 'Black Sesame Export Grade',
    commodity: 'other',
    farmerGu: 'બાલુભાઈ કોળી',
    farmerEn: 'Balubhai Koli',
    locationGu: 'ભાવનગર (તળાજા માર્કેટ યાર્ડ)',
    locationEn: 'Bhavnagar (Talaja Market Yard)',
    volumeGu: '૮૦ ક્વિન્ટલ (૪૦૦ મણ)',
    volumeEn: '80 Quintals (400 Man)',
    currentPrice: 2950,
    oldPrice: 2950,
    priceDrop: 0,
    totalValLakh: '₹૧૧.૮૦ લાખ',
    totalValLakhEn: '₹11.80 Lakh',
    statusTag: 'સ્ટોક સક્રિય • ઝેડ-બ્લેક',
    statusTagEn: 'Active Stock • Z-Black',
    statusType: 'active',
    quickInfo: 'શુદ્ધતા: ૯૯.૮% સોર્ટેક્સ ક્લીન',
    quickInfoEn: 'Purity: 99.8% Sortex Clean',
    verified: true,
    phone: '+91 98254 99887',
    dateAdded: '૧૧ ફેબ્રુઆરી ૨૦૨૫',
    dateAddedEn: '11 February 2025',
  },
];

// --- INITIAL DEALS & NEGOTIATIONS ---
export const INITIAL_DEALS = [
  {
    id: 'APMC-AGR-8812',
    cropId: 'LOT-KB-9042',
    lotId: '#KBN-8842',
    cropGu: 'સૌરાષ્ટ્ર શંકર-૬ કપાસ',
    cropEn: 'Saurashtra Shankar-6 Cotton',
    commodity: 'cotton',
    grade: 'Grade A (ઉત્તમ)',
    gradeEn: 'Grade A (Premium)',
    volumeQtl: 350,
    volumeMan: 1750,
    agreedPriceMan: 1720,
    marketRateMan: 1690,
    totalDealValue: 3010000,
    totalValueWordsGu: 'ત્રીસ લાખ દસ હજાર પૂરા',
    totalValueWordsEn: 'Thirty Lakh Ten Thousand Only',
    farmer: {
      name: 'રમેશભાઈ કાનજીભાઈ પટેલ',
      nameGu: 'રમેશભાઈ કાનજીભાઈ પટેલ',
      nameEn: 'Rameshbhai Kanjibhai Patel',
      village: 'નવાગઢ (જેતપુર-ધોરાજી હાઇવે, રાજકોટ)',
      villageGu: 'નવાગઢ (જેતપુર-ધોરાજી હાઇવે, રાજકોટ)',
      villageEn: 'Navagadh (Jetpur-Dhoraji Highway, Rajkot)',
      district: 'રાજકોટ',
      districtEn: 'Rajkot',
      rating: '૪.૯ ★ (૪૮ સોદા)',
      ratingEn: '4.9 ★ (48 deals)',
      phone: '+91 98254 78210',
      landVerified: '૭/૧૨ & ૮-અ વેરિફાઇડ ખેડૂત',
      landVerifiedEn: '7/12 & 8-A Verified Farmer',
      avatar: 'ર',
      avatarEn: 'R',
    },
    trader: {
      company: 'શ્રી જીનિંગ એન્ડ પ્રોસેસિંગ ઇન્ડસ્ટ્રીઝ (Shree Ginning)',
      companyEn: 'Shree Ginning & Processing Industries',
      proprietor: 'હસમુખભાઈ પટેલ / ગણેશ ટ્રેડિંગ કુ.',
      proprietorEn: 'Hasmukhbhai Patel / Ganesh Trading Co.',
      license: '#RJT-421',
      mandis: 'રાજકોટ & ગોંડલ યાર્ડ માન્ય',
      mandisEn: 'Rajkot & Gondal Mandi Approved',
    },
    status: 'accepted', // accepted, counter, pending, completed
    statusGu: 'સ્વીકારેલ (Accepted)',
    statusEn: 'Accepted',
    badgeType: 'green',
    locked: true,
    deliveryTermsGu: 'ખેડૂતના ગોડાઉનથી સીધો ઉપાડ (જેતપુર-ધોરાજી હાઇવે, રાજકોટ). વાહન ભાડું: વેપારી પક્ષે.',
    deliveryTermsEn: 'Farm gate pickup from farmer warehouse (Jetpur-Dhoraji Highway, Rajkot). Freight: Trader paid.',
    weighmentCenter: 'શ્રી ખોડિયાર ધર્મકાંટો (તોલમાપ કેન્દ્ર) જેતપુર બાયપાસ, સર્વે નં. ૪૪',
    weighmentCenterEn: 'Shree Khodiyar Weighbridge (Weighment Center) Jetpur Bypass, Survey No. 44',
    milestones: [
      { step: 1, label: 'ભાવ સંમતિ', labelEn: 'Price Agreed', time: '૧૦:૧૦ AM', timeEn: '10:10 AM', done: true },
      { step: 2, label: 'ડીલ કન્ફર્મ (ઈ-સહી થયેલ)', labelEn: 'Deal Confirmed (E-signed)', time: '૧૦:૩૪ AM', timeEn: '10:34 AM', done: true },
      { step: 3, label: 'વાહન રવાના & તોલમાપ', labelEn: 'Vehicle Dispatched & Weighment', time: 'આવતીકાલે સવારે ૦૯:૦૦', timeEn: 'Tomorrow at 09:00 AM', done: false, active: true },
      { step: 4, label: 'RTGS ચૂકવણી', labelEn: 'RTGS Payment', time: 'તોલ બાદ ત્વરિત', timeEn: 'Immediately after weighment', done: false },
    ],
    weighSlipUploaded: false,
    weighSlipUrl: null,
    rtgsProcessed: false,
    contractSigned: true,
    lastUpdate: 'આજે ૧૧:૧૫ AM',
    lastUpdateEn: 'Today 11:15 AM',
  },
  {
    id: 'APMC-AGR-8813',
    cropId: 'UNJ-9124',
    lotId: '#UNJ-7720',
    cropGu: 'દેશી જીરૂ સ્પેશિયલ (૧૨૦ બોરી - આશરે ૨૪૦ મણ)',
    cropEn: 'Special Desi Cumin Seeds (120 Bags - ~240 Man)',
    commodity: 'cumin',
    grade: 'Grade A+ (યુરોપ ક્વોલિટી - ૯૯.૫% પ્યોરિટી)',
    gradeEn: 'Grade A+ (Europe Quality - 99.5% Purity)',
    volumeQtl: 120,
    volumeMan: 240,
    volumeBags: 120,
    farmerAskMan: 5450,
    traderBidMan: 5350,
    farmerCounterMan: 5420,
    totalDealValue: 1300800,
    farmer: {
      name: 'કાનજીભાઈ ચૌધરી',
      nameGu: 'કાનજીભાઈ ચૌધરી',
      nameEn: 'Kanjibhai Chaudhari',
      village: 'ઊંઝા (મહેસાણા)',
      villageGu: 'ઊંઝા (મહેસાણા)',
      villageEn: 'Unjha (Mehsana)',
      district: 'મહેસાણા',
      districtEn: 'Mehsana',
      rating: '૪.૮ ★ (૩૪ સોદા)',
      ratingEn: '4.8 ★ (34 deals)',
      phone: '+91 98254 33211',
      landVerified: '૭/૧૨ પ્રમાણિત ખેડૂત',
      landVerifiedEn: '7/12 Certified Farmer',
      avatar: 'કા',
      avatarEn: 'K',
    },
    status: 'counter',
    statusGu: 'ખેડૂત કાઉન્ટર (Counter Offer)',
    statusEn: 'Counter Offer',
    badgeType: 'orange',
    counterDiff: '+₹૭૦ નો તફાવત',
    counterDiffEn: '+₹70 difference',
    expiryTime: 'આજે સાંજે ૦૫:૦૦ વાગ્યા સુધી',
    expiryTimeEn: 'Today by 05:00 PM',
    lastUpdate: 'ગઈકાલે સાંજે ૦૬:૨૦',
    lastUpdateEn: 'Yesterday 06:20 PM',
  },
  {
    id: 'APMC-AGR-8814',
    cropId: 'GND-4081',
    lotId: '#JAM-5510',
    cropGu: 'જામનગરી G-20 મગફળી (૫૦૦ ક્વિન્ટલ - મોટા દાણા)',
    cropEn: 'Jamnagari G-20 Groundnut Bold (500 Qtl)',
    commodity: 'groundnut',
    grade: 'Grade A બોલ્ડ',
    gradeEn: 'Grade A Bold',
    volumeQtl: 500,
    volumeMan: 2500,
    farmerAskMan: 1390,
    traderBidMan: 1370,
    totalDealValue: 3425000,
    farmer: {
      name: 'મનસુખભાઈ વઘાસિયા',
      nameGu: 'મનસુખભાઈ વઘાસિયા',
      nameEn: 'Mansukhbhai Vaghasiya',
      village: 'કાલાવડ (જામનગર)',
      villageGu: 'કાલાવડ (જામનગર)',
      villageEn: 'Kalavad (Jamnagar)',
      district: 'જામનગર',
      districtEn: 'Jamnagar',
      rating: '૪.૭ ★ (૧૯ સોદા)',
      ratingEn: '4.7 ★ (19 deals)',
      phone: '+91 98254 66789',
      landVerified: '૭/૧૨ વેરિફાઇડ ખેડૂત',
      landVerifiedEn: '7/12 Verified Farmer',
      avatar: 'મ',
      avatarEn: 'M',
    },
    status: 'pending',
    statusGu: 'ઓફર પેન્ડિંગ (Pending Response)',
    statusEn: 'Pending Response',
    badgeType: 'blue',
    submittedAt: 'ગઈકાલે સાંજે ૫:૩૦ કલાકે',
    submittedAtEn: 'Yesterday at 5:30 PM',
    dispatchPoint: 'ગોંડલ વેરહાઉસ નં. ૪',
    dispatchPointEn: 'Gondal Warehouse No. 4',
    lastUpdate: '૧૨ ઓગસ્ટ',
    lastUpdateEn: '12 August',
  },
  {
    id: 'APMC-AGR-8815',
    cropId: 'TUVER-112',
    lotId: '#JAM-2219',
    cropGu: 'તુવેર દેશી (Tuver Dal Stock)',
    cropEn: 'Desi Tuver Dal Stock',
    commodity: 'other',
    grade: 'Grade A',
    gradeEn: 'Grade A',
    volumeQtl: 200,
    volumeMan: 1000,
    agreedPriceMan: 1850,
    totalDealValue: 1850000,
    farmer: {
      name: 'ભરતભાઈ આહિર',
      nameGu: 'ભરતભાઈ આહિર',
      nameEn: 'Bharatbhai Aahir',
      village: 'ધ્રોલ (જામનગર)',
      villageGu: 'ધ્રોલ (જામનગર)',
      villageEn: 'Dhrol (Jamnagar)',
      district: 'જામનગર',
      districtEn: 'Jamnagar',
      rating: '૪.૯ ★ (૩૧ સોદા)',
      ratingEn: '4.9 ★ (31 deals)',
      phone: '+91 98254 44556',
      avatar: 'ભ',
      avatarEn: 'B',
    },
    status: 'completed',
    statusGu: 'સોદો સંપન્ન (Completed)',
    statusEn: 'Completed',
    badgeType: 'gray',
    lastUpdate: '૧૦ ઓગસ્ટ',
    lastUpdateEn: '10 August',
  },
];

// --- INITIAL MESSAGES FOR DEAL ROOM ---
export const INITIAL_CHAT_MESSAGES = {
  'APMC-AGR-8812': [
    {
      id: 'm1',
      sender: 'farmer',
      senderName: 'રમેશભાઈ પટેલ',
      senderNameGu: 'રમેશભાઈ પટેલ',
      senderNameEn: 'Rameshbhai Patel',
      time: '10:12 AM',
      date: 'આજે, ૧૨ ઓગસ્ટ ૨૦૨૫',
      dateEn: 'Today, 12 August 2025',
      text: 'નમસ્તે શેઠ, મારી પાસે શંકર-૬ કપાસનો ૩૫૦ ક્વિન્ટલનો ચોખ્ખો લોટ તૈયાર છે. ગોડાઉનમાં ભેજ ૮% થી ઓછો છે. અમારો ભાવ ₹૧,૭૫૦/મણ રહેશે.',
      textGu: 'નમસ્તે શેઠ, મારી પાસે શંકર-૬ કપાસનો ૩૫૦ ક્વિન્ટલનો ચોખ્ખો લોટ તૈયાર છે. ગોડાઉનમાં ભેજ ૮% થી ઓછો છે. અમારો ભાવ ₹૧,૭૫૦/મણ રહેશે.',
      textEn: 'Hello sir, I have a clean lot of 350 quintals of Shankar-6 cotton ready. Moisture in warehouse is under 8%. Our ask price is ₹1,750/20kg.',
    },
    {
      id: 'm2',
      sender: 'trader',
      senderName: 'ગણેશ ટ્રેડિંગ (તમે)',
      senderNameGu: 'ગણેશ ટ્રેડિંગ (તમે)',
      senderNameEn: 'Ganesh Trading (You)',
      time: '10:20 AM',
      text: 'રામ રામ રમેશભાઈ. રાજકોટ માર્કેટમાં આજે ઊંચો ભાવ ₹૧,૭૦૦ છે. અમે રોકડેથી માલ ઉપાડીશું અને વાહન પણ મોકલીએ છીએ. આપણને ₹૧,૭૧૦ માં મેળ પડે તો બોલો.',
      textGu: 'રામ રામ રમેશભાઈ. રાજકોટ માર્કેટમાં આજે ઊંચો ભાવ ₹૧,૭૦૦ છે. અમે રોકડેથી માલ ઉપાડીશું અને વાહન પણ મોકલીએ છીએ. આપણને ₹૧,૭૧૦ માં મેળ પડે તો બોલો.',
      textEn: 'Ram Ram Rameshbhai. In Rajkot market today peak price is ₹1,700. We will pickup crop on prompt cash and send our vehicle. Let us know if ₹1,710 works.',
      offerBadge: '📋 કાઉન્ટર ઓફર મોકલી: ₹૧,૭૧૦ / મણ',
      offerBadgeGu: '📋 કાઉન્ટર ઓફર મોકલી: ₹૧,૭૧૦ / મણ',
      offerBadgeEn: '📋 Sent counter offer: ₹1,710 / 20kg',
    },
    {
      id: 'm3',
      sender: 'farmer',
      senderName: 'રમેશભાઈ પટેલ',
      senderNameGu: 'રમેશભાઈ પટેલ',
      senderNameEn: 'Rameshbhai Patel',
      time: '10:28 AM',
      text: 'શેઠ, માલની ગુણવત્તા એક નંબર છે. આ જુઓ આજ સવારનો લેબ મોઇશ્ચર (ભેજ) ટેસ્ટ રિપોર્ટ અને કપાસના ઢગલાનો ફોટો. ₹૧,૭૨૦ કરી આપો તો સોદો પાકો કરીએ.',
      textGu: 'શેઠ, માલની ગુણવત્તા એક નંબર છે. આ જુઓ આજ સવારનો લેબ મોઇશ્ચર (ભેજ) ટેસ્ટ રિપોર્ટ અને કપાસના ઢગલાનો ફોટો. ₹૧,૭૨૦ કરી આપો તો સોદો પાકો કરીએ.',
      textEn: 'Sir, crop quality is top grade. Please check this morning lab moisture test report and heap photo. If you can do ₹1,720, we can finalize the deal.',
      attachments: [
        {
          type: 'image',
          label: 'મોઇશ્ચર રીડિંગ: ૭.૮% (ઉત્તમ ગ્રેડ)',
          labelGu: 'મોઇશ્ચર રીડિંગ: ૭.૮% (ઉત્તમ ગ્રેડ)',
          labelEn: 'Moisture reading: 7.8% (Grade A)',
          fileName: 'cotton_quality_test_12aug.jpg',
          imgUrl: '/crops/cotton.jpg',
        },
        {
          type: 'map',
          centerName: 'શ્રી ખોડિયાર ધર્મકાંટો (તોલમાપ કેન્દ્ર)',
          centerNameGu: 'શ્રી ખોડિયાર ધર્મકાંટો (તોલમાપ કેન્દ્ર)',
          centerNameEn: 'Shree Khodiyar Weighbridge',
          sub: 'જેતપુર બાયપાસ, સર્વે નં. ૪૪',
          subGu: 'જેતપુર બાયપાસ, સર્વે નં. ૪૪',
          subEn: 'Jetpur Bypass, Survey No. 44',
          actionText: 'નકશો',
          actionTextGu: 'નકશો',
          actionTextEn: 'Map',
        },
      ],
    },
    {
      id: 'm4',
      sender: 'trader',
      senderName: 'ગણેશ ટ્રેડિંગ (તમે)',
      senderNameGu: 'ગણેશ ટ્રેડિંગ (તમે)',
      senderNameEn: 'Ganesh Trading (You)',
      time: '10:34 AM',
      text: 'મંજૂર છે રમેશભાઈ! લેબ રિપોર્ટ ઉત્તમ છે, ₹૧,૭૨૦ ના ભાવે ૩૫૦ ક્વિન્ટલનો સોદો કન્ફર્મ કરીએ છીએ. ડિજિટલ ખરીદ કરાર અહીં સિસ્ટમમાં જનરેટ થઈ ગયો છે.',
      textGu: 'મંજૂર છે રમેશભાઈ! લેબ રિપોર્ટ ઉત્તમ છે, ₹૧,૭૨૦ ના ભાવે ૩૫૦ ક્વિન્ટલનો સોદો કન્ફર્મ કરીએ છીએ. ડિજિટલ ખરીદ કરાર અહીં સિસ્ટમમાં જનરેટ થઈ ગયો છે.',
      textEn: 'Accepted Rameshbhai! The lab report is excellent, confirming 350 quintals at ₹1,720. Digital purchase contract is generated in the system.',
      digitalSign: '✅ વેપારી ડિજિટલ સહી મંજૂર થયેલ (Digital Signed by Ganesh Trading)',
      digitalSignGu: '✅ વેપારી ડિજિટલ સહી મંજૂર થયેલ (Digital Signed by Ganesh Trading)',
      digitalSignEn: '✅ Merchant digital signature verified (Digital Signed by Ganesh Trading)',
    },
  ],
};

// --- INITIAL ACTIVE DEMANDS ---
export const INITIAL_DEMANDS = [
  {
    id: 'DEM-9901',
    cropGu: 'શંકર-૬ કપાસ (બલ્ક)',
    cropEn: 'Shankar-6 Cotton (Bulk)',
    commodity: 'cotton',
    variety: 'Shankar-6 Hybrid',
    grade: 'Grade A (સુપર વ્હાઇટ)',
    gradeEn: 'Grade A (Super White)',
    qtyQtl: 1000,
    minLotQtl: 100,
    targetPriceMinMan: 1700,
    targetPriceMaxMan: 1750,
    targetPriceDisplay: '₹૧,૭૦૦ - ₹૧,૭૫૦/મણ',
    targetPriceDisplayEn: '₹1,700 - ₹1,750/20kg',
    districts: ['રાજકોટ', 'ગોંડલ ડિલિવરી'],
    districtsEn: ['Rajkot', 'Gondal Delivery'],
    districtCount: 2060,
    logistics: 'ગોંડલ મિલ/ગોડાઉન પર ડિલિવરી (Mill Delivery)',
    logisticsEn: 'Mill/Warehouse delivery at Gondal (Mill Delivery)',
    paymentTerm: 'ડિજિટલ કાંટા વજન બાદ ૨૪ કલાકમાં RTGS',
    paymentTermEn: 'RTGS within 24 hrs after weighbridge weighment',
    validityDays: 5,
    daysLeft: 2,
    status: 'Active',
    statusGu: 'સક્રિય / ACTIVE',
    statusEn: 'Active',
    responsesCount: 4,
    responsesNote: '૪ ખેડૂતોએ અરજી કરી',
    responsesNoteEn: '4 farmers applied',
    urgent: true,
  },
  {
    id: 'DEM-9902',
    cropGu: 'G-20 મગફળી (સુપર ક્વોલિટી)',
    cropEn: 'G-20 Groundnut Bold',
    commodity: 'groundnut',
    variety: 'G-20 Bold',
    grade: 'Grade A (બોલ્ડ ૪૦-૫૦ કાઉન્ટ)',
    gradeEn: 'Grade A (Bold 40-50 Count)',
    qtyQtl: 800,
    minLotQtl: 50,
    targetPriceMinMan: 1350,
    targetPriceMaxMan: 1380,
    targetPriceDisplay: '₹૧,૩૫૦ - ₹૧,૩૮૦/મણ',
    targetPriceDisplayEn: '₹1,350 - ₹1,380/20kg',
    districts: ['જામનગર', 'જૂનાગઢ બેલ્ટ'],
    districtsEn: ['Jamnagar', 'Junagadh Belt'],
    districtCount: 1680,
    logistics: 'ખેતરેથી સીધો ઉપાડ (Farm Gate Pickup)',
    logisticsEn: 'Direct farm gate pickup (Farm Gate Pickup)',
    paymentTerm: 'કાંટા રસીદ બાદ એસ્ક્રો દ્વારા તુરંત',
    paymentTermEn: 'Instant escrow release upon weigh slip receipt',
    validityDays: 7,
    daysLeft: 4,
    status: 'Active',
    statusGu: 'સક્રિય / ACTIVE',
    statusEn: 'Active',
    responsesCount: 7,
    responsesNote: '૭ ખેડૂતોએ અરજી કરી',
    responsesNoteEn: '7 farmers applied',
    urgent: false,
  },
  {
    id: 'DEM-9903',
    cropGu: 'જીરૂ (Cumin Seed - Unjha)',
    cropEn: 'Unjha Cumin Seeds',
    commodity: 'cumin',
    variety: 'Machine Clean 99%',
    grade: 'Export Quality',
    gradeEn: 'Export Quality',
    qtyQtl: 200,
    minLotQtl: 20,
    targetPriceMinMan: 5500,
    targetPriceMaxMan: 5500,
    targetPriceDisplay: 'ભાવ: ₹૫,૫૦૦/મણ',
    targetPriceDisplayEn: 'Price: ₹5,500/20kg',
    districts: ['ઊંઝા', 'મહેસાણા'],
    districtsEn: ['Unjha', 'Mehsana'],
    districtCount: 950,
    logistics: 'ઊંઝા યાર્ડ ગોડાઉન ડિલિવરી',
    logisticsEn: 'Unjha Mandi warehouse delivery',
    paymentTerm: '૨૪ કલાકમાં RTGS',
    paymentTermEn: 'RTGS within 24 hours',
    validityDays: 3,
    daysLeft: 3,
    status: 'Active',
    statusGu: 'સક્રિય / ACTIVE',
    statusEn: 'Active',
    responsesCount: 5,
    responsesNote: '૫ ખેડૂતો સંપર્કમાં (Farmers Connected)',
    responsesNoteEn: '5 farmers connected',
    urgent: false,
  },
];

// --- INITIAL TRADER PROFILE ---
export const INITIAL_TRADER_PROFILE = {
  companyNameGu: 'શ્રી જીનિંગ એન્ડ પ્રોસેસિંગ ઇન્ડસ્ટ્રીઝ',
  companyNameEn: 'Shree Ginning & Processing Industries',
  proprietor: 'હસમુખભાઈ પુનીતભાઈ પટેલ',
  proprietorGu: 'હસમુખભાઈ પુનીતભાઈ પટેલ',
  proprietorEn: 'Hasmukhbhai Puneetbhai Patel',
  tagline: 'ગુજરાત સરકાર APMC માન્ય લાયસન્સ ધારક (#RJT-421) - ગોંડલ કિંગ્સ વેપારી',
  taglineEn: 'Govt. of Gujarat APMC Licensed Trader (#RJT-421) - Gondal Kings Merchant',
  gstin: '24AAACS1234F1Z8',
  gstinStatus: 'સક્રિય',
  gstinStatusEn: 'Active',
  address: 'ગોંડલ માર્કેટ યાર્ડ સામે, જેતપુર રોડ, ગોંડલ (રાજકોટ જિલ્લો) - ૩૬૦૩૧૧',
  addressEn: 'Opp. Gondal Market Yard, Jetpur Road, Gondal (Rajkot District) - 360311',
  panNo: 'AAACP****K',
  panVerified: true,
  gstinCert: 'Form REG-06 (Verified)',
  businessConstitution: 'પ્રાઇવેટ લિમિટેડ / પાર્ટનરશીપ પેઢી',
  businessConstitutionEn: 'Private Limited / Partnership Firm',
  licensedMandis: 'ગોંડલ યાર્ડ અને રાજકોટ યાર્ડ (Multi-mandi licensed)',
  licensedMandisEn: 'Gondal Yard and Rajkot Yard (Multi-mandi licensed)',
  apmcValidity: '૩૧ માર્ચ ૨૦૨૭ સુધી માન્ય (Valid through 31-03-2027) • ૨ વર્ષ શેષ',
  apmcValidityEn: 'Valid through 31-03-2027 • 2 years remaining',
  commodities: ['કપાસ (Cotton)', 'મગફળી (Groundnut)', 'જીરૂ (Cumin)'],
  commoditiesEn: ['Cotton', 'Groundnut', 'Cumin'],
  infrastructure: {
    weighbridge50T: true,
    moistureLab: true,
    restLounge: true,
  },
  dailyCapacityQtl: 1500,
  dailyCapacityTag: 'હાઇ-વોલ્યુમ વેપારી',
  dailyCapacityTagEn: 'High-Volume Trader',
  bank: {
    name: 'HDFC Bank - ગોંડલ શાખા',
    nameEn: 'HDFC Bank - Gondal Branch',
    accountMasked: '************૬૧૮૨',
    accountMaskedEn: '************6182',
    ifsc: 'HDFC0000421',
    status: 'વેરિફાઇડ કરંટ ખાતું',
    statusEn: 'Verified Current Account',
  },
  escrowBalance: 2500000,
  escrowBalanceText: '₹૨૫,૦૦,૦૦૦',
  escrowBalanceTextEn: '₹25,00,000',
  alerts: {
    whatsappInstant: true,
    smsOnAccept: true,
    primaryPhone: '+૯૧ ૯૮૨૫૦ *****',
    primaryPhoneEn: '+91 98250 *****',
    fullPhone: '+91 98254 99999',
  },
};

// ============================================================
// LocalStorage Persistence Helpers
// ============================================================

// Data version: bump to flush all stale localStorage on deploy
const DATA_VERSION = 'kbv3';
const VERSION_KEY = 'kb_data_version';
(function flushStaleData() {
  try {
    if (localStorage.getItem(VERSION_KEY) !== DATA_VERSION) {
      Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
      localStorage.setItem(VERSION_KEY, DATA_VERSION);
    }
  } catch (e) { /* silent */ }
})();

function loadData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(fallback) && Array.isArray(parsed)) {
      return parsed.map((item, idx) => {
        const fb = fallback.find((f) => f.id === item.id) || fallback[idx];
        if (!fb) return item;
        return {
          ...fb,
          ...item,
          farmer: item.farmer ? { ...fb.farmer, ...item.farmer } : fb.farmer,
          trader: item.trader ? { ...fb.trader, ...item.trader } : fb.trader,
          milestones: fb.milestones
            ? fb.milestones.map((m, mIdx) => ({
                ...m,
                ...(item.milestones?.[mIdx] || {}),
                labelEn: m.labelEn,
                timeEn: m.timeEn,
              }))
            : item.milestones,
        };
      });
    }
    if (typeof fallback === 'object' && fallback !== null && typeof parsed === 'object' && parsed !== null) {
      return { ...fallback, ...parsed };
    }
    return parsed;
  } catch (err) {
    console.error(`Error loading ${key} from localStorage:`, err);
    return fallback;
  }
}

function saveData(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (err) {
    console.error(`Error saving ${key} to localStorage:`, err);
  }
}

// ============================================================
// Service Export Methods
// ============================================================

export const traderService = {
  // --- Crops ---
  getCrops: () => loadData(STORAGE_KEYS.CROPS, INITIAL_CROPS),
  getCropById: (id) => {
    const crops = loadData(STORAGE_KEYS.CROPS, INITIAL_CROPS);
    return crops.find((c) => c.id === id) || crops[0];
  },

  // --- Watchlist ---
  getWatchlist: () => loadData(STORAGE_KEYS.WATCHLIST, INITIAL_WATCHLIST),
  addToWatchlist: (crop) => {
    const list = loadData(STORAGE_KEYS.WATCHLIST, INITIAL_WATCHLIST);
    const existing = list.find((item) => item.cropId === crop.id || item.id === crop.id);
    if (existing) return list;

    const newItem = {
      id: crop.id || `WATCH-${Date.now()}`,
      cropId: crop.id,
      nameGu: crop.nameGu,
      nameEn: crop.nameEn,
      commodity: crop.commodity || 'cotton',
      farmerGu: crop.farmer?.name || 'ખેડૂત મિત્ર',
      locationGu: `${crop.farmer?.taluka || ''} (${crop.farmer?.district || ''})`,
      volumeGu: `${crop.volumeQtl || 100} ક્વિન્ટલ (${crop.volumeMan || 500} મણ)`,
      currentPrice: crop.farmerAskMan || 1720,
      oldPrice: crop.oldPrice || crop.farmerAskMan || 1720,
      priceDrop: crop.priceChange || 0,
      totalValLakh: `₹${(((crop.volumeMan || 500) * (crop.farmerAskMan || 1720)) / 100000).toFixed(2)} લાખ`,
      statusTag: crop.grade || 'સ્ટોક સક્રિય',
      statusType: 'active',
      quickInfo: 'તાજો ઉમેરેલ પાક',
      verified: true,
      phone: crop.farmer?.phone || '+91 98254 XXXXX',
      dateAdded: 'આજે',
    };

    const updated = [newItem, ...list];
    saveData(STORAGE_KEYS.WATCHLIST, updated);
    return updated;
  },
  removeFromWatchlist: (id) => {
    const list = loadData(STORAGE_KEYS.WATCHLIST, INITIAL_WATCHLIST);
    const updated = list.filter((item) => item.id !== id && item.cropId !== id);
    saveData(STORAGE_KEYS.WATCHLIST, updated);
    return updated;
  },
  isInWatchlist: (cropId) => {
    const list = loadData(STORAGE_KEYS.WATCHLIST, INITIAL_WATCHLIST);
    return list.some((item) => item.cropId === cropId || item.id === cropId);
  },

  // --- Deals & Negotiations ---
  getDeals: () => loadData(STORAGE_KEYS.DEALS, INITIAL_DEALS),
  getDealById: (id) => {
    const deals = loadData(STORAGE_KEYS.DEALS, INITIAL_DEALS);
    return deals.find((d) => d.id === id) || deals[0];
  },
  createDealOffer: (offerData) => {
    const deals = loadData(STORAGE_KEYS.DEALS, INITIAL_DEALS);
    const newDeal = {
      id: `APMC-AGR-${Date.now().toString().slice(-4)}`,
      cropId: offerData.cropId || 'LOT-KB-9042',
      lotId: offerData.lotId || '#LOT-KB-9042',
      cropGu: offerData.cropGu || 'સૌરાષ્ટ્ર શંકર-૬ સુપર કપાસ',
      cropEn: offerData.cropEn || 'Shankar-6 Cotton',
      commodity: offerData.commodity || 'cotton',
      grade: offerData.grade || 'Grade A (ઉત્તમ)',
      volumeQtl: Number(offerData.volumeQtl) || 350,
      volumeMan: Number(offerData.volumeQtl) * 5 || 1750,
      agreedPriceMan: Number(offerData.offerPriceMan) || 1700,
      farmerAskMan: Number(offerData.farmerAskMan) || 1720,
      totalDealValue: (Number(offerData.volumeQtl) * 5) * (Number(offerData.offerPriceMan) || 1700),
      deliveryTermsGu: offerData.deliveryTerms === 'farm_gate'
        ? 'ખેતરેથી સીધો ઉપાડ (Farm Gate Pickup)'
        : 'જીનિંગ મિલ પર પહોંચ (Mill Gate Delivery)',
      expectedDeliveryDate: offerData.expectedDeliveryDate || '16-02-2025',
      paymentCondition: 'ડિજિટલ વજન સ્લિપ બાદ ૨૪ કલાકમાં RTGS બેંક ટ્રાન્સફર',
      status: 'pending',
      statusGu: 'ઓફર મોકલેલ (Offer Sent)',
      badgeType: 'blue',
      farmer: offerData.farmer || {
        name: 'રમેશભાઈ કાનજીભાઈ પટેલ',
        district: 'રાજકોટ',
        phone: '+91 98254 78210',
        avatar: 'ર',
      },
      milestones: [
        { step: 1, label: 'ભાવ પ્રસ્તાવ સબમિટ', time: 'હમણાં', done: true },
        { step: 2, label: 'ખેડૂત સમીક્ષા & સ્વીકૃતિ', time: 'પ્રતીક્ષામાં', done: false, active: true },
        { step: 3, label: 'વાહન રવાના & તોલમાપ', time: '-', done: false },
        { step: 4, label: 'RTGS ચૂકવણી', time: '-', done: false },
      ],
      lastUpdate: 'હમણાં',
    };
    const updated = [newDeal, ...deals];
    saveData(STORAGE_KEYS.DEALS, updated);
    return newDeal;
  },
  updateDealStatus: (dealId, updates) => {
    const deals = loadData(STORAGE_KEYS.DEALS, INITIAL_DEALS);
    const updated = deals.map((d) => (d.id === dealId ? { ...d, ...updates } : d));
    saveData(STORAGE_KEYS.DEALS, updated);
    return updated.find((d) => d.id === dealId);
  },

  // --- Messages & Chat ---
  getChatMessages: (dealId = 'APMC-AGR-8812') => {
    const all = loadData(STORAGE_KEYS.MESSAGES, INITIAL_CHAT_MESSAGES);
    const msgs = all[dealId] || INITIAL_CHAT_MESSAGES[dealId] || INITIAL_CHAT_MESSAGES['APMC-AGR-8812'] || [];
    const fbList = INITIAL_CHAT_MESSAGES[dealId] || INITIAL_CHAT_MESSAGES['APMC-AGR-8812'] || [];
    return msgs
      .map((m, idx) => {
        // Flatten if nested array or corrupted
        if (Array.isArray(m)) m = m[0];
        if (!m || typeof m !== 'object') return null;

        let safeText = m.text;
        if (typeof safeText === 'object' && safeText !== null) {
          safeText = safeText.text || safeText.textGu || safeText.textEn || '';
        }
        let safeTextGu = m.textGu;
        if (typeof safeTextGu === 'object' && safeTextGu !== null) {
          safeTextGu = safeTextGu.text || safeTextGu.textGu || safeTextGu.textEn || '';
        }
        let safeTextEn = m.textEn;
        if (typeof safeTextEn === 'object' && safeTextEn !== null) {
          safeTextEn = safeTextEn.text || safeTextEn.textGu || safeTextEn.textEn || '';
        }

        const fb = fbList.find((item) => item.id === m.id) || fbList[idx];
        const result = fb
          ? {
              ...fb,
              ...m,
              text: typeof safeText === 'string' ? safeText : (fb.text || ''),
              textGu: typeof safeTextGu === 'string' ? safeTextGu : (fb.textGu || safeText || fb.text || ''),
              textEn: typeof safeTextEn === 'string' ? safeTextEn : (fb.textEn || safeText || fb.text || ''),
              senderNameGu: fb.senderNameGu || m.senderNameGu || m.senderName,
              senderNameEn: fb.senderNameEn || m.senderNameEn || m.senderName,
            }
          : {
              ...m,
              text: typeof safeText === 'string' ? safeText : '',
              textGu: typeof safeTextGu === 'string' ? safeTextGu : (typeof safeText === 'string' ? safeText : ''),
              textEn: typeof safeTextEn === 'string' ? safeTextEn : (typeof safeText === 'string' ? safeText : ''),
            };

        if (typeof result.text !== 'string') result.text = String(result.text || '');
        if (typeof result.textGu !== 'string') result.textGu = String(result.textGu || result.text || '');
        if (typeof result.textEn !== 'string') result.textEn = String(result.textEn || result.text || '');
        return result;
      })
      .filter(Boolean);
  },
  sendChatMessage: (dealId = 'APMC-AGR-8812', textOrMsg, extra = {}) => {
    const all = loadData(STORAGE_KEYS.MESSAGES, INITIAL_CHAT_MESSAGES);
    const currentList = all[dealId] || INITIAL_CHAT_MESSAGES['APMC-AGR-8812'] || [];
    
    let newMsg;
    if (typeof textOrMsg === 'object' && textOrMsg !== null) {
      const extractedText = typeof textOrMsg.text === 'string' 
        ? textOrMsg.text 
        : (textOrMsg.textGu || textOrMsg.textEn || '');
      newMsg = {
        id: textOrMsg.id || `m_${Date.now()}`,
        sender: textOrMsg.sender || 'trader',
        senderName: textOrMsg.senderName || 'ગણેશ ટ્રેડિંગ (તમે)',
        time: textOrMsg.time || new Date().toLocaleTimeString('gu-IN', { hour: '2-digit', minute: '2-digit' }),
        text: String(extractedText),
        textGu: String(textOrMsg.textGu || extractedText),
        textEn: String(textOrMsg.textEn || extractedText),
        ...extra,
      };
    } else {
      const textStr = String(textOrMsg || '');
      newMsg = {
        id: `m_${Date.now()}`,
        sender: 'trader',
        senderName: 'ગણેશ ટ્રેડિંગ (તમે)',
        time: new Date().toLocaleTimeString('gu-IN', { hour: '2-digit', minute: '2-digit' }),
        text: textStr,
        textGu: textStr,
        textEn: textStr,
        ...extra,
      };
    }

    const updatedList = [...currentList, newMsg];
    all[dealId] = updatedList;
    saveData(STORAGE_KEYS.MESSAGES, all);
    return newMsg;
  },

  // --- Demands ---
  getDemands: () => loadData(STORAGE_KEYS.DEMANDS, INITIAL_DEMANDS),
  createDemand: (demandData) => {
    const demands = loadData(STORAGE_KEYS.DEMANDS, INITIAL_DEMANDS);
    const newDemand = {
      id: `DEM-${Date.now().toString().slice(-4)}`,
      cropGu: demandData.cropGu || 'નવો પાક',
      cropEn: demandData.cropEn || 'New Crop',
      commodity: demandData.commodity || 'cotton',
      variety: demandData.variety || 'Grade A',
      grade: demandData.grade || 'Grade A',
      qtyQtl: Number(demandData.qtyQtl) || 500,
      minLotQtl: Number(demandData.minLotQtl) || 20,
      targetPriceMinMan: Number(demandData.targetPrice) || 1400,
      targetPriceMaxMan: Number(demandData.targetPrice) || 1400,
      targetPriceDisplay: `ભાવ: ₹${demandData.targetPrice || 1400}/મણ`,
      districts: demandData.districts || ['રાજકોટ', 'જૂનાગઢ'],
      districtCount: demandData.districtCount || 2060,
      logistics: demandData.logistics || 'ગોંડલ મિલ/ગોડાઉન પર ડિલિવરી (Mill Delivery)',
      paymentTerm: demandData.paymentTerm || 'ડિજિટલ કાંટા વજન બાદ ૨૪ કલાકમાં RTGS',
      validityDays: Number(demandData.validityDays) || 5,
      daysLeft: Number(demandData.validityDays) || 5,
      status: 'Active',
      statusGu: 'સક્રિય / ACTIVE',
      responsesCount: 0,
      responsesNote: 'નવી મૂકેલ માંગણી (બ્રોડકાસ્ટ સક્રિય)',
      urgent: demandData.urgent || false,
    };
    const updated = [newDemand, ...demands];
    saveData(STORAGE_KEYS.DEMANDS, updated);
    return newDemand;
  },
  deleteDemand: (id) => {
    const demands = loadData(STORAGE_KEYS.DEMANDS, INITIAL_DEMANDS);
    const updated = demands.filter((d) => d.id !== id);
    saveData(STORAGE_KEYS.DEMANDS, updated);
    return updated;
  },

  // --- Profile ---
  getProfile: () => loadData(STORAGE_KEYS.PROFILE, INITIAL_TRADER_PROFILE),
  updateProfile: (updates) => {
    const current = loadData(STORAGE_KEYS.PROFILE, INITIAL_TRADER_PROFILE);
    const updated = { ...current, ...updates };
    saveData(STORAGE_KEYS.PROFILE, updated);
    return updated;
  },
};

export default traderService;
