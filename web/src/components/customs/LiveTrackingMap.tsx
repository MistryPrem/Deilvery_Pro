import { useEffect, useRef, useState } from 'react';
import { LngLatBounds, Map, Marker, NavigationControl, Popup } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { DriverLocationDto } from '../../types';

export interface LiveTrackingMapProps {
  locations: DriverLocationDto[];
}

const DEFAULT_CENTER: [number, number] = [-97.7431, 30.2672];

export function LiveTrackingMap({ locations }: LiveTrackingMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const markersRef = useRef<Record<string, Marker>>({});
  const hasFittedInitialRef = useRef(false);
  const [mapError, setMapError] = useState(false);
  const [followLatest, setFollowLatest] = useState(false);

  const mapTilerKey = import.meta.env.VITE_MAPTILER_API_KEY;
  const styleUrl = mapTilerKey
    ? `https://api.maptiler.com/maps/streets-v2/style.json?key=${mapTilerKey}`
    : 'https://tiles.openfreemap.org/styles/liberty';

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    try {
      const map = new Map({
        container: containerRef.current,
        style: styleUrl,
        center: DEFAULT_CENTER,
        zoom: 11,
      });

      map.addControl(new NavigationControl(), 'top-right');
      mapRef.current = map;

      return () => {
        Object.values(markersRef.current).forEach((m) => m.remove());
        markersRef.current = {};
        map.remove();
        mapRef.current = null;
      };
    } catch {
      setMapError(true);
    }
  }, [styleUrl]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const activeIds = new Set(locations.map((l) => l.driverId));
    Object.entries(markersRef.current).forEach(([id, marker]) => {
      if (!activeIds.has(id)) {
        marker.remove();
        delete markersRef.current[id];
      }
    });

    locations.forEach((loc) => {
      const lngLat: [number, number] = [loc.longitude, loc.latitude];
      const existing = markersRef.current[loc.driverId];
      if (existing) {
        existing.setLngLat(lngLat);
      } else {
        const el = document.createElement('div');
        el.style.width = '18px';
        el.style.height = '18px';
        el.style.borderRadius = '50%';
        el.style.background = '#2563eb';
        el.style.border = '3px solid #ffffff';
        el.style.boxShadow = '0 2px 8px rgba(37, 99, 235, 0.6)';

        const popup = new Popup({ offset: 18 }).setText(
          `${loc.driverName} (${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)})`
        );

        const marker = new Marker({ element: el })
          .setLngLat(lngLat)
          .setPopup(popup)
          .addTo(map);
        markersRef.current[loc.driverId] = marker;
      }
    });

    if (locations.length > 0 && !hasFittedInitialRef.current) {
      hasFittedInitialRef.current = true;
      if (locations.length === 1) {
        map.flyTo({ center: [locations[0].longitude, locations[0].latitude], zoom: 13 });
      } else {
        const bounds = new LngLatBounds();
        locations.forEach((l) => bounds.extend([l.longitude, l.latitude]));
        map.fitBounds(bounds, { padding: 48, maxZoom: 14 });
      }
    } else if (followLatest && locations.length > 0) {
      const latest = locations[locations.length - 1];
      map.flyTo({ center: [latest.longitude, latest.latitude], zoom: 13, essential: true });
    }
  }, [locations, followLatest]);

  if (mapError) {
    return (
      <div style={{
        height: '300px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.12)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '0.85rem',
      }}>
        Interactive WebGL map unavailable in this browser — showing live GPS coordinate stream below.
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.12)' }}>
      <div ref={containerRef} style={{ width: '100%', height: '320px' }} />
      <button
        type="button"
        onClick={() => setFollowLatest((f) => !f)}
        style={{
          position: 'absolute', top: '10px', left: '10px',
          background: followLatest ? '#2563eb' : 'rgba(15, 23, 42, 0.85)',
          color: '#ffffff', border: '1px solid rgba(255,255,255,0.2)',
          borderRadius: '6px', padding: '5px 10px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer',
        }}
      >
        {followLatest ? 'Following Latest Ping' : 'Follow Latest'}
      </button>
      <div style={{
        position: 'absolute', bottom: '8px', left: '8px',
        background: 'rgba(15, 23, 42, 0.8)', color: '#cbd5e1', fontSize: '0.7rem',
        padding: '3px 8px', borderRadius: '6px', pointerEvents: 'none',
      }}>
        {mapTilerKey ? '© MapTiler © OpenStreetMap contributors' : 'OpenFreeMap (Free) • © OpenStreetMap contributors'}
      </div>
    </div>
  );
}
