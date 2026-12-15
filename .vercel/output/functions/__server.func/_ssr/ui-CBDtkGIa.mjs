import { X as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as persist, r as create, t as createJSONStorage } from "../_libs/zustand.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ui-CBDtkGIa.js
var import_jsx_runtime = require_jsx_runtime();
function dateKey(ms) {
	const d = new Date(ms);
	const m = String(d.getMonth() + 1).padStart(2, "0");
	const day = String(d.getDate()).padStart(2, "0");
	return `${d.getFullYear()}-${m}-${day}`;
}
function isDateKey(key) {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
	if (!match) return false;
	const y = Number(match[1]);
	const m = Number(match[2]);
	const d = Number(match[3]);
	const dt = new Date(y, m - 1, d);
	return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}
function dayBounds(key) {
	const [y, m, d] = key.split("-").map(Number);
	return {
		start: new Date(y, (m ?? 1) - 1, d ?? 1).getTime(),
		end: new Date(y, (m ?? 1) - 1, (d ?? 1) + 1).getTime()
	};
}
function yearBounds(year) {
	return {
		start: new Date(year, 0, 1).getTime(),
		end: new Date(year + 1, 0, 1).getTime()
	};
}
function addDaysKey(key, days) {
	const [y, m, d] = key.split("-").map(Number);
	return dateKey(new Date(y, (m ?? 1) - 1, (d ?? 1) + days).getTime());
}
function money(n) {
	const rounded = Math.round(n * 100) / 100;
	const abs = Math.abs(rounded).toLocaleString("en-US", {
		style: "currency",
		currency: "USD"
	});
	return rounded < 0 ? `-${abs}` : abs;
}
function cellMoney(n) {
	if (n < .5) return "";
	if (n >= 1e3) {
		const k = n / 1e3;
		return `$${k >= 10 ? Math.round(k) : k.toFixed(1)}k`;
	}
	if (n >= 10) return `$${Math.round(n)}`;
	return `$${n.toFixed(n % 1 < .05 ? 0 : 2)}`;
}
function hoursLabel(ms) {
	const mins = Math.max(0, Math.round(ms / 6e4));
	const h = Math.floor(mins / 60);
	const m = mins % 60;
	if (h === 0) return `${m}m`;
	return `${h}h ${String(m).padStart(2, "0")}m`;
}
function durationLabel(ms) {
	const mins = Math.max(0, Math.round(ms / 6e4));
	const h = Math.floor(mins / 60);
	const m = mins % 60;
	if (h <= 0) return `${m} min`;
	return `${h}h ${m}m`;
}
function stopwatch(ms) {
	const clamped = Math.max(0, ms);
	const total = Math.floor(clamped / 1e3);
	const hh = Math.floor(total / 3600);
	const mm = Math.floor(total % 3600 / 60);
	const ss = total % 60;
	const tenth = Math.floor(clamped % 1e3 / 100);
	return `${[
		hh,
		mm,
		ss
	].map((n) => String(n).padStart(2, "0")).join(":")}.${tenth}`;
}
function clockTime(ms) {
	return new Date(ms).toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit"
	});
}
function dayTitle(key) {
	return new Date(dayBounds(key).start).toLocaleDateString("en-US", {
		weekday: "long",
		month: "long",
		day: "numeric"
	});
}
function monthTitle(year, month) {
	return new Date(year, month, 1).toLocaleDateString("en-US", {
		month: "long",
		year: "numeric"
	});
}
function parseMoney(raw) {
	const n = Number(raw.replace(/[$,\s]/g, ""));
	if (!Number.isFinite(n) || n <= 0 || n > 1e5) return null;
	return Math.round(n * 100) / 100;
}
function ratePerHourLabel(rate) {
	return `${money(rate)}/hr`;
}
function secondsPerCent(rate) {
	if (rate <= 0) return null;
	return 36 / rate;
}
function haversine(lat1, lon1, lat2, lon2) {
	const R = 6371e3;
	const p = Math.PI / 180;
	const dLat = (lat2 - lat1) * p;
	const dLon = (lon2 - lon1) * p;
	const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * p) * Math.cos(lat2 * p) * Math.sin(dLon / 2) ** 2;
	return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}
