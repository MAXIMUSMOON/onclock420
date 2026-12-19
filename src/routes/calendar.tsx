import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button, Field, Line, MoneyPair, Panel, TextInput } from "@/components/ui";
import {
  addDaysKey,
  cellMoney,
  clockTime,
  dateKey,
  dayBounds,
  dayTitle,
  hoursLabel,
  isDateKey,
  money,
  monthTitle,
  parseMoney,
} from "@/lib/format";
import { rangeTotals, shiftStarted, slicesOnDay, takeHome, yearSnapshot } from "@/lib/pay";
import { openShift, useStore } from "@/lib/store";
import { useNow } from "@/lib/use-tracker";

type CalendarSearch = { d?: string };

export const Route = createFileRoute("/calendar")({
  validateSearch: (search: Record<string, unknown>): CalendarSearch => {
    const d = typeof search.d === "string" && isDateKey(search.d) ? search.d : undefined;
    return { d };
  },
  head: () => ({ meta: [{ title: "Calendar · Hours" }] }),
  component: CalendarPage,
});

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

function monthCells(year: number, month: number) {
  const first = new Date(year, month, 1);
  const weekday = first.getDay();
  const sinceMonday = weekday === 0 ? 6 : weekday - 1;
  const start = new Date(year, month, 1 - sinceMonday);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

function CalendarPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/calendar" });
  const settings = useStore((state) => state.settings);
  const shifts = useStore((state) => state.shifts);
  const cash = useStore((state) => state.cash);
  const shift = openShift(shifts);
  const now = useNow(shift != null);
  const today = dateKey(now);
  const workDay = shift ? dateKey(shiftStarted(shift)) : today;
  const selected = search.d && isDateKey(search.d) ? search.d : workDay;
  const [cursor, setCursor] = useState(() => {
    const [y, m] = selected.split("-").map(Number);
    return { year: y ?? new Date().getFullYear(), month: (m ?? 1) - 1 };
  });
  const [showHourly, setShowHourly] = useState(true);

  useEffect(() => {
    if (!search.d) return;
    const [y, m] = search.d.split("-").map(Number);
    const month = (m ?? 1) - 1;
    setCursor((prev) =>
      prev.year === y && prev.month === month ? prev : { year: y ?? prev.year, month },
    );
  }, [search.d]);

  const cells = monthCells(cursor.year, cursor.month);
  const monthStart = new Date(cursor.year, cursor.month, 1).getTime();
  const monthEnd = new Date(cursor.year, cursor.month + 1, 1).getTime();
  const monthTotals = rangeTotals(shifts, cash, settings, monthStart, monthEnd, now);

  function choose(key: string) {
    void navigate({ search: { d: key } });
  }

  return (
    <div className="w-full min-w-0 overflow-x-hidden pt-6">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <h1 className="min-w-0 font-display text-3xl tracking-tight">{monthTitle(cursor.year, cursor.month)}</h1>
        <div className="flex gap-2">
          <button
            type="button"
            className="press h-12 w-12 rounded-lg border border-border text-lg"
            aria-label="Previous month"
            onClick={() =>
              setCursor((prev) => {
                const date = new Date(prev.year, prev.month - 1, 1);
                return { year: date.getFullYear(), month: date.getMonth() };
              })
            }
          >
            ‹
          </button>
          <button
            type="button"
            className="press h-12 w-12 rounded-lg border border-border text-lg"
            aria-label="Next month"
            onClick={() =>
              setCursor((prev) => {
                const date = new Date(prev.year, prev.month + 1, 1);
                return { year: date.getFullYear(), month: date.getMonth() };
              })
            }
          >
            ›
          </button>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={showHourly}
        className="mt-4 flex w-full items-center justify-between gap-3 text-left"
        onClick={() => setShowHourly((on) => !on)}
      >
        <span>
          Hourly pay
          <span className="mt-1 block text-sm text-muted">
            {showHourly ? "On for every day" : "Off for every day"}
          </span>
        </span>
        <span className={`pay-switch ${showHourly ? "pay-switch-on" : ""}`} aria-hidden="true" />
      </button>
      <p className="mt-3 text-sm tabular-nums text-muted">
        {money(showHourly ? monthTotals.gross : monthTotals.cash)} {showHourly ? "before tax" : "cash"} this month
      </p>

      <div className="mt-4 grid w-full min-w-0 grid-cols-7 gap-y-2 overflow-x-hidden text-center text-xs text-muted">
        {WEEKDAYS.map((label, index) => (
          <div key={`${label}-${index}`} className="py-1">
            {label}
          </div>
        ))}
      </div>
      <div className="grid w-full min-w-0 grid-cols-7 gap-y-2 overflow-x-hidden">
        {cells.map((date) => {
          const key = dateKey(date.getTime());
          const inMonth = date.getMonth() === cursor.month;
          const bounds = dayBounds(key);
          const totals = rangeTotals(shifts, cash, settings, bounds.start, bounds.end, now);
          const amount = cellMoney(showHourly ? totals.gross : totals.cash);
          const isSelected = key === selected;
          const isToday = key === today;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => choose(key)}
              className={`flex h-12 min-w-0 flex-col items-center justify-center overflow-hidden rounded-lg px-0.5 ${isSelected ? "bg-surface-2" : ""} ${isToday ? "ring-1 ring-cyan" : ""} ${inMonth ? "" : "opacity-40"}`}
            >
              <span className="text-xs text-muted">{date.getDate()}</span>
              <span className="mt-1 max-w-full truncate text-xs font-medium tabular-nums text-fg">{amount}</span>
            </button>
          );
        })}
      </div>

      <DayDetail dayKey={selected} now={now} showHourly={showHourly} />
      <p className="mt-4 text-sm text-muted">
        The switch turns hourly pay on or off for every day. Your hours stay saved. Cash is not taxed.
      </p>
    </div>
  );
}

