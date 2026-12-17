import { useEffect, useRef, useState } from 'react';
import { searchMapPlace } from '../services/api';
import './FarmSurveyMap.css';

const GOOGLE_MAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

let googleMapsLoaderPromise = null;
let gmAuthFailedGlobal = false;
const gmAuthListeners = new Set();

if (typeof window !== 'undefined') {
  window.gm_authFailure = () => {
    gmAuthFailedGlobal = true;
    gmAuthListeners.forEach((cb) => cb());
  };
}

function loadGoogleMapsSdk(apiKey, lang = 'gu') {
  if (gmAuthFailedGlobal) {
    return Promise.reject(new Error('Google Maps API key rejected'));
  }
  if (typeof window !== 'undefined' && window.google?.maps) {
    return Promise.resolve(window.google.maps);
  }
  if (!apiKey) {
    return Promise.reject(new Error('Missing VITE_GOOGLE_MAPS_API_KEY'));
  }
  if (!googleMapsLoaderPromise) {
    googleMapsLoaderPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places&language=${lang === 'gu' ? 'gu' : 'en'}&region=IN`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (window.google?.maps && !gmAuthFailedGlobal) resolve(window.google.maps);
        else reject(new Error('Google Maps SDK unavailable'));
      };
      script.onerror = () => {
        googleMapsLoaderPromise = null;
        reject(new Error('Failed to load Google Maps script'));
      };
      document.head.appendChild(script);
    });
  }
  return googleMapsLoaderPromise;
}

const FarmSurveyMap = ({
  lat,
  lng,
  zoom = 16,
  surveyBadge = '',
  locationLabel = '',
  lang = 'gu',
  onPinMove,
}) => {
  const gmapsContainerRef = useRef(null);
  const searchInputRef = useRef(null);
  const gmapsObjRef = useRef(null);
  const gmapsMarkerRef = useRef(null);
  const gmapsCircleRef = useRef(null);
  const onPinMoveRef = useRef(onPinMove);

  const [expanded, setExpanded] = useState(false);
  const [pinConfirmedUi, setPinConfirmedUi] = useState(false);
  const [mapSearch, setMapSearch] = useState('');
  const [searchingPlace, setSearchingPlace] = useState(false);
  const [gmapsReady, setGmapsReady] = useState(false);
  const [gmapsError, setGmapsError] = useState(() =>
    !GOOGLE_MAPS_KEY ? 'MISSING_KEY' : gmAuthFailedGlobal ? 'AUTH_FAILED' : ''
  );

  const parsedLat = Number.isFinite(Number(lat)) ? Number(lat) : 22.3039;
  const parsedLng = Number.isFinite(Number(lng)) ? Number(lng) : 70.8022;

  useEffect(() => {
    onPinMoveRef.current = onPinMove;
  }, [onPinMove]);

  useEffect(() => {
    const onFail = () => {
      setGmapsError('AUTH_FAILED');
      setGmapsReady(false);
    };
    gmAuthListeners.add(onFail);
    return () => {
      gmAuthListeners.delete(onFail);
    };
  }, []);

  // Official Google Maps JS SDK (HYBRID Satellite + Village/Road Names + Click-to-Pin)
  useEffect(() => {
    if (!GOOGLE_MAPS_KEY || !gmapsContainerRef.current) return undefined;
    let active = true;
    let autocompleteListener = null;

    loadGoogleMapsSdk(GOOGLE_MAPS_KEY, lang)
      .then((gmaps) => {
        if (!active || !gmapsContainerRef.current) return;
        setGmapsError('');
        setGmapsReady(true);

        const pos = { lat: parsedLat, lng: parsedLng };
        const map = new gmaps.Map(gmapsContainerRef.current, {
          center: pos,
          zoom: zoom || 16,
          mapTypeId: gmaps.MapTypeId.HYBRID,
          mapTypeControl: true,
          streetViewControl: true,
          fullscreenControl: true,
          gestureHandling: 'greedy',
        });

        const circle = new gmaps.Circle({
          map,
          center: pos,
          radius: 80,
          strokeColor: '#16a34a',
          strokeOpacity: 0.9,
          strokeWeight: 2,
          fillColor: '#22c55e',
          fillOpacity: 0.18,
          clickable: false,
        });

        const marker = new gmaps.Marker({
          position: pos,
          map,
          draggable: true,
          title: surveyBadge || locationLabel || 'Crop Location',
          animation: gmaps.Animation?.DROP,
        });

        marker.addListener('dragend', () => {
          const p = marker.getPosition();
          if (!p) return;
          circle.setCenter(p);
          setPinConfirmedUi(true);
          if (onPinMoveRef.current) {
            onPinMoveRef.current({
              lat: Number(p.lat().toFixed(6)),
              lng: Number(p.lng().toFixed(6)),
            });
          }
        });

        map.addListener('click', (e) => {
          if (!e?.latLng) return;
          marker.setPosition(e.latLng);
          circle.setCenter(e.latLng);
          setPinConfirmedUi(true);
          if (onPinMoveRef.current) {
            onPinMoveRef.current({
              lat: Number(e.latLng.lat().toFixed(6)),
              lng: Number(e.latLng.lng().toFixed(6)),
            });
          }
        });

        if (searchInputRef.current && gmaps.places?.Autocomplete) {
          try {
            const ac = new gmaps.places.Autocomplete(searchInputRef.current, {
              componentRestrictions: { country: 'in' },
              fields: ['geometry', 'name', 'formatted_address'],
            });
            autocompleteListener = ac.addListener('place_changed', () => {
              const place = ac.getPlace();
              const loc = place?.geometry?.location;
              if (!loc) return;
              const nextPos = {
                lat: Number(loc.lat().toFixed(6)),
                lng: Number(loc.lng().toFixed(6)),
              };
              if (place.formatted_address || place.name) {
                setMapSearch(place.formatted_address || place.name);
              }
              setPinConfirmedUi(true);
              marker.setPosition(nextPos);
              circle.setCenter(nextPos);
              map.panTo(nextPos);
              map.setZoom(16);
              if (onPinMoveRef.current) {
                onPinMoveRef.current(nextPos);
              }
            });
          } catch {
            // Places library is optional
          }
        }

        gmapsObjRef.current = map;
        gmapsMarkerRef.current = marker;
        gmapsCircleRef.current = circle;
      })
      .catch(() => {
        if (active) {
          setGmapsError(GOOGLE_MAPS_KEY ? 'LOAD_FAILED' : 'MISSING_KEY');
          setGmapsReady(false);
        }
      });

    return () => {
      active = false;
      if (autocompleteListener && window.google?.maps?.event) {
        window.google.maps.event.removeListener(autocompleteListener);
      }
      gmapsObjRef.current = null;
      gmapsMarkerRef.current = null;
      gmapsCircleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!gmapsObjRef.current || !gmapsMarkerRef.current) return;
    const cur = gmapsMarkerRef.current.getPosition();
    if (!cur || Math.abs(cur.lat() - parsedLat) > 0.00001 || Math.abs(cur.lng() - parsedLng) > 0.00001) {
      const next = { lat: parsedLat, lng: parsedLng };
      gmapsMarkerRef.current.setPosition(next);
      gmapsCircleRef.current?.setCenter(next);
      gmapsObjRef.current.panTo(next);
      if (zoom) gmapsObjRef.current.setZoom(zoom);
    }
  }, [parsedLat, parsedLng, zoom]);

  useEffect(() => {
    if (gmapsMarkerRef.current) {
      gmapsMarkerRef.current.setTitle(surveyBadge || locationLabel || 'Crop Location');
    }
  }, [surveyBadge, locationLabel]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (gmapsObjRef.current && window.google?.maps?.event) {
        window.google.maps.event.trigger(gmapsObjRef.current, 'resize');
        gmapsObjRef.current.panTo({ lat: parsedLat, lng: parsedLng });
      }
    }, 180);
    return () => clearTimeout(t);
  }, [expanded, parsedLat, parsedLng]);

  const handlePlaceSearch = async () => {
    const q = mapSearch.trim();
    if (q.length < 2) return;
    try {
      setSearchingPlace(true);

      if (window.google?.maps?.Geocoder) {
        const gLoc = await new Promise((resolve) => {
          try {
            const geocoder = new window.google.maps.Geocoder();
            geocoder.geocode(
              { address: `${q}, Gujarat, India`, componentRestrictions: { country: 'IN' } },
              (results, status) => {
                if (status === 'OK' && results?.[0]?.geometry?.location) {
                  const loc = results[0].geometry.location;
                  resolve({ lat: Number(loc.lat().toFixed(6)), lng: Number(loc.lng().toFixed(6)) });
                } else {
                  resolve(null);
                }
              }
            );
          } catch {
            resolve(null);
          }
        });
        if (gLoc) {
          setPinConfirmedUi(true);
          if (onPinMoveRef.current) onPinMoveRef.current(gLoc);
          return;
        }
      }

      const res = await searchMapPlace(q);
      if (res.data?.success && res.data.lat && res.data.lng) {
        setPinConfirmedUi(true);
        if (onPinMoveRef.current) {
          onPinMoveRef.current({
            lat: Number(res.data.lat),
            lng: Number(res.data.lng),
          });
        }
      }
    } catch {
      // ignore if place not found
    } finally {
      setSearchingPlace(false);
    }
  };

  return (
    <div className={`fsm-wrapper ${expanded ? 'expanded' : ''}`}>
      <div className="fsm-toolbar">
        <div className="fsm-mode-btns">
          <span className="fsm-mode-btn active">
            🛰️ {lang === 'gu' ? 'Google સેટેલાઇટ + ગામ નામ (પિન)' : 'Google Satellite (Pin)'}
          </span>
        </div>

        <button
          type="button"
          className="fsm-expand-btn"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded
            ? (lang === 'gu' ? '🗗 નાનો નકશો' : '🗗 Compact')
            : (lang === 'gu' ? '⛶ મોટો નકશો' : '⛶ Larger Map')}
        </button>
      </div>

      {/* Google Places Village / Road Search Bar */}
      <div className="fsm-search-bar">
        <input
          ref={searchInputRef}
          type="text"
          value={mapSearch}
          onChange={(e) => setMapSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handlePlaceSearch();
            }
          }}
          placeholder={
            lang === 'gu'
              ? '🔍 Google Maps માં ગામ, રસ્તો અથવા વિસ્તાર શોધો (દા.ત. વેરાડ ભાણવડ)...'
              : '🔍 Search village, road, or area on Google Maps (e.g. Verad Bhanvad)...'
          }
          className="fsm-search-input"
        />
        <button
          type="button"
          className="fsm-search-btn"
          disabled={searchingPlace}
          onClick={handlePlaceSearch}
        >
          {searchingPlace ? '⏳' : (lang === 'gu' ? 'શોધો' : 'Go')}
        </button>
      </div>

      {gmapsError && (
        <div className="fsm-error-banner">
          <span>
            ⚠️{' '}
            {gmapsError === 'MISSING_KEY'
              ? lang === 'gu'
                ? 'VITE_GOOGLE_MAPS_API_KEY સેટ નથી (.env તપાસો અને સર્વર ફરી ચાલુ કરો).'
                : 'VITE_GOOGLE_MAPS_API_KEY is missing in .env. Add key and restart Vite dev server.'
              : lang === 'gu'
              ? 'Google Maps લોડ કરવામાં મંજૂરી સમસ્યા છે: Google Cloud Console માં "Maps JavaScript API" અને Billing ચાલુ કરો.'
              : 'Google Maps authorization failed: Ensure "Maps JavaScript API" and Billing are enabled in Google Cloud Console.'}
          </span>
        </div>
      )}

      <div className="fsm-google-stage">
        <div className="fsm-google-banner">
          <span>
            {pinConfirmedUi
              ? (lang === 'gu'
                  ? '✅ Google Maps પર પિન સેટ થઈ ગઈ! ગામ/તાલુકો અને જિલ્લો અપડેટ થયા.'
                  : '✅ Location pinned on Google Maps! Village & district synced.')
              : gmapsReady
              ? (lang === 'gu'
                  ? '👆 Google Maps પર જ્યાંથી પાક વેચવાનો છે ત્યાં ક્લિક કરી પિન કરો (અથવા પિન ખેંચો)!'
                  : '👆 Click anywhere on Google Maps (or drag pin) to mark where you are selling from!')
              : gmapsError
              ? (lang === 'gu' ? '⚠️ Google Maps API કી તપાસો' : '⚠️ Check Google Maps API key setup')
              : (lang === 'gu' ? '⏳ અસલી Google Maps લોડ થઈ રહ્યું છે...' : '⏳ Loading Google Maps...')}
          </span>
        </div>
        <div ref={gmapsContainerRef} className="fsm-map-canvas" />
      </div>
    </div>
  );
};

export default FarmSurveyMap;
