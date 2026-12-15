import { i as __toESM } from "../_runtime.mjs";
import { X as require_jsx_runtime, Y as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { M as useStore, N as yearSnapshot, S as money, n as FILING_LABEL, o as Panel, r as Field, s as TextInput, t as Button, v as formatRadius } from "./ui-CBDtkGIa.mjs";
import { t as primeLocation } from "./location-CE2youYv.mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { t as FenceSketch } from "./fence-sketch-CbQXPV4X.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/settings-Cg7qP4FE.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var searchPlaces = createServerFn({ method: "GET" }).validator((input) => {
	const query = input.trim().slice(0, 140);
	if (query.length < 3) throw new Error("Type at least 3 letters");
	return query;
}).handler(createSsrRpc("5517f3203814449be0d48bac1c6384bbac34296f9eed1079a73927390a1fcd0b"));
function rateText(n) {
	return Number.isInteger(n) ? String(n) : n.toFixed(2);
}
function SettingsPage() {
	const settings = useStore((state) => state.settings);
	const shifts = useStore((state) => state.shifts);
	const cash = useStore((state) => state.cash);
	const gps = useStore((state) => state.gps);
	const updateSettings = useStore((state) => state.updateSettings);
	const setFence = useStore((state) => state.setFence);
	const clearFence = useStore((state) => state.clearFence);
	const resetAll = useStore((state) => state.resetAll);
	const snapshot = yearSnapshot(shifts, cash, settings, Date.now());
	const [storeRate, setStoreRate] = (0, import_react.useState)(rateText(settings.storeRate));
	const [driveRate, setDriveRate] = (0, import_react.useState)(rateText(settings.driveRate));
	const [other, setOther] = (0, import_react.useState)(settings.otherIncome ? String(settings.otherIncome) : "");
	const [query, setQuery] = (0, import_react.useState)("");
	const [places, setPlaces] = (0, import_react.useState)([]);
	const [searchNote, setSearchNote] = (0, import_react.useState)(null);
	const [searching, setSearching] = (0, import_react.useState)(false);
	const [pinNote, setPinNote] = (0, import_react.useState)(null);
	const [armed, setArmed] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const text = query.trim();
		if (text.length < 3) {
			setPlaces([]);
			setSearchNote(null);
			return;
		}
		let dead = false;
		const timer = window.setTimeout(() => {
			setSearching(true);
			searchPlaces({ data: text }).then((result) => {
				if (dead) return;
				if (!result.ok) {
					setPlaces([]);
					setSearchNote(result.message);
					return;
				}
				setPlaces(result.places);
				setSearchNote(result.places.length ? null : "Nothing matched. Try the street and city.");
			}).catch(() => {
				if (!dead) setSearchNote("Couldn't search just now. Drop a pin from where you're standing instead.");
			}).finally(() => {
				if (!dead) setSearching(false);
			});
		}, 450);
		return () => {
			dead = true;
			window.clearTimeout(timer);
		};
	}, [query]);
	function commitRate(raw, key) {
		const n = Number(raw);
		if (!Number.isFinite(n) || n < 0 || n > 500) return;
		updateSettings({ [key]: Math.round(n * 100) / 100 });
	}
	async function dropPin() {
		setPinNote(null);
		if (!await primeLocation()) {
			setPinNote(useStore.getState().gps.status === "denied" ? "Location is blocked for this site. Allow it in the browser settings, then try again." : "No fix yet. Step near a window and try again.");
			return;
		}
		const fix = useStore.getState().gps;
		if (fix.lat == null || fix.lng == null) return;
		const radiusM = settings.fence?.radiusM ?? 90;
		setFence({
			lat: fix.lat,
			lng: fix.lng,
			radiusM,
			label: "Where I was standing"
		});
		if ((fix.accuracy ?? 0) > 100) setPinNote(`Saved, but the fix was only good to about ${Math.round(fix.accuracy ?? 0)} m. Move the circle if the building feels wrong.`);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid gap-4 pt-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-4xl tracking-tight",
				children: "Setup"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm leading-relaxed text-muted",
				children: "Rates, the store circle, and how the Bossier City estimate is figured. Shifts stay on this phone."
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Panel, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-medium",
					children: "Hourly rates"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 grid gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "In the store",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
							inputMode: "decimal",
							value: storeRate,
							onChange: (event) => {
								setStoreRate(event.target.value);
								commitRate(event.target.value, "storeRate");
							}
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Driving",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
							inputMode: "decimal",
							value: driveRate,
							onChange: (event) => {
								setDriveRate(event.target.value);
								commitRate(event.target.value, "driveRate");
							}
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm text-muted",
					children: "Changing these recalculates days you've already logged."
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Panel, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-medium",
					children: "Store circle"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm leading-relaxed text-muted",
					children: "Inside is store pay. Outside, while a shift is running, is driving pay. A fuzzy GPS fix holds the last rate instead of flipping every few seconds. If you tap Store or Driving, that choice sticks until you follow location again."
				}),
				settings.fence ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm",
						children: settings.fence.label
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FenceSketch, {
						fence: settings.fence,
						gps
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: `Circle size · ${formatRadius(settings.fence.radiusM)}`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "range",
							min: 40,
							max: 400,
							step: 10,
							value: settings.fence.radiusM,
							"aria-label": "Store circle radius",
							onChange: (event) => {
								const fence = useStore.getState().settings.fence;
								if (!fence) return;
								setFence({
									...fence,
									radiusM: Number(event.target.value)
								});
							}
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: "Cover the building, not the whole town. About 90 m is a small store plus the front lot."
					})
				] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm text-muted",
					children: "No pin yet. Stand in the store, or search the address."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 grid gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: () => void dropPin(),
						children: settings.fence ? "Move pin to where I'm standing" : "Drop a pin where I'm standing"
					}), settings.fence ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						onClick: clearFence,
						children: "Remove pin"
					}) : null]
				}),
				pinNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm text-muted",
					children: pinNote
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Search an address",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
								value: query,
								onChange: (event) => setQuery(event.target.value),
								placeholder: "Street, Bossier City"
							})
						}),
						searching ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-muted",
							children: "Searching…"
						}) : null,
						searchNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-muted",
							children: searchNote
						}) : null,
						places.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "mt-2 grid gap-2",
							children: places.map((place) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "press w-full rounded-lg border border-border px-3 py-3 text-left text-sm leading-relaxed",
								onClick: () => {
									setFence({
										lat: place.lat,
										lng: place.lng,
										radiusM: settings.fence?.radiusM ?? 90,
										label: place.label.slice(0, 80)
									});
									setQuery("");
									setPlaces([]);
								},
								children: place.label
							}) }, place.id))
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-muted",
							children: "Address search sends the text you type to a map service. Your shifts and pin do not leave the phone."
						})
					]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Panel, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-medium",
					children: "Tax estimate"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm leading-relaxed text-muted",
					children: "2026 rules for someone working in Bossier City. Federal tax uses the standard deduction and the ordinary brackets. Louisiana is a flat 3% after its own deduction. Social Security is 6.2% and Medicare is 1.45%. Bossier City and Bossier Parish don't withhold a local wage tax. Cash is treated as taxable tips. This is an estimate, not a filing."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 grid gap-2",
					role: "radiogroup",
					"aria-label": "Filing status",
					children: Object.keys(FILING_LABEL).map((filing) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						role: "radio",
						"aria-checked": settings.filing === filing,
						onClick: () => updateSettings({ filing }),
						className: `press h-12 rounded-lg border px-3 text-left text-base ${settings.filing === filing ? "border-accent bg-surface-2 text-fg" : "border-border text-muted"}`,
						children: FILING_LABEL[filing]
					}, filing))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Other wages you expect this year",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
							inputMode: "decimal",
							value: other,
							placeholder: "0",
							onChange: (event) => {
								setOther(event.target.value);
								const n = Number(event.target.value.replace(/[$,\s]/g, ""));
								if (event.target.value.trim() === "") {
									updateSettings({ otherIncome: 0 });
									return;
								}
								if (Number.isFinite(n) && n >= 0 && n <= 2e6) updateSettings({ otherIncome: Math.round(n) });
							}
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: "Leave this at 0 if Lotline is your only pay. It keeps the bracket from being too low when you also work somewhere else."
					})]
				}),
				snapshot.totalIncome > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-4 text-sm leading-relaxed tabular-nums text-muted",
					children: [
						"On ",
						money(snapshot.totalIncome),
						" this year, the estimate is ",
						money(snapshot.tax.federal),
						" federal,",
						" ",
						money(snapshot.tax.state),
						" Louisiana, ",
						money(snapshot.tax.socialSecurity),
						" Social Security, and",
						" ",
						money(snapshot.tax.medicare),
						" Medicare. You keep about ",
						Math.round((1 - snapshot.effective) * 100),
						"¢ of each dollar."
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-sm text-muted",
					children: "Log a shift and the split shows up here."
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Panel, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-base font-medium",
				children: "On your phone"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm leading-relaxed text-muted",
				children: "Add Lotline to your home screen so it's one tap before a shift. On iPhone, use Share, then Add to Home Screen. On Android, use the browser menu, then Install app or Add to Home screen. Keep it open while you work. Locking the phone or switching apps pauses location, and Lotline will ask what to do with that gap."
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Panel, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-medium",
					children: "On this phone"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm leading-relaxed text-muted",
					children: "Erasing clears shifts, cash, rates, and the store pin from this browser. It can't be undone."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "danger",
						onClick: () => {
							if (!armed) {
								setArmed(true);
								return;
							}
							resetAll();
							setStoreRate("10");
							setDriveRate("5");
							setOther("");
							setArmed(false);
						},
						children: armed ? "Confirm erase" : "Erase everything on this phone"
					})
				})
			] })
		]
	});
}
//#endregion
export { SettingsPage as component };
