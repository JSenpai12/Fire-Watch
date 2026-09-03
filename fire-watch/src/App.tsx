import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";
import { MapView } from "./components/MapView";
import { ControlPanel } from "./components/ControlPanel";
import { Legend } from "./components/Legend";
import { LocationSearch } from "./components/LocationSearch";
import { fetchFires, FireFetchError } from "./api/fires";
import { computeFireStats } from "./utils/fireStats";
import { exportFires } from "./utils/export";
import { normalizeConfidence, type BoundingBox, type ConfidenceBucket, type DayRange, type FireDetection } from "./types/fire";
import { HEATMAP_THRESHOLD } from "./constants";
import "./App.css";

const INITIAL_CENTER: [number, number] = [8.05, 125.05];
const INITIAL_ZOOM = 9;
const MIN_FETCH_ZOOM = 6;
const SEARCH_FLY_ZOOM = 9;

type Status = "loading" | "error" | "empty" | "ready" | "zoomed-out";

export default function App() {
  const mapRef = useRef<LeafletMap>(null);
  const [days, setDays] = useState<DayRange>(3);
  const [bbox, setBbox] = useState<BoundingBox | null>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const [fires, setFires] = useState<FireDetection[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [confidenceFilter, setConfidenceFilter] = useState<Record<ConfidenceBucket, boolean>>({
    low: true,
    nominal: true,
    high: true,
  });

  const loadFires = useCallback(
    async (currentBbox: BoundingBox, signal: AbortSignal) => {
      setStatus("loading");
      setErrorMessage(null);
      try {
        const data = await fetchFires(currentBbox, days, signal);
        if (signal.aborted) return;
        setFires(data);
        setStatus(data.length === 0 ? "empty" : "ready");
        setLastUpdated(new Date());
      } catch (err) {
        if (signal.aborted) return;
        setFires([]);
        setStatus("error");
        setErrorMessage(err instanceof FireFetchError ? err.message : "Unexpected error while loading hotspot data.");
      }
    },
    [days],
  );

  useEffect(() => {
    if (bbox === null || zoom === null) return;
    if (zoom < MIN_FETCH_ZOOM) {
      setFires([]);
      setStatus("zoomed-out");
      return;
    }
    const controller = new AbortController();
    loadFires(bbox, controller.signal);
    return () => controller.abort();
  }, [loadFires, bbox, zoom, reloadToken]);

  const handleViewportChange = useCallback((newBbox: BoundingBox, newZoom: number) => {
    setBbox(newBbox);
    setZoom(newZoom);
  }, []);

  const handleToggleConfidence = useCallback((bucket: ConfidenceBucket) => {
    setConfidenceFilter((prev) => ({ ...prev, [bucket]: !prev[bucket] }));
  }, []);

  const visibleFires = useMemo(
    () => fires.filter((fire) => confidenceFilter[normalizeConfidence(fire.confidence)]),
    [fires, confidenceFilter],
  );

  const stats = useMemo(() => computeFireStats(visibleFires), [visibleFires]);

  const handleExport = useCallback(
    (format: "csv" | "geojson") => {
      exportFires(visibleFires, format);
    },
    [visibleFires],
  );

  const handleSelectLocation = useCallback((lat: number, lon: number) => {
    mapRef.current?.flyTo([lat, lon], SEARCH_FLY_ZOOM);
  }, []);

  return (
    <div className="fw-app">
      <MapView center={INITIAL_CENTER} zoom={INITIAL_ZOOM} fires={visibleFires} onViewportChange={handleViewportChange} mapRef={mapRef} />
      <LocationSearch onSelectLocation={handleSelectLocation} />
      <ControlPanel
        regionName="Current map view"
        days={days}
        onDaysChange={setDays}
        hotspotCount={visibleFires.length}
        status={status}
        errorMessage={errorMessage}
        lastUpdated={lastUpdated}
        onRetry={() => setReloadToken((t) => t + 1)}
        minFetchZoom={MIN_FETCH_ZOOM}
        confidenceFilter={confidenceFilter}
        onToggleConfidence={handleToggleConfidence}
        stats={stats}
        onExport={handleExport}
        canExport={visibleFires.length > 0}
        isHeatmapMode={visibleFires.length > HEATMAP_THRESHOLD}
      />
      <Legend />
    </div>
  );
}
