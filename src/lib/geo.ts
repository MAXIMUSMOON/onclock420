export type Zone = "store" | "drive";

const FEET_PER_METER = 3.28084;

/** 150 ft, in meters. Same factor formatRadius uses, so the label reads 150 ft. */
export const DEFAULT_RADIUS_M = 150 / FEET_PER_METER;
export const MIN_RADIUS_FT = 10;
export const MAX_RADIUS_FT = 300;
export const MIN_RADIUS_M = MIN_RADIUS_FT / FEET_PER_METER;
export const MAX_RADIUS_M = MAX_RADIUS_FT / FEET_PER_METER;

export function clampRadiusM(meters: number) {
  if (!Number.isFinite(meters)) return DEFAULT_RADIUS_M;
  return Math.min(MAX_RADIUS_M, Math.max(MIN_RADIUS_M, meters));
}

export function radiusFeet(meters: number) {
  return Math.min(MAX_RADIUS_FT, Math.max(MIN_RADIUS_FT, Math.round(clampRadiusM(meters) * FEET_PER_METER)));
}

export function feetToRadiusM(feet: number) {
  return clampRadiusM(feet / FEET_PER_METER);
}

export function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6_371_000;
  const p = Math.PI / 180;
  const dLat = (lat2 - lat1) * p;
  const dLon = (lon2 - lon1) * p;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * p) * Math.cos(lat2 * p) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Confident zone, or null when the fix is too fuzzy to switch rates. */
export function classify(distanceM: number, accuracy: number, radiusM: number): Zone | null {
  const acc = Number.isFinite(accuracy) ? Math.max(0, accuracy) : radiusM;
  if (distanceM + acc < radiusM * 0.95) return "store";
  if (distanceM - acc > radiusM * 1.08) return "drive";
  if (acc <= radiusM * 0.45) return distanceM <= radiusM ? "store" : "drive";
  return null;
}

export function formatDistance(meters: number) {
  const feet = meters * FEET_PER_METER;
  if (feet < 1000) return `${Math.round(feet)} ft`;
  const miles = meters / 1609.344;
  if (miles < 10) return `${miles.toFixed(1)} mi`;
  return `${Math.round(miles)} mi`;
}

export function formatRadius(meters: number) {
  const feet = Math.round(meters * FEET_PER_METER);
  return `${Math.round(meters)} m · about ${feet} ft`;
}
