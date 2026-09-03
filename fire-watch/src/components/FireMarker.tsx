import { memo } from "react";
import { CircleMarker, Popup } from "react-leaflet";
import { type FireDetection, normalizeConfidence, parseAcquiredAt, type ConfidenceBucket } from "../types/fire";

const CONFIDENCE_COLOR: Record<ConfidenceBucket, string> = {
  low: "#f9d65c",
  nominal: "#f4863a",
  high: "#e63946",
};

const CONFIDENCE_LABEL: Record<ConfidenceBucket, string> = {
  low: "Low",
  nominal: "Nominal",
  high: "High",
};

function radiusForFrp(frp: number): number {
  const MIN_RADIUS = 4;
  const MAX_RADIUS = 15;
  const scaled = Math.sqrt(Math.max(frp, 0)) * 1.6;
  return Math.min(MAX_RADIUS, Math.max(MIN_RADIUS, scaled));
}

function formatTime(fire: FireDetection): string {
  const date = parseAcquiredAt(fire);
  return `${date.toISOString().slice(0, 10)} · ${date.toISOString().slice(11, 16)} UTC`;
}

function formatRelativeTime(fire: FireDetection): string {
  const detectedAt = parseAcquiredAt(fire);
  const diffMs = Date.now() - detectedAt.getTime();
  const diffMinutes = Math.round(diffMs / 60_000);

  if (diffMinutes < 1) return "just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d ago`;
}

interface FireMarkerProps {
  fire: FireDetection;
}

function FireMarkerImpl({ fire }: FireMarkerProps) {
  const bucket = normalizeConfidence(fire.confidence);
  const color = CONFIDENCE_COLOR[bucket];
  const radius = radiusForFrp(fire.frp);

  return (
    <CircleMarker
      center={[fire.latitude, fire.longitude]}
      radius={radius}
      pathOptions={{
        color,
        fillColor: color,
        fillOpacity: 0.55,
        weight: 1,
        opacity: 0.9,
      }}
    >
      <Popup className="fw-popup">
        <div className="fw-popup-content">
          <div className="fw-popup-row fw-popup-heading">
            <span className="fw-dot" style={{ background: color }} />
            {CONFIDENCE_LABEL[bucket]} confidence
          </div>
          <dl className="fw-popup-grid">
            <dt>Detected</dt>
            <dd>
              {formatTime(fire)}
              <span className="fw-popup-relative"> ({formatRelativeTime(fire)})</span>
            </dd>
            <dt>Brightness</dt>
            <dd>{fire.brightness.toFixed(1)} K</dd>
            <dt>Radiative power</dt>
            <dd>{fire.frp.toFixed(1)} MW</dd>
            <dt>Location</dt>
            <dd>
              {fire.latitude.toFixed(4)}, {fire.longitude.toFixed(4)}
            </dd>
          </dl>
        </div>
      </Popup>
    </CircleMarker>
  );
}

// Fetches replace the whole `fires` array every time (new array reference,
// even if the underlying detections are identical) — plain React.memo's
// default shallow-compare would still see a "new" fire object each time.
// This custom comparator checks the actual field values instead, so a
// FireMarker whose real data hasn't changed skips re-rendering entirely.
function areEqual(prev: FireMarkerProps, next: FireMarkerProps): boolean {
  const a = prev.fire;
  const b = next.fire;
  return (
    a.latitude === b.latitude &&
    a.longitude === b.longitude &&
    a.acq_date === b.acq_date &&
    a.acq_time === b.acq_time &&
    a.brightness === b.brightness &&
    a.frp === b.frp &&
    a.confidence === b.confidence
  );
}

export const FireMarker = memo(FireMarkerImpl, areEqual);
