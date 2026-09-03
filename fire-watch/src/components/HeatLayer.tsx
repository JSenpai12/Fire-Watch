import { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet.heat";
import type { FireDetection } from "../types/fire";

interface HeatLayerProps {
  fires: FireDetection[];
}

/**
 * Density heatmap, used in place of individual FireMarkers when the
 * detection count is too high to render as separate shapes without lag
 * (see HEATMAP_THRESHOLD in MapView.tsx). Trades per-point popups for the
 * ability to show tens of thousands of detections smoothly — which also
 * happens to answer the more useful question at that zoom level anyway:
 * "where is fire activity concentrated," not "what exactly is this one dot."
 */
export function HeatLayer({ fires }: HeatLayerProps) {
  const map = useMap();

  useEffect(() => {
    if (fires.length === 0) return;

    // Weight each point by its fire radiative power so intense fires stand
    // out in the heatmap, not just raw point density. Reduce (not spread)
    // to stay safe with very large arrays.
    const maxFrp = fires.reduce((max, f) => Math.max(max, f.frp), 1);
    const points: L.HeatLatLngTuple[] = fires.map((fire) => [
      fire.latitude,
      fire.longitude,
      Math.min(1, fire.frp / maxFrp) * 0.8 + 0.2, // keep a visible floor even for low-FRP points
    ]);

    const heatLayer = L.heatLayer(points, {
      radius: 14,
      blur: 18,
      maxZoom: 12,
      gradient: {
        0.2: "#f9d65c",
        0.5: "#f4863a",
        1.0: "#e63946",
      },
    });

    heatLayer.addTo(map);

    return () => {
      map.removeLayer(heatLayer);
    };
  }, [map, fires]);

  return null;
}
