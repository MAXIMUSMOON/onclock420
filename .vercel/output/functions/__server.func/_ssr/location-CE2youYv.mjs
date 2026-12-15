import { M as useStore, y as haversine } from "./ui-CBDtkGIa.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/location-CE2youYv.js
function primeLocation() {
	if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
		useStore.getState().setGpsStatus("unavailable");
		return Promise.resolve(false);
	}
	useStore.getState().setGpsStatus("searching");
	return new Promise((resolve) => {
		navigator.geolocation.getCurrentPosition((pos) => {
			const fence = useStore.getState().settings.fence;
			const distanceM = fence ? haversine(pos.coords.latitude, pos.coords.longitude, fence.lat, fence.lng) : null;
			useStore.getState().setGpsFix({
				lat: pos.coords.latitude,
				lng: pos.coords.longitude,
				accuracy: pos.coords.accuracy,
				distanceM
			});
			resolve(true);
		}, (err) => {
			const code = typeof err === "object" && err && "code" in err ? Number(err.code) : 0;
			useStore.getState().setGpsStatus(code === 1 ? "denied" : "unavailable");
			resolve(false);
		}, {
			enableHighAccuracy: true,
			timeout: 15e3,
			maximumAge: 0
		});
	});
}
//#endregion
export { primeLocation as t };
