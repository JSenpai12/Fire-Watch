import type { ConfidenceBucket, DayRange } from "../types/fire";
import type { FireStats } from "../utils/fireStats";

const DAY_OPTIONS: DayRange[] = [1, 3, 5];
const CONFIDENCE_OPTIONS: ConfidenceBucket[] = ["low", "nominal", "high"];
const CONFIDENCE_LABEL: Record<ConfidenceBucket, string> = { low: "Low", nominal: "Nominal", high: "High" };
const CONFIDENCE_COLOR: Record<ConfidenceBucket, string> = { low: "#f9d65c", nominal: "#f4863a", high: "#e63946" };

type Status = "loading" | "error" | "empty" | "ready" | "zoomed-out";

interface ControlPanelProps {
  regionName: string;
  days: DayRange;
  onDaysChange: (days: DayRange) => void;
  hotspotCount: number;
  status: Status;
  errorMessage: string | null;
  lastUpdated: Date | null;
  onRetry: () => void;
  minFetchZoom: number;
  confidenceFilter: Record<ConfidenceBucket, boolean>;
  onToggleConfidence: (bucket: ConfidenceBucket) => void;
  stats: FireStats | null;
  onExport: (format: "csv" | "geojson") => void;
  canExport: boolean;
  isHeatmapMode: boolean;
}

export function ControlPanel({
  regionName,
  days,
  onDaysChange,
  hotspotCount,
  status,
  errorMessage,
  lastUpdated,
  onRetry,
  minFetchZoom,
  confidenceFilter,
  onToggleConfidence,
  stats,
  onExport,
  canExport,
  isHeatmapMode,
}: ControlPanelProps) {
  return (
    <div className="fw-panel">
      <div className="fw-panel-header">
        <span className="fw-status-dot" data-status={status} />
        <div>
          <div className="fw-eyebrow">Fire Watch</div>
          <div className="fw-region">{regionName}</div>
        </div>
      </div>

      <div className="fw-panel-section">
        <div className="fw-label">Detection window</div>
        <div className="fw-toggle-group" role="group" aria-label="Day range">
          {DAY_OPTIONS.map((option) => (
            <button key={option} type="button" className="fw-toggle" data-active={option === days} onClick={() => onDaysChange(option)}>
              {option}d
            </button>
          ))}
        </div>
      </div>

      <div className="fw-panel-section">
        <div className="fw-label">Confidence</div>
        <div className="fw-filter-group" role="group" aria-label="Confidence filter">
          {CONFIDENCE_OPTIONS.map((bucket) => (
            <button
              key={bucket}
              type="button"
              className="fw-filter-chip"
              data-active={confidenceFilter[bucket]}
              onClick={() => onToggleConfidence(bucket)}
              aria-pressed={confidenceFilter[bucket]}
            >
              <span className="fw-swatch" style={{ background: CONFIDENCE_COLOR[bucket] }} />
              {CONFIDENCE_LABEL[bucket]}
            </button>
          ))}
        </div>
      </div>

      <div className="fw-panel-section">
        <div className="fw-label">Hotspots in view</div>
        {status === "loading" ? (
          <div className="fw-stat fw-stat-loading">
            <span className="fw-scan" />
            scanning
          </div>
        ) : status === "error" || status === "zoomed-out" ? (
          <div className="fw-stat fw-stat-error">—</div>
        ) : (
          <div className="fw-stat">{hotspotCount.toLocaleString()}</div>
        )}
        {isHeatmapMode && status === "ready" && (
          <div className="fw-heatmap-note">Showing density heatmap — zoom in to see individual detections</div>
        )}
      </div>

      {stats && (
        <div className="fw-panel-section">
          <div className="fw-label">Summary</div>
          <dl className="fw-stats-grid">
            <dt>Avg. brightness</dt>
            <dd>{stats.avgBrightness.toFixed(1)} K</dd>
            <dt>Avg. radiative power</dt>
            <dd>{stats.avgFrp.toFixed(1)} MW</dd>
            <dt>High confidence</dt>
            <dd>{stats.counts.high}</dd>
          </dl>
        </div>
      )}

      {canExport && (
        <div className="fw-panel-section">
          <div className="fw-label">Export</div>
          <div className="fw-export-group">
            <button type="button" className="fw-export-btn" onClick={() => onExport("csv")}>
              CSV
            </button>
            <button type="button" className="fw-export-btn" onClick={() => onExport("geojson")}>
              GeoJSON
            </button>
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="fw-alert" role="alert">
          <div className="fw-alert-title">Data feed interrupted</div>
          <p>{errorMessage ?? "Something went wrong fetching hotspot data."}</p>
          <button type="button" className="fw-retry" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}

      {status === "empty" && (
        <div className="fw-alert fw-alert-quiet">
          <div className="fw-alert-title">No hotspots detected</div>
          <p>
            No active fires in this area for the last {days} day{days > 1 ? "s" : ""}.
          </p>
        </div>
      )}

      {status === "zoomed-out" && (
        <div className="fw-alert fw-alert-quiet">
          <div className="fw-alert-title">Zoom in to view hotspots</div>
          <p>This view is too wide to scan efficiently. Zoom in past level {minFetchZoom} to load detections for this area.</p>
        </div>
      )}

      <div className="fw-panel-footer">{lastUpdated ? <>Updated {lastUpdated.toISOString().slice(11, 19)} UTC</> : <>Not yet synced</>}</div>
    </div>
  );
}
