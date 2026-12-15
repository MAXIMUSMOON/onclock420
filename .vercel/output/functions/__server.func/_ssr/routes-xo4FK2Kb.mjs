import { i as __toESM } from "../_runtime.mjs";
import { X as require_jsx_runtime, Y as require_react, b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { D as rangeTotals, M as useStore, N as yearSnapshot, S as money, T as openShift, _ as formatDistance, a as MoneyPair, b as hoursLabel, c as addDaysKey, i as Line, l as afterTax, m as dayBounds, o as Panel, p as dateKey, t as Button, u as cellMoney, v as formatRadius } from "./ui-CBDtkGIa.mjs";
import { r as useNow } from "./router-BLNTBun_.mjs";
import { t as primeLocation } from "./location-CE2youYv.mjs";
import { n as ShiftControls, t as LocationNote } from "./shift-controls-Cr4AGcPK.mjs";
import { t as FenceSketch } from "./fence-sketch-CbQXPV4X.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-xo4FK2Kb.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function rateText(n) {
	return Number.isInteger(n) ? `$${n}` : money(n);
}
function TodayPage() {
	const settings = useStore((state) => state.settings);
	const shifts = useStore((state) => state.shifts);
	const cash = useStore((state) => state.cash);
	const gps = useStore((state) => state.gps);
	const setFence = useStore((state) => state.setFence);
	const dismissPin = useStore((state) => state.dismissPin);
	const shift = openShift(shifts);
	const now = useNow(shift != null);
	const today = dateKey(now);
	const todayBounds = dayBounds(today);
	const day = rangeTotals(shifts, cash, settings, todayBounds.start, todayBounds.end, now);
	const weekKey = addDaysKey(today, -new Date(now).getDay());
	const weekStart = dayBounds(weekKey).start;
	const weekEnd = dayBounds(addDaysKey(weekKey, 7)).start;
	const week = rangeTotals(shifts, cash, settings, weekStart, weekEnd, now);
	const year = yearSnapshot(shifts, cash, settings, now);
	const net = afterTax(day.gross, year.effective);
	const showMoney = day.gross >= .005 || shift != null;
	const [pending, setPending] = (0, import_react.useState)(null);
	const [pinError, setPinError] = (0, import_react.useState)(null);
	async function capture(save) {
		setPinError(null);
		if (!await primeLocation()) {
			const status = useStore.getState().gps.status;
			setPinError(status === "denied" ? "Location is blocked. On iPhone, allow it for your browser in Settings. On Android, tap the lock icon in the address bar. You can still switch rates by hand." : "No fix yet. Try again near a window, or switch rates by hand.");
			return;
		}
		const fix = useStore.getState().gps;
		if (fix.lat == null || fix.lng == null) return;
		if (!save) {
			dismissPin();
			return;
		}
		const accuracy = fix.accuracy ?? 999;
		if (accuracy > 100) {
			setPending({
				lat: fix.lat,
				lng: fix.lng,
				accuracy
			});
			return;
		}
		setFence({
			lat: fix.lat,
			lng: fix.lng,
			radiusM: 90,
			label: "Where I was standing"
		});
		setPending(null);
	}
	const weekDays = Array.from({ length: 7 }, (_, index) => {
		const key = addDaysKey(weekKey, index);
		const bounds = dayBounds(key);
		const totals = rangeTotals(shifts, cash, settings, bounds.start, bounds.end, now);
		return {
			key,
			label: new Date(bounds.start).toLocaleDateString("en-US", { weekday: "narrow" }),
			gross: totals.gross,
			isToday: key === today
		};
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pt-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-5xl tracking-tight",
				children: "Lotline"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-sm text-muted",
				children: [
					"Bossier City · Store ",
					rateText(settings.storeRate),
					"/hr · Road ",
					rateText(settings.driveRate),
					"/hr"
				]
			})] }),
			!settings.fence && !settings.dismissedPin ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Panel, {
				className: "mt-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-2xl tracking-tight",
						children: "Where's the store?"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm leading-relaxed text-muted",
						children: "Stand inside it and drop a pin. Inside the circle is store pay. Once you leave the circle, a shift switches to driving pay. Leave Lotline open while you're clocked in — phones stop sharing location in the background."
					}),
					pending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 grid gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm leading-relaxed text-muted",
								children: [
									"That fix is only good to about ",
									formatDistance(pending.accuracy),
									". It can still work. Try again by a window if you can."
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								onClick: () => void capture(true),
								children: "Try again"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								onClick: () => {
									setFence({
										lat: pending.lat,
										lng: pending.lng,
										radiusM: 90,
										label: "Where I was standing"
									});
									setPending(null);
								},
								children: "Save this pin anyway"
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 grid gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								onClick: () => void capture(true),
								children: "I'm at the store — drop a pin"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								onClick: () => void capture(false),
								children: "Allow location, I'll pin it later"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								onClick: dismissPin,
								children: "I'll switch rates myself"
							})
						]
					}),
					pinError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm leading-relaxed text-danger",
						children: pinError
					}) : null
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "mt-8",
				children: showMoney ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mb-2 text-sm text-muted",
						children: "Today, before tax"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MoneyPair, {
						gross: day.gross,
						net
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
								label: "In the store",
								value: money(day.storePay),
								hint: hoursLabel(day.storeMs)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
								label: "Driving",
								value: money(day.drivePay),
								hint: hoursLabel(day.driveMs)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
								label: "Cash",
								value: money(day.cash),
								hint: "Counted as taxable tips"
							})
						]
					})
				] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-muted",
					children: "Nothing earned today yet."
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 grid gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LocationNote, {}),
					shift && settings.fence ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FenceSketch, {
						fence: settings.fence,
						gps
					}) : null,
					shift && gps.wakeLock ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: "Screen stays awake while this page is open."
					}) : null,
					shift && settings.fence && !gps.wakeLock && gps.status === "watching" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: "If the phone sleeps, location pauses. You'll get a chance to label that gap."
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShiftControls, {}),
					settings.fence ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-muted",
						children: [
							"Store circle is ",
							formatRadius(settings.fence.radiusM),
							".",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/settings",
								className: "text-fg",
								children: "Change it"
							})
						]
					}) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-10",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm text-muted",
							children: "This week"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm tabular-nums text-muted",
							children: [
								money(week.gross),
								" · ",
								money(afterTax(week.gross, year.effective)),
								" after tax"
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 grid grid-cols-7 gap-1",
						children: weekDays.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/calendar",
							search: { d: item.key },
							className: `flex h-14 flex-col items-center justify-center rounded-lg ${item.isToday ? "bg-surface" : ""}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted",
								children: item.label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-1 text-xs tabular-nums text-fg",
								children: item.gross >= .5 ? cellMoney(item.gross) : "–"
							})]
						}, item.key))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-4 text-sm tabular-nums text-muted",
						children: [
							year.year,
							" so far ",
							money(year.logged),
							" before tax",
							year.totalIncome > 0 ? ` · about ${Math.round((1 - year.effective) * 100)}¢ kept per dollar` : ""
						]
					})
				]
			})
		]
	});
}
//#endregion
export { TodayPage as component };
