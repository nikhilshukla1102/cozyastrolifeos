import { validCoordinates, type Birthplace } from '../astro/birthplace';

export interface PlaceSuggestion {
  label: string;
  resolve: () => Promise<Birthplace>;
}

export function pinnedPlace(latitude: number, longitude: number): Birthplace {
  const placeName = validCoordinates(latitude, longitude)
    ? `Pin (${latitude.toFixed(6)}° · ${longitude.toFixed(6)}°)`
    : '';
  return { placeName, latitude, longitude };
}

export function coordinateQuery(query: string): Birthplace | null {
  const pair = query.match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/);
  if (!pair) return null;
  const latitude = Number(pair[1]);
  const longitude = Number(pair[2]);
  return validCoordinates(latitude, longitude) ? pinnedPlace(latitude, longitude) : null;
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: Partial<Record<'name' | 'housenumber' | 'street' | 'district' | 'city' | 'state' | 'country', string>>;
}

export async function searchOpenPlaces(query: string, signal: AbortSignal): Promise<PlaceSuggestion[]> {
  const url = new URL(import.meta.env.VITE_PHOTON_URL || 'https://photon.komoot.io/api/');
  url.search = new URLSearchParams({ q: query, limit: '6', lang: 'en' }).toString();
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Place search unavailable');
  const { features }: { features: PhotonFeature[] } = await response.json();
  return features.flatMap(({ geometry, properties: p }) => {
    // GeoJSON is longitude first. The profile and both map components use latitude first.
    const [longitude, latitude] = geometry.coordinates;
    const street = [p.housenumber, p.street].filter(Boolean).join(' ');
    const label = [...new Set([p.name, street, p.district, p.city, p.state, p.country].filter(Boolean))].join(', ');
    if (!label || !validCoordinates(latitude, longitude)) return [];
    return [{ label, resolve: async () => ({ placeName: label, latitude, longitude }) }];
  });
}

export async function searchGooglePlaces(
  library: google.maps.PlacesLibrary,
  input: string,
  sessionToken: google.maps.places.AutocompleteSessionToken,
): Promise<PlaceSuggestion[]> {
  const { suggestions } = await library.AutocompleteSuggestion.fetchAutocompleteSuggestions({ input, sessionToken });
  return suggestions.flatMap(({ placePrediction }) => {
    if (!placePrediction) return [];
    const label = placePrediction.text.text;
    return [{
      label,
      resolve: async () => {
        const place = placePrediction.toPlace();
        await place.fetchFields({ fields: ['location'] });
        if (!place.location) throw new Error('Missing coordinates');
        return { placeName: label, latitude: place.location.lat(), longitude: place.location.lng() };
      },
    }];
  });
}
