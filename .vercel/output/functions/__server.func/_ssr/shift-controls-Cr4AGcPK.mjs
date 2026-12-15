import { X as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { M as useStore, S as money, T as openShift, _ as formatDistance, t as Button, w as openSegment } from "./ui-CBDtkGIa.mjs";
import { t as primeLocation } from "./location-CE2youYv.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/shift-controls-Cr4AGcPK.js
var import_jsx_runtime = require_jsx_runtime();
function rateText(n) {
	return Number.isInteger(n) ? `$${n}` : money(n);
}
function ShiftControls() {
	const settings = useStore((state) => state.settings);
	const shifts = useStore((state) => state.shifts);
	const override = useStore((state) => state.override);
	const gps = useStore((state) => state.gps);
	const startShift = useStore((state) => state.startShift);
	const endShift = useStore((state) => state.endShift);
	const setZone = useStore((state) => state.setZone);
	const setOverride = useStore((state) => state.setOverride);
	const followLocation = useStore((state) => state.followLocation);
	const shift = openShift(shifts);
	const zone = openSegment(shift)?.zone ?? null;
	const gpsLive = gps.status === "watching" || gps.status === "searching";
	function begin(next) {
		startShift(next);
		if (useStore.getState().settings.fence) primeLocation();
	}
	function pin(next) {
		setZone(next, "pinned");
		if (settings.fence) setOverride(next);
	}
	if (!shift || !zone) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid gap-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			onClick: () => begin("store"),
			children: [
				"Start in the store · ",
				rateText(settings.storeRate),
				"/hr"
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			variant: "secondary",
			onClick: () => begin("drive"),
			children: [
				"Start driving · ",
				rateText(settings.driveRate),
				"/hr"
			]
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid gap-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: zone === "store" ? "primary" : "secondary",
					"aria-pressed": zone === "store",
					onClick: () => pin("store"),
					children: "Store"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: zone === "drive" ? "primary" : "secondary",
					"aria-pressed": zone === "drive",
					onClick: () => pin("drive"),
					children: "Driving"
				})]
			}),
			override && settings.fence ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "ghost",
				onClick: followLocation,
				children: "Follow location again"
			}) : null,
			settings.fence && !gpsLive && gps.status !== "watching" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				onClick: () => void primeLocation(),
				children: "Turn location on"
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "danger",
				onClick: endShift,
				children: "End shift"
			})
		]
	});
}
function LocationNote() {
	const fence = useStore((state) => state.settings.fence);
	const gps = useStore((state) => state.gps);
	const override = useStore((state) => state.override);
	const shift = useStore((state) => openShift(state.shifts));
	const zone = openSegment(shift)?.zone;
	if (!shift) return null;
	let text = "This shift stays on the button you tap.";
	if (!fence) text = "No store pin yet, so this stays on the rate you pick.";
	else if (gps.status === "denied") text = "Location is blocked for this site. Switch Store and Driving by hand, or allow location in the browser and try again.";
	else if (gps.status === "unavailable") text = "This browser isn't sharing a position. Use the Store and Driving buttons.";
	else if (gps.status === "searching") text = "Looking for a location fix…";
	else if (override && zone) text = `Pinned to ${zone === "store" ? "store" : "driving"} pay. Location won't change it until you follow again.`;
	else if (gps.status === "watching" && gps.distanceM != null) {
		if (gps.accuracy != null && gps.accuracy > fence.radiusM) text = `GPS is fuzzy (± ${formatDistance(gps.accuracy ?? 0)}), so the rate is holding instead of flipping.`;
		else if (gps.distanceM <= fence.radiusM) text = `Inside the store circle, ${formatDistance(fence.radiusM - gps.distanceM)} from the edge.`;
		else text = `Outside the circle, ${formatDistance(gps.distanceM - fence.radiusM)} past the edge. Driving rate.`;
	} else if (fence) text = "Leave this open. Inside the circle is store pay. Outside it, driving pay.";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-sm leading-relaxed text-muted",
		children: text
	});
}
//#endregion
export { ShiftControls as n, LocationNote as t };
