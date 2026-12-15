import { i as __toESM } from "../_runtime.mjs";
import { X as require_jsx_runtime, Y as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { M as useStore, N as yearSnapshot, O as ratePerHourLabel, S as money, T as openShift, j as stopwatch, k as secondsPerCent, l as afterTax, w as openSegment } from "./ui-CBDtkGIa.mjs";
import { r as useNow } from "./router-BLNTBun_.mjs";
import { n as ShiftControls, t as LocationNote } from "./shift-controls-Cr4AGcPK.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/meter-CVbUfJik.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function MeterPage() {
	const settings = useStore((state) => state.settings);
	const shifts = useStore((state) => state.shifts);
	const cash = useStore((state) => state.cash);
	const shift = openShift(shifts);
	const segment = openSegment(shift);
	const now = useNow(shift != null);
	const year = yearSnapshot(shifts, cash, settings, now);
	let gross = 0;
	let elapsed = 0;
	if (shift) {
		elapsed = now - (shift.segments[0]?.start ?? now);
		for (const seg of shift.segments) {
			const end = seg.end ?? now;
			const hours = Math.max(0, end - seg.start) / 36e5;
			gross += hours * (seg.zone === "store" ? settings.storeRate : settings.driveRate);
		}
	}
	const net = afterTax(gross, year.effective);
	const rate = segment?.zone === "drive" ? settings.driveRate : settings.storeRate;
	const penny = secondsPerCent(segment ? rate : settings.storeRate);
	const frac = (gross * 100 % 1 + 1) % 1;
	const lastDollar = (0, import_react.useRef)(Math.floor(gross));
	(0, import_react.useEffect)(() => {
		const dollar = Math.floor(gross);
		if (shift && dollar > lastDollar.current) navigator.vibrate?.(12);
		lastDollar.current = dollar;
	}, [gross, shift]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col pt-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: shift ? "This shift" : "Off the clock"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "mt-2 font-display text-3xl tracking-tight",
				children: shift ? segment?.zone === "store" ? "In the store" : "On the road" : "Clock"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-8 font-display text-6xl leading-none tabular-nums tracking-tight",
				children: money(gross)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-3 text-base tabular-nums text-muted",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-fg",
					children: money(net)
				}), " after tax"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-6 font-display text-4xl tabular-nums tracking-tight",
				children: shift ? stopwatch(elapsed) : "00:00:00.0"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-6 h-1 overflow-hidden rounded-full bg-surface-2",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-full bg-accent",
					style: { width: `${frac * 100}%` }
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-muted",
				children: shift ? `${ratePerHourLabel(rate)} · a penny every ${penny ? penny.toFixed(1) : "—"}s` : "Start a shift and watch the cents move."
			}),
			shift && rate > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-sm tabular-nums text-muted",
				children: [
					"Next hour at this rate ",
					money(rate),
					" · ",
					money(afterTax(rate, year.effective)),
					" after tax"
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-8 grid gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LocationNote, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShiftControls, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm leading-relaxed text-muted",
						children: "This is the same shift as Today. Ending it here stops the pay. The bar fills once per penny."
					})
				]
			})
		]
	});
}
//#endregion
export { MeterPage as component };
