import { useState, useEffect, useMemo } from 'react';
import { GUJARAT_DISTRICTS, getTalukasForDistrict } from '../data/gujaratLocations';
import { getLocationsVillages } from '../services/api';

const villageCache = new Map();
let staticLocationsPromise = null;

async function getVillagesFromStaticJson(district, taluka) {
  if (!staticLocationsPromise) {
    const base = import.meta.env.BASE_URL || './';
    const url = `${base.endsWith('/') ? base : `${base}/`}data/gujarat_locations.json`;
    staticLocationsPromise = fetch(url).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  }
  const all = await staticLocationsPromise;
  const cleanDist = (district || '').trim().toLowerCase();
  const cleanTal = (taluka || '').trim().toLowerCase();
  const distDoc = all.find((d) => d.district?.toLowerCase() === cleanDist);
  if (!distDoc) return [];
  const talDoc =
    distDoc.talukas?.find((t) => t.taluka?.toLowerCase() === cleanTal) ||
    distDoc.talukas?.find((t) => t.taluka?.toLowerCase().includes(cleanTal));
  if (!talDoc) return [];
  const enList = talDoc.villages || [];
  const guList = talDoc.villagesGu || [];
  return enList.map((en, i) => ({ en, gu: guList[i] || en }));
}

export function useGujaratLocation({
  initialDistrict = 'Rajkot',
  initialTaluka = 'Jetpur',
  initialVillage = '',
} = {}) {
  const [district, setDistrict] = useState(initialDistrict);
  const [taluka, setTaluka] = useState(initialTaluka);
  const [village, setVillage] = useState(initialVillage);
  const [villages, setVillages] = useState([]);
  const [villageOptions, setVillageOptions] = useState([]);
  const [loadingVillages, setLoadingVillages] = useState(false);
  const [isManualVillage, setIsManualVillage] = useState(false);

  const talukaOptions = useMemo(() => getTalukasForDistrict(district), [district]);

  useEffect(() => {
    if (!district || !taluka) {
      setVillages([]);
      setVillageOptions([]);
      return;
    }

    const cacheKey = `${district}|${taluka}`;
    if (villageCache.has(cacheKey)) {
      const cached = villageCache.get(cacheKey);
      setVillages(cached.enList);
      setVillageOptions(cached.options);
      if (cached.enList.length === 0) setIsManualVillage(true);
      return;
    }

    let cancelled = false;
    setLoadingVillages(true);

    const isStaticHost =
      !import.meta.env.DEV &&
      !import.meta.env.VITE_API_URL &&
      typeof window !== 'undefined' &&
      !['localhost', '127.0.0.1'].includes(window.location.hostname);

    const loadVillages = isStaticHost
      ? getVillagesFromStaticJson(district, taluka)
      : getLocationsVillages(district, taluka)
          .then((res) => {
            const list = Array.isArray(res.data?.villages) ? res.data.villages : [];
            return Array.isArray(res.data?.villageOptions)
              ? res.data.villageOptions
              : list.map((en, i) => ({ en, gu: res.data?.villagesGu?.[i] || en }));
          })
          .catch(() => getVillagesFromStaticJson(district, taluka));

    loadVillages
      .then((options) => {
        if (cancelled) return;
        const list = options.map((o) => o.en);
        villageCache.set(cacheKey, { enList: list, options });
        setVillages(list);
        setVillageOptions(options);
        if (list.length === 0) setIsManualVillage(true);
      })
      .catch(() => {
        if (cancelled) return;
        setVillages([]);
        setVillageOptions([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingVillages(false);
      });

    return () => {
      cancelled = true;
    };
  }, [district, taluka]);

  const handleDistrictChange = (newDistrict) => {
    setDistrict(newDistrict);
    const nextTalukas = getTalukasForDistrict(newDistrict);
    setTaluka(nextTalukas[0]?.val || '');
    setVillage('');
    setIsManualVillage(false);
  };

  const handleTalukaChange = (newTaluka) => {
    setTaluka(newTaluka);
    setVillage('');
    setIsManualVillage(false);
  };

  const handleVillageSelect = (val) => {
    if (val === '__OTHER__') {
      setVillage('');
      setIsManualVillage(true);
      return;
    }
    setIsManualVillage(false);
    setVillage(val);
  };

  return {
    district,
    setDistrict: handleDistrictChange,
    taluka,
    setTaluka: handleTalukaChange,
    village,
    setVillage,
    handleVillageSelect,
    villages,
    villageOptions,
    loadingVillages,
    isManualVillage,
    setIsManualVillage,
    districtOptions: GUJARAT_DISTRICTS,
    talukaOptions,
  };
}
