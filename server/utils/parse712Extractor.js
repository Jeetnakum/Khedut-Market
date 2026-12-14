const fs = require('fs');
const path = require('path');

const LOCATIONS_FILE = path.join(__dirname, '..', 'data', 'gujarat_locations.json');
const TESS_CACHE_DIR = path.join(__dirname, '..', '.tessdata');

let locationsCache = null;
function getGujaratLocations() {
  if (!locationsCache) {
    locationsCache = JSON.parse(fs.readFileSync(LOCATIONS_FILE, 'utf8'));
  }
  return locationsCache;
}

const DIGIT_MAP = {
  '૦': '0', '૧': '1', '૨': '2', '૩': '3', '૪': '4',
  '૫': '5', '૬': '6', '૭': '7', '૮': '8', '૯': '9',
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

function toAsciiDigits(str) {
  return String(str || '').replace(/[૦-૯०-९]/g, (ch) => DIGIT_MAP[ch] || ch);
}

// Extract embedded JPEG buffers from a scanned PDF (when PDF has no text layer)
function extractEmbeddedJpegsFromPdf(pdfBuffer) {
  const jpegs = [];
  let offset = 0;
  while (offset < pdfBuffer.length - 4) {
    // JPEG SOI marker: FF D8 FF
    if (
      pdfBuffer[offset] === 0xff &&
      pdfBuffer[offset + 1] === 0xd8 &&
      pdfBuffer[offset + 2] === 0xff
    ) {
      // Find matching EOI marker: FF D9
      let end = offset + 3;
      let foundEnd = -1;
      while (end < pdfBuffer.length - 1) {
        if (pdfBuffer[end] === 0xff && pdfBuffer[end + 1] === 0xd9) {
          foundEnd = end + 2;
          // Keep searching slightly further in case of thumbnail EOI inside EXIF
          if (foundEnd - offset > 8192) break;
        }
        end++;
      }
      if (foundEnd > offset && foundEnd - offset > 4096) {
        jpegs.push(pdfBuffer.subarray(offset, foundEnd));
        offset = foundEnd;
        if (jpegs.length >= 2) break; // First 1-2 pages of 7/12 are sufficient
        continue;
      }
    }
    offset++;
  }
  return jpegs;
}

async function runOcrOnImage(imageSource) {
  const Tesseract = require('tesseract.js');
  fs.mkdirSync(TESS_CACHE_DIR, { recursive: true });
  const result = await Tesseract.recognize(imageSource, 'guj+eng', {
    cachePath: TESS_CACHE_DIR,
  });
  return result?.data?.text || '';
}

async function extractRawTextFrom712File(filePath, mimetype = '') {
  const ext = path.extname(filePath).toLowerCase();
  const isPdf = mimetype === 'application/pdf' || ext === '.pdf';

  if (isPdf) {
    const pdfParse = require('pdf-parse');
    const buffer = fs.readFileSync(filePath);
    let pdfText = '';
    try {
      const parsed = await pdfParse(buffer);
      pdfText = (parsed?.text || '').trim();
    } catch {
      pdfText = '';
    }

    // Check if extracted PDF text has real readable letters/digits (not empty scanned page)
    const meaningfulChars = pdfText.replace(/\s+/g, '');
    if (meaningfulChars.length >= 20) {
      return { rawText: pdfText, method: 'pdf_text' };
    }

    // Fallback for scanned image-only PDFs: extract embedded JPEG page(s) and run Gujarati+English OCR
    const embeddedJpegs = extractEmbeddedJpegsFromPdf(buffer);
    if (embeddedJpegs.length > 0) {
      const ocrParts = [];
      for (const jpgBuf of embeddedJpegs) {
        const pageText = await runOcrOnImage(jpgBuf);
        if (pageText) ocrParts.push(pageText);
      }
      const combined = ocrParts.join('\n').trim();
      if (combined.length > 0) {
        return { rawText: combined, method: 'scanned_pdf_ocr' };
      }
    }

    return { rawText: pdfText, method: 'pdf_empty' };
  }

  // Image (JPG, PNG, WEBP) -> Gujarati + English Tesseract OCR
  const ocrText = await runOcrOnImage(filePath);
  return { rawText: ocrText.trim(), method: 'image_ocr' };
}

// District aliases often seen on older AnyROR / Revenue extracts
const DISTRICT_ALIASES = {
  kachchh: 'Kutch',
  'કચ્છ': 'Kutch',
  mahesana: 'Mehsana',
  'મહેસાણા': 'Mehsana',
  ahmadabad: 'Ahmedabad',
  'અમદાવાદ': 'Ahmedabad',
  'banas kantha': 'Banaskantha',
  'બનાસકાંઠા': 'Banaskantha',
  'sabar kantha': 'Sabarkantha',
  'સાબરકાંઠા': 'Sabarkantha',
  'panch mahals': 'Panchmahal',
  panchmahals: 'Panchmahal',
  'પંચમહાલ': 'Panchmahal',
  dohad: 'Dahod',
  'દાહોદ': 'Dahod',
  chhotaudepur: 'Chhota Udaipur',
  'છોટાઉદેપુર': 'Chhota Udaipur',
  'છોટા ઉદેપુર': 'Chhota Udaipur',
  'દેવભૂમિ દ્વારકા': 'Devbhumi Dwarka',
  'ગીર સોમનાથ': 'Gir Somnath',
  'ધી ગીર સોમનાથ': 'Gir Somnath',
  the_dangs: 'Dang',
  dangs: 'Dang',
  'ડાંગ': 'Dang',
};

// Crop detection dictionary (Gujarati keywords + English -> canonical crop name)
const CROP_KEYWORDS = [
  { crop: 'Cotton', patterns: [/કપાસ/i, /\bcotton\b/i, /\bkapas\b/i, /શંકર/i, /\bbt\s*cotton\b/i] },
  { crop: 'Groundnut', patterns: [/મગફળી/i, /સીંગ/i, /મગફળ/i, /\bgroundnut\b/i, /\bpeanut\b/i] },
  { crop: 'Cumin', patterns: [/જીરૂ/i, /જીરું/i, /જીરુ/i, /\bcumin\b/i, /\bjeera\b/i] },
  { crop: 'Wheat', patterns: [/ઘઉં/i, /ઘઉ/i, /\bwheat\b/i, /\bghau\b/i] },
  { crop: 'Mustard', patterns: [/રાયડો/i, /રાઈ/i, /સરસવ/i, /\bmustard\b/i, /\braydo\b/i] },
  { crop: 'Sesame', patterns: [/\bતલ\b/i, /સફેદ\s*તલ/i, /કાળા\s*તલ/i, /\bsesame\b/i, /\btil\b/i] },
  { crop: 'Castor', patterns: [/એરંડા/i, /દિવેલા/i, /એરંડો/i, /\bcastor\b/i, /\beranda\b/i] },
  { crop: 'Pearl Millet (Bajra)', patterns: [/બાજરી/i, /બાજરો/i, /\bbajra\b/i, /\bmillet\b/i] },
  { crop: 'Sorghum (Jowar)', patterns: [/જુવાર/i, /\bjowar\b/i, /\bsorghum\b/i] },
  { crop: 'Maize (Corn)', patterns: [/મકાઈ/i, /મકાઇ/i, /\bmaize\b/i, /\bcorn\b/i] },
  { crop: 'Rice (Paddy)', patterns: [/ડાંગર/i, /ચોખા/i, /\bpaddy\b/i, /\brice\b/i] },
  { crop: 'Chickpea (Chana)', patterns: [/ચણા/i, /હરભરા/i, /\bchana\b/i, /\bchickpea\b/i, /\bgram\b/i] },
  { crop: 'Pigeon Pea (Tur)', patterns: [/તુવેર/i, /\btur\b/i, /\bpigeon\s*pea\b/i, /\barhar\b/i] },
  { crop: 'Green Gram (Moong)', patterns: [/\bમગ\b/i, /\bmoong\b/i, /\bmung\b/i] },
  { crop: 'Black Gram (Urad)', patterns: [/અડદ/i, /\burad\b/i] },
  { crop: 'Soybean', patterns: [/સોયાબીન/i, /\bsoybean\b/i, /\bsoya\b/i] },
  { crop: 'Onion', patterns: [/ડુંગળી/i, /કાંદા/i, /\bonion\b/i] },
  { crop: 'Potato', patterns: [/બટાટા/i, /બટાકા/i, /\bpotato\b/i] },
  { crop: 'Garlic', patterns: [/લસણ/i, /\bgarlic\b/i] },
  { crop: 'Tomato', patterns: [/ટામેટા/i, /ટમેટા/i, /\btomato\b/i] },
  { crop: 'Chilli', patterns: [/મરચાં/i, /મરચા/i, /\bchilli\b/i] },
  { crop: 'Mango', patterns: [/કેરી/i, /આંબા/i, /આંબો/i, /\bmango\b/i, /\bkesar\b/i] },
  { crop: 'Banana', patterns: [/કેળા/i, /કેળ/i, /\bbanana\b/i] },
  { crop: 'Pomegranate', patterns: [/દાડમ/i, /\bpomegranate\b/i] },
  { crop: 'Sugarcane', patterns: [/શેરડી/i, /\bsugarcane\b/i] },
  { crop: 'Tobacco', patterns: [/તમાકુ/i, /\btobacco\b/i] },
  { crop: 'Fennel', patterns: [/વરિયાળી/i, /\bfennel\b/i, /\bsaunf\b/i] },
  { crop: 'Coriander', patterns: [/ધાણા/i, /કોથમીર/i, /\bcoriander\b/i] },
  { crop: 'Isabgol (Psyllium)', patterns: [/ઈસબગુલ/i, /ઇસબગુલ/i, /\bisabgol\b/i] },
  { crop: 'Lucerne (Alfalfa)', patterns: [/રજકો/i, /ઘાસચારો/i, /\blucerne\b/i] },
];

const BOILERPLATE_STOPWORDS = [
  'સત્તાપ્રકાર', 'સત્તા પ્રકાર', 'જુની શરત', 'નવી શરત', 'ખેતીલાયક', 'બિનખેતી',
  'ક્ષેત્રફળ', 'આકાર', 'જિલ્લો', 'જીલ્લો', 'તાલુકો', 'મોજે', 'ગામ નમૂનો', 'નમૂનો',
  'નોંધ નંબર', 'બોજા', 'બીજા હક્ક', 'હક્ક', 'પાણી પત્રક', 'સરકારશ્રી', 'ગુજરાત',
  'ખેતરનું નામ', 'ખેતરનું', 'ખેલેરનું', 'વિગતો', 'ઉપયોગ', 'જમીનનો', 'જમીન', 'શરત',
  'anyror', 'revenue', 'department', 'survey', 'hectare', 'total area', 'village form',
];

function cleanCandidateToken(s) {
  return String(s || '')
    .replace(/^[\s:\-–=.,;|/()[\]]+|[\s:\-–=.,;|/()[\]]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchDistrict(rawText, locations) {
  const textLower = rawText.toLowerCase();

  // 1. Try explicit labeled pattern: જિલ્લો : રાજકોટ / District : Rajkot
  const labelRe = /(?:જિલ્લો|જીલ્લો|જિ\.|district|dist\.?)\s*[:\-–=]?\s*([^\n,;|/()0-9૦-૯]{2,32})/gi;
  let m;
  while ((m = labelRe.exec(rawText)) !== null) {
    const token = cleanCandidateToken(m[1]).toLowerCase();
    if (!token) continue;
    if (DISTRICT_ALIASES[token]) {
      const aliased = locations.find((d) => d.district === DISTRICT_ALIASES[token]);
      if (aliased) return aliased;
    }
    const exact = locations.find(
      (d) =>
        token.includes(d.district.toLowerCase()) ||
        (d.districtGu && token.includes(d.districtGu))
    );
    if (exact) return exact;
  }

  // 2. Check aliases anywhere in text
  for (const [alias, canonical] of Object.entries(DISTRICT_ALIASES)) {
    if (textLower.includes(alias.toLowerCase())) {
      const found = locations.find((d) => d.district === canonical);
      if (found) return found;
    }
  }

  // 3. Scan for any of the 33 district names in Gujarati or English
  for (const d of locations) {
    if (
      (d.districtGu && rawText.includes(d.districtGu)) ||
      new RegExp(`\\b${d.district.replace(/\s+/g, '\\s+')}\\b`, 'i').test(rawText)
    ) {
      return d;
    }
  }
  return null;
}

function matchTaluka(rawText, districtDoc, allLocations) {
  const searchPool = districtDoc
    ? [{ dist: districtDoc, talukas: districtDoc.talukas || [] }]
    : allLocations.map((d) => ({ dist: d, talukas: d.talukas || [] }));

  // 1. Explicit labeled pattern: તાલુકો : જેતપુર / Taluka : Jetpur
  const labelRe = /(?:તાલુકો|તાલુકા|તા\.|taluka|tehsil|ta\.?)\s*[:\-–=]?\s*([^\n,;|/()0-9૦-૯]{2,35})/gi;
  let m;
  while ((m = labelRe.exec(rawText)) !== null) {
    const token = cleanCandidateToken(m[1]).toLowerCase();
    if (!token) continue;
    for (const group of searchPool) {
      const hit = group.talukas.find((t) => {
        const en = t.taluka.split('(')[0].trim().toLowerCase();
        const gu = (t.talukaGu || '').split('(')[0].trim();
        return (en && token.includes(en)) || (gu && token.includes(gu));
      });
      if (hit) return { districtDoc: group.dist, talukaDoc: hit };
    }
  }

  // 2. Unlabeled scan within detected district (strip district name so "Devbhumi Dwarka" does not shadow "Bhanvad")
  let textWithoutDist = rawText;
  if (districtDoc?.districtGu) {
    textWithoutDist = textWithoutDist.split(districtDoc.districtGu).join(' ');
  }
  if (districtDoc?.district) {
    textWithoutDist = textWithoutDist.replace(
      new RegExp(districtDoc.district.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'),
      ' '
    );
  }

  for (const group of searchPool) {
    for (const t of group.talukas) {
      const en = t.taluka.split('(')[0].trim();
      const gu = (t.talukaGu || '').split('(')[0].trim();
      if (!districtDoc && en.toLowerCase() === group.dist.district.toLowerCase()) continue;
      if (
        (gu && gu.length >= 2 && textWithoutDist.includes(gu)) ||
        (en && en.length >= 3 && new RegExp(`\\b${en.replace(/\s+/g, '\\s+')}\\b`, 'i').test(textWithoutDist))
      ) {
        return { districtDoc: group.dist, talukaDoc: t };
      }
    }
  }

  return { districtDoc, talukaDoc: null };
}

function matchVillage(rawText, districtDoc, talukaDoc) {
  const candidateTalukas = talukaDoc
    ? [talukaDoc]
    : districtDoc
    ? districtDoc.talukas || []
    : [];

  // 1. Explicit labeled pattern: મોજે : નવાગઢ / ગામ : કામલી / Village : Navagadh
  const labelRe =
    /(?:મોજે\s*ગામ|રેવન્યુ\s*ગામ|મોજે|ગામનું\s*નામ|ગામ|village|moje|mauje)\s*[:\-–=]?\s*([^\n,;|/()0-9૦-૯]{2,35})/gi;
  let m;
  let fallbackRawVillage = '';
  while ((m = labelRe.exec(rawText)) !== null) {
    let token = cleanCandidateToken(m[1]);
    // Ignore "ગામ નમૂનો નંબર ૭" ("નમૂનો" right after "ગામ")
    if (/^(નમૂનો|નમુનો|નંબર|form|sample)/i.test(token)) continue;
    token = token.split(/\s+(?:તાલુકો|તા\.|જિલ્લો|જીલ્લો|સર્વે|બ્લોક|ખાતા)/i)[0].trim();
    if (!token || token.length < 2) continue;
    if (!fallbackRawVillage) fallbackRawVillage = token;

    const tokLower = token.toLowerCase();
    for (const t of candidateTalukas) {
      const vEn = t.villages || [];
      const vGu = t.villagesGu || [];
      for (let i = 0; i < vEn.length; i++) {
        const en = vEn[i];
        const gu = vGu[i] || '';
        if (
          en.toLowerCase() === tokLower ||
          gu === token ||
          (en.length >= 3 && tokLower.includes(en.toLowerCase())) ||
          (gu.length >= 2 && token.includes(gu))
        ) {
          return { villageEn: en, villageGu: gu || en, matchedTaluka: t };
        }
      }
    }
  }

  // 2. Explicit village match across matched district's talukas or known taluka
  // First check footer "ગ્રામ પંચાયત <VILLAGE>" or "Moje : <VILLAGE>" in English/Gujarati
  const allSearchTalukas = districtDoc ? districtDoc.talukas || [] : candidateTalukas;
  const gpMatch = rawText.match(/(?:ગ્રામ\s*પંચાયત|gram\s*panchayat)\s*[:\-–=]?\s*([A-Za-zઅ-હ]+(?:\s+[A-Za-zઅ-હ]+)?)/i);
  if (gpMatch && gpMatch[1]) {
    const gpTok = gpMatch[1].trim().toLowerCase();
    for (const t of allSearchTalukas) {
      const vEn = t.villages || [];
      const vGu = t.villagesGu || [];
      for (let i = 0; i < vEn.length; i++) {
        if (vEn[i].toLowerCase() === gpTok || vGu[i] === gpMatch[1].trim()) {
          return { villageEn: vEn[i], villageGu: vGu[i] || vEn[i], matchedTaluka: t };
        }
      }
    }
  }

  // 3. Scan known villages of the matched taluka directly inside text
  if (talukaDoc) {
    const vEn = talukaDoc.villages || [];
    const vGu = talukaDoc.villagesGu || [];
    // Sort longer names first to avoid short substring collisions
    const indexed = vEn.map((en, i) => ({ en, gu: vGu[i] || '' })).sort((a, b) => b.en.length - a.en.length);
    for (const item of indexed) {
      if (
        (item.gu && item.gu.length >= 3 && rawText.includes(item.gu)) ||
        (item.en && item.en.length >= 4 && new RegExp(`\\b${item.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(rawText))
      ) {
        return { villageEn: item.en, villageGu: item.gu || item.en, matchedTaluka: talukaDoc };
      }
    }
  }

  // Filter out 2-letter OCR garbage when falling back to raw text
  if (fallbackRawVillage && fallbackRawVillage.length >= 4) {
    return { villageEn: fallbackRawVillage, villageGu: fallbackRawVillage, matchedTaluka: talukaDoc };
  }
  return { villageEn: '', villageGu: '', matchedTaluka: talukaDoc };
}

function extractSurveyAndKhata(asciiText) {
  let surveyNo = '';
  let oldSurveyNo = '';
  let khataNo = '';

  const surveyPatterns = [
    /(?:નવો\s*બ્લ[ોા][કડ]\s*\/?\s*(?:સર્વે|સરવે|સર)\s*નંબર|બ્લ[ોા][કડ]\s*\/?\s*(?:સર્વે|સરવે|સર\s*ભર|સર)\s*(?:નંબર|નં\.?|ભર)?|(?:સર્વે|સરવે)\s*\/?\s*બ્લ[ોા][કડ]\s*(?:નંબર|નં\.?)?|નવો\s*(?:સર્વે|સરવે)\s*(?:નંબર|નં\.?)|(?:સર્વે|સરવે)\s*(?:નંબર|નં\.?)|બ્લ[ોા][કડ]\s*(?:નંબર|નં\.?)|block\s*\/?\s*survey\s*no\.?|survey\s*\/?\s*block\s*no\.?|survey\s*number|survey\s*no\.?|block\s*no\.?)\s*[:\-–=]?\s*([0-9]+(?:\s*[\/\-]\s*[A-Za-z0-9અ-હ]+)*(?:\s*પૈકી\s*[0-9]+)?)/gi,
  ];
  for (const re of surveyPatterns) {
    let m;
    while ((m = re.exec(asciiText)) !== null) {
      const candidate = (m[1] || '').replace(/\s*\/\s*/g, '/').trim();
      if (!candidate) continue;
      const prefixSlice = asciiText.slice(Math.max(0, m.index - 18), m.index + 20);
      if (/(?:જુનો|જૂનો|જનો|old)/i.test(prefixSlice)) {
        if (!oldSurveyNo) oldSurveyNo = candidate;
      } else if (!surveyNo) {
        surveyNo = candidate;
      }
    }
  }

  if (!surveyNo && oldSurveyNo) {
    surveyNo = oldSurveyNo;
    oldSurveyNo = '';
  }

  const khataRe =
    /(?:ખાતા\s*નંબર|ખાતા\s*નં\.?|ખાતા\s*ક્રમાંક|ખાતા\s*ખંબર|khata\s*number|khata\s*no\.?)\s*[:\-–=]?\s*([0-9]+)/i;
  const km = asciiText.match(khataRe);
  if (km && km[1]) {
    khataNo = km[1].trim();
  }

  // In AnyROR tabular OCR, row often looks like: "કુલ ક્ષેત્રફળ ... 2-18-52 | 187 | 2-18-52 | 13.45"
  if (!khataNo) {
    const tableKhata = asciiText.match(
      /[0-9]{1,2}\s*[\-–]\s*[0-9]{2}\s*[\-–]\s*[0-9]{2}\s*[|I]\s*([0-9]{1,6})\s*[|I]\s*[0-9]{1,2}\s*[\-–]\s*[0-9]{2}\s*[\-–]\s*[0-9]{2}/
    );
    if (tableKhata && tableKhata[1]) {
      khataNo = tableKhata[1].trim();
    }
  }

  let combinedSurvey = surveyNo;
  if (surveyNo && khataNo) {
    combinedSurvey = oldSurveyNo
      ? `${surveyNo} (જૂનો ${oldSurveyNo}, ખાતા નં. ${khataNo})`
      : `${surveyNo} (ખાતા નં. ${khataNo})`;
  } else if (!surveyNo && khataNo) {
    combinedSurvey = `ખાતા નં. ${khataNo}`;
  }

  return { surveyNo, khataNo, combinedSurvey };
}

function extractLandAreaVigha(asciiText) {
  // 1. Direct Vigha mention (e.g. 15 વીઘા / 12.5 Vigha)
  const vighaMatch =
    asciiText.match(/([0-9]+(?:\.[0-9]+)?)\s*(?:વીઘા|વિઘા|vigha|bigha)/i) ||
    asciiText.match(/(?:વીઘા|વિઘા|vigha|bigha)\s*[:\-–=]?\s*([0-9]+(?:\.[0-9]+)?)/i);
  if (vighaMatch && Number(vighaMatch[1]) > 0 && Number(vighaMatch[1]) < 2000) {
    const v = Number(Number(vighaMatch[1]).toFixed(1));
    return { landVigha: v, areaSummary: `${v} વીઘા` };
  }

  // 2. Gujarat 7/12 Standard Hectare-Are-Sq.m format: e.g. 1-61-87 or 02-42-81 or 0.80.94
  // Prioritize matches near ક્ષેત્રફળ / હે.આરે.ચો.મી. / Area
  const haAreSqmLabeled = asciiText.match(
    /(?:કુલ\s*ક્ષેત્રફળ|ક્ષેત્રફળ|હે\.?\s*આરે\.?\s*ચો\.?\s*મી\.?|total\s*area|area|land)[^\n0-9]{0,45}([0-9]{1,2})\s*[\-–.]\s*([0-9]{2})\s*[\-–.]\s*([0-9]{2})/i
  );
  const haAreSqmAny =
    haAreSqmLabeled ||
    asciiText.match(/\b([0-9]{1,2})\s*[\-–]\s*([0-9]{2})\s*[\-–]\s*([0-9]{2})\b/);

  if (haAreSqmAny) {
    const h = parseInt(haAreSqmAny[1], 10);
    const are = parseInt(haAreSqmAny[2], 10);
    const sqm = parseInt(haAreSqmAny[3], 10);
    // Avoid matching dates like 12-12-26 or 15-08-24 when unlabeled
    const looksLikeDate = !haAreSqmLabeled && h >= 1 && h <= 31 && are >= 1 && are <= 12 && (sqm >= 20 && sqm <= 30);
    if (!looksLikeDate && are < 100 && sqm < 100) {
      const totalHectares = h + are / 100 + sqm / 10000;
      if (totalHectares > 0 && totalHectares < 250) {
        // 1 Hectare = 10,000 sq.m ≈ 6.1776 Gujarat (16-Guntha) Vigha
        const vigha = Number((totalHectares * 6.1776).toFixed(1));
        return {
          landVigha: vigha,
          hectares: Number(totalHectares.toFixed(4)),
          areaSummary: `${h}-${String(are).padStart(2, '0')}-${String(sqm).padStart(2, '0')} હે.આરે.ચો.મી. (${vigha} વીઘા)`,
        };
      }
    }
  }

  // 3. Decimal Hectares: e.g. 2.43 હેક્ટર / 2.43 Hectare / Ha
  const haDec =
    asciiText.match(/([0-9]+\.[0-9]{1,4})\s*(?:હેક્ટર|હે\.|hectares?|ha\b)/i) ||
    asciiText.match(/(?:હેક્ટર|hectares?)\s*[:\-–=]?\s*([0-9]+(?:\.[0-9]+)?)/i);
  if (haDec && Number(haDec[1]) > 0 && Number(haDec[1]) < 250) {
    const ha = Number(haDec[1]);
    const vigha = Number((ha * 6.1776).toFixed(1));
    return {
      landVigha: vigha,
      hectares: ha,
      areaSummary: `${ha} હેક્ટર (${vigha} વીઘા)`,
    };
  }

  // 4. Acres: e.g. 4 એકર / 4 Acres (1 Acre = 2.5 Vigha)
  const acreMatch = asciiText.match(/([0-9]+(?:\.[0-9]+)?)\s*(?:એકર|acres?)/i);
  if (acreMatch && Number(acreMatch[1]) > 0 && Number(acreMatch[1]) < 500) {
    const ac = Number(acreMatch[1]);
    const vigha = Number((ac * 2.5).toFixed(1));
    return { landVigha: vigha, areaSummary: `${ac} એકર (${vigha} વીઘા)` };
  }

  return { landVigha: null, areaSummary: '' };
}

function isCleanHumanName(line) {
  const s = cleanCandidateToken(line)
    .replace(/^\(?[0-9૦-૯]+\)?[.)\-–:]?\s*/, '')
    .replace(/\([0-9૦-૯,/.\s]+\)/g, '')
    .trim();
  if (s.length < 4 || s.length > 55) return '';
  // Reject OCR noise containing table borders, slashes, math punctuation, or digits
  if (/[|\\/*=\[\]{}<>:~_@#%$&+0-9૦-૯]/.test(s)) return '';
  const words = s.split(/\s+/).filter(Boolean);
  // Real Khatedar names typically have 2-5 words and aren't single-character fragments
  if (words.length < 2 || words.length > 6) return '';
  const singleCharWords = words.filter((w) => w.replace(/[.\u0A80-\u0AFF]/g, '').length <= 1 && w.length <= 1);
  if (singleCharWords.length > 1) return '';
  // Reject mixed Gujarati + Latin gibberish (OCR noise)
  const hasGuj = /[\u0A80-\u0AFF]/.test(s);
  const hasLat = /[A-Za-z]/.test(s);
  if (hasGuj && hasLat) return '';

  const lower = s.toLowerCase();
  for (const stop of BOILERPLATE_STOPWORDS) {
    if (lower.includes(stop)) return '';
  }
  return s;
}

function extractKhatedarNames(rawText) {
  const names = [];
  const addName = (candidate) => {
    const cleaned = isCleanHumanName(candidate);
    if (cleaned && !names.includes(cleaned)) {
      names.push(cleaned);
    }
  };

  // 1. Direct single-line labeled match: ખાતેદારનું નામ : ... / કબજેદારનું નામ : ... / Name : ...
  const singleRe =
    /(?:કબજેદાર(?:ો)?(?:ના|નું)?\s*નામ|કબ્જેદાર(?:ો)?(?:ના|નું)?\s*નામ|ખાતેદાર(?:ો)?(?:ના|નું)?\s*નામ|ખેડૂતનું\s*નામ|માલિકનું\s*નામ|occupant\s*name|khatedar\s*name|farmer\s*name|name\s*of\s*occupant|holder\s*name)\s*[:\-–=]\s*([^\n]+)/gi;
  let m;
  while ((m = singleRe.exec(rawText)) !== null) {
    const parts = m[1].split(/[,;/]/);
    for (const p of parts) addName(p);
  }

  // 2. AnyROR tabular row where name appears right after assessment number ("2-18-52 | 13.45 વલ્લભ ભીમા દલવાડી")
  const rowNameRe =
    /[૦-૯0-9]{1,2}\s*[\-–]\s*[૦-૯0-9]{2}\s*[\-–]\s*[૦-૯0-9]{2}\s*[|I\s]+[૦-૯0-9]{1,3}\.[૦-૯0-9]{2}\s+([^\n|]{4,45})/g;
  while ((m = rowNameRe.exec(rawText)) !== null) {
    const cleanedTok = m[1].replace(/\s+(?:શે|વે|ફ|જ)\.?.*$/i, '').trim();
    addName(cleanedTok);
  }

  // 3. Multi-line AnyROR "કબજેદારના નામ" / "કબ્જેદારોના નામ" section block (reads following 1-8 lines)
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    if (/(?:કબજેદાર(?:ો)?(?:ના|નું)?\s*નામ|કબ્જેદાર(?:ો)?(?:ના|નું)?\s*નામ|ખાતેદાર(?:ો)?(?:ના|નું)?\s*નામ|name\s*of\s*occupant|occupants?)/i.test(lines[i])) {
      for (let j = i + 1; j < Math.min(lines.length, i + 9); j++) {
        const nextLine = lines[j];
        if (/(?:બીજા\s*હક્ક|બોજા|ગામ\s*નમૂનો\s*નંબર\s*૧૨|ગામ\s*નમૂનો\s*૧૨|વાવેતર|પાકની\s*વિગત|આકાર\s*ર|other\s*rights|crop\s*details)/i.test(nextLine)) {
          break;
        }
        if (/^(?:હે\.|આરે|ચો\.?મી|જૂની|નવી|શરત|લાયક|નામ)$/i.test(nextLine)) continue;
        addName(nextLine);
      }
    }
  }

  return names.slice(0, 6);
}

function extractSeasonAndCrops(rawText) {
  const seasons = [];
  if (/ખરીફ|ચોમાસુ|\bkharif\b|\bmonsoon\b/i.test(rawText)) seasons.push('Kharif');
  if (/રવી|રબી|શિયાળુ|\brabi\b|\bwinter\b/i.test(rawText)) seasons.push('Rabi');
  if (/ઉનાળુ|\bsummer\b|\bzaid\b/i.test(rawText)) seasons.push('Summer');

  let irrigation = '';
  if (/બોરવેલ|બોર|\bborewell\b/i.test(rawText)) irrigation = 'પિયત - બોરવેલ';
  else if (/કૂવો|કુવો|\bwell\b/i.test(rawText)) irrigation = 'પિયત - કૂવો';
  else if (/નહેર|કેનાલ|\bcanal\b/i.test(rawText)) irrigation = 'પિયત - કેનાલ';
  else if (/ટપક|\bdrip\b/i.test(rawText)) irrigation = 'ટપક સિંચાઈ';
  else if (/બિન\s*પિયત|બિનપિયત|\brainfed\b/i.test(rawText)) irrigation = 'બિનપિયત';
  else if (/પિયત|\birrigated\b/i.test(rawText)) irrigation = 'પિયત (Irrigated)';

  let cropSeason = seasons.length > 0 ? seasons.join(' / ') : '';
  if (irrigation) {
    cropSeason = cropSeason ? `${cropSeason} (${irrigation})` : `Kharif / Rabi (${irrigation})`;
  }

  const detectedCrops = [];
  for (const item of CROP_KEYWORDS) {
    if (item.patterns.some((re) => re.test(rawText))) {
      detectedCrops.push(item.crop);
    }
  }

  return { cropSeason, detectedCrops };
}

function parse712Text(rawText) {
  const text = String(rawText || '').trim();
  const asciiText = toAsciiDigits(text);
  const locations = getGujaratLocations();

  // 1. District -> Taluka -> Village matching against 33 Districts, 250 Talukas, 18,259 Villages
  let districtDoc = matchDistrict(text, locations);
  const talukaMatch = matchTaluka(text, districtDoc, locations);
  if (!districtDoc && talukaMatch.districtDoc) {
    districtDoc = talukaMatch.districtDoc;
  }
  const talukaDoc = talukaMatch.talukaDoc;
  const villageMatch = matchVillage(text, districtDoc, talukaDoc);
  const finalTalukaDoc = villageMatch.matchedTaluka || talukaDoc;

  const district = districtDoc?.district || '';
  const districtGu = districtDoc?.districtGu || '';
  const taluka = finalTalukaDoc ? finalTalukaDoc.taluka.split('(')[0].trim() : '';
  const talukaGu = finalTalukaDoc ? (finalTalukaDoc.talukaGu || taluka) : '';
  const village = villageMatch.villageEn || '';
  const villageGu = villageMatch.villageGu || village;

  // 2. Primary APMC Yard & PIN code
  let primaryApmc = '';
  if (taluka) {
    primaryApmc = `${taluka} APMC`;
  } else if (districtDoc?.apmcEn) {
    primaryApmc = districtDoc.apmcEn;
  } else if (district) {
    primaryApmc = `${district} APMC`;
  }

  const pinMatch = asciiText.match(/\b(3[6-9][0-9]{4})\b/);
  const pincode = pinMatch ? pinMatch[1] : '';

  // 3. Survey / Block / Khata Number
  const { surveyNo, khataNo, combinedSurvey } = extractSurveyAndKhata(asciiText);

  // 4. Land Area (Hectare-Are-Sqm -> Vigha)
  const { landVigha, areaSummary, hectares } = extractLandAreaVigha(asciiText);

  // 5. Khatedar / Farmer Names
  const khatedarNames = extractKhatedarNames(text);
  const farmerName = khatedarNames[0] || '';

  // 6. Season, Irrigation & Cultivated Crops (VF-12)
  const { cropSeason, detectedCrops } = extractSeasonAndCrops(text);

  // Count how many distinct form fields were extracted
  const extractedFields = [];
  if (farmerName) extractedFields.push('name');
  if (district) extractedFields.push('district');
  if (taluka) extractedFields.push('taluka');
  if (village) extractedFields.push('village');
  if (pincode) extractedFields.push('pincode');
  if (primaryApmc) extractedFields.push('primaryApmc');
  if (combinedSurvey) extractedFields.push('surveyNo');
  if (landVigha !== null) extractedFields.push('landVigha');
  if (cropSeason) extractedFields.push('cropSeason');
  if (detectedCrops.length > 0) extractedFields.push('primaryCrops');

  return {
    farmerName,
    khatedarNames,
    district,
    districtGu,
    taluka,
    talukaGu,
    village,
    villageGu,
    pincode,
    primaryApmc,
    surveyNo: combinedSurvey,
    rawSurveyNo: surveyNo,
    khataNo,
    landVigha,
    hectares: hectares || null,
    areaSummary,
    cropSeason,
    primaryCrops: detectedCrops,
    extractedFields,
    extractedCount: extractedFields.length,
  };
}

module.exports = {
  extractRawTextFrom712File,
  parse712Text,
};
