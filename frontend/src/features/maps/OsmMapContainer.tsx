import { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import { Crosshair, AlertTriangle, Loader2 } from 'lucide-react';
import type { GeoPoint, Temple } from '@/types/temple';
import { calculateStraightLineKm, formatCoordinates, buildOsmPinUrl } from '@/utils/geo';
import { formatStraightLineDistance } from '@/utils/format';

interface OsmMapContainerProps {
  temples: Temple[];
  selectedTempleId: string | null;
  activeTripIds: string[];
  userLocation: GeoPoint | null;
  routeCoordinates?: Array<[number, number]>;
  onSelectTemple: (templeId: string) => void;
}

function createTempleDivIcon(label: string, isSelected: boolean, tripOrder: number) {
  const bg = isSelected ? '#C49A45' : tripOrder >= 0 ? '#0B3328' : '#185C48';
  const fg = isSelected ? '#07221B' : '#FDFCF9';
  const border = isSelected ? '#FDFCF9' : tripOrder >= 0 ? '#EEDCA9' : '#FDFCF9';
  const size = isSelected ? 36 : tripOrder >= 0 ? 30 : 24;
  const content = tripOrder >= 0 ? `${tripOrder + 1}` : '●';

  return L.divIcon({
    className: 'temple-custom-marker',
    html: `<div title="${label}" style="
      width:${size}px;height:${size}px;
      background:${bg};color:${fg};
      border:2.5px solid ${border};
      border-radius:9999px;
      display:flex;align-items:center;justify-content:center;
      font-weight:700;font-size:${tripOrder >= 0 ? '12px' : '9px'};
      box-shadow:0 4px 12px rgba(7,34,27,0.35);
    ">${content}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function createUserDivIcon() {
  return L.divIcon({
    className: 'user-gps-marker',
    html: `<div title="Your location" style="
      width:18px;height:18px;
      background:#0284c7;
      border:3px solid #ffffff;
      border-radius:9999px;
      box-shadow:0 0 0 6px rgba(2,132,199,0.28);
    "></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function FitAndRecenterControl({
  points,
  userLocation,
}: {
  points: Array<[number, number]>;
  userLocation: GeoPoint | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (points.length === 0) return;
    const bounds = L.latLngBounds(points);
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
    }
  }, [map, points]);

  const handleRecenter = () => {
    if (userLocation) {
      map.flyTo([userLocation.latitude, userLocation.longitude], 13, { duration: 0.7 });
      return;
    }
    if (points.length > 0) {
      const bounds = L.latLngBounds(points);
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleRecenter}
      title="Recenter map"
      aria-label="Recenter map"
      className="z-[400] inline-flex h-9 w-9 items-center justify-center rounded-xl border border-ivory-300 bg-ivory-50 text-emerald-900 shadow-card hover:border-gold-500 hover:bg-ivory-100 transition-colors"
      style={{ position: 'absolute', top: '12px', right: '12px' }}
    >
      <Crosshair className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

/**
 * Interactive OpenStreetMap map powered by Leaflet + React Leaflet.
 * Honestly tracks tile loading and tile-server error states (never pretends tiles loaded on error).
 */
export function OsmMapContainer({
  temples,
  selectedTempleId,
  activeTripIds,
  userLocation,
  routeCoordinates,
  onSelectTemple,
}: OsmMapContainerProps) {
  const [tilesLoading, setTilesLoading] = useState(true);
  const [tileErrorCount, setTileErrorCount] = useState(0);

  const center: [number, number] = useMemo(() => {
    if (userLocation) return [userLocation.latitude, userLocation.longitude];
    return [11.34, 79.62];
  }, [userLocation]);

  const fitPoints = useMemo<Array<[number, number]>>(() => {
    if (routeCoordinates && routeCoordinates.length > 1) return routeCoordinates;
    const pts: Array<[number, number]> = temples.map((t) => [t.latitude, t.longitude]);
    if (userLocation) pts.push([userLocation.latitude, userLocation.longitude]);
    return pts;
  }, [temples, userLocation, routeCoordinates]);

  const sequenceGuide = useMemo<Array<[number, number]>>(() => {
    if (routeCoordinates && routeCoordinates.length > 1) return [];
    return activeTripIds
      .map((id) => temples.find((t) => t.id === id))
      .filter((t): t is Temple => Boolean(t))
      .map((t) => [t.latitude, t.longitude]);
  }, [activeTripIds, temples, routeCoordinates]);

  return (
    <div
      className="relative h-full min-h-[460px] w-full overflow-hidden rounded-2xl border border-ivory-300 shadow-card bg-ivory-200"
      aria-label="OpenStreetMap Interactive Temple Map"
    >
      {tilesLoading && tileErrorCount === 0 && (
        <div className="pointer-events-none absolute top-3 left-14 z-[400] inline-flex items-center gap-1.5 rounded-full bg-emerald-950/85 px-2.5 py-1 text-[10px] font-semibold text-gold-200">
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          Loading OpenStreetMap tiles…
        </div>
      )}

      {tileErrorCount > 0 && (
        <div
          role="alert"
          className="absolute top-3 left-14 right-14 z-[450] flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50/95 px-3 py-2 text-[11px] font-semibold text-amber-950 shadow"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>
            Map tiles failed to load ({tileErrorCount} tile error{tileErrorCount > 1 ? 's' : ''}).
            Check network connection or tile server availability.
          </span>
        </div>
      )}

      <MapContainer center={center} zoom={10} scrollWheelZoom={true} className="h-full w-full z-0">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
          eventHandlers={{
            loading: () => setTilesLoading(true),
            load: () => setTilesLoading(false),
            tileerror: () => {
              setTilesLoading(false);
              setTileErrorCount((c) => c + 1);
            },
          }}
        />

        {routeCoordinates && routeCoordinates.length > 1 && (
          <Polyline
            positions={routeCoordinates}
            pathOptions={{ color: '#0B3328', weight: 5, opacity: 0.92 }}
          />
        )}

        {sequenceGuide.length > 1 && (
          <Polyline
            positions={sequenceGuide}
            pathOptions={{ color: '#C49A45', weight: 3, dashArray: '6 8', opacity: 0.85 }}
          />
        )}

        {userLocation && (
          <Marker
            position={[userLocation.latitude, userLocation.longitude]}
            icon={createUserDivIcon()}
          >
            <Popup>
              <div className="text-xs space-y-1">
                <div className="font-bold text-emerald-950">
                  {userLocation.source === 'gps' ? 'Your GPS Location' : userLocation.label}
                </div>
                <div className="text-ink-500">
                  {formatCoordinates(userLocation.latitude, userLocation.longitude)}
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {temples.map((temple) => {
          const isSelected = temple.id === selectedTempleId;
          const tripOrder = activeTripIds.indexOf(temple.id);
          const straightKm = userLocation ? calculateStraightLineKm(userLocation, temple) : null;

          return (
            <Marker
              key={temple.id}
              position={[temple.latitude, temple.longitude]}
              icon={createTempleDivIcon(temple.name, isSelected, tripOrder)}
              eventHandlers={{
                click: () => onSelectTemple(temple.id),
              }}
            >
              <Popup>
                <div className="min-w-[180px] space-y-1 text-xs">
                  <div className="font-bold text-emerald-950 text-sm">{temple.name}</div>
                  <div className="text-ink-600">{temple.deity}</div>
                  <div className="text-[11px] text-ink-500">
                    {formatCoordinates(temple.latitude, temple.longitude)}
                  </div>
                  {straightKm !== null && (
                    <div className="font-semibold text-emerald-800">
                      {formatStraightLineDistance(straightKm)} straight-line
                    </div>
                  )}
                  <a
                    href={buildOsmPinUrl(temple)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block pt-1 font-semibold text-emerald-800 underline"
                  >
                    View on OpenStreetMap ↗
                  </a>
                </div>
              </Popup>
            </Marker>
          );
        })}

        <FitAndRecenterControl points={fitPoints} userLocation={userLocation} />
      </MapContainer>

      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-1.5 text-[10px] font-semibold">
        <span className="rounded-full bg-emerald-950/85 px-2.5 py-1 text-gold-200 backdrop-blur-sm">
          {routeCoordinates && routeCoordinates.length > 1
            ? '● Solid line: OSRM road route estimate'
            : '┄ Dashed line: Sequence guide (straight-line)'}
        </span>
      </div>
    </div>
  );
}
