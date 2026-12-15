import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/places-CMhi9h06.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var FAIL = "Couldn't search just now. Drop a pin from where you're standing instead.";
function photonLabel(props) {
	if (!props) return "";
	const street = [props.housenumber, props.street].filter(Boolean).join(" ");
	const place = [props.city, props.state].filter(Boolean).join(", ");
	return [
		props.name,
		street,
		place
	].filter(Boolean).join(" · ");
}
async function fromPhoton(query) {
	const url = new URL("https://photon.komoot.io/api/");
	url.searchParams.set("q", query);
	url.searchParams.set("limit", "6");
	url.searchParams.set("lat", "32.516");
	url.searchParams.set("lon", "-93.732");
	const res = await fetch(url, {
		headers: {
			Accept: "application/json",
			"User-Agent": "Lotline/1.0"
		},
		signal: AbortSignal.timeout(8e3)
	});
	if (!res.ok) return [];
	return ((await res.json()).features ?? []).map((feature, index) => {
		const [lng, lat] = feature.geometry?.coordinates ?? [];
		if (lat == null || lng == null) return null;
		const label = photonLabel(feature.properties);
		if (!label) return null;
		return {
			id: `p-${index}-${lat.toFixed(5)}`,
			label,
			lat,
			lng
		};
	}).filter((hit) => hit !== null);
}
async function fromNominatim(query) {
	const url = new URL("https://nominatim.openstreetmap.org/search");
	url.searchParams.set("format", "jsonv2");
	url.searchParams.set("limit", "5");
	url.searchParams.set("q", query);
	const res = await fetch(url, {
		headers: {
			Accept: "application/json",
			"User-Agent": "Lotline/1.0 (personal shift tracker)"
		},
		signal: AbortSignal.timeout(8e3)
	});
	if (!res.ok) return [];
	return (await res.json()).map((row, index) => {
		const lat = Number(row.lat);
		const lng = Number(row.lon);
		if (!Number.isFinite(lat) || !Number.isFinite(lng) || !row.display_name) return null;
		return {
			id: `n-${index}-${lat.toFixed(5)}`,
			label: row.display_name,
			lat,
			lng
		};
	}).filter((hit) => hit !== null);
}
var searchPlaces_createServerFn_handler = createServerRpc({
	id: "5517f3203814449be0d48bac1c6384bbac34296f9eed1079a73927390a1fcd0b",
	name: "searchPlaces",
	filename: "src/lib/places.ts"
}, (opts) => searchPlaces.__executeServer(opts));
var searchPlaces = createServerFn({ method: "GET" }).validator((input) => {
	const query = input.trim().slice(0, 140);
	if (query.length < 3) throw new Error("Type at least 3 letters");
	return query;
}).handler(searchPlaces_createServerFn_handler, async ({ data }) => {
	try {
		const photon = await fromPhoton(data);
		if (photon.length > 0) return {
			ok: true,
			places: photon
		};
		const backup = await fromNominatim(data);
		if (backup.length > 0) return {
			ok: true,
			places: backup
		};
		return {
			ok: true,
			places: []
		};
	} catch {
		return {
			ok: false,
			message: FAIL
		};
	}
});
//#endregion
export { searchPlaces_createServerFn_handler };
