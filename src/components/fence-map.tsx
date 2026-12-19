import { useEffect, useMemo, useRef, useState } from "react";
import { formatDistance } from "@/lib/geo";
import type { Fence, Gps } from "@/lib/store";

const TILE = 256;

function lonToTile(lon: number, zoom: number) {
  return ((lon + 180) / 360) * 2 ** zoom;
}

function latToTile(lat: number, zoom: number) {
  const rad = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * 2 ** zoom;
}

function metersPerPixel(lat: number, zoom: number) {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;
}

function zoomForRadius(lat: number, radiusM: number, mapPx: number) {
  const targetPx = Math.max(72, mapPx * 0.34);
  const needed = radiusM / targetPx;
  const raw = Math.log2((156543.03392 * Math.cos((lat * Math.PI) / 180)) / needed);
  return Math.min(19, Math.max(14, Math.round(raw)));
}

export function FenceMap({ fence, gps }: { fence: Fence; gps: Gps }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 320, h: 240 });
  const distance = gps.status === "watching" ? gps.distanceM : null;

  useEffect(() => {
    const node = frameRef.current;
    if (!node) return;
    const update = () => {
      const rect = node.getBoundingClientRect();
      setSize({ w: Math.max(240, Math.round(rect.width)), h: Math.max(220, Math.round(rect.height)) });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const zoom = zoomForRadius(fence.lat, fence.radiusM, Math.min(size.w, size.h));
  const tiles = useMemo(() => {
    const centerX = lonToTile(fence.lng, zoom) * TILE;
    const centerY = latToTile(fence.lat, zoom) * TILE;
    const left = centerX - size.w / 2;
    const top = centerY - size.h / 2;
    const minX = Math.floor(left / TILE);
    const maxX = Math.floor((left + size.w) / TILE);
    const minY = Math.floor(top / TILE);
    const maxY = Math.floor((top + size.h) / TILE);
    const maxTile = 2 ** zoom;
    const items: { key: string; src: string; x: number; y: number }[] = [];
    for (let ty = minY; ty <= maxY; ty += 1) {
      if (ty < 0 || ty >= maxTile) continue;
      for (let tx = minX; tx <= maxX; tx += 1) {
        const wrappedX = ((tx % maxTile) + maxTile) % maxTile;
        items.push({
          key: `${zoom}-${wrappedX}-${ty}`,
          src: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`,
          x: tx * TILE - left,
          y: ty * TILE - top,
        });
      }
    }
    return items;
  }, [fence.lat, fence.lng, size.h, size.w, zoom]);

  const radiusPx = fence.radiusM / metersPerPixel(fence.lat, zoom);
  let you: { x: number; y: number } | null = null;
  if (gps.lat != null && gps.lng != null && gps.status === "watching") {
    const mPerPx = metersPerPixel(fence.lat, zoom);
    const mLat = 111_320;
    const mLng = 111_320 * Math.cos((fence.lat * Math.PI) / 180);
    you = {
      x: size.w / 2 + ((gps.lng - fence.lng) * mLng) / mPerPx,
      y: size.h / 2 - ((gps.lat - fence.lat) * mLat) / mPerPx,
    };
  }

  return (
    <figure className="mt-3">
      <div
        ref={frameRef}
        className="relative h-60 w-full overflow-hidden rounded-xl border-2 border-border bg-bg"
        role="img"
        aria-label={`Map of the store circle, ${formatDistance(fence.radiusM)} radius`}
      >
        {tiles.map((tile) => (
          <img
            key={tile.key}
            src={tile.src}
            alt=""
            draggable={false}
            className="absolute max-w-none"
            style={{ left: tile.x, top: tile.y, width: TILE, height: TILE }}
          />
        ))}
        <div
          className="pointer-events-none absolute rounded-full border-2 border-cyan bg-cyan/20"
          style={{
            width: radiusPx * 2,
            height: radiusPx * 2,
            left: size.w / 2 - radiusPx,
            top: size.h / 2 - radiusPx,
          }}
        />
        <div
          className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-fg"
          style={{ left: size.w / 2, top: size.h / 2 }}
        />
        {you ? (
          <div
            className="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-orange"
            style={{ left: you.x, top: you.y }}
          />
        ) : null}
      </div>
      <figcaption className="mt-2 text-center text-sm text-muted">
        {distance == null
          ? `Circle radius ${formatDistance(fence.radiusM)}. Your dot appears once location has a fix.`
          : distance <= fence.radiusM
            ? `${formatDistance(fence.radiusM - distance)} inside the circle`
            : `${formatDistance(distance - fence.radiusM)} past the edge`}
        {gps.accuracy != null && gps.status === "watching" ? ` · fix ± ${formatDistance(gps.accuracy)}` : ""}
        <span className="mt-1 block text-xs">Map data © OpenStreetMap</span>
      </figcaption>
    </figure>
  );
}
