import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  APIProvider, AdvancedMarker, Map as GoogleMap, Pin, useApiLoadingStatus, useMap, useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { LoaderCircle, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { DEFAULT_CITIES } from '../astro/constants';
import { validCoordinates, type Birthplace, type birthplaceTimezone } from '../astro/birthplace';
import {
  coordinateQuery, pinnedPlace, searchGooglePlaces, searchOpenPlaces, type PlaceSuggestion,
} from './birthplaceSearch';
import type { BirthplaceMapProps } from './OpenBirthplaceMap';

const OpenBirthplaceMap = lazy(() => import('./OpenBirthplaceMap'));
const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim();

interface BirthplaceMapPickerProps {
  value: Birthplace;
  zone: ReturnType<typeof birthplaceTimezone>;
  onChange: (next: Birthplace) => void;
  onChoosingChange: (choosing: boolean) => void;
}

export function BirthplaceMapPicker(props: BirthplaceMapPickerProps) {
  if (!MAPS_API_KEY) return <Picker {...props} />;
  return (
    <APIProvider apiKey={MAPS_API_KEY} libraries={['places', 'marker']} language="en">
      <Picker {...props} />
    </APIProvider>
  );
}

function GoogleCamera({ latitude, longitude, zoom }: Omit<BirthplaceMapProps, 'onPin'>) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    map.panTo({ lat: latitude, lng: longitude });
    if (zoom !== undefined) map.setZoom(zoom);
  }, [map, latitude, longitude, zoom]);
  return null;
}

function GoogleBirthplaceMap({ latitude, longitude, zoom, onPin }: BirthplaceMapProps) {
  const position = { lat: latitude, lng: longitude };
  return (
    <GoogleMap
      mapId="DEMO_MAP_ID"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      defaultCenter={position}
      defaultZoom={zoom ?? 12}
      gestureHandling="cooperative"
      disableDefaultUI
      zoomControl
      onClick={({ detail }) => {
        if (detail.latLng) onPin(detail.latLng.lat, detail.latLng.lng);
      }}
    >
      <GoogleCamera latitude={latitude} longitude={longitude} zoom={zoom} />
      <AdvancedMarker position={position} draggable title="Drag to set birthplace"
        onDragEnd={({ latLng }) => { if (latLng) onPin(latLng.lat(), latLng.lng()); }}>
        <Pin background="#A87332" borderColor="#3D325A" glyphColor="#FFFDF9" />
      </AdvancedMarker>
    </GoogleMap>
  );
}

const fieldStyle = 'w-full rounded-2xl border border-[var(--border-hairline)] bg-[#F7F4EE] dark:bg-[#16131D] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-warm)]';