function DayDetail({ dayKey, now, showHourly }: { dayKey: string; now: number; showHourly: boolean }) {
  const settings = useStore((state) => state.settings);
  const shifts = useStore((state) => state.shifts);
  const cash = useStore((state) => state.cash);
  const addCash = useStore((state) => state.addCash);
  const deleteCash = useStore((state) => state.deleteCash);
  const addSplitHours = useStore((state) => state.addSplitHours);
  const setDayHours = useStore((state) => state.setDayHours);
  const deleteSegment = useStore((state) => state.deleteSegment);
  const flipSegment = useStore((state) => state.flipSegment);
  const markDrivingOvertime = useStore((state) => state.markDrivingOvertime);
  const bounds = dayBounds(dayKey);
  const totals = rangeTotals(shifts, cash, settings, bounds.start, bounds.end, now);
  const year = yearSnapshot(shifts, cash, settings, now);
  const net = takeHome(totals, year.effective);
  const slices = slicesOnDay(shifts, settings, dayKey, now);
  const entries = cash.filter((entry) => entry.date === dayKey);
  const [cashOpen, setCashOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [startText, setStartText] = useState("09:00");
  const [endText, setEndText] = useState("17:00");
  const [drivePct, setDrivePct] = useState(0);
  const [overtime, setOvertime] = useState(false);
  const [storeHours, setStoreHours] = useState("");
  const [driveHours, setDriveHours] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setCashOpen(false);
    setTimeOpen(false);
    setEditOpen(false);
    setFormError(null);
    setAmount("");
    setNote("");
  }, [dayKey]);

  function onCash(event: FormEvent) {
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

  function onTime(event: FormEvent) {
    event.preventDefault();
    const startParts = startText.split(":").map(Number);
    const endParts = endText.split(":").map(Number);
    if (startParts.length < 2 || endParts.length < 2 || startParts.some(Number.isNaN) || endParts.some(Number.isNaN)) {
      setFormError("Enter a start and end time.");
      return;
    }
    const base = new Date(bounds.start);
    const start = new Date(base.getFullYear(), base.getMonth(), base.getDate(), startParts[0], startParts[1]).getTime();
    let end = new Date(base.getFullYear(), base.getMonth(), base.getDate(), endParts[0], endParts[1]).getTime();
    if (end <= start) end += 86_400_000;
    const result = addSplitHours(start, end, drivePct / 100, overtime);
    if (!result.ok) {
      setFormError(result.reason);
      return;
    }
    setFormError(null);
    setTimeOpen(false);
  }

  function hoursField(ms: number) {
    const hours = Math.round((ms / 3_600_000) * 100) / 100;
    return hours > 0 ? String(hours) : "";
  }

  function readHours(value: string) {
    if (value.trim() === "") return 0;
    const n = Number(value.trim().replace(",", "."));
    if (!Number.isFinite(n)) return null;
    return Math.round(n * 100) / 100;
  }

  function onEdit(event: FormEvent) {
    event.preventDefault();
    const storeH = readHours(storeHours);
    const driveH = readHours(driveHours);
    if (storeH == null || driveH == null) {
      setFormError("Enter hours as a number, or leave the field blank for zero.");
      return;
    }
    const result = setDayHours(dayKey, storeH, driveH);
    if (!result.ok) {
      setFormError(result.reason);
      return;
    }
    setFormError(null);
    setEditOpen(false);
  }

  const typedStore = readHours(storeHours) ?? 0;
  const typedDrive = readHours(driveHours) ?? 0;
  const punches = shifts
    .filter((shift) => {
      const started = shiftStarted(shift);
      return started >= bounds.start && started < bounds.end;
    })
    .map((shift) => {
      const start = shiftStarted(shift);
      const open = shift.segments.some((segment) => segment.end === null);
      const end = open ? now : Math.max(...shift.segments.map((segment) => segment.end ?? start));
      return { id: shift.id, start, end, open };
    })
    .sort((a, b) => a.start - b.start);

  return (
    <Panel className="mt-4">
      <h2 className="font-display text-2xl tracking-tight">{dayTitle(dayKey)}</h2>
      <div className="mt-4">
        <MoneyPair gross={showHourly ? totals.gross : totals.cash} net={showHourly ? net : totals.cash} />
        <p className="mt-2 text-sm text-muted">
          {showHourly ? "Before tax, with the estimate beside it." : "Hourly pay is off. This is cash only."}
        </p>
      </div>
      <div className="mt-4">
        {punches.map((punch) => (
          <div key={punch.id}>
            <Line label="Clock in" value={clockTime(punch.start)} />
            <Line
              label="Clock out"
              value={
                punch.open
                  ? "Still in"
                  : dateKey(punch.end) === dayKey
                    ? clockTime(punch.end)
                    : `${clockTime(punch.end)}, next day`
              }
            />
          </div>
        ))}
        {showHourly ? (
          <>
            <Line label="In the store" value={money(totals.storePay)} hint={hoursLabel(totals.storeMs)} />
            <Line label="Driving" value={money(totals.drivePay)} hint={hoursLabel(totals.driveMs)} />
            {totals.overtimeMs > 0 ? (
              <Line label="Overtime" value={money(totals.overtimePay)} hint={hoursLabel(totals.overtimeMs)} />
            ) : null}
          </>
        ) : null}
        <Line label="Cash" value={money(totals.cash)} hint="Not taxed" />
      </div>

      {slices.length > 0 ? (
        <details className="time-blocks mt-2 border-t border-border pt-3">
          <summary>
            <span>Time blocks</span>
            <span className="tabular-nums text-muted">{slices.length}</span>
          </summary>
          <ul className="mt-3 grid gap-3">
            {slices.map((slice) => (
              <li key={`${slice.segment.id}-${slice.start}`} className="grid gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <p>
                    {slice.segment.overtime ? "Overtime · " : ""}
                    {slice.segment.zone === "store" ? "Store" : "Driving"}
                    <span className="mt-1 block text-sm text-muted">
                      {clockTime(slice.start)} – {slice.open ? "now" : clockTime(slice.end)}
                      {slice.spans ? " · after midnight, still this day" : ""}
                    </span>
                  </p>
                  <p className="tabular-nums">{money(slice.pay)}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="secondary" onClick={() => flipSegment(slice.shiftId, slice.segment.id)}>
                    Mark as {slice.segment.zone === "store" ? "driving" : "store"}
                  </Button>
                  {slice.segment.zone === "drive" && !slice.segment.overtime ? (
                    <Button variant="secondary" onClick={() => markDrivingOvertime(dayKey, slice.segment.id)}>
                      Overtime driving
                    </Button>
                  ) : slice.open ? (
                    <Button variant="ghost" disabled>
                      Still open
                    </Button>
                  ) : (
                    <Button variant="ghost" onClick={() => deleteSegment(slice.shiftId, slice.segment.id)}>
                      Remove
                    </Button>
                  )}
                </div>
                {slice.segment.zone === "drive" && !slice.segment.overtime && !slice.open ? (
                  <Button variant="ghost" onClick={() => deleteSegment(slice.shiftId, slice.segment.id)}>
                    Remove
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </details>
      ) : (
        <p className="mt-4 text-sm text-muted">No hours logged this day.</p>
      )}

      {slices.some((slice) => slice.segment.zone === "drive" && !slice.segment.overtime) ? (
        <div className="mt-4">
          <Button variant="secondary" onClick={() => markDrivingOvertime(dayKey)}>
            Mark all driving as overtime
          </Button>
        </div>
      ) : null}

      {entries.length > 0 ? (
        <ul className="mt-4 grid gap-2">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-center justify-between gap-3">
              <p className="min-w-0">
                <span className="tabular-nums">{money(entry.amount)}</span>
                {entry.note ? <span className="mt-1 block truncate text-sm text-muted">{entry.note}</span> : null}
              </p>
              <button type="button" className="h-11 shrink-0 px-2 text-sm text-muted" onClick={() => deleteCash(entry.id)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-4 grid gap-2">
        <Button variant="secondary" onClick={() => { setCashOpen((open) => !open); setTimeOpen(false); setEditOpen(false); setFormError(null); }}>
          {cashOpen ? "Close cash" : "Add cash"}
        </Button>
        {cashOpen ? (
          <form className="grid gap-3" onSubmit={onCash}>
            <Field label="Amount">
              <TextInput inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" />
            </Field>
            <Field label="Note, optional">
              <TextInput value={note} onChange={(event) => setNote(event.target.value)} placeholder="Tips" maxLength={80} />
            </Field>
            <Button type="submit">Save cash</Button>
          </form>
        ) : null}
        <Button
          variant="secondary"
          onClick={() => {
            setEditOpen((open) => !open);
            setCashOpen(false);
            setTimeOpen(false);
            setFormError(null);
            setStoreHours(hoursField(totals.storeMs));
            setDriveHours(hoursField(totals.driveMs));
          }}
        >
          {editOpen ? "Close edit" : "Edit hours"}
        </Button>
        {editOpen ? (
          <form className="grid gap-3" onSubmit={onEdit}>
            <Field label={`In the store · ${money(settings.storeRate)}/hr`}>
              <TextInput
                inputMode="decimal"
                value={storeHours}
                onChange={(event) => setStoreHours(event.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label={`Driving · ${money(settings.driveRate)}/hr`}>
              <TextInput
                inputMode="decimal"
                value={driveHours}
                onChange={(event) => setDriveHours(event.target.value)}
                placeholder="0"
              />
            </Field>
            <p className="text-sm tabular-nums text-muted">
              {money(typedStore * settings.storeRate + typedDrive * settings.driveRate)} before tax. Cash on this day stays.
            </p>
            <Button type="submit">Save hours</Button>
          </form>
        ) : null}
        <Button variant="secondary" onClick={() => { setTimeOpen((open) => !open); setCashOpen(false); setEditOpen(false); setFormError(null); }}>
          {timeOpen ? "Close hours" : "Add hours"}
        </Button>
        {timeOpen ? (
          <form className="grid gap-3" onSubmit={onTime}>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Start">
                <TextInput type="time" value={startText} onChange={(event) => setStartText(event.target.value)} required />
              </Field>
              <Field label="End">
                <TextInput type="time" value={endText} onChange={(event) => setEndText(event.target.value)} required />
              </Field>
            </div>
            <SplitSlider
              startText={startText}
              endText={endText}
              dayStart={bounds.start}
              drivePct={drivePct}
              overtime={overtime}
              storeRate={settings.storeRate}
              driveRate={settings.driveRate}
              onChange={setDrivePct}
              onOvertime={setOvertime}
            />
            <Button type="submit">Save hours</Button>
          </form>
        ) : null}
        {formError ? <p className="text-sm text-danger">{formError}</p> : null}
      </div>
    </Panel>
  );
}

function clockSpan(dayStart: number, startText: string, endText: string) {
  const startParts = startText.split(":").map(Number);
  const endParts = endText.split(":").map(Number);
  if (startParts.length < 2 || endParts.length < 2 || startParts.some(Number.isNaN) || endParts.some(Number.isNaN)) {
    return null;
  }
  const base = new Date(dayStart);
  const start = new Date(base.getFullYear(), base.getMonth(), base.getDate(), startParts[0], startParts[1]).getTime();
  let end = new Date(base.getFullYear(), base.getMonth(), base.getDate(), endParts[0], endParts[1]).getTime();
  const overnight = end <= start;
  if (overnight) end += 86_400_000;
  return { ms: end - start, overnight };
}

function SplitSlider({
  startText,
  endText,
  dayStart,
  drivePct,
  overtime,
  storeRate,
  driveRate,
  onChange,
  onOvertime,
}: {
  startText: string;
  endText: string;
  dayStart: number;
  drivePct: number;
  overtime: boolean;
  storeRate: number;
  driveRate: number;
  onChange: (value: number) => void;
  onOvertime: (value: boolean) => void;
}) {
  const span = clockSpan(dayStart, startText, endText);
  const ms = span?.ms ?? 0;
  const driveMs = Math.round(ms * (drivePct / 100));
  const storeMs = Math.max(0, ms - driveMs);
  const mult = overtime ? 1.5 : 1;
  const storePay = (storeMs / 3_600_000) * storeRate * mult;
  const drivePay = (driveMs / 3_600_000) * driveRate * mult;
  return (
    <div className="grid gap-4">
      <Button type="button" variant={overtime ? "primary" : "secondary"} onClick={() => onOvertime(!overtime)}>
        {overtime ? "Overtime on" : "Overtime off"}
      </Button>
      <div className="grid gap-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-base">In the store</p>
          <p className="text-base text-muted">{drivePct}% driving</p>
        </div>
        <input
          className="split-slider"
          type="range"
          min={0}
          max={100}
          step={1}
          value={drivePct}
          aria-label="Percent of this time spent driving"
          onChange={(event) => onChange(Number(event.target.value))}
        />
      </div>
      {span ? (
        <div className="grid gap-3">
          <div>
            <p className="text-sm text-muted">Total{overtime ? " · time and a half" : ""}</p>
            <p className="mt-1 font-display text-4xl leading-none tabular-nums tracking-tight">{money(storePay + drivePay)}</p>
            <p className="mt-2 text-base tabular-nums text-muted">{hoursLabel(ms)}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-border pt-3">
            <div>
              <p className="text-sm text-muted">In the store</p>
              <p className="mt-1 text-xl tabular-nums">{money(storePay)}</p>
              <p className="text-sm tabular-nums text-muted">{hoursLabel(storeMs)}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted">Driving</p>
              <p className="mt-1 text-xl tabular-nums">{money(drivePay)}</p>
              <p className="text-sm tabular-nums text-muted">{hoursLabel(driveMs)}</p>
            </div>
          </div>
          {span.overnight ? <p className="text-sm text-muted">Past midnight, still this day.</p> : null}
        </div>
      ) : (
        <p className="text-base text-muted">Set a start and end, then slide.</p>
      )}
    </div>
  );
}
