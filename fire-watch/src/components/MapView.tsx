import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { LatLngBounds, LatLngExpression, Map as LeafletMap } from "leaflet";
import { useEffect, useRef } from "react";
import type { BoundingBox, FireDetection } from "../types/fire";
import { FireMarker } from "./FireMarker";
import { HeatLayer } from "./HeatLayer";

const DARK_TILE_URL = "https://maps.wikimedia.org/osm-intl/{z}/{x}/{y}.png";
const DARK_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, tiles by <a href="https://wikimediafoundation.org/wiki/Maps_Terms_of_Use">Wikimedia</a>';

const VIEWPORT_DEBOUNCE_MS = 700;

import { HEATMAP_THRESHOLD } from "../constants";

function boundsToBbox(bounds: LatLngBounds): BoundingBox {
  return [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()];
}

function ViewportWatcher({ onViewportChange }: { onViewportChange: (bbox: BoundingBox, zoom: number) => void }) {
  const map = useMap();
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    onViewportChange(boundsToBbox(map.getBounds()), map.getZoom());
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
      <ViewportWatcher onViewportChange={onViewportChange} />
      {fires.length > HEATMAP_THRESHOLD ? (
        <HeatLayer fires={fires} />
      ) : (
        fires.map((fire) => (
          // Dropped the array `index` from this key on purpose — see MapView's
          // git history / prior comment for why. Only matters in marker mode;
          // the heatmap above re-derives its own point array each render.
          <FireMarker key={`${fire.latitude}-${fire.longitude}-${fire.acq_date}-${fire.acq_time}-${fire.frp}`} fire={fire} />
        ))
      )}
    </MapContainer>
  );
}
