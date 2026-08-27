import { MapContainer, TileLayer, ZoomControl, useMap, useMapEvents } from "react-leaflet";
import type { LatLngBounds, LatLngExpression, Map as LeafletMap } from "leaflet";
import { useEffect, useRef } from "react";
import type { BoundingBox, FireDetection } from "../types/fire";
import { FireMarker } from "./FireMarker";

// Wikimedia's "osm-intl" tiles — same OSM data as before, but rendered with
// international/English place names instead of the local script or
// language. Free, no API key or signup required.
const DARK_TILE_URL = "https://maps.wikimedia.org/osm-intl/{z}/{x}/{y}.png";
const DARK_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, tiles by <a href="https://wikimediafoundation.org/wiki/Maps_Terms_of_Use">Wikimedia</a>';

// How long to wait after panning/zooming stops before refetching. Debounced
// so a scroll-zoom gesture or a fast drag doesn't fire a dozen requests —
// FIRMS enforces a 5000-transactions/10-minute cap on each MAP_KEY.
const VIEWPORT_DEBOUNCE_MS = 450;

function boundsToBbox(bounds: LatLngBounds): BoundingBox {
  return [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()];
}

/**
 * Invisible helper component (renders nothing) that reports the map's
 * current viewport — bbox AND zoom level — once on mount, and again after
 * every pan/zoom gesture settles. Zoom is reported separately from bbox so
 * the parent can decide whether the current zoom is even worth fetching for
 * (see MIN_FETCH_ZOOM in App.tsx) before it has to look at the bbox at all.
 */
function ViewportWatcher({ onViewportChange }: { onViewportChange: (bbox: BoundingBox, zoom: number) => void }) {
  const map = useMap();
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    // Report the real initial viewport once Leaflet has laid out the map,
    // rather than relying on a hand-picked approximate bbox.
    onViewportChange(boundsToBbox(map.getBounds()), map.getZoom());
    // Only ever runs once, on mount — map instance is stable for the component's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useMapEvents({
    moveend: () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
      debounceRef.current = window.setTimeout(() => {
        onViewportChange(boundsToBbox(map.getBounds()), map.getZoom());
      }, VIEWPORT_DEBOUNCE_MS);
    },
  });

  return null;
}

interface MapViewProps {
  center: LatLngExpression;
  zoom: number;
  fires: FireDetection[];
  onViewportChange: (bbox: BoundingBox, zoom: number) => void;
  mapRef?: React.RefObject<LeafletMap>;
}

export function MapView({ center, zoom, fires, onViewportChange, mapRef }: MapViewProps) {
  return (
    <MapContainer
      ref={mapRef}
      center={center}
      zoom={zoom}
      minZoom={4}
      maxZoom={14}
      className="fw-map"
      preferCanvas
      attributionControl={true}
      zoomControl={false}
    >
      <TileLayer url={DARK_TILE_URL} attribution={DARK_TILE_ATTRIBUTION} maxZoom={19} />
      <ZoomControl position="bottomright" />
      <ViewportWatcher onViewportChange={onViewportChange} />
      {fires.map((fire, index) => (
        // FIRMS detections don't carry a stable unique id, so key on the
        // coordinate + acquisition time, which is unique in practice.
        <FireMarker key={`${fire.latitude}-${fire.longitude}-${fire.acq_date}-${fire.acq_time}-${index}`} fire={fire} />
      ))}
    </MapContainer>
  );
}
