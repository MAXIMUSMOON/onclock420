import { X as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { _ as formatDistance } from "./ui-CBDtkGIa.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/fence-sketch-CbQXPV4X.js
var import_jsx_runtime = require_jsx_runtime();
function FenceSketch({ fence, gps }) {
	const distance = gps.status === "watching" ? gps.distanceM : null;
	const scale = 78 / Math.max(fence.radiusM * 1.45, (distance ?? 0) * 1.2, fence.radiusM + 40);
	const radius = fence.radiusM * scale;
	let dot = null;
	if (gps.lat != null && gps.lng != null && gps.status === "watching") {
		const mLat = 111320;
		const mLng = 111320 * Math.cos(fence.lat * Math.PI / 180);
		const dx = (gps.lng - fence.lng) * mLng;
		const dy = (gps.lat - fence.lat) * mLat;
		let x = 100 + dx * scale;
		let y = 100 - dy * scale;
		const vx = x - 100;
		const vy = y - 100;
		const mag = Math.hypot(vx, vy);
		if (mag > 90) {
			x = 100 + vx / mag * 90;
			y = 100 + vy / mag * 90;
		}
		dot = {
			x,
			y
		};
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figure", {
		className: "mt-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 200 200",
			className: "mx-auto h-44 w-full max-w-56 text-fg",
			role: "img",
			"aria-label": "Store circle and your position",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "100",
					cy: "100",
					r: radius,
					className: "fill-surface-2 stroke-muted",
					strokeWidth: "1.5"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "100",
					cy: "100",
					r: "3",
					className: "fill-fg"
				}),
				dot ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: dot.x,
					cy: dot.y,
					r: "5",
					className: "fill-accent stroke-bg",
					strokeWidth: "2"
				}) : null
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figcaption", {
			className: "text-center text-sm text-muted",
			children: [distance == null ? "The dot appears once location has a fix." : distance <= fence.radiusM ? `${formatDistance(fence.radiusM - distance)} inside the circle` : `${formatDistance(distance - fence.radiusM)} past the edge`, gps.accuracy != null && gps.status === "watching" ? ` · fix ± ${formatDistance(gps.accuracy)}` : ""]
		})]
	});
}
//#endregion
export { FenceSketch as t };
