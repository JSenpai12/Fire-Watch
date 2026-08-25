import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { LatLngBounds, LatLngExpression } from "leaflet";
import { useEffect, useRef } from "react";
import type { BoundingBox, FireDetection } from "../types/fire";
import { FireMarker } from "./FireMarker";

const DARK_TILE_URL = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
const DARK_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

const VIEWPORT_DEBOUNCE_MS = 450;

function boundsToBbox(bounds: LatLngBounds): BoundingBox {
  return [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()];
}

function ViewportWatcher({ onBoundsChange }: { onBoundsChange: (bbox: BoundingBox) => void }) {
  const map = useMap();
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    onBoundsChange(boundsToBbox(map.getBounds()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useMapEvents({
    moveend: () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
      debounceRef.current = window.setTimeout(() => {
        onBoundsChange(boundsToBbox(map.getBounds()));
      }, VIEWPORT_DEBOUNCE_MS);
    },
  });

  return null;
}

interface MapViewProps {
  center: LatLngExpression;
  zoom: number;
  fires: FireDetection[];
  onBoundsChange: (bbox: BoundingBox) => void;
}

export function MapView({ center, zoom, fires, onBoundsChange }: MapViewProps) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      minZoom={4}
      maxZoom={14}
      className="fw-map"
      preferCanvas
      attributionControl={true}
    >
      <TileLayer url={DARK_TILE_URL} attribution={DARK_TILE_ATTRIBUTION} subdomains="abcd" maxZoom={20} />
      <ViewportWatcher onBoundsChange={onBoundsChange} />
      {fires.map((fire, index) => (
        <FireMarker key={`${fire.latitude}-${fire.longitude}-${fire.acq_date}-${fire.acq_time}-${index}`} fire={fire} />
      ))}
    </MapContainer>
  );
}
