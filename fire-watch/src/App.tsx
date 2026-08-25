import { useCallback, useEffect, useState } from "react";
import { MapView } from "./components/MapView";
import { ControlPanel } from "./components/ControlPanel";
import { Legend } from "./components/Legend";
import { fetchFires, FireFetchError } from "./api/fires";
import type { BoundingBox, DayRange, FireDetection } from "./types/fire";
import "./App.css";

// Initial camera position only — Bukidnon province, Northern Mindanao,
// Philippines. The ACTUAL query area now tracks the live map viewport (see
// `bbox` state below), so this is just where the map opens, not a fixed
// monitoring boundary anymore.
const INITIAL_CENTER: [number, number] = [8.05, 125.05];
const INITIAL_ZOOM = 9;

type Status = "loading" | "error" | "empty" | "ready";

export default function App() {
  const [days, setDays] = useState<DayRange>(3);
  const [bbox, setBbox] = useState<BoundingBox | null>(null);
  const [fires, setFires] = useState<FireDetection[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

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
    if (bbox === null) return;
    const controller = new AbortController();
    loadFires(bbox, controller.signal);
    return () => controller.abort();
  }, [loadFires, bbox, reloadToken]);

  return (
    <div className="fw-app">
      <MapView center={INITIAL_CENTER} zoom={INITIAL_ZOOM} fires={fires} onBoundsChange={setBbox} />

      <ControlPanel
        regionName="Current map view"
        days={days}
        onDaysChange={setDays}
        hotspotCount={fires.length}
        status={status}
        errorMessage={errorMessage}
        lastUpdated={lastUpdated}
        onRetry={() => setReloadToken((t) => t + 1)}
      />

      <Legend />
    </div>
  );
}
