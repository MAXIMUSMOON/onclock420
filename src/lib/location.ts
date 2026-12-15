import { haversine } from "@/lib/geo";
import { useStore } from "@/lib/store";

export function primeLocation() {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    useStore.getState().setGpsStatus("unavailable");
    return Promise.resolve(false);
  }
  useStore.getState().setGpsStatus("searching");
  return new Promise<boolean>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const fence = useStore.getState().settings.fence;
        const distanceM = fence
          ? haversine(pos.coords.latitude, pos.coords.longitude, fence.lat, fence.lng)
          : null;
        useStore.getState().setGpsFix({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          distanceM,
        });
        resolve(true);
      },
      (err) => {
        const code = typeof err === "object" && err && "code" in err ? Number(err.code) : 0;
        useStore.getState().setGpsStatus(code === 1 ? "denied" : "unavailable");
        resolve(false);
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  });
}
