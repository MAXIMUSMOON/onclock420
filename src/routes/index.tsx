import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { LocationNote } from "@/components/shift-controls";
import { Line, MoneyPair, Panel } from "@/components/ui";
import { Button } from "@/components/ui";
import {
  addDaysKey,
  cellMoney,
  dateKey,
  dayBounds,
  hoursLabel,
  money,
  weekStartKey,
} from "@/lib/format";
import { formatDistance, DEFAULT_RADIUS_M } from "@/lib/geo";
import { primeLocation } from "@/lib/location";
import { rangeTotals, shiftStarted, takeHome, yearSnapshot } from "@/lib/pay";
import { openSegment, openShift, useStore } from "@/lib/store";
import { useNow } from "@/lib/use-tracker";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Today · Hours" }] }),
  component: TodayPage,
});

function rateText(n: number) {
  return Number.isInteger(n) ? `$${n}` : money(n);
}

function TodayPage() {
  const settings = useStore((state) => state.settings);
  const name = useStore((state) => state.name);
  const shifts = useStore((state) => state.shifts);
  const cash = useStore((state) => state.cash);
  const startShift = useStore((state) => state.startShift);
  const endShift = useStore((state) => state.endShift);
  const toggleOvertime = useStore((state) => state.toggleOvertime);
  const setFence = useStore((state) => state.setFence);
  const dismissPin = useStore((state) => state.dismissPin);
  const shift = openShift(shifts);
  const segment = openSegment(shift);
  const zone = segment?.zone ?? null;
  const onClock = zone != null;
  const overtime = shift?.overtimeAt != null || segment?.overtime === true;
  const baseRate = zone === "drive" ? settings.driveRate : settings.storeRate;
  const rate = overtime ? baseRate * 1.5 : baseRate;
  const stage = zone === "drive" ? "drive" : onClock ? "store" : "off";
  const now = useNow(shift != null);
  const today = dateKey(now);
  const workDay = shift ? dateKey(shiftStarted(shift)) : today;
  const workBounds = dayBounds(workDay);
  const day = rangeTotals(shifts, cash, settings, workBounds.start, workBounds.end, now);
  const weekKey = weekStartKey(workBounds.start);
  const weekStart = dayBounds(weekKey).start;
  const weekEnd = dayBounds(addDaysKey(weekKey, 7)).start;
  const week = rangeTotals(shifts, cash, settings, weekStart, weekEnd, now);
  const year = yearSnapshot(shifts, cash, settings, now);
  const net = takeHome(day, year.effective);
  const showMoney = day.gross >= 0.005 || shift != null;
  const [pending, setPending] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);

  async function capture(save: boolean) {
    setPinError(null);
    const ok = await primeLocation();
    if (!ok) {
      const status = useStore.getState().gps.status;
      setPinError(
        status === "denied"
          ? "Location is blocked. On iPhone, allow it for your browser in Settings. On Android, tap the lock icon in the address bar. You can still switch rates by hand."
          : "No fix yet. Try again near a window, or switch rates by hand.",
      );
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
      setPending({ lat: fix.lat, lng: fix.lng, accuracy });
      return;
    }
    setFence({ lat: fix.lat, lng: fix.lng, radiusM: DEFAULT_RADIUS_M, label: "Where I was standing" });
    setPending(null);
  }

  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const key = addDaysKey(weekKey, index);
    const bounds = dayBounds(key);
    const totals = rangeTotals(shifts, cash, settings, bounds.start, bounds.end, now);
    const label = new Date(bounds.start).toLocaleDateString("en-US", { weekday: "narrow" });
    return { key, label, gross: totals.gross, isToday: key === workDay };
  });

  return (
    <div className="pt-6">
      <header>
        <h1 className="font-display text-5xl tracking-tight text-balance">Hello, {name}</h1>
      </header>

      <section className="rate-stage mt-8 rounded-3xl px-5 py-8" data-zone={stage} aria-live="polite">
        <p className="text-sm text-muted">
          {onClock ? (overtime ? "Overtime" : zone === "drive" ? "Driving" : "In the store") : "Clock in"}
        </p>
        <p
          className={`mt-3 font-display text-7xl leading-none tabular-nums tracking-tight ${zone === "drive" ? "text-drive" : "text-store"}`}
        >
          {rateText(rate)}
        </p>
        <p className="mt-2 text-sm text-muted">{overtime ? "time and a half" : "per hour"}</p>
        <div className="mt-8 grid gap-2">
          {onClock ? (
            <>
              <Button variant="primary" onClick={toggleOvertime} disabled={overtime}>
                {overtime ? "Overtime on" : "Start overtime"}
              </Button>
              <Button variant="secondary" onClick={endShift}>
                Clock out
              </Button>
            </>
          ) : (
            <Button
              onClick={() => {
                startShift("store");
                if (useStore.getState().settings.fence) void primeLocation();
              }}
            >
              Clock in
            </Button>
          )}
        </div>
        <div className="mt-4 text-sm leading-relaxed text-muted">
          {onClock && overtime ? <p>Overtime stays on until you clock out.</p> : null}
          {onClock ? <LocationNote /> : <p>Starts in the store. Driving pay starts when you leave.</p>}
        </div>
      </section>

      {!settings.fence && !settings.dismissedPin ? (
        <Panel className="mt-6">
          <h2 className="font-display text-2xl tracking-tight">Where's the store?</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Stand inside it and drop a pin. Inside the circle is store pay. Once you leave the circle, a shift switches to driving pay.
          </p>
          {pending ? (
            <div className="mt-4 grid gap-2">
              <p className="text-sm leading-relaxed text-muted">
                That fix is only good to about {formatDistance(pending.accuracy)}. It can still work. Try again by a window if you can.
              </p>
              <Button onClick={() => void capture(true)}>Try again</Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setFence({
                    lat: pending.lat,
                    lng: pending.lng,
                    radiusM: DEFAULT_RADIUS_M,
                    label: "Where I was standing",
                  });
                  setPending(null);
                }}
              >
                Save this pin anyway
              </Button>
            </div>
          ) : (
            <div className="mt-4 grid gap-2">
              <Button onClick={() => void capture(true)}>I'm at the store — drop a pin</Button>
              <Button variant="secondary" onClick={() => void capture(false)}>
                Allow location, I'll pin it later
              </Button>
              <Button variant="ghost" onClick={dismissPin}>
                I'll switch rates myself
              </Button>
            </div>
          )}
          {pinError ? <p className="mt-3 text-sm leading-relaxed text-danger">{pinError}</p> : null}
        </Panel>
      ) : null}

      {showMoney ? (
        <section className="mt-8">
          <p className="mb-2 text-sm text-muted">
            {workDay === today
              ? "Today, before tax"
              : `${new Date(workBounds.start).toLocaleDateString("en-US", { weekday: "long" })}, before tax`}
          </p>
          <MoneyPair gross={day.gross} net={net} />
          <div className="mt-4">
            <Line label="In the store" value={money(day.storePay)} hint={hoursLabel(day.storeMs)} />
            <Line label="Driving" value={money(day.drivePay)} hint={hoursLabel(day.driveMs)} />
            {day.overtimeMs > 0 ? (
              <Line label="Overtime" value={money(day.overtimePay)} hint={hoursLabel(day.overtimeMs)} />
            ) : null}
            <Line label="Cash" value={money(day.cash)} hint="Not taxed" />
          </div>
        </section>
      ) : null}

      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm text-muted">This week</h2>
          <p className="text-sm tabular-nums text-muted">
            {money(week.gross)} · {money(takeHome(week, year.effective))} after tax
          </p>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1">
          {weekDays.map((item) => (
            <Link
              key={item.key}
              to="/calendar"
              search={{ d: item.key }}
              className={`flex h-14 flex-col items-center justify-center rounded-lg ${item.isToday ? "bg-surface" : ""}`}
            >
              <span className="text-xs text-muted">{item.label}</span>
              <span className="mt-1 text-xs tabular-nums text-fg">
                {item.gross >= 0.5 ? cellMoney(item.gross) : "–"}
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-4 text-sm tabular-nums text-muted">
          {year.year} so far {money(year.wages + year.cash)} before tax
          {year.totalIncome > 0
            ? ` · about ${Math.round((1 - year.effective) * 100)}¢ of each hourly dollar`
            : ""}
        </p>
      </section>
    </div>
  );
}
