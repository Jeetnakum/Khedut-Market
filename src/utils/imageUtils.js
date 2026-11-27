export const FALLBACK_CROP_IMAGE = '/crops/wheat.jpg';

export const handleImageError = (e, fallback = FALLBACK_CROP_IMAGE) => {
  if (e && e.currentTarget) {
    e.currentTarget.onerror = null;
    e.currentTarget.src = fallback;
  }
};

export const getCropFallback = (cropType) => {
  if (!cropType) return FALLBACK_CROP_IMAGE;
  const lower = cropType.toLowerCase();
  if (lower.includes('cotton') || lower.includes('કપાસ')) return '/crops/cotton.jpg';
  if (lower.includes('cumin') || lower.includes('જીરૂ') || lower.includes('જીરું')) return '/crops/cumin.jpg';
  if (lower.includes('groundnut') || lower.includes('મગફળી')) return '/crops/groundnut.jpg';
  if (lower.includes('mustard') || lower.includes('રાયડો')) return '/crops/mustard.jpg';
  if (lower.includes('sesame') || lower.includes('તલ')) return '/crops/sesame.jpg';
  return '/crops/wheat.jpg';
};
