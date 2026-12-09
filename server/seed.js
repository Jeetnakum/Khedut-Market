const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Crop = require('./models/Crop');
const { ApmcPrice, Demand } = require('./models/Market');
const Location = require('./models/Location');
const gujaratLocations = require('./data/gujarat_locations.json');

async function seedDatabase() {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/khedut-market';
    await mongoose.connect(uri);
    console.log(`✅ Connected to MongoDB: ${mongoose.connection.host}/${mongoose.connection.name}`);

    // 1. Seed / Upsert Default Users (Farmer, Trader, Public Buyer, Admin)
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
        infrastructure: {
          weighbridge50T: true,
          moistureLab: true,
          restLounge: true,
        },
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

    const userMap = {};
    for (const u of defaultUsers) {
      const existing = await User.findOneAndUpdate(
        { mobile: u.mobile },
        { $setOnInsert: u },
        { upsert: true, returnDocument: 'after' }
      );
      // Enrich missing arrays/subdocs on previously seeded minimal docs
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
      userMap[u.role] = existing;
      console.log(`👤 Synced ${u.role}: ${existing.nameEn || existing.name} (${existing.mobile})`);
    }

    // 2. Seed Crops if empty
    const cropCount = await Crop.countDocuments();
    if (cropCount === 0 && userMap.farmer) {
      const sampleCrops = [
        {
          farmer: userMap.farmer._id,
          title: 'Saurashtra Shankar-6 Cotton',
          variety: 'Shankar-6 Hybrid',
          category: 'Cotton',
          description: 'Bright white fiber, 29mm staple, micronaire 3.8-4.2, moisture under 8%, ready for farm-gate loading.',
          grade: 'A (Premium)',
          quantity: 350,
          remainingQuantity: 350,
          minOrderQuantity: 25,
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
          hasLabReport: true,
        },
        {
          farmer: userMap.farmer._id,
          title: 'Unjha Special Cumin Seeds (Jeera)',
          variety: 'Abu-Road Machine Cleaned',
          category: 'Cumin',
          description: 'Aromatic bold cumin seeds, machine cleaned with high essential oil content.',
          grade: 'A (Premium)',
          quantity: 120,
          remainingQuantity: 120,
          minOrderQuantity: 5,
          pricePerQuintal: 27000,
          apmcSuggestedPrice: 26250,
          moisture: '6.8%',
          photos: ['/crops/cumin.jpg'],
          stockLocation: 'Farmer Godown, Ribda',
          district: 'Mehsana',
          taluka: 'Unjha',
          village: 'Brahmanwada',
          loadingAvailable: true,
          deliveryAvailable: true,
          status: 'Active',
          hasLabReport: true,
        },
        {
          farmer: userMap.farmer._id,
          title: 'Jamnagari Groundnut G-20 Bold',
          variety: 'G-20 Bold Pods',
          category: 'Groundnut',
          description: 'Sun-dried premium G-20 groundnuts with 48%+ natural oil content.',
          grade: 'A (Premium)',
          quantity: 500,
          remainingQuantity: 500,
          minOrderQuantity: 20,
          pricePerQuintal: 6900,
          apmcSuggestedPrice: 6800,
          moisture: '7.0%',
          oilContent: '49%',
          photos: ['/crops/groundnut.jpg'],
          stockLocation: 'Jamnagar Yard Storage',
          district: 'Jamnagar',
          taluka: 'Jamnagar',
          village: 'Kalavad Road',
          loadingAvailable: true,
          deliveryAvailable: false,
          status: 'Active',
          hasLabReport: false,
        },
        {
          farmer: userMap.farmer._id,
          title: 'Sharbati Bhalia Golden Wheat',
          variety: 'Bhalia Tukda-1',
          category: 'Wheat',
          description: 'Natural golden Bhalia Sharbati wheat, sortex clean and chemical-free.',
          grade: 'A (Premium)',
          quantity: 200,
          remainingQuantity: 200,
          minOrderQuantity: 1,
          pricePerQuintal: 4900,
          apmcSuggestedPrice: 4750,
          moisture: '8.0%',
          photos: ['/crops/wheat.jpg'],
          stockLocation: 'Navagadh Farm Store',
          district: 'Rajkot',
          taluka: 'Jetpur',
          village: 'Navagadh',
          loadingAvailable: true,
          deliveryAvailable: true,
          status: 'Active',
          hasLabReport: true,
        },
      ];
      await Crop.insertMany(sampleCrops);
      console.log(`🌾 Inserted ${sampleCrops.length} sample crops`);
    }

    // 3. Seed APMC Prices if empty
    const priceCount = await ApmcPrice.countDocuments();
    if (priceCount === 0) {
      const today = new Date();
      const samplePrices = [
        { commodity: 'Cotton', variety: 'Shankar-6', apmc: 'Rajkot APMC', district: 'Rajkot', date: today, minPrice: 7400, maxPrice: 8725, modalPrice: 8550, arrivals: 1450, unit: 'per quintal', trend: 'up', trendPercent: 2.4 },
        { commodity: 'Groundnut', variety: 'G-20 Bold', apmc: 'Gondal APMC', district: 'Rajkot', date: today, minPrice: 6700, maxPrice: 7050, modalPrice: 6900, arrivals: 2100, unit: 'per quintal', trend: 'up', trendPercent: 1.5 },
        { commodity: 'Cumin', variety: 'Abu-Road', apmc: 'Unjha APMC', district: 'Mehsana', date: today, minPrice: 26000, maxPrice: 29250, modalPrice: 27800, arrivals: 980, unit: 'per quintal', trend: 'up', trendPercent: 3.1 },
        { commodity: 'Sesame', variety: 'White Til', apmc: 'Mahuva APMC', district: 'Bhavnagar', date: today, minPrice: 14000, maxPrice: 15500, modalPrice: 14750, arrivals: 620, unit: 'per quintal', trend: 'up', trendPercent: 1.8 },
        { commodity: 'Wheat', variety: 'Bhalia Sharbati', apmc: 'Dhandhuka APMC', district: 'Ahmedabad', date: today, minPrice: 4400, maxPrice: 5100, modalPrice: 4850, arrivals: 1120, unit: 'per quintal', trend: 'stable', trendPercent: 0.4 },
      ];
      await ApmcPrice.insertMany(samplePrices);
      console.log(`📊 Inserted ${samplePrices.length} APMC price records`);
    }

    // 4. Seed Trader Demand if empty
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

    // 5. Sync All 33 Gujarat Districts, Talukas & Villages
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
