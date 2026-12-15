import { formatDistance } from "@/lib/geo";
import type { Fence, Gps } from "@/lib/store";

export function FenceSketch({ fence, gps }: { fence: Fence; gps: Gps }) {
  const distance = gps.status === "watching" ? gps.distanceM : null;
  const viewM = Math.max(fence.radiusM * 1.45, (distance ?? 0) * 1.2, fence.radiusM + 40);
  const scale = 78 / viewM;
  const radius = fence.radiusM * scale;
  let dot: { x: number; y: number } | null = null;
  if (gps.lat != null && gps.lng != null && gps.status === "watching") {
    const mLat = 111_320;
    const mLng = 111_320 * Math.cos((fence.lat * Math.PI) / 180);
    const dx = (gps.lng - fence.lng) * mLng;
    const dy = (gps.lat - fence.lat) * mLat;
    let x = 100 + dx * scale;
    let y = 100 - dy * scale;
    const vx = x - 100;
    const vy = y - 100;
    const mag = Math.hypot(vx, vy);
    if (mag > 90) {
      x = 100 + (vx / mag) * 90;
      y = 100 + (vy / mag) * 90;
    }
    dot = { x, y };
  }

  return (
    <figure className="mt-3">
      <svg viewBox="0 0 200 200" className="mx-auto h-44 w-full max-w-56 text-fg" role="img" aria-label="Store circle and your position">
        <circle cx="100" cy="100" r={radius} className="fill-surface-2 stroke-muted" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="3" className="fill-fg" />
        {dot ? <circle cx={dot.x} cy={dot.y} r="5" className="fill-accent stroke-bg" strokeWidth="2" /> : null}
      </svg>
      <figcaption className="text-center text-sm text-muted">
        {distance == null
          ? "The dot appears once location has a fix."
          : distance <= fence.radiusM
            ? `${formatDistance(fence.radiusM - distance)} inside the circle`
            : `${formatDistance(distance - fence.radiusM)} past the edge`}
        {gps.accuracy != null && gps.status === "watching"
          ? ` · fix ± ${formatDistance(gps.accuracy)}`
          : ""}
      </figcaption>
    </figure>
  );
}
