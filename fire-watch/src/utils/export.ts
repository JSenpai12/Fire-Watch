import type { FireDetection } from "../types/fire";

const CSV_COLUMNS: (keyof FireDetection)[] = [
  "latitude",
  "longitude",
  "brightness",
  "confidence",
  "acq_date",
  "acq_time",
  "frp",
];

function toCsv(fires: FireDetection[]): string {
  const header = CSV_COLUMNS.join(",");
  const rows = fires.map((fire) => CSV_COLUMNS.map((col) => String(fire[col])).join(","));
  return [header, ...rows].join("\n");
}

function toGeoJson(fires: FireDetection[]): string {
  const featureCollection = {
    type: "FeatureCollection",
    features: fires.map((fire) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [fire.longitude, fire.latitude],
      },
      properties: {
        brightness: fire.brightness,
        confidence: fire.confidence,
        acq_date: fire.acq_date,
        acq_time: fire.acq_time,
        frp: fire.frp,
      },
    })),
  };
  return JSON.stringify(featureCollection, null, 2);
}

function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportFires(fires: FireDetection[], format: "csv" | "geojson"): void {
  const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  if (format === "csv") {
    downloadFile(`fire-watch-${timestamp}.csv`, toCsv(fires), "text/csv");
  } else {
    downloadFile(`fire-watch-${timestamp}.geojson`, toGeoJson(fires), "application/geo+json");
  }
}