/** Confident zone, or null when the fix is too fuzzy to switch rates. */
function classify(distanceM, accuracy, radiusM) {
	const acc = Number.isFinite(accuracy) ? Math.max(0, accuracy) : radiusM;
	if (distanceM + acc < radiusM * .95) return "store";
	if (distanceM - acc > radiusM * 1.08) return "drive";
	if (acc <= radiusM * .45) return distanceM <= radiusM ? "store" : "drive";
	return null;
}
function formatDistance(meters) {
	const feet = meters * 3.28084;
	if (feet < 1e3) return `${Math.round(feet)} ft`;
	const miles = meters / 1609.344;
	if (miles < 10) return `${miles.toFixed(1)} mi`;
	return `${Math.round(miles)} mi`;
}
function formatRadius(meters) {
	const feet = Math.round(meters * 3.28084);
	return `${Math.round(meters)} m · about ${feet} ft`;
}
var SINGLE = [
	{
		cap: 12400,
		rate: .1
	},
	{
		cap: 50400,
		rate: .12
	},
	{
		cap: 105700,
		rate: .22
	},
	{
		cap: 201775,
		rate: .24
	},
	{
		cap: 256225,
		rate: .32
	},
	{
		cap: 640600,
		rate: .35
	},
	{
		cap: Number.POSITIVE_INFINITY,
		rate: .37
	}
];
var MARRIED = [
	{
		cap: 24800,
		rate: .1
	},
	{
		cap: 100800,
		rate: .12
	},
	{
		cap: 211400,
		rate: .22
	},
	{
		cap: 403550,
		rate: .24
	},
	{
		cap: 512450,
		rate: .32
	},
	{
		cap: 768700,
		rate: .35
	},
	{
		cap: Number.POSITIVE_INFINITY,
		rate: .37
	}
];
var HOH = [
	{
		cap: 17700,
		rate: .1
	},
	{
		cap: 67450,
		rate: .12
	},
	{
		cap: 105700,
		rate: .22
	},
	{
		cap: 201750,
		rate: .24
	},
	{
		cap: 256200,
		rate: .32
	},
	{
		cap: 640600,
		rate: .35
	},
	{
		cap: Number.POSITIVE_INFINITY,
		rate: .37
	}
];
var FED_STD = {
	single: 16100,
	married: 32200,
	hoh: 24150
};
var LA_STD = {
	single: 12875,
	married: 25750,
	hoh: 25750
};
var SS_WAGE_BASE = 184500;
var SS_RATE = .062;
var MEDICARE_RATE = .0145;
var LA_RATE = .03;
function federalTax(taxable, brackets) {
	if (taxable <= 0) return 0;
	let tax = 0;
	let prev = 0;
	for (const bracket of brackets) {
		const slice = Math.max(0, Math.min(taxable, bracket.cap) - prev);
		tax += slice * bracket.rate;
		if (taxable <= bracket.cap) break;
		prev = bracket.cap;
	}
	return tax;
}
function bracketsFor(filing) {
	if (filing === "married") return MARRIED;
	if (filing === "hoh") return HOH;
	return SINGLE;
}
function taxOn(income, filing) {
	const wages = Math.max(0, income);
	const federal = federalTax(Math.max(0, wages - FED_STD[filing]), bracketsFor(filing));
	const state = Math.max(0, wages - LA_STD[filing]) * LA_RATE;
	const socialSecurity = Math.min(wages, SS_WAGE_BASE) * SS_RATE;
	const medicare = wages * MEDICARE_RATE;
	return {
		federal,
		state,
		socialSecurity,
		medicare,
		total: federal + state + socialSecurity + medicare
	};
}
var FILING_LABEL = {
	single: "Single",
	married: "Married filing jointly",
	hoh: "Head of household"
};
function overlap(a0, a1, b0, b1) {
	return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
}
function rangeTotals(shifts, cash, rates, start, end, now) {
	let storeMs = 0;
	let driveMs = 0;
	for (const shift of shifts) for (const seg of shift.segments) {
		const segEnd = seg.end ?? now;
		const ms = overlap(seg.start, segEnd, start, end);
		if (seg.zone === "store") storeMs += ms;
		else driveMs += ms;
	}
	const storePay = storeMs / 36e5 * rates.storeRate;
	const drivePay = driveMs / 36e5 * rates.driveRate;
	let cashSum = 0;
	for (const entry of cash) {
		const t = dayBounds(entry.date).start;
		if (t >= start && t < end) cashSum += entry.amount;
	}
	return {
		storeMs,
		driveMs,
		storePay,
		drivePay,
		cash: cashSum,
		gross: storePay + drivePay + cashSum
	};
}
function yearSnapshot(shifts, cash, settings, now) {
	const year = new Date(now).getFullYear();
	const { start, end } = yearBounds(year);
	const totals = rangeTotals(shifts, cash, settings, start, end, now);
	const totalIncome = Math.max(0, totals.gross + settings.otherIncome);
	const tax = taxOn(totalIncome, settings.filing);
	return {
		year,
		logged: totals.gross,
		totalIncome,
		tax,
		effective: totalIncome > 0 ? tax.total / totalIncome : 0
	};
}
function afterTax(gross, effective) {
	return gross * (1 - effective);
}
function slicesOnDay(shifts, rates, key, now) {
	const { start, end } = dayBounds(key);
	const slices = [];
	for (const shift of shifts) for (const segment of shift.segments) {
		const segEnd = segment.end ?? now;
		const from = Math.max(segment.start, start);
		const to = Math.min(segEnd, end);
		if (to <= from) continue;
		const rate = segment.zone === "store" ? rates.storeRate : rates.driveRate;
		slices.push({
			shiftId: shift.id,
			segment,
			start: from,
			end: to,
			open: segment.end === null && to === segEnd,
			pay: (to - from) / 36e5 * rate,
			spans: segment.start < start || segEnd > end
		});
	}
	slices.sort((a, b) => a.start - b.start);
	return slices;
}
function overlapsExisting(shifts, start, end) {
	for (const shift of shifts) for (const seg of shift.segments) {
		const segEnd = seg.end ?? Number.POSITIVE_INFINITY;
		if (overlap(seg.start, segEnd, start, end) > 6e4) return true;
	}
	return false;
}
var defaultSettings = {
	storeRate: 10,
	driveRate: 5,
	fence: null,
	filing: "single",
	otherIncome: 0,
	dismissedPin: false
};
function freshGps() {
	return {
		status: "idle",
		lat: null,
		lng: null,
		accuracy: null,
		distanceM: null,
		wakeLock: false
	};
}
function uid() {
	if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
	return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
function saneRate(value, fallback) {
	return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 500 ? Math.round(value * 100) / 100 : fallback;
}
function saneIncome(value) {
	return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 2e6 ? Math.round(value) : 0;
}
function openShift(shifts) {
	return shifts.find((shift) => shift.segments.some((seg) => seg.end === null)) ?? null;
}
function openSegment(shift) {
	return shift?.segments.find((seg) => seg.end === null) ?? null;
}
var noopStorage = {
	getItem: () => null,
	setItem: () => {},
	removeItem: () => {},
	key: () => null,
	length: 0,
	clear: () => {}
};
function cleanShifts(shifts) {
	return shifts.map((shift) => ({
		...shift,
		segments: shift.segments.filter((seg) => seg.end === null || seg.end - seg.start >= 1e3)
	})).filter((shift) => shift.segments.length > 0);
}
var useStore = create()(persist((set, get) => ({
	settings: defaultSettings,
	shifts: [],
	cash: [],
	override: null,
	gap: null,
	background: null,
	gps: freshGps(),
	updateSettings: (patch) => set((state) => ({ settings: {
		...state.settings,
		...patch
	} })),
	setFence: (fence) => set((state) => ({ settings: {
		...state.settings,
		fence,
		dismissedPin: true
	} })),
	clearFence: () => set((state) => ({
		settings: {
			...state.settings,
			fence: null
		},
		override: null
	})),
	dismissPin: () => set((state) => ({ settings: {
		...state.settings,
		dismissedPin: true
	} })),
	startShift: (zone) => {
		if (openShift(get().shifts)) return;
		const now = Date.now();
		set((state) => ({
			override: null,
			shifts: [...state.shifts, {
				id: uid(),
				segments: [{
					id: uid(),
					zone,
					start: now,
					end: null,
					source: "manual"
				}]
			}]
		}));
	},
	endShift: () => {
		const now = Date.now();
		set((state) => ({
			override: null,
			shifts: cleanShifts(state.shifts.map((shift) => ({
				...shift,
				segments: shift.segments.map((seg) => seg.end === null ? {
					...seg,
					end: now
				} : seg)
			})))
		}));
	},
	setZone: (zone, source) => {
		const now = Date.now();
		set((state) => ({ shifts: state.shifts.map((shift) => {
			const open = shift.segments.find((seg) => seg.end === null);
			if (!open || open.zone === zone) return shift;
			const young = now - open.start < 45e3;
			const only = shift.segments.length === 1;
			if (source === "gps" && young && (only || open.source === "gps") && open.source !== "pinned") return {
				...shift,
				segments: shift.segments.map((seg) => seg.id === open.id ? {
					...seg,
					zone,
					source: "gps"
				} : seg)
			};
			return {
				...shift,
				segments: [...shift.segments.map((seg) => seg.id === open.id ? {
					...seg,
					end: now
				} : seg), {
					id: uid(),
					zone,
					start: now,
					end: null,
					source
				}]
			};
		}) }));
	},
	setOverride: (zone) => set({ override: zone }),
	followLocation: () => {
		const { gps, settings } = get();
		set({ override: null });
		if (!settings.fence || gps.distanceM == null || gps.accuracy == null) return;
		const zone = classify(gps.distanceM, gps.accuracy, settings.fence.radiusM);
		if (zone) get().setZone(zone, "gps");
	},
	deleteShift: (shiftId) => set((state) => ({
		shifts: state.shifts.filter((shift) => shift.id !== shiftId),
		gap: state.gap?.shiftId === shiftId ? null : state.gap
	})),
	deleteSegment: (shiftId, segmentId) => set((state) => ({
		gap: state.gap?.segmentId === segmentId ? null : state.gap,
		shifts: state.shifts.map((shift) => {
			if (shift.id !== shiftId) return shift;
			return {
				...shift,
				segments: shift.segments.filter((seg) => seg.id !== segmentId || seg.end === null)
			};
		}).filter((shift) => shift.segments.length > 0)
	})),
	flipSegment: (shiftId, segmentId) => set((state) => {
		let opened = null;
		return {
			shifts: state.shifts.map((shift) => {
				if (shift.id !== shiftId) return shift;
				return {
					...shift,
					segments: shift.segments.map((seg) => {
						if (seg.id !== segmentId) return seg;
						const zone = seg.zone === "store" ? "drive" : "store";
						if (seg.end === null) opened = zone;
						return {
							...seg,
							zone,
							source: seg.end === null ? "pinned" : "manual"
						};
					})
				};
			}),
			override: opened ?? state.override
		};
	}),
	addManual: (start, end, zone) => {
		if (!(end > start)) return {
			ok: false,
			reason: "End has to be after the start."
		};
		if (end - start < 6e4) return {
			ok: false,
			reason: "That's under a minute."
		};
		if (end - start > 648e5) return {
			ok: false,
			reason: "That's over 18 hours. Split it into two blocks."
		};
		if (overlapsExisting(get().shifts, start, end)) return {
			ok: false,
			reason: "That overlaps time already logged."
		};
		set((state) => ({ shifts: [...state.shifts, {
			id: uid(),
			segments: [{
				id: uid(),
				zone,
				start,
				end,
				source: "manual"
			}]
		}] }));
		return { ok: true };
	},
	addCash: (date, amount, note) => set((state) => ({ cash: [...state.cash, {
		id: uid(),
		date,
		amount,
		note: note.slice(0, 80)
	}] })),
	deleteCash: (id) => set((state) => ({ cash: state.cash.filter((entry) => entry.id !== id) })),
	markBackground: () => {
		if (get().background) return;
		const shift = openShift(get().shifts);
		const seg = openSegment(shift);
		if (!shift || !seg) return;
		set({ background: {
			at: Date.now(),
			shiftId: shift.id,
			segmentId: seg.id,
			zone: seg.zone
		} });
	},
	resumeFromBackground: () => {
		const bg = get().background;
		if (!bg) return;
		if (Date.now() - bg.at < 12e4) {
			set({ background: null });
			return;
		}
		const shift = get().shifts.find((item) => item.id === bg.shiftId);
		const seg = shift?.segments.find((item) => item.id === bg.segmentId);
		if (!shift || !seg || get().gap) {
			set({ background: null });
			return;
		}
		set({
			background: null,
			gap: {
				shiftId: bg.shiftId,
				segmentId: bg.segmentId,
				gapStart: bg.at,
				gapEnd: Date.now(),
				assumedZone: bg.zone
			}
		});
	},
	resolveGap: (action) => {
		const gap = get().gap;
		if (!gap || action === "keep") {
			set({ gap: null });
			return;
		}
		set((state) => ({
			gap: null,
			shifts: state.shifts.map((shift) => {
				if (shift.id !== gap.shiftId) return shift;
				const segments = [];
				for (const seg of shift.segments) {
					if (seg.id !== gap.segmentId) {
						segments.push(seg);
						continue;
					}
					const segEnd = seg.end;
					const gs = Math.max(seg.start, gap.gapStart);
					const ge = segEnd == null ? gap.gapEnd : Math.min(segEnd, gap.gapEnd);
					if (ge <= gs) {
						segments.push(seg);
						continue;
					}
					if (gs > seg.start) segments.push({
						...seg,
						id: uid(),
						end: gs
					});
					if (action !== "drop") segments.push({
						id: uid(),
						zone: action,
						start: gs,
						end: ge,
						source: "manual"
					});
					if (segEnd == null || segEnd > ge) segments.push({
						id: uid(),
						zone: seg.zone,
						start: ge,
						end: segEnd,
						source: seg.source
					});
				}
				return {
					...shift,
					segments
				};
			})
		}));
	},
	setGpsFix: (fix) => set((state) => ({ gps: {
		...state.gps,
		...fix,
		status: "watching"
	} })),
	setGpsStatus: (status) => set((state) => ({ gps: {
		...state.gps,
		status
	} })),
	setWakeLock: (on) => set((state) => ({ gps: {
		...state.gps,
		wakeLock: on
	} })),
	resetAll: () => set({
		settings: { ...defaultSettings },
		shifts: [],
		cash: [],
		override: null,
		gap: null,
		background: null,
		gps: freshGps()
	})
}), {
	name: "lotline-v1",
	skipHydration: true,
	storage: createJSONStorage(() => typeof window === "undefined" ? noopStorage : localStorage),
	partialize: (state) => ({
		settings: state.settings,
		shifts: state.shifts,
		cash: state.cash,
		override: state.override,
		gap: state.gap,
		background: state.background
	}),
	merge: (persisted, current) => {
		const saved = persisted ?? {};
		const settings = {
			...defaultSettings,
			...saved.settings
		};
		settings.storeRate = saneRate(settings.storeRate, 10);
		settings.driveRate = saneRate(settings.driveRate, 5);
		settings.otherIncome = saneIncome(settings.otherIncome);
		if (settings.fence) {
			const fence = settings.fence;
			const radius = Number(fence.radiusM);
			settings.fence = {
				lat: Number(fence.lat),
				lng: Number(fence.lng),
				radiusM: Number.isFinite(radius) ? Math.min(400, Math.max(40, radius)) : 90,
				label: typeof fence.label === "string" ? fence.label.slice(0, 80) : "Store"
			};
			if (!Number.isFinite(settings.fence.lat) || !Number.isFinite(settings.fence.lng)) settings.fence = null;
		}
		return {
			...current,
			...saved,
			settings,
			shifts: Array.isArray(saved.shifts) ? saved.shifts : [],
			cash: Array.isArray(saved.cash) ? saved.cash : [],
			gps: freshGps()
		};
	}
}));
var variants = {
	primary: "bg-accent text-accent-fg",
	secondary: "border border-border bg-surface-2 text-fg",
	ghost: "bg-transparent text-muted",
	danger: "border border-border bg-transparent text-danger"
};
function Button({ variant = "primary", className = "", ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		className: `press inline-flex h-12 w-full items-center justify-center rounded-lg px-4 text-center text-base font-medium disabled:opacity-40 ${variants[variant]} ${className}`,
		...props
	});
}
function TextInput(props) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		className: "h-12 w-full rounded-lg border border-border bg-bg px-3 text-base text-fg outline-none placeholder:text-muted",
		...props
	});
}
function Field({ label, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "block",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "mb-2 block text-sm text-muted",
			children: label
		}), children]
	});
}
function Panel({ children, className = "" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
		className: `rounded-2xl bg-surface p-4 ${className}`,
		children
	});
}
function MoneyPair({ gross, net, large = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-end justify-between gap-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: `font-display leading-none tabular-nums tracking-tight ${large ? "text-5xl" : "text-4xl"}`,
			children: money(gross)
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "pb-1 text-right text-sm leading-snug tabular-nums",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "block text-fg",
				children: money(net)
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-muted",
				children: "after tax"
			})]
		})]
	});
}
function Line({ label, value, hint }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-baseline justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: label }), hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: hint
			}) : null]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "shrink-0 tabular-nums",
			children: value
		})]
	});
}
//#endregion
export { slicesOnDay as A, monthTitle as C, rangeTotals as D, parseMoney as E, useStore as M, yearSnapshot as N, ratePerHourLabel as O, money as S, openShift as T, formatDistance as _, MoneyPair as a, hoursLabel as b, addDaysKey as c, classify as d, clockTime as f, durationLabel as g, dayTitle as h, Line as i, stopwatch as j, secondsPerCent as k, afterTax as l, dayBounds as m, FILING_LABEL as n, Panel as o, dateKey as p, Field as r, TextInput as s, Button as t, cellMoney as u, formatRadius as v, openSegment as w, isDateKey as x, haversine as y };
