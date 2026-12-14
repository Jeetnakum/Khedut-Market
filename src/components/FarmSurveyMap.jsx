import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { searchMapPlace } from '../services/api';
import './FarmSurveyMap.css';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildFarmPinIcon(badgeText) {
  const safeText = escapeHtml(badgeText || 'Crop Pin');
  return L.divIcon({
    className: 'fsm-custom-div-icon',
    html: `
      <div class="fsm-pin-wrapper">
        <div class="fsm-pin-label">${safeText}</div>
        <div class="fsm-pin-dot"><span>📍</span></div>
        <div class="fsm-pin-pulse"></div>
      </div>
    `,
    iconSize: [180, 66],
    iconAnchor: [90, 56],
  });
}

const GOOGLE_MAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

let googleMapsLoaderPromise = null;
function loadGoogleMapsSdk(apiKey, lang = 'gu') {
  if (typeof window !== 'undefined' && window.google?.maps) {
    return Promise.resolve(window.google.maps);
  }
  if (!apiKey) return Promise.reject(new Error('Missing VITE_GOOGLE_MAPS_API_KEY'));
  if (!googleMapsLoaderPromise) {
    googleMapsLoaderPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places&language=${lang === 'gu' ? 'gu' : 'en'}&region=IN`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (window.google?.maps) resolve(window.google.maps);
        else reject(new Error('Google Maps SDK unavailable'));
      };
      script.onerror = () => reject(new Error('Failed to load Google Maps SDK'));
      document.head.appendChild(script);
    });
  }
  return googleMapsLoaderPromise;
}

// Sanctioned, watermark-free OpenStreetMap tiles (no API key required)
const OSM_STREET_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

const FarmSurveyMap = ({
  lat,
  lng,
  zoom = 15,
  surveyBadge = '',
  locationLabel = '',
  lang = 'gu',
  onPinMove,
}) => {
  const containerRef = useRef(null);
  const gmapsContainerRef = useRef(null);
  const gmapsObjRef = useRef(null);
  const gmapsMarkerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);
  const onPinMoveRef = useRef(onPinMove);

  const hasNativeGoogleSdk = Boolean(GOOGLE_MAPS_KEY);
  // Default: Native Google Maps HYBRID (like Google Maps Satellite + Village/Road Labels) when API key is set, else OpenStreetMap click-to-pin
  const [mapMode, setMapMode] = useState(hasNativeGoogleSdk ? 'gmaps_hybrid' : 'osm_pin');
  const [expanded, setExpanded] = useState(false);
  const [pinConfirmedUi, setPinConfirmedUi] = useState(false);
  const [mapSearch, setMapSearch] = useState('');
  const [searchingPlace, setSearchingPlace] = useState(false);
  const [gmapsReady, setGmapsReady] = useState(false);

  const isNativeGoogleMode = hasNativeGoogleSdk && (mapMode === 'gmaps_hybrid' || mapMode === 'gmaps_road');
  const isGoogleEmbedMode = mapMode === 'google_preview';
  const isOsmMode = !isNativeGoogleMode && !isGoogleEmbedMode;

  const parsedLat = Number.isFinite(Number(lat)) ? Number(lat) : 22.3039;
  const parsedLng = Number.isFinite(Number(lng)) ? Number(lng) : 70.8022;

  useEffect(() => {
    onPinMoveRef.current = onPinMove;
  }, [onPinMove]);

  // Mode A: Official Google Maps JavaScript SDK (ROADMAP + Click-to-Pin) when VITE_GOOGLE_MAPS_API_KEY is configured
  useEffect(() => {
    if (!isNativeGoogleMode || !gmapsContainerRef.current) return undefined;
    let active = true;

    loadGoogleMapsSdk(GOOGLE_MAPS_KEY, lang)
      .then((gmaps) => {
        if (!active || !gmapsContainerRef.current) return;
        setGmapsReady(true);

        const pos = { lat: parsedLat, lng: parsedLng };
        const map = new gmaps.Map(gmapsContainerRef.current, {
          center: pos,
          zoom: zoom || 16,
          mapTypeId: mapMode === 'gmaps_road' ? gmaps.MapTypeId.ROADMAP : gmaps.MapTypeId.HYBRID,
          mapTypeControl: true,
          streetViewControl: true,
          fullscreenControl: true,
        });

        const marker = new gmaps.Marker({
          position: pos,
          map,
          draggable: true,
          title: surveyBadge || locationLabel || 'Crop Location',
        });

        marker.addListener('dragend', () => {
          const p = marker.getPosition();
          setPinConfirmedUi(true);
          if (p && onPinMoveRef.current) {
            onPinMoveRef.current({
              lat: Number(p.lat().toFixed(6)),
              lng: Number(p.lng().toFixed(6)),
            });
          }
        });

        map.addListener('click', (e) => {
          if (!e?.latLng) return;
          marker.setPosition(e.latLng);
          setPinConfirmedUi(true);
          if (onPinMoveRef.current) {
            onPinMoveRef.current({
              lat: Number(e.latLng.lat().toFixed(6)),
              lng: Number(e.latLng.lng().toFixed(6)),
            });
          }
        });

        gmapsObjRef.current = map;
        gmapsMarkerRef.current = marker;
      })
      .catch(() => {
        if (active) setMapMode('osm_pin');
      });

    return () => {
      active = false;
      gmapsObjRef.current = null;
      gmapsMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNativeGoogleMode]);

  useEffect(() => {
    if (!isNativeGoogleMode || !gmapsObjRef.current || !window.google?.maps) return;
    gmapsObjRef.current.setMapTypeId(
      mapMode === 'gmaps_road'
        ? window.google.maps.MapTypeId.ROADMAP
        : window.google.maps.MapTypeId.HYBRID
    );
  }, [isNativeGoogleMode, mapMode]);

  useEffect(() => {
    if (!isNativeGoogleMode || !gmapsObjRef.current || !gmapsMarkerRef.current) return;
    const cur = gmapsMarkerRef.current.getPosition();
    if (!cur || Math.abs(cur.lat() - parsedLat) > 0.00001 || Math.abs(cur.lng() - parsedLng) > 0.00001) {
      const next = { lat: parsedLat, lng: parsedLng };
      gmapsMarkerRef.current.setPosition(next);
      gmapsObjRef.current.panTo(next);
    }
  }, [isNativeGoogleMode, parsedLat, parsedLng]);

  // Mode B: Clean Interactive OpenStreetMap Road & Village Map (Click anywhere to pin, 0 watermarks)
  useEffect(() => {
    if (!isOsmMode || !containerRef.current) return undefined;

    const map = L.map(containerRef.current, {
      center: [parsedLat, parsedLng],
      zoom: zoom || 15,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer(OSM_STREET_URL, {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const parcelCircle = L.circle([parsedLat, parsedLng], {
      radius: 80,
      color: '#15803d',
      weight: 2,
      dashArray: '6 4',
      fillColor: '#22c55e',
      fillOpacity: 0.16,
    }).addTo(map);
    circleRef.current = parcelCircle;

    const marker = L.marker([parsedLat, parsedLng], {
      draggable: true,
      icon: buildFarmPinIcon(surveyBadge),
    }).addTo(map);
    markerRef.current = marker;

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      parcelCircle.setLatLng(pos);
      setPinConfirmedUi(true);
      if (onPinMoveRef.current) {
        onPinMoveRef.current({
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng().toFixed(6)),
        });
      }
    });

    map.on('click', (e) => {
      const { lat: cLat, lng: cLng } = e.latlng;
      marker.setLatLng([cLat, cLng]);
      parcelCircle.setLatLng([cLat, cLng]);
      setPinConfirmedUi(true);
      if (onPinMoveRef.current) {
        onPinMoveRef.current({
          lat: Number(cLat.toFixed(6)),
          lng: Number(cLng.toFixed(6)),
        });
      }
    });

    mapInstanceRef.current = map;

    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOsmMode]);

  useEffect(() => {
    if (mapInstanceRef.current) {
      const t = setTimeout(() => mapInstanceRef.current?.invalidateSize(), 180);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [expanded]);

  useEffect(() => {
    if (!isOsmMode) return;
    const map = mapInstanceRef.current;
    const marker = markerRef.current;
    const circle = circleRef.current;
    if (!map || !marker || !circle) return;

    const cur = marker.getLatLng();
    const moved = Math.abs(cur.lat - parsedLat) > 0.00001 || Math.abs(cur.lng - parsedLng) > 0.00001;
    marker.setLatLng([parsedLat, parsedLng]);
    circle.setLatLng([parsedLat, parsedLng]);
    if (moved) {
      map.flyTo([parsedLat, parsedLng], zoom || map.getZoom(), { duration: 0.75 });
    }
  }, [isOsmMode, parsedLat, parsedLng, zoom]);

  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.setIcon(buildFarmPinIcon(surveyBadge));
    }
  }, [surveyBadge]);

  const handlePlaceSearch = async () => {
    const q = mapSearch.trim();
    if (q.length < 2) return;
    try {
      setSearchingPlace(true);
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

  // Official Google Maps Roadmap embed (t=m, no satellite)
  const googleEmbedSrc = `https://maps.google.com/maps?q=${parsedLat},${parsedLng}&ll=${parsedLat},${parsedLng}&z=${Math.min(17, Math.max(13, zoom || 15))}&t=m&hl=${lang === 'gu' ? 'gu' : 'en'}&ie=UTF8&output=embed`;

  return (
    <div className={`fsm-wrapper ${expanded ? 'expanded' : ''}`}>
      <div className="fsm-toolbar">
        <div className="fsm-mode-btns">
          {hasNativeGoogleSdk ? (
            <>
              <button
                type="button"
                className={`fsm-mode-btn ${mapMode === 'gmaps_hybrid' ? 'active' : ''}`}
                onClick={() => setMapMode('gmaps_hybrid')}
              >
                🛰️ {lang === 'gu' ? 'Google સેટેલાઇટ + ગામ નામ (પિન)' : 'Google Hybrid Satellite (Pin)'}
              </button>
              <button
                type="button"
                className={`fsm-mode-btn ${mapMode === 'gmaps_road' ? 'active' : ''}`}
                onClick={() => setMapMode('gmaps_road')}
              >
                🗺️ {lang === 'gu' ? 'Google રોડ મેપ (પિન)' : 'Google Road (Pin)'}
              </button>
            </>
          ) : (
            <button
              type="button"
              className={`fsm-mode-btn ${mapMode === 'osm_pin' ? 'active' : ''}`}
              onClick={() => setMapMode('osm_pin')}
            >
              📌 {lang === 'gu' ? 'ગામ & રોડ મેપ (ક્લિક પિન)' : 'Village Road Map (Click Pin)'}
            </button>
          )}

          <button
            type="button"
            className={`fsm-mode-btn ${mapMode === 'google_preview' ? 'active' : ''}`}
            onClick={() => setMapMode('google_preview')}
          >
            🌐 {lang === 'gu' ? 'Google Maps વ્યૂ' : 'Google Maps View'}
          </button>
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

      {/* In-Map Village / Road Search Bar */}
      <div className="fsm-search-bar">
        <input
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
              ? '🔍 ગામ, રસ્તો અથવા વિસ્તાર શોધો (દા.ત. વેરાડ ભાણવડ)...'
              : '🔍 Search village, road, or area (e.g. Verad Bhanvad)...'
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

      {isNativeGoogleMode ? (
        <div className="fsm-leaflet-stage">
          <div className="fsm-leaflet-banner">
            <span>
              {gmapsReady
                ? (lang === 'gu'
                    ? '👆 Google Maps પર જ્યાંથી પાક વેચવાનો છે ત્યાં ક્લિક કરી પિન કરો!'
                    : '👆 Click anywhere on Google Maps to pin where you are selling from!')
                : (lang === 'gu' ? '⏳ Google Maps લોડ થઈ રહ્યું છે...' : '⏳ Loading Google Maps...')}
            </span>
          </div>
          <div ref={gmapsContainerRef} className="fsm-map-canvas" />
        </div>
      ) : isGoogleEmbedMode ? (
        <div className="fsm-google-stage">
          <div className="fsm-google-tip-bar fsm-google-tip-top">
            <span>
              💡{' '}
              {hasNativeGoogleSdk
                ? (lang === 'gu' ? 'પિન ખસેડવા Google Maps પિન મોડ પર જાઓ:' : 'Switch to click-to-pin mode:')
                : (lang === 'gu'
                    ? 'આ Google Maps વ્યૂ છે — નવી જગ્યાએ પિન મારવા ક્લિક પિન મેપ ખોલો:'
                    : 'View-only Google Maps — switch to interactive map to drop a pin:')}
            </span>
            <button
              type="button"
              className="fsm-switch-pin-cta"
              onClick={() => setMapMode(hasNativeGoogleSdk ? 'gmaps_hybrid' : 'osm_pin')}
            >
              📌 {lang === 'gu' ? 'પિન મારવા પાછા જાઓ →' : 'Click-to-Pin Map →'}
            </button>
          </div>
          <iframe
            key={googleEmbedSrc}
            title={locationLabel || surveyBadge || 'Gujarat Google Map'}
            src={googleEmbedSrc}
            className="fsm-google-iframe"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="fsm-leaflet-stage">
          <div className="fsm-leaflet-banner">
            <span>
              {pinConfirmedUi
                ? (lang === 'gu'
                    ? '✅ પિન સેટ થઈ ગઈ! ગામ/તાલુકો/જિલ્લો અને રજિસ્ટર્ડ સર્વે નંબર અપડેટ થયા છે.'
                    : '✅ Location pinned! Village, district & registered parcel details synced.')
                : (lang === 'gu'
                    ? '👆 નકશામાં જ્યાંથી પાક વેચવાનો છે ત્યાં ૧ ક્લિક કરી પિન મારો — જમણી બાજુ Google Maps માં પણ જોઈ શકો છો.'
                    : '👆 Click anywhere on the map to pin where you are selling your crop.')}
            </span>
            <button
              type="button"
              className="fsm-switch-pin-cta secondary"
              onClick={() => setMapMode('google_preview')}
            >
              🌐 {lang === 'gu' ? 'Google Maps માં જુઓ' : 'View in Google Maps'}
            </button>
          </div>
          <div ref={containerRef} className="fsm-map-canvas" />
        </div>
      )}
    </div>
  );
};

export default FarmSurveyMap;
