import { useEffect, useState } from "react";
import { classify, haversine } from "@/lib/geo";
import { openSegment, openShift, useStore } from "@/lib/store";

export function useShiftTracker() {
  const [watchKey, setWatchKey] = useState(0);

  useEffect(() => {
    const onHide = () => {
      useStore.getState().markBackground();
    };
    const onShow = () => {
      setWatchKey((key) => key + 1);
      useStore.getState().resumeFromBackground();
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") onHide();
      else onShow();
    };
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("freeze", onHide);
    document.addEventListener("resume", onShow);
    document.addEventListener("pagehide", onHide);
    document.addEventListener("pageshow", onShow);
    useStore.getState().resumeFromBackground();
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("freeze", onHide);
      document.removeEventListener("resume", onShow);
      document.removeEventListener("pagehide", onHide);
      document.removeEventListener("pageshow", onShow);
    };
  }, []);

  useEffect(() => {
    if (!navigator.permissions?.query) return;
    let dead = false;
    let status: PermissionStatus | null = null;
    const apply = () => {
      if (dead || !status) return;
      const current = useStore.getState().gps.status;
      if (status.state === "denied" && current !== "watching") {
        useStore.getState().setGpsStatus("denied");
      }
    };
    navigator.permissions
      .query({ name: "geolocation" })
      .then((permission) => {
        status = permission;
        permission.onchange = apply;
        apply();
      })
      .catch(() => {});
    return () => {
      dead = true;
      if (status) status.onchange = null;
    };
  }, []);

  const shiftId = useStore((state) => openShift(state.shifts)?.id ?? null);
  const fence = useStore((state) => state.settings.fence);

  useEffect(() => {
    if (!shiftId) {
      useStore.getState().setWakeLock(false);
      return;
    }
    let released = false;
    let sentinel: WakeLockSentinel | null = null;
    const request = async () => {
      if (released || document.visibilityState !== "visible" || !("wakeLock" in navigator)) {
        useStore.getState().setWakeLock(false);
        return;
      }
      try {
        sentinel = await navigator.wakeLock.request("screen");
        useStore.getState().setWakeLock(true);
        sentinel.addEventListener("release", () => {
          if (!released) useStore.getState().setWakeLock(false);
        });
      } catch {
        useStore.getState().setWakeLock(false);
      }
    };
    void request();
    const onVis = () => {
      if (document.visibilityState === "visible") void request();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      released = true;
      document.removeEventListener("visibilitychange", onVis);
      void sentinel?.release();
    };
  }, [shiftId]);

  const lat = fence?.lat;
  const lng = fence?.lng;
  const radiusM = fence?.radiusM;

  useEffect(() => {
    const spot = useStore.getState().settings.fence;
    if (!shiftId || !spot) return;
    if (!("geolocation" in navigator)) {
      useStore.getState().setGpsStatus("unavailable");
      return;
    }
    let cancelled = false;
    let candidate: { zone: "store" | "drive"; since: number } | null = null;

    const watch = navigator.geolocation.watchPosition(
      (pos) => {
        if (cancelled) return;
        const distanceM = haversine(pos.coords.latitude, pos.coords.longitude, spot.lat, spot.lng);
        useStore.getState().setGpsFix({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          distanceM,
        });
        if (useStore.getState().override) return;
        const zone = classify(distanceM, pos.coords.accuracy, spot.radiusM);
        if (!zone) return;
        const current = openSegment(openShift(useStore.getState().shifts))?.zone;
        if (!current || current === zone) {
          candidate = null;
          return;
        }
        const clear =
          zone === "store"
            ? distanceM + pos.coords.accuracy < spot.radiusM * 0.55
            : distanceM - pos.coords.accuracy > spot.radiusM * 1.7;
        const now = Date.now();
        if (clear) {
          useStore.getState().setZone(zone, "gps");
          candidate = null;
          return;
        }
        if (!candidate || candidate.zone !== zone) candidate = { zone, since: now };
        else if (now - candidate.since > 20_000) {
          useStore.getState().setZone(zone, "gps");
          candidate = null;
        }
      },
      (err) => {
        if (cancelled) return;
        if (err.code === err.PERMISSION_DENIED) {
          useStore.getState().setGpsStatus("denied");
          return;
        }
        if (err.code === err.TIMEOUT) return;
        useStore.getState().setGpsStatus("unavailable");
      },
      { enableHighAccuracy: true, maximumAge: 15_000, timeout: 30_000 },
    );

    return () => {
      cancelled = true;
      navigator.geolocation.clearWatch(watch);
    };
  }, [shiftId, lat, lng, radiusM, watchKey]);
}

export function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
}