function Picker({ value, zone, onChange, onChoosingChange }: BirthplaceMapPickerProps) {
  const places = useMapsLibrary('places');
  const status = useApiLoadingStatus();
  const [fallback, setFallback] = useState(false);
  const googleEnabled = Boolean(MAPS_API_KEY) && !fallback && status !== 'FAILED' && status !== 'AUTH_FAILURE';
  const [zoom, setZoom] = useState<number | undefined>(12);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [busy, setBusy] = useState<'search' | 'details' | 'location' | null>(null);
  const [message, setMessage] = useState('');
  const [retry, setRetry] = useState(0);
  const token = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const request = useRef(0);
  const choosing = Boolean(query.trim() || busy);
  const valid = validCoordinates(value.latitude, value.longitude);

  useEffect(() => {
    onChoosingChange(choosing);
  }, [choosing, onChoosingChange]);

  useEffect(() => {
    return () => {
      request.current++;
      onChoosingChange(false);
    };
  }, [onChoosingChange]);

  useEffect(() => {
    if (!googleEnabled) return;
    const switchMap = () => setFallback(true);
    window.addEventListener('gmp-quota-exceeded', switchMap);
    const timer = !places ? window.setTimeout(switchMap, 8000) : undefined;
    return () => {
      window.removeEventListener('gmp-quota-exceeded', switchMap);
      window.clearTimeout(timer);
    };
  }, [googleEnabled, places]);

  useEffect(() => {
    if (!googleEnabled || (busy !== 'search' && busy !== 'details')) return;
    const timer = window.setTimeout(() => {
      request.current++;
      setFallback(true);
      setSuggestions([]);
      setBusy(null);
    }, 10000);
    return () => window.clearTimeout(timer);
  }, [googleEnabled, busy]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2 || (googleEnabled && !places)) return;
    const controller = new AbortController();
    const id = ++request.current;
    const timer = window.setTimeout(async () => {
      if (id !== request.current) return;
      setBusy('search');
      const timeout = !googleEnabled ? window.setTimeout(() => controller.abort(), 10000) : undefined;
      try {
        const point = coordinateQuery(trimmed);
        let results: PlaceSuggestion[];
        if (point) {
          results = [{ label: point.placeName, resolve: async () => point }];
        } else if (googleEnabled && places) {
          token.current ??= new places.AutocompleteSessionToken();
          results = await searchGooglePlaces(places, trimmed, token.current);
        } else {
          results = await searchOpenPlaces(trimmed, controller.signal);
        }
        if (id !== request.current || controller.signal.aborted) return;
        setSuggestions(results);
        setMessage(results.length ? '' : 'No results. Add a city or drop a pin on the map.');
      } catch {
        if (id !== request.current) return;
        if (googleEnabled) setFallback(true);
        else setMessage('Search is unavailable. Try again, drop a pin or enter coordinates.');
      } finally {
        window.clearTimeout(timeout);
        if (id === request.current) setBusy(null);
      }
    }, 400);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, googleEnabled, places, retry]);

  function resetSearch(text = '') {
    // Device location and Google place details can finish after another selection.
    request.current++;
    setQuery(text);
    setSuggestions([]);
    setMessage('');
    setBusy(null);
    if (!text) token.current = null;
  }

  function select(place: Birthplace, nextZoom?: number) {
    resetSearch();
    setZoom(nextZoom);
    onChange(place);
  }

  async function selectSuggestion(suggestion: PlaceSuggestion) {
    const id = ++request.current;
    setBusy('details');
    token.current = null;
    try {
      const place = await suggestion.resolve();
      if (id === request.current) select(place, 16);
    } catch {
      if (id !== request.current) return;
      setBusy(null);
      setSuggestions([]);
      if (googleEnabled) setFallback(true);
      else setMessage('Could not load this location. Try a different address or drop a pin.');
    }
  }

  function locate() {
    resetSearch();
    if (!window.isSecureContext || !navigator.geolocation) {
      setMessage('Device location needs HTTPS and a supported browser. Search or drop a pin instead.');
      return;
    }
    const id = request.current;
    setBusy('location');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (id !== request.current) return;
        select(pinnedPlace(coords.latitude, coords.longitude), 17);
        setMessage(`Device accuracy is about ${Math.ceil(coords.accuracy)} m. Adjust the pin to your birthplace.`);
      },
      error => {
        if (id !== request.current) return;
        setBusy(null);
        setMessage(error.code === 1
          ? 'Location permission denied. Allow access in your browser, search or drop a pin.'
          : 'Could not get your location. Try again, search or drop a pin.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  }

  const MapView = googleEnabled ? GoogleBirthplaceMap : OpenBirthplaceMap;
  return (
    <div className="space-y-3 text-[var(--text-secondary)]">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="text-xs font-semibold">Birthplace &amp; timezone</span>
        <button type="button" onClick={locate} disabled={busy === 'location'}
          className="inline-flex min-h-9 px-2.5 items-center gap-1.5 rounded-full text-xs font-semibold text-[var(--accent)] bg-[var(--tone-lavender)] border border-[var(--border-hairline)] cursor-pointer">
          {busy === 'location' ? <LoaderCircle className="size-4 animate-spin" /> : <LocateFixed className="size-4" />}
          Use my location
        </button>
      </div>
      <div className="relative">
        <div className="relative">
          <Search className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search birthplace"
            autoComplete="off"
            value={query}
            placeholder="Search address, hospital or city"
            onChange={event => resetSearch(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Escape' && query) {
                event.preventDefault();
                resetSearch();
              }
              if (event.key === 'Enter') {
                event.preventDefault();
                if (suggestions.length) void selectSuggestion(suggestions[0]);
                else setRetry(count => count + 1);
              }
            }}
            className={`${fieldStyle} pl-10 pr-9 py-2.5 text-sm`}
          />
          {query && (
            <button type="button" aria-label="Clear search" onClick={() => resetSearch()}
              className="absolute right-1 top-1/2 -translate-y-1/2 p-2">
              <X className="size-4" />
            </button>
          )}
        </div>
        {suggestions.length > 0 && (
          <ul aria-label="Matching birthplaces" className="absolute z-30 mt-1.5 max-h-52 overflow-y-auto w-full rounded-2xl border border-[var(--border-hairline)] bg-[#FFFDF9] dark:bg-[#1F1B29] shadow-xl">
            {suggestions.map((suggestion, index) => (
              <li key={index}>
                <button type="button" onClick={() => void selectSuggestion(suggestion)}
                  className="w-full text-left px-3.5 py-2.5 text-sm text-[var(--text-primary)] hover:bg-[var(--tone-lavender)] flex items-center gap-2.5">
                  <MapPin className="size-4 text-[var(--accent-warm)] shrink-0" />
                  {suggestion.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p role="status" className="text-xs">
        {busy === 'location' ? 'Getting your current location…'
          : busy === 'details' ? 'Loading location…'
          : busy === 'search' ? 'Searching…'
          : message || (query.trim() ? 'Choose a result or clear the search to keep the current pin.'
            : 'Tap the map or drag the pin to set your exact birthplace.')}
        {message && query.trim() && (
          <button className="ml-2 underline" type="button" onClick={() => setRetry(count => count + 1)}>Retry</button>
        )}
      </p>

      <div className="relative isolate h-[240px] w-full rounded-[22px] overflow-hidden border border-[var(--border-hairline)] bg-[var(--surface-subtle)]">
        {valid ? (
          <Suspense fallback={<p className="p-4 text-xs">Loading map…</p>}>
            <MapView latitude={value.latitude} longitude={value.longitude} zoom={zoom}
              onPin={(lat, lng) => select(pinnedPlace(lat, lng))} />
          </Suspense>
        ) : (
          <p className="p-4 text-xs">Enter a valid latitude and longitude to show the map.</p>
        )}
      </div>

      <div className="flex items-start gap-2 text-xs">
        <MapPin className="size-4 text-[var(--accent-warm)] shrink-0" />
        <div className="min-w-0">
          <p className="font-semibold break-words">{value.placeName || 'No location selected'}</p>
          <p className="mt-1 text-[var(--text-muted)]">
            {zone.timezoneLabel}
            {value.manualOffset !== undefined && (
              <button type="button" className="ml-2 underline" onClick={() => onChange({ ...value, manualOffset: undefined })}>
                Use automatic offset
              </button>
            )}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {DEFAULT_CITIES.slice(0, 6).map(city => {
          const active = value.placeName === city.name;
          return (
            <button
              key={city.name}
              type="button"
              aria-pressed={active}
              onClick={() => select({ placeName: city.name, latitude: city.latitude, longitude: city.longitude }, 12)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap ${
                active
                  ? 'border-[#3D325A] dark:border-[#E0B46E] bg-[#3D325A] dark:bg-[#E0B46E] text-[#FFFDF9] dark:text-[#16131D]'
                  : 'border-[var(--border-hairline)] bg-[#F7F4EE] dark:bg-[#282235] hover:border-[var(--accent-warm)]'
              }`}
            >
              {city.name.split(',')[0]}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {(['latitude', 'longitude'] as const).map(field => {
          const latitude = field === 'latitude';
          const limit = latitude ? 90 : 180;
          return (
            <label key={field} className="text-[11px] font-medium">
              {latitude ? 'Latitude (°)' : 'Longitude (°)'}
              <input
                type="number" required step="any" min={-limit} max={limit}
                value={Number.isFinite(value[field]) ? value[field] : ''}
                onChange={event => {
                  const number = event.target.valueAsNumber;
                  select(pinnedPlace(latitude ? number : value.latitude, latitude ? value.longitude : number), 16);
                }}
                className={`${fieldStyle} px-3 py-2 mt-1 text-xs font-mono`}
              />
            </label>
          );
        })}
        <label className="text-[11px] font-medium col-span-2 sm:col-span-1">
          UTC offset (min)
          <input
            type="number" required step={1} min={-720} max={840}
            value={Number.isFinite(zone.utcOffsetMinutes) ? zone.utcOffsetMinutes : ''}
            onChange={event => onChange({ ...value, manualOffset: event.target.valueAsNumber })}
            className={`${fieldStyle} px-3 py-2 mt-1 text-xs font-mono`}
          />
        </label>
      </div>
    </div>
  );
}
