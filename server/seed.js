const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Crop = require('./models/Crop');
const { ApmcPrice, Demand } = require('./models/Market');
const Offer = require('./models/Offer');
const { Message, Conversation } = require('./models/Message');
const Location = require('./models/Location');
const gujaratLocations = require('./data/gujarat_locations.json');

async function seedDatabase() {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/khedut-market';
    await mongoose.connect(uri);
    console.log(`✅ Connected to MongoDB: ${mongoose.connection.host}/${mongoose.connection.name}`);

    // 1. Seed / Upsert Default Users (Farmer, Verified Gujarat Traders, Public Buyer, Admin)
    const defaultUsers = [
      {
        name: 'રમેશભાઈ કાનજીભાઈ પટેલ',
        nameEn: 'Rameshbhai K. Patel',
        mobile: '9825478210',
        role: 'farmer',
        isVerified: true,
        verified712: true,
        blueTick: true,
        memberSince: 'જાન્યુઆરી ૨૦૨૪ (January 2024)',
        farmerId: '#KB-GUJ-8841',
        district: 'Rajkot',
        taluka: 'Jetpur',
        village: 'Navagadh',
        pincode: '360370',
        surveyNo: '124/2',
        landVigha: 15,
        primaryApmc: 'Jetpur & Gondal APMC',
        primaryCrops: ['Cotton', 'Groundnut', 'Cumin'],
        landRecords: {
          totalLand: '15 Vigha (6.2 Acres)',
          cropSeason: 'Kharif / Rabi 2025-26',
          aadharStatus: 'AnyRoR 7/12 & 8-A Verified',
        },
        payoutMode: 'bank',
        bankAccount: {
          accountNumber: '382910045678',
          ifsc: 'SBIN0001234',
          bankName: 'State Bank of India (SBI)',
          branch: 'Jetpur Main Market',
          accountType: 'Kisan Credit Savings (KCC)',
          upiId: 'rameshpatel@oksbi',
        },
        language: 'gu',
      },
      {
        name: 'શ્રી જીનિંગ એન્ડ પ્રોસેસિંગ ઇન્ડસ્ટ્રીઝ',
        nameEn: 'Shree Ginning & Processing Industries',
        mobile: '9825499999',
        role: 'trader',
        isVerified: true,
        blueTick: true,
        memberSince: '૨૦૨૪ (2024)',
        district: 'Rajkot',
        taluka: 'Gondal',
        village: 'Gondal Market Yard',
        address: 'સર્વે નં. 421/B, જેતપુર-ગોંડલ હાઇવે, રાજકોટ, ગુજરાત',
        addressEn: 'Survey No. 421/B, Jetpur-Gondal Highway, Rajkot, Gujarat',
        companyName: 'શ્રી જીનિંગ એન્ડ પ્રોસેસિંગ ઇન્ડસ્ટ્રીઝ',
        companyNameEn: 'Shree Ginning & Processing Industries',
        proprietor: 'હસમુખભાઈ પૂનીતભાઈ પટેલ',
        proprietorEn: 'Hasmukhbhai Puneetbhai Patel',
        gstNumber: '24AAACS1234F1Z8',
        panNumber: 'AAACS1234F',
        apmcLicense: '#RJT-421',
        apmcValidity: '31 March 2027',
        licensedMandis: 'Rajkot & Gondal APMC Yards',
        businessType: 'Private Limited (Pvt. Ltd.)',
        commodities: ['કપાસ (Cotton)', 'મગફળી (Groundnut)', 'જીરૂ (Cumin)'],
        commoditiesEn: ['Cotton', 'Groundnut', 'Cumin'],
        dailyCapacityQtl: 1500,
        escrowBalance: 2500000,
        rating: 4.9,
        dealsCount: 142,
        infrastructure: { weighbridge50T: true, moistureLab: true, restLounge: true },
        bankAccount: {
          accountNumber: '620188459182',
          ifsc: 'HDFC0000421',
          bankName: 'HDFC Bank (ગોંડલ કોર્પોરેટ શાખા)',
          branch: 'Gondal Corporate Branch',
          accountType: 'Current Account',
        },
        language: 'gu',
      },
      {
        name: 'કિસાન ટ્રેડિંગ કંપની - ગોંડલ',
        nameEn: 'Kisan Trading Co. - Gondal',
        mobile: '9825422334',
        role: 'trader',
        isVerified: true,
        blueTick: true,
        memberSince: '૨૦૨૩ (2023)',
        district: 'Rajkot',
        taluka: 'Gondal',
        village: 'Gondal Yard',
        address: 'જૂની માર્કેટ યાર્ડ પાસે, શોપ #૫૪, ગોંડલ, રાજકોટ',
        addressEn: 'Near Old Market Yard, Shop #54, Gondal, Rajkot',
        companyName: 'કિસાન ટ્રેડિંગ કંપની - ગોંડલ',
        companyNameEn: 'Kisan Trading Co. - Gondal',
        proprietor: 'હસમુખભાઈ શાહ',
        proprietorEn: 'Hasmukhbhai Shah',
        gstNumber: '24AAACK5421D1Z2',
        apmcLicense: '#GDL-882',
        apmcValidity: '31 March 2027',
        licensedMandis: 'Gondal & Rajkot APMC Yards',
        commodities: ['જીરૂ (Cumin)', 'રાયડો (Mustard)', 'ધાણા (Coriander)'],
        commoditiesEn: ['Cumin', 'Mustard', 'Coriander'],
        dailyCapacityQtl: 1200,
        escrowBalance: 1850000,
        rating: 4.8,
        dealsCount: 68,
        infrastructure: { weighbridge50T: true, moistureLab: true, restLounge: false },
        language: 'gu',
      },
      {
        name: 'મારૂતિ ઓઇલ મિલર્સ & ટ્રેડર્સ - શાપર',
        nameEn: 'Maruti Oil Millers & Traders - Shapar',
        mobile: '9825433445',
        role: 'trader',
        isVerified: true,
        blueTick: false,
        memberSince: '૨૦૨૪ (2024)',
        district: 'Rajkot',
        taluka: 'Kotda Sangani',
        village: 'Shapar Veraval',
        address: 'શાપર વેરાવળ ઇન્ડસ્ટ્રીયલ એરિયા, રાજકોટ',
        addressEn: 'Shapar Veraval Industrial Area, Rajkot',
        companyName: 'મારૂતિ ઓઇલ મિલર્સ & ટ્રેડર્સ',
        companyNameEn: 'Maruti Oil Millers & Traders - Shapar',
        proprietor: 'રમેશભાઈ ગોંડલિયા',
        proprietorEn: 'Rameshbhai Gondaliya',
        gstNumber: '24AAACM9012H1Z5',
        apmcLicense: '#SHP-109',
        apmcValidity: '31 March 2027',
        licensedMandis: 'Rajkot & Shapar Yard',
        commodities: ['મગફળી (Groundnut)', 'તલ (Sesame)'],
        commoditiesEn: ['Groundnut', 'Sesame'],
        dailyCapacityQtl: 2000,
        escrowBalance: 3200000,
        rating: 4.7,
        dealsCount: 210,
        infrastructure: { weighbridge50T: true, moistureLab: false, restLounge: true },
        language: 'gu',
      },
      {
        name: 'પટેલ એગ્રો મિલ્સ - ઊંઝા',
        nameEn: 'Patel Agro Mills - Unjha',
        mobile: '9825444556',
        role: 'trader',
        isVerified: true,
        blueTick: true,
        memberSince: '૨૦૨૩ (2023)',
        district: 'Mehsana',
        taluka: 'Unjha',
        village: 'Unjha',
        address: 'ગંજબજાર મેઇન ગેટ સામે, ઊંઝા, મહેસાણા',
        addressEn: 'Opp. Ganjbazar Main Gate, Unjha, Mehsana',
        companyName: 'પટેલ એગ્રો મિલ્સ',
        companyNameEn: 'Patel Agro Mills - Unjha',
        proprietor: 'પરેશભાઈ પટેલ',
        proprietorEn: 'Pareshbhai Patel',
        gstNumber: '24AAACP8821K1Z9',
        apmcLicense: '#UNJ-312',
        apmcValidity: '31 March 2027',
        licensedMandis: 'Unjha & Mehsana APMC Yards',
        commodities: ['જીરૂ (Cumin)', 'ઘઉં (Wheat)', 'તલ (Sesame)'],
        commoditiesEn: ['Cumin', 'Wheat', 'Sesame'],
        dailyCapacityQtl: 1800,
        escrowBalance: 2100000,
        rating: 4.8,
        dealsCount: 115,
        infrastructure: { weighbridge50T: true, moistureLab: true, restLounge: true },
        language: 'gu',
      },
      {
        name: 'રમેશભાઈ કાંતિલાલ શાહ',
        nameEn: 'Rameshbhai K. Shah',
        mobile: '9876543210',
        role: 'publicBuyer',
        buyerType: 'family',
        isVerified: true,
        blueTick: false,
        memberSince: 'ફેબ્રુઆરી ૨૦૨૫ (Feb 2025)',
        district: 'Ahmedabad',
        city: 'અમદાવાદ (Ahmedabad)',
        pincode: '382350',
        taluka: 'Nikol',
        village: 'Nikol Road, Ahmedabad',
        address: 'B-402, સૂર્યમ રેસિડેન્સી, નિકોલ રોડ, અમદાવાદ',
        addressEn: 'B-402, Suryam Residency, Nikol Road, Ahmedabad',
        addresses: [
          {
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
            state: 'Gujarat',
            isDefault: true,
          },
          {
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
            state: 'Gujarat',
            isDefault: false,
          },
        ],
        language: 'gu',
      },
      {
        name: 'APMC એડમિનિસ્ટ્રેટર',
        nameEn: 'APMC Administrator',
        mobile: '9999900000',
        role: 'admin',
        isVerified: true,
        blueTick: true,
        district: 'Gandhinagar',
        taluka: 'Gandhinagar',
        village: 'APMC Board HQ',
        language: 'gu',
      },
    ];

    const userMap = { traders: [] };
    for (const u of defaultUsers) {
      const existing = await User.findOneAndUpdate(
        { mobile: u.mobile },
        { $setOnInsert: u },
        { upsert: true, returnDocument: 'after' }
      );
      let changed = false;
      if (u.role === 'publicBuyer' && (!existing.addresses || existing.addresses.length === 0)) {
        existing.addresses = u.addresses;
        existing.city = u.city;
        existing.pincode = u.pincode;
        changed = true;
      }
      if (u.role === 'trader' && !existing.escrowBalance) {
        existing.escrowBalance = u.escrowBalance;
        existing.infrastructure = u.infrastructure;
        existing.companyNameEn = u.companyNameEn;
        existing.proprietor = u.proprietor;
        existing.proprietorEn = u.proprietorEn;
        existing.bankAccount = u.bankAccount;
        existing.commodities = u.commodities;
        existing.commoditiesEn = u.commoditiesEn;
        existing.panNumber = u.panNumber;
        changed = true;
      }
      if (u.role === 'farmer' && !existing.farmerId) {
        existing.farmerId = u.farmerId;
        existing.verified712 = true;
        existing.surveyNo = u.surveyNo;
        existing.landVigha = u.landVigha;
        existing.bankAccount = u.bankAccount;
        changed = true;
      }
      if (existing.language === 'gujarati') {
        existing.language = 'gu';
        changed = true;
      }
      if (changed) await existing.save();

      if (!userMap[u.role]) userMap[u.role] = existing;
      if (u.role === 'trader') userMap.traders.push(existing);
      console.log(`👤 Synced ${u.role}: ${existing.nameEn || existing.name} (${existing.mobile})`);
    }

    // Clean up any orphaned crops whose farmer user doc was removed
    const allFarmerIds = await User.find({ role: 'farmer' }).distinct('_id');
    await Crop.deleteMany({ farmer: { $nin: allFarmerIds } });

    // 2. Seed Crops for default seeded farmer if empty
    const cropCount = userMap.farmer ? await Crop.countDocuments({ farmer: userMap.farmer._id }) : 0;
    let seededCrops = [];
    if (cropCount === 0 && userMap.farmer) {
      const sampleCrops = [
        {
          farmer: userMap.farmer._id,
          lotId: '#GJ-COT-8842',
          title: 'Saurashtra Shankar-6 Cotton',
          titleGu: 'સૌરાષ્ટ્ર શંકર-૬ કપાસ',
          variety: 'Shankar-6 Hybrid',
          category: 'Cotton',
          description: 'Bright white fiber, 29mm staple, micronaire 3.8-4.2, moisture under 8%, ready for farm-gate loading.',
          grade: 'Grade A',
          isOrganic: true,
          quantity: 350,
          remainingQuantity: 350,
          minOrderQuantity: 25,
          pricePer20kg: 1720,
          pricePerQuintal: 8600,
          apmcSuggestedPrice: 8400,
          moisture: '7.5%',
          stapleLength: '29mm+',
          ginningPercentage: '36%',
          photos: ['/crops/cotton.jpg'],
          stockLocation: 'Farm Warehouse, Navagadh',
          district: 'Rajkot',
          taluka: 'Jetpur',
          village: 'Navagadh',
          loadingAvailable: true,
          deliveryAvailable: true,
          deliveryTerms: 'Farm gate pickup or Gondal APMC delivery',
          status: 'Active',
          views: 420,
          offersCount: 2,
          hasLabReport: true,
        },
        {
          farmer: userMap.farmer._id,
          lotId: '#GJ-CUM-3310',
          title: 'Unjha Special Cumin Seeds (Jeera)',
          titleGu: 'ઊંઝા સ્પેશિયલ જીરૂ (મશીન ક્લીન)',
          variety: 'Abu-Road Machine Cleaned',
          category: 'Cumin',
          description: 'Aromatic bold cumin seeds, machine cleaned with high essential oil content.',
          grade: 'Grade A+',
          isOrganic: false,
          quantity: 120,
          remainingQuantity: 120,
          minOrderQuantity: 5,
          pricePer20kg: 5400,
          pricePerQuintal: 27000,
          apmcSuggestedPrice: 26250,
          moisture: '6.8%',
          photos: ['/crops/cumin.jpg'],
          stockLocation: 'Farmer Godown, Jetpur Road',
          district: 'Rajkot',
          taluka: 'Jetpur',
          village: 'Jetalsar',
          loadingAvailable: true,
          deliveryAvailable: true,
          status: 'In Negotiation',
          views: 315,
          offersCount: 1,
          hasLabReport: true,
        },
        {
          farmer: userMap.farmer._id,
          lotId: '#GJ-GNT-1092',
          title: 'Jamnagari Groundnut G-20 Bold',
          titleGu: 'જામનગરી જી-૨૦ મગફળી (સેમી-બોલ્ડ)',
          variety: 'G-20 Bold Pods',
          category: 'Groundnut',
          description: 'Sun-dried premium G-20 groundnuts with 48%+ natural oil content.',
          grade: 'Grade A',
          isOrganic: false,
          quantity: 500,
          remainingQuantity: 500,
          minOrderQuantity: 20,
          pricePer20kg: 1440,
          pricePerQuintal: 7200,
          apmcSuggestedPrice: 7050,
          moisture: '7.0%',
          oilContent: '49%',
          photos: ['/crops/groundnut.jpg'],
          stockLocation: 'Farm Storage Shed, Jetpur',
          district: 'Rajkot',
          taluka: 'Jetpur',
          village: 'Virpur',
          loadingAvailable: true,
          deliveryAvailable: false,
          status: 'Active',
          views: 563,
          offersCount: 1,
          hasLabReport: false,
        },
        {
          farmer: userMap.farmer._id,
          lotId: '#GJ-WHT-7721',
          title: 'Sharbati Bhalia Golden Wheat',
          titleGu: 'ભાલિયા ટુકડા સોનેરી ઘઉં',
          variety: 'Bhalia Tukda-1',
          category: 'Wheat',
          description: 'Natural golden Bhalia Sharbati wheat, sortex clean and chemical-free.',
          grade: 'Grade A',
          isOrganic: true,
          quantity: 200,
          remainingQuantity: 0,
          minOrderQuantity: 1,
          pricePer20kg: 960,
          pricePerQuintal: 4800,
          apmcSuggestedPrice: 4650,
          moisture: '8.0%',
          photos: ['/crops/wheat.jpg'],
          stockLocation: 'Navagadh Farm Store',
          district: 'Rajkot',
          taluka: 'Jetpur',
          village: 'Navagadh',
          loadingAvailable: true,
          deliveryAvailable: true,
          status: 'Sold',
          soldToTrader: userMap.traders[3]?._id || userMap.trader?._id,
          soldPricePer20kg: 960,
          soldAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
          receiptId: '#APMC-PAY-98124',
          views: 190,
          offersCount: 1,
          hasLabReport: true,
        },
      ];
      seededCrops = await Crop.insertMany(sampleCrops);
      console.log(`🌾 Inserted ${seededCrops.length} sample crops`);
    } else if (userMap.farmer) {
      seededCrops = await Crop.find({ farmer: userMap.farmer._id }).sort({ createdAt: 1 });
      const titleGuDefaults = {
        Cotton: 'સૌરાષ્ટ્ર શંકર-૬ કપાસ',
        Cumin: 'ઊંઝા સ્પેશિયલ જીરૂ (મશીન ક્લીન)',
        Groundnut: 'જામનગરી જી-૨૦ મગફળી (સેમી-બોલ્ડ)',
        Wheat: 'ભાલિયા ટુકડા સોનેરી ઘઉં',
      };
      for (const c of seededCrops) {
        let dirty = false;
        if (!c.pricePer20kg && c.pricePerQuintal) {
          c.pricePer20kg = Math.round(c.pricePerQuintal / 5);
          dirty = true;
        }
        if (!c.titleGu && titleGuDefaults[c.category]) {
          c.titleGu = titleGuDefaults[c.category];
          dirty = true;
        }
        if (!c.lotId) {
          c.lotId = `#GJ-${String(c.category || 'CRP').slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
          dirty = true;
        }
        if (dirty) await c.save();
      }
    }

    // 3. Seed Offers & Conversations if empty
    const offerCount = await Offer.countDocuments();
    if (offerCount === 0 && userMap.farmer && userMap.traders.length && seededCrops.length) {
      const cottonCrop = seededCrops.find((c) => c.category === 'Cotton') || seededCrops[0];
      const cuminCrop = seededCrops.find((c) => c.category === 'Cumin') || seededCrops[0];
      const groundnutCrop = seededCrops.find((c) => c.category === 'Groundnut') || seededCrops[0];

      const t1 = userMap.traders[0];
      const t2 = userMap.traders[1] || t1;
      const t3 = userMap.traders[2] || t1;

      const conv1 = await Conversation.create({
        participants: [userMap.farmer._id, t1._id],
        crop: cottonCrop._id,
        lastMessage: 'We can dispatch truck tomorrow morning at ₹1,740/20kg.',
        lastMessageAt: new Date(Date.now() - 25 * 60 * 1000),
        status: 'Active',
      });
      const conv2 = await Conversation.create({
        participants: [userMap.farmer._id, t2._id],
        crop: cuminCrop._id,
        lastMessage: 'Sample inspected, can close ₹5,350/20kg by evening.',
        lastMessageAt: new Date(Date.now() - 60 * 60 * 1000),
        status: 'Active',
      });
      const conv3 = await Conversation.create({
        participants: [userMap.farmer._id, t3._id],
        crop: groundnutCrop._id,
        lastMessage: 'RTGS cleared in 2 hrs after oil recovery report.',
        lastMessageAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
        status: 'Active',
      });

      const o1 = await Offer.create({
        crop: cottonCrop._id,
        farmer: userMap.farmer._id,
        trader: t1._id,
        conversation: conv1._id,
        cropName: cottonCrop.title,
        cropNameGu: cottonCrop.titleGu,
        quantity: 200,
        bidPer20kg: 1740,
        farmerTargetPer20kg: cottonCrop.pricePer20kg || 1720,
        deliveryTerms: 'Farm Gate Pickup',
        paymentTerms: '24-Hour RTGS',
        weighmentLocation: 'Gondal APMC Weighbridge',
        message: 'Can send truck tomorrow morning. Gondal APMC weighment accepted.',
        status: 'Pending',
      });
      const o2 = await Offer.create({
        crop: cuminCrop._id,
        farmer: userMap.farmer._id,
        trader: t2._id,
        conversation: conv2._id,
        cropName: cuminCrop.title,
        cropNameGu: cuminCrop.titleGu,
        quantity: 50,
        bidPer20kg: 5350,
        farmerTargetPer20kg: cuminCrop.pricePer20kg || 5400,
        deliveryTerms: 'Gondal Yard Delivery',
        paymentTerms: 'Instant Bank Transfer',
        weighmentLocation: 'Gondal APMC Shop #54',
        message: 'Sample inspected, excellent oil quality. Confirm today.',
        status: 'Pending',
      });
      const o3 = await Offer.create({
        crop: groundnutCrop._id,
        farmer: userMap.farmer._id,
        trader: t3._id,
        conversation: conv3._id,
        cropName: groundnutCrop.title,
        cropNameGu: groundnutCrop.titleGu,
        quantity: 150,
        bidPer20kg: 1420,
        farmerTargetPer20kg: groundnutCrop.pricePer20kg || 1440,
        deliveryTerms: 'Farm Gate Pickup',
        paymentTerms: '2-Hour RTGS after oil test',
        weighmentLocation: 'Shapar Mill Weighbridge',
        message: 'Payment cleared within 2 hours of oil recovery report.',
        status: 'Countered',
        counterPricePer20kg: 1450,
      });

      await Message.insertMany([
        {
          conversation: conv1._id,
          sender: t1._id,
          text: 'Greetings! We inspected your cotton photos and 29mm lab report.',
          createdAt: new Date(Date.now() - 45 * 60 * 1000),
        },
        {
          conversation: conv1._id,
          sender: userMap.farmer._id,
          text: 'Stock is dry (<8% moisture) and ready for loading.',
          createdAt: new Date(Date.now() - 35 * 60 * 1000),
        },
        {
          conversation: conv1._id,
          sender: t1._id,
          text: 'We place an offer of ₹1,740/20kg for 200 Quintals with 24-Hour RTGS.',
          isDealProposal: true,
          dealProposal: {
            offerId: o1._id,
            cropId: cottonCrop._id,
            proposalCode: '#PROP-8812',
            cropName: cottonCrop.title,
            pricePer20kg: 1740,
            farmerAskPer20kg: 1720,
            pricePerQuintal: 8700,
            quantity: 200,
            totalAmount: 1740000,
            deliveryTerms: 'Farm Gate Pickup',
            paymentTerms: '24-Hour RTGS',
            weighmentTerms: 'Gondal APMC Weighbridge',
            status: 'Pending',
          },
          createdAt: new Date(Date.now() - 25 * 60 * 1000),
        },
        {
          conversation: conv2._id,
          sender: t2._id,
          text: 'Placing offer of ₹5,350/20kg for 50 Quintals Desi Cumin.',
          isDealProposal: true,
          dealProposal: {
            offerId: o2._id,
            cropId: cuminCrop._id,
            proposalCode: '#PROP-5310',
            cropName: cuminCrop.title,
            pricePer20kg: 5350,
            farmerAskPer20kg: 5400,
            pricePerQuintal: 26750,
            quantity: 50,
            totalAmount: 1337500,
            deliveryTerms: 'Gondal Yard Delivery',
            paymentTerms: 'Instant Bank Transfer',
            weighmentTerms: 'Gondal APMC Shop #54',
            status: 'Pending',
          },
          createdAt: new Date(Date.now() - 60 * 60 * 1000),
        },
        {
          conversation: conv3._id,
          sender: t3._id,
          text: 'Offering ₹1,420/20kg for 150 Quintals G-20 Groundnut.',
          isDealProposal: true,
          dealProposal: {
            offerId: o3._id,
            cropId: groundnutCrop._id,
            proposalCode: '#PROP-1420',
            cropName: groundnutCrop.title,
            pricePer20kg: 1450,
            farmerAskPer20kg: 1440,
            pricePerQuintal: 7250,
            quantity: 150,
            totalAmount: 1087500,
            deliveryTerms: 'Farm Gate Pickup',
            paymentTerms: '2-Hour RTGS',
            weighmentTerms: 'Shapar Mill Weighbridge',
            status: 'Countered',
          },
          createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
        },
      ]);
      console.log('🤝 Inserted sample Offers & Deal Room Conversations');
    }

    // 4. Seed APMC Prices if empty or few
    const priceCount = await ApmcPrice.countDocuments();
    if (priceCount < 7) {
      const today = new Date();
      const samplePrices = [
        { commodity: 'Cotton', variety: 'Shankar-6', apmc: 'Rajkot APMC', district: 'Rajkot', date: today, minPrice: 7400, maxPrice: 8725, modalPrice: 8400, arrivals: 1450, unit: 'per quintal', trend: 'up', trendPercent: 2.4 },
        { commodity: 'Groundnut', variety: 'G-20 Bold', apmc: 'Gondal APMC', district: 'Rajkot', date: today, minPrice: 6500, maxPrice: 7400, modalPrice: 7050, arrivals: 2100, unit: 'per quintal', trend: 'up', trendPercent: 1.5 },
        { commodity: 'Cumin', variety: 'Desi Bold', apmc: 'Rajkot APMC', district: 'Rajkot', date: today, minPrice: 26000, maxPrice: 27100, modalPrice: 26500, arrivals: 820, unit: 'per quintal', trend: 'up', trendPercent: 1.9 },
        { commodity: 'Sesame', variety: 'White Til', apmc: 'Rajkot APMC', district: 'Rajkot', date: today, minPrice: 12000, maxPrice: 13250, modalPrice: 12800, arrivals: 460, unit: 'per quintal', trend: 'stable', trendPercent: 0.3 },
        { commodity: 'Cumin', variety: 'Abu-Road', apmc: 'Unjha APMC', district: 'Mehsana', date: today, minPrice: 26000, maxPrice: 29250, modalPrice: 27800, arrivals: 980, unit: 'per quintal', trend: 'up', trendPercent: 3.1 },
        { commodity: 'Sesame', variety: 'White Til', apmc: 'Mahuva APMC', district: 'Bhavnagar', date: today, minPrice: 14000, maxPrice: 15500, modalPrice: 14750, arrivals: 620, unit: 'per quintal', trend: 'up', trendPercent: 1.8 },
        { commodity: 'Wheat', variety: 'Bhalia Sharbati', apmc: 'Dhandhuka APMC', district: 'Ahmedabad', date: today, minPrice: 4400, maxPrice: 5100, modalPrice: 4850, arrivals: 1120, unit: 'per quintal', trend: 'stable', trendPercent: 0.4 },
      ];
      await ApmcPrice.deleteMany({});
      await ApmcPrice.insertMany(samplePrices);
      console.log(`📊 Seeded ${samplePrices.length} APMC price records`);
    }

    // 5. Seed Trader Demand if empty
    const demandCount = await Demand.countDocuments();
    if (demandCount === 0 && userMap.trader) {
      await Demand.create({
        trader: userMap.trader._id,
        cropType: 'Cotton',
        variety: 'Shankar-6 Hybrid Grade A',
        quantity: 1000,
        targetPricePerQuintal: 8650,
        targetLocations: ['Rajkot', 'Gondal', 'Jetpur'],
        paymentType: 'Immediate',
        additionalNotes: '24-hour RTGS after digital weighbridge slip at Gondal mill.',
        isActive: true,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });
      console.log('📢 Inserted sample Trader Demand');
    }

    // 6. Sync All 33 Gujarat Districts, Talukas & Villages
    const locationOps = gujaratLocations.map((loc) => ({
      updateOne: {
        filter: { district: loc.district },
        update: { $set: loc },
        upsert: true,
      },
    }));
    await Location.bulkWrite(locationOps);
    console.log(`🗺️ Synced ${gujaratLocations.length} Gujarat districts with all talukas & villages`);

    console.log('\n🎉 Database seed/sync complete!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed Error:', err);
    process.exit(1);
  }
}

seedDatabase();
