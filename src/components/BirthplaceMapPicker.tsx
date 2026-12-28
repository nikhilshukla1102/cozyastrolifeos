import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Globe, MapPin, Search } from 'lucide-react';
import { DEFAULT_CITIES } from '../astro/constants';

export interface SelectedBirthplace {
  placeName: string;
  latitude: number;
  longitude: number;
  utcOffsetMinutes: number;
  timezoneId: string;
  timezoneLabel: string;
}

interface BirthplaceMapPickerProps {
  value: SelectedBirthplace;
  birthDate: string;
  birthTime: string;
  onChange: (next: SelectedBirthplace) => void;
}

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

interface InnerPickerProps extends BirthplaceMapPickerProps {
  onQuotaFallback?: () => void;
}

async function resolveTimezoneFromServer(
  lat: number,
  lng: number,
  birthDate: string,
  birthTime: string
): Promise<{ totalOffsetMinutes: number; timeZoneId: string; timeZoneName: string } | null> {
  try {
    const [y, m, d] = birthDate.split('-').map(Number);
    const [hh, mm] = (birthTime || '12:00').split(':').map(Number);
    const approxEpochSec = Math.floor(Date.UTC(y || 2000, (m || 1) - 1, d || 1, hh || 12, mm || 0) / 1000);
    const res = await fetch(
      `/api/timezone?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&timestamp=${approxEpochSec}`
    );
    if (res.status === 429) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      return null;
    }
    if (!res.ok) return null;
    const data = (await res.json()) as {
      status?: string;
      totalOffsetMinutes?: number;
      timeZoneId?: string;
      timeZoneName?: string;
    };
    if (data.status !== 'OK' || typeof data.totalOffsetMinutes !== 'number') return null;
    return {
      totalOffsetMinutes: data.totalOffsetMinutes,
      timeZoneId: data.timeZoneId || 'UTC',
      timeZoneName: data.timeZoneName || 'UTC',
    };
  } catch {
    return null;
  }
}

