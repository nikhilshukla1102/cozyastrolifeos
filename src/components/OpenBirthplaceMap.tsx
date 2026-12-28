import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { validCoordinates } from '../astro/birthplace';

const tileUrl = import.meta.env.VITE_OSM_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

const pin = L.divIcon({
  className: '',
  html: '<div class="size-7 rotate-[-45deg] rounded-full rounded-bl-none border-2 border-white bg-[#3D3160] shadow-lg grid place-items-center"><span class="size-2.5 rounded-full bg-[#E4B872]"></span></div>',
  iconSize: [28, 28],
  iconAnchor: [14, 33],
});

export interface BirthplaceMapProps {
  latitude: number;
  longitude: number;
  zoom?: number;
  onPin: (latitude: number, longitude: number) => void;
}

export default function OpenBirthplaceMap({ latitude, longitude, zoom, onPin }: BirthplaceMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const layers = useRef<{ map: L.Map; marker: L.Marker; tiles: L.TileLayer } | null>(null);
  const onMove = useRef(onPin);
  const [tileError, setTileError] = useState(false);

  useEffect(() => { onMove.current = onPin; }, [onPin]);

  useEffect(() => {
    const element = container.current!;
    const map = L.map(element, { minZoom: 2, maxZoom: 19, scrollWheelZoom: false });
    const tiles = L.tileLayer(tileUrl, {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);
    tiles.on('tileerror', () => setTileError(true));
    tiles.on('tileload', () => setTileError(false));

    function select(position: L.LatLng) {
      const { lat, lng } = position.wrap();
      onMove.current(lat, lng);
    }
    const marker = L.marker([0, 0], { icon: pin, draggable: true, autoPan: true, title: 'Drag to set birthplace' });
    map.on('click', event => select(event.latlng));
    marker.on('dragend', () => select(marker.getLatLng()));
    layers.current = { map, marker, tiles };

    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(element);
    return () => {
      resize.disconnect();
      map.remove();
      layers.current = null;
    };
  }, []);

  useEffect(() => {
    if (!layers.current || !validCoordinates(latitude, longitude)) return;
    const { map, marker } = layers.current;
    const updatePosition = () => {
      map.setView([latitude, longitude], zoom ?? map.getZoom() ?? 12, { animate: false });
      marker.setLatLng([latitude, longitude]).addTo(map);
    };
    // Don't request a new set of tiles for each digit while entering coordinates.
    // A tap or drag has no zoom override and should move the pin immediately.
    if (zoom === undefined || !map.hasLayer(marker)) {
      updatePosition();
      return;
    }
    const timer = window.setTimeout(updatePosition, 200);
    return () => window.clearTimeout(timer);
  }, [latitude, longitude, zoom]);

  return (
    <>
      <div ref={container} className="h-full w-full" aria-label="Birthplace map" />
      {tileError && (
        <div role="status" className="absolute top-2 right-2 z-[1100] max-w-[75%] rounded-xl bg-[var(--surface-strong)] px-3 py-2 text-xs shadow">
          Map tiles unavailable.
          <button type="button" className="ml-2 underline" onClick={() => layers.current?.tiles.redraw()}>Retry</button>
        </div>
      )}
    </>
  );
}
