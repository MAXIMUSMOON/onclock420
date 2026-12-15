import { i as __toESM } from "../_runtime.mjs";
import { X as require_jsx_runtime, Y as require_react, x as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { A as slicesOnDay, C as monthTitle, D as rangeTotals, E as parseMoney, M as useStore, N as yearSnapshot, S as money, T as openShift, a as MoneyPair, b as hoursLabel, f as clockTime, h as dayTitle, i as Line, l as afterTax, m as dayBounds, o as Panel, p as dateKey, r as Field, s as TextInput, t as Button, u as cellMoney, x as isDateKey } from "./ui-CBDtkGIa.mjs";
import { n as Route$2, r as useNow } from "./router-BLNTBun_.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/calendar-Lc0LaRCt.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var WEEKDAYS = [
	"S",
	"M",
	"T",
	"W",
	"T",
	"F",
	"S"
];
function monthCells(year, month) {
	const first = new Date(year, month, 1);
	const start = new Date(year, month, 1 - first.getDay());
	return Array.from({ length: 42 }, (_, index) => {
		const date = new Date(start);
		date.setDate(start.getDate() + index);
		return date;
	});
}
function CalendarPage() {
	const search = Route$2.useSearch();
	const navigate = useNavigate({ from: "/calendar" });
	const settings = useStore((state) => state.settings);
	const shifts = useStore((state) => state.shifts);
	const cash = useStore((state) => state.cash);
	const shift = openShift(shifts);
	const now = useNow(shift != null);
	const today = dateKey(now);
	const selected = search.d && isDateKey(search.d) ? search.d : today;
	const [cursor, setCursor] = (0, import_react.useState)(() => {
		const [y, m] = selected.split("-").map(Number);
		return {
			year: y ?? (/* @__PURE__ */ new Date()).getFullYear(),
			month: (m ?? 1) - 1
		};
	});
	(0, import_react.useEffect)(() => {
		if (!search.d) return;
		const [y, m] = search.d.split("-").map(Number);
		const month = (m ?? 1) - 1;
		setCursor((prev) => prev.year === y && prev.month === month ? prev : {
			year: y ?? prev.year,
			month
		});
	}, [search.d]);
	const cells = monthCells(cursor.year, cursor.month);
	const monthStart = new Date(cursor.year, cursor.month, 1).getTime();
	const monthEnd = new Date(cursor.year, cursor.month + 1, 1).getTime();
	const monthTotals = rangeTotals(shifts, cash, settings, monthStart, monthEnd, now);
	const year = yearSnapshot(shifts, cash, settings, now);
	function choose(key) {
		navigate({ search: { d: key } });
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pt-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-3xl tracking-tight",
					children: monthTitle(cursor.year, cursor.month)
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "press h-12 w-12 rounded-lg border border-border text-lg",
						"aria-label": "Previous month",
						onClick: () => setCursor((prev) => {
							const date = new Date(prev.year, prev.month - 1, 1);
							return {
								year: date.getFullYear(),
								month: date.getMonth()
							};
						}),
						children: "‹"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "press h-12 w-12 rounded-lg border border-border text-lg",
						"aria-label": "Next month",
						onClick: () => setCursor((prev) => {
							const date = new Date(prev.year, prev.month + 1, 1);
							return {
								year: date.getFullYear(),
								month: date.getMonth()
							};
						}),
						children: "›"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-sm tabular-nums text-muted",
				children: [money(monthTotals.gross), " before tax this month"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 grid grid-cols-7 gap-1 text-center text-xs text-muted",
				children: WEEKDAYS.map((label, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "py-1",
					children: label
				}, `${label}-${index}`))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-7 gap-1",
				children: cells.map((date) => {
					const key = dateKey(date.getTime());
					const inMonth = date.getMonth() === cursor.month;
					const bounds = dayBounds(key);
					const gross = rangeTotals(shifts, cash, settings, bounds.start, bounds.end, now).gross;
					const amount = cellMoney(gross);
					const isSelected = key === selected;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"aria-pressed": isSelected,
						onClick: () => choose(key),
						className: `flex h-16 flex-col items-center justify-center rounded-lg px-0.5 ${isSelected ? "bg-surface-2" : ""} ${key === today ? "ring-1 ring-border" : ""} ${inMonth ? "" : "opacity-40"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-muted",
							children: date.getDate()
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-1 max-w-full truncate text-xs font-medium tabular-nums text-fg",
							children: amount
						})]
					}, key);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DayDetail, {
				dayKey: selected,
				now
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-4 text-sm text-muted",
				children: [
					"Numbers in the squares are before tax, wages plus cash. After tax uses your ",
					year.year,
					" estimate."
				]
			})
		]
	});
}
function DayDetail({ dayKey, now }) {
	const settings = useStore((state) => state.settings);
	const shifts = useStore((state) => state.shifts);
	const cash = useStore((state) => state.cash);
	const addCash = useStore((state) => state.addCash);
	const deleteCash = useStore((state) => state.deleteCash);
	const addManual = useStore((state) => state.addManual);
	const deleteSegment = useStore((state) => state.deleteSegment);
	const flipSegment = useStore((state) => state.flipSegment);
	const bounds = dayBounds(dayKey);
	const totals = rangeTotals(shifts, cash, settings, bounds.start, bounds.end, now);
	const year = yearSnapshot(shifts, cash, settings, now);
	const net = afterTax(totals.gross, year.effective);
	const slices = slicesOnDay(shifts, settings, dayKey, now);
	const entries = cash.filter((entry) => entry.date === dayKey);
	const [cashOpen, setCashOpen] = (0, import_react.useState)(false);
	const [timeOpen, setTimeOpen] = (0, import_react.useState)(false);
	const [amount, setAmount] = (0, import_react.useState)("");
	const [note, setNote] = (0, import_react.useState)("");
	const [zone, setZone] = (0, import_react.useState)("store");
	const [startText, setStartText] = (0, import_react.useState)("09:00");
	const [endText, setEndText] = (0, import_react.useState)("17:00");
	const [formError, setFormError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		setCashOpen(false);
		setTimeOpen(false);
		setFormError(null);
		setAmount("");
		setNote("");
	}, [dayKey]);
	function onCash(event) {
		event.preventDefault();
		const parsed = parseMoney(amount);
		if (parsed == null) {
			setFormError("Enter a cash amount greater than zero.");
			return;
		}
		addCash(dayKey, parsed, note.trim());
		setAmount("");
		setNote("");
		setFormError(null);
		setCashOpen(false);
	}
	function onTime(event) {
		event.preventDefault();
		const startParts = startText.split(":").map(Number);
		const endParts = endText.split(":").map(Number);
		if (startParts.length < 2 || endParts.length < 2 || startParts.some(Number.isNaN) || endParts.some(Number.isNaN)) {
			setFormError("Enter a start and end time.");
			return;
		}
		const base = new Date(bounds.start);
		const start = new Date(base.getFullYear(), base.getMonth(), base.getDate(), startParts[0], startParts[1]).getTime();
		const end = new Date(base.getFullYear(), base.getMonth(), base.getDate(), endParts[0], endParts[1]).getTime();
		const result = addManual(start, end, zone);
		if (!result.ok) {
			setFormError(result.reason);
			return;
		}
		setFormError(null);
		setTimeOpen(false);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Panel, {
		className: "mt-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-display text-2xl tracking-tight",
				children: dayTitle(dayKey)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MoneyPair, {
					gross: totals.gross,
					net
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: "Before tax, with the estimate beside it."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
						label: "In the store",
						value: money(totals.storePay),
						hint: hoursLabel(totals.storeMs)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
						label: "Driving",
						value: money(totals.drivePay),
						hint: hoursLabel(totals.driveMs)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
						label: "Cash",
						value: money(totals.cash),
						hint: entries.length ? `${entries.length} entr${entries.length === 1 ? "y" : "ies"}` : "Nothing entered"
					})
				]
			}),
			slices.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-2 grid gap-3 border-t border-border pt-4",
				children: slices.map((slice) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "grid gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [slice.segment.zone === "store" ? "Store" : "Driving", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "mt-1 block text-sm text-muted",
							children: [
								clockTime(slice.start),
								" – ",
								slice.open ? "now" : clockTime(slice.end),
								slice.spans ? " · continues another day" : "",
								" · ",
								slice.segment.source === "gps" ? "Location" : slice.segment.source === "pinned" ? "Pinned" : "Entered"
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "tabular-nums",
							children: money(slice.pay)
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "secondary",
							onClick: () => flipSegment(slice.shiftId, slice.segment.id),
							children: ["Mark as ", slice.segment.zone === "store" ? "driving" : "store"]
						}), slice.open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							disabled: true,
							children: "Still open"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							onClick: () => deleteSegment(slice.shiftId, slice.segment.id),
							children: "Remove"
						})]
					})]
				}, slice.segment.id))
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm text-muted",
				children: "No hours logged this day."
			}),
			entries.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-4 grid gap-2",
				children: entries.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "tabular-nums",
							children: money(entry.amount)
						}), entry.note ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-1 block truncate text-sm text-muted",
							children: entry.note
						}) : null]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "h-11 shrink-0 px-2 text-sm text-muted",
						onClick: () => deleteCash(entry.id),
						children: "Remove"
					})]
				}, entry.id))
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 grid gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						onClick: () => {
							setCashOpen((open) => !open);
							setTimeOpen(false);
							setFormError(null);
						},
						children: cashOpen ? "Close cash" : "Add cash"
					}),
					cashOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "grid gap-3",
						onSubmit: onCash,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Amount",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
									inputMode: "decimal",
									value: amount,
									onChange: (event) => setAmount(event.target.value),
									placeholder: "0.00"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Note, optional",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
									value: note,
									onChange: (event) => setNote(event.target.value),
									placeholder: "Tips",
									maxLength: 80
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								children: "Save cash"
							})
						]
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						onClick: () => {
							setTimeOpen((open) => !open);
							setCashOpen(false);
							setFormError(null);
						},
						children: timeOpen ? "Close hours" : "Add hours"
					}),
					timeOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "grid gap-3",
						onSubmit: onTime,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: zone === "store" ? "primary" : "secondary",
									onClick: () => setZone("store"),
									children: "Store"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: zone === "drive" ? "primary" : "secondary",
									onClick: () => setZone("drive"),
									children: "Driving"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Start",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
										type: "time",
										value: startText,
										onChange: (event) => setStartText(event.target.value),
										required: true
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "End",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
										type: "time",
										value: endText,
										onChange: (event) => setEndText(event.target.value),
										required: true
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								children: "Save hours"
							})
						]
					}) : null,
					formError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-danger",
						children: formError
					}) : null
				]
			})
		]
	});
}
//#endregion
export { CalendarPage as component };