const GooglePlacesAndMapInner: React.FC<InnerPickerProps> = ({
  value,
  birthDate,
  birthTime,
  onChange,
}) => {
  const placesLib = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [tzStatus, setTzStatus] = useState<string>('');
  const [retryTick, setRetryTick] = useState(0);

  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastKeyRef = useRef<string | null>(null);

  const trimmed = query.trim();

  // Debounced Places API (New) AutocompleteSuggestion with session token reuse
  useEffect(() => {
    if (!placesLib) return;
    if (trimmed.length < 2) {
      lastKeyRef.current = null;
      setSuggestions([]);
      setSearchError(null);
      setIsLoading(false);
      return;
    }

    const requestKey = `${trimmed}::${retryTick}`;
    if (lastKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      lastKeyRef.current = requestKey;
      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }
      setIsLoading(true);
      setSearchError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        includedPrimaryTypes: ['locality', 'administrative_area_level_3', 'political'],
      })
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res.suggestions || []);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          setSuggestions([]);
          setIsLoading(false);
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429') || msg.includes('OVER_QUERY_LIMIT')) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setSearchError('Could not load location suggestions. You can still click the map or enter coordinates.');
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (!completed && lastKeyRef.current === requestKey) {
        lastKeyRef.current = null;
      }
    };
  }, [placesLib, trimmed, retryTick]);

  const applyCoordinates = useCallback(
    async (placeName: string, lat: number, lng: number) => {
      setTzStatus('Resolving historical timezone…');
      const tz = await resolveTimezoneFromServer(lat, lng, birthDate, birthTime);
      if (tz) {
        const sign = tz.totalOffsetMinutes >= 0 ? '+' : '-';
        const abs = Math.abs(tz.totalOffsetMinutes);
        const h = String(Math.floor(abs / 60)).padStart(2, '0');
        const m = String(abs % 60).padStart(2, '0');
        onChange({
          placeName,
          latitude: Number(lat.toFixed(4)),
          longitude: Number(lng.toFixed(4)),
          utcOffsetMinutes: tz.totalOffsetMinutes,
          timezoneId: tz.timeZoneId,
          timezoneLabel: `${tz.timeZoneName} (UTC${sign}${h}:${m})`,
        });
        setTzStatus(`Timezone resolved: ${tz.timeZoneId} (UTC${sign}${h}:${m})`);
      } else {
        onChange({
          ...value,
          placeName,
          latitude: Number(lat.toFixed(4)),
          longitude: Number(lng.toFixed(4)),
        });
        setTzStatus('Coordinates updated — verify historical UTC offset below.');
      }
    },
    [birthDate, birthTime, onChange, value]
  );

  const handleSelectPrediction = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    const pred = suggestion.placePrediction;
    if (!pred) return;
    try {
      const place = pred.toPlace();
      await place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] });
      const loc = place.location;
      if (loc) {
        const label = place.formattedAddress || place.displayName || pred.text.text;
        await applyCoordinates(label, loc.lat(), loc.lng());
      }
      setQuery('');
      setSuggestions([]);
      sessionTokenRef.current = null;
      lastKeyRef.current = null;
    } catch (err) {
      console.error('Place fetchFields error:', err);
      setSearchError('Unable to fetch place details. Please retry or click the map.');
    }
  };

  return (
    <div className="space-y-3">
      {/* Search bar using Places API (New) */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#7C7166] dark:text-[#A1968C] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search birthplace city with Google Maps Places…"
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#26211D]/12 dark:border-[#F3EEE7]/12 bg-[#F7F4EE] dark:bg-[#16131D] text-sm text-[#26211D] dark:text-[#F3EEE7] placeholder:text-[#7C7166] dark:placeholder:text-[#A1968C] focus:outline-none focus:border-[#A87332] dark:focus:border-[#E0B46E] transition-colors"
        />
        {isLoading && (
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-mono text-[#7C7166] dark:text-[#A1968C]">
            Searching…
          </span>
        )}
        {suggestions.length > 0 && (
          <ul className="absolute z-30 mt-1.5 w-full rounded-2xl border border-[#26211D]/10 dark:border-[#F3EEE7]/10 bg-[#FFFDF9] dark:bg-[#1F1B29] shadow-[0_18px_40px_-14px_rgba(42,34,26,0.18)] overflow-hidden">
            {suggestions.map((s) => {
              const pred = s.placePrediction;
              if (!pred) return null;
              return (
                <li key={pred.placeId || pred.text.text}>
                  <button
                    type="button"
                    onClick={() => void handleSelectPrediction(s)}
                    className="w-full text-left px-3.5 py-2.5 text-sm text-[#26211D] dark:text-[#F3EEE7] hover:bg-[#EFEAE0] dark:hover:bg-[#282235] flex items-center gap-2.5 transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#A87332] dark:text-[#E0B46E] shrink-0" />
                    <span className="truncate">{pred.text.text}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {searchError && (
        <div className="flex items-center justify-between text-xs text-[#9E5238] dark:text-[#E6A082]">
          <span>{searchError}</span>
          <button
            type="button"
            onClick={() => {
              lastKeyRef.current = null;
              setRetryTick((t) => t + 1);
            }}
            className="underline ml-2 font-medium"
          >
            Retry
          </button>
        </div>
      )}

      {/* Interactive Google Map with explicit height (CF2) & DEMO_MAP_ID (CF9) */}
      <div className="h-[220px] w-full rounded-[22px] overflow-hidden border border-[#26211D]/10 dark:border-[#F3EEE7]/10 shadow-inner">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          defaultCenter={{ lat: value.latitude, lng: value.longitude }}
          defaultZoom={9}
          gestureHandling="greedy"
          disableDefaultUI
          zoomControl
          onClick={(e) => {
            const ll = e.detail.latLng;
            if (ll) {
              void applyCoordinates(
                `Pin (${ll.lat.toFixed(3)}°, ${ll.lng.toFixed(3)}°)`,
                ll.lat,
                ll.lng
              );
            }
          }}
        >
          <MapPanSync lat={value.latitude} lng={value.longitude} />
          <AdvancedMarker position={{ lat: value.latitude, lng: value.longitude }} title={value.placeName}>
            <Pin background="#A87332" borderColor="#3D325A" glyphColor="#FFFDF9" />
          </AdvancedMarker>
        </GoogleMap>
      </div>

      {tzStatus && <p className="text-[11px] font-mono text-[#7C7166] dark:text-[#A1968C]">{tzStatus}</p>}
    </div>
  );
};

const MapPanSync: React.FC<{ lat: number; lng: number }> = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    map.panTo({ lat, lng });
  }, [map, lat, lng]);
  return null;
};

/**
 * Birthplace selector integrating Google Maps Platform (@vis.gl/react-google-maps)
 * plus curated global presets and explicit coordinate / UTC offset controls.
 */
export const BirthplaceMapPicker: React.FC<BirthplaceMapPickerProps> = (props) => {
  const { value, onChange } = props;

  return (
    <div className="space-y-3">
      {MAPS_API_KEY ? (
        <APIProvider apiKey={MAPS_API_KEY} libraries={['places', 'marker']} language="en" region="US">
          <GooglePlacesAndMapInner {...props} />
        </APIProvider>
      ) : (
        <div className="rounded-2xl border border-[#26211D]/10 dark:border-[#F3EEE7]/10 bg-[#F6EDE0] dark:bg-[#2A231E] p-4 flex items-center gap-3 text-xs text-[#584E45] dark:text-[#CEC5BB]">
          <Globe className="w-5 h-5 text-[#A87332] dark:text-[#E0B46E] shrink-0" />
          <span>
            Select a preset city below or enter exact latitude, longitude, and historical UTC offset directly.
          </span>
        </div>
      )}

      {/* Curated birthplace presets (offline-ready zero-cost) */}
      <div className="flex flex-wrap gap-1.5">
        {DEFAULT_CITIES.slice(0, 6).map((city) => {
          const active = value.placeName === city.name;
          return (
            <button
              key={city.name}
              type="button"
              onClick={() =>
                onChange({
                  placeName: city.name,
                  latitude: city.latitude,
                  longitude: city.longitude,
                  utcOffsetMinutes: city.utcOffsetMinutes,
                  timezoneId: city.timezoneId,
                  timezoneLabel: city.timezoneLabel,
                })
              }
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap ${
                active
                  ? 'border-[#3D325A] dark:border-[#E0B46E] bg-[#3D325A] dark:bg-[#E0B46E] text-[#FFFDF9] dark:text-[#16131D]'
                  : 'border-[#26211D]/10 dark:border-[#F3EEE7]/12 bg-[#F7F4EE] dark:bg-[#282235] text-[#584E45] dark:text-[#CEC5BB] hover:border-[#A87332]/50 dark:hover:border-[#E0B46E]/50'
              }`}
            >
              {city.name.split(',')[0]}
            </button>
          );
        })}
      </div>

      {/* Explicit coordinate & historical UTC offset fields (never silently guessed!) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <label className="block">
          <span className="block text-[11px] font-medium text-[#7C7166] dark:text-[#A1968C] mb-1">Latitude (°)</span>
          <input
            type="number"
            step="0.0001"
            min={-90}
            max={90}
            value={value.latitude}
            onChange={(e) => onChange({ ...value, latitude: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-2xl border border-[#26211D]/12 dark:border-[#F3EEE7]/12 bg-[#F7F4EE] dark:bg-[#16131D] text-xs font-mono text-[#26211D] dark:text-[#F3EEE7] focus:outline-none focus:border-[#A87332] dark:focus:border-[#E0B46E]"
          />
        </label>
        <label className="block">
          <span className="block text-[11px] font-medium text-[#7C7166] dark:text-[#A1968C] mb-1">Longitude (°)</span>
          <input
            type="number"
            step="0.0001"
            min={-180}
            max={180}
            value={value.longitude}
            onChange={(e) => onChange({ ...value, longitude: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-2xl border border-[#26211D]/12 dark:border-[#F3EEE7]/12 bg-[#F7F4EE] dark:bg-[#16131D] text-xs font-mono text-[#26211D] dark:text-[#F3EEE7] focus:outline-none focus:border-[#A87332] dark:focus:border-[#E0B46E]"
          />
        </label>
        <label className="block">
          <span className="block text-[11px] font-medium text-[#7C7166] dark:text-[#A1968C] mb-1">UTC Offset (min)</span>
          <input
            type="number"
            step="15"
            min={-720}
            max={840}
            value={value.utcOffsetMinutes}
            onChange={(e) =>
              onChange({
                ...value,
                utcOffsetMinutes: Number(e.target.value),
                timezoneLabel: `Manual (UTC${Number(e.target.value) >= 0 ? '+' : ''}${(Number(e.target.value) / 60).toFixed(2)}h)`,
              })
            }
            className="w-full px-3 py-2 rounded-2xl border border-[#26211D]/12 dark:border-[#F3EEE7]/12 bg-[#F7F4EE] dark:bg-[#16131D] text-xs font-mono text-[#26211D] dark:text-[#F3EEE7] focus:outline-none focus:border-[#A87332] dark:focus:border-[#E0B46E]"
          />
        </label>
      </div>
    </div>
  );
};
