import { normalizeConfidence, type ConfidenceBucket, type FireDetection } from "../types/fire";

export interface FireStats {
  avgBrightness: number;
  avgFrp: number;
  counts: Record<ConfidenceBucket, number>;
}

/** Aggregate a list of detections into summary stats. Returns null for an empty list. */
export function computeFireStats(fires: FireDetection[]): FireStats | null {
  if (fires.length === 0) return null;

  const counts: Record<ConfidenceBucket, number> = { low: 0, nominal: 0, high: 0 };
  let brightnessSum = 0;
  let frpSum = 0;

  for (const fire of fires) {
    counts[normalizeConfidence(fire.confidence)] += 1;
    brightnessSum += fire.brightness;
    frpSum += fire.frp;
  }

  return {
    avgBrightness: brightnessSum / fires.length,
    avgFrp: frpSum / fires.length,
    counts,
  };
}
