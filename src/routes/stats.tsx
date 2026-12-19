import { createFileRoute } from "@tanstack/react-router";
import { Line, Panel } from "@/components/ui";
import {
  addDaysKey,
  clockTime,
  dateKey,
  dayBounds,
  dayTitle,
  durationLabel,
  hoursLabel,
  money,
  weekStartKey,
} from "@/lib/format";
import { rangeTotals, shiftStarted, yearSnapshot, takeHome } from "@/lib/pay";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/stats")({
  head: () => ({ meta: [{ title: "Stats · Hours" }] }),
  component: StatsPage,
});

function StatsPage() {
  const settings = useStore((state) => state.settings);
  const shifts = useStore((state) => state.shifts);
  const cash = useStore((state) => state.cash);
  const now = Date.now();
  const year = yearSnapshot(shifts, cash, settings, now);

  if (shifts.length === 0) {
    return (
      <div className="pt-6">
        <h1 className="font-display text-4xl tracking-tight">Stats</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Clock in a few times and the averages show up here.
        </p>
      </div>
    );
  }

  let storeMs = 0;
  let driveMs = 0;
  let overtimeMs = 0;
  let wages = 0;
  let longest = { ms: 0, start: 0 };
  const startMinutes: number[] = [];
  const dayKeys = new Set<string>();
  let sundayPay = 0;
  let sundayCount = 0;
  let otherPay = 0;
  let otherCount = 0;

  for (const shift of shifts) {
    const started = shiftStarted(shift);
    const figures = rangeTotals([shift], [], settings, started, started + 1, now);
    const ms = figures.storeMs + figures.driveMs + figures.overtimeMs;
    storeMs += figures.storeMs;
    driveMs += figures.driveMs;
    overtimeMs += figures.overtimeMs;
    wages += figures.wages;
    dayKeys.add(dateKey(started));
    startMinutes.push(new Date(started).getHours() * 60 + new Date(started).getMinutes());
    if (ms > longest.ms) longest = { ms, start: started };
    if (new Date(started).getDay() === 0) {
      sundayPay += figures.wages;
      sundayCount += 1;
    } else {
      otherPay += figures.wages;
      otherCount += 1;
    }
  }

  const totalMs = storeMs + driveMs + overtimeMs;
  const days = dayKeys.size;
  const avgShiftMs = totalMs / shifts.length;
  const avgShiftPay = wages / shifts.length;
  const blended = totalMs > 0 ? wages / (totalMs / 3_600_000) : 0;

  let dayGross = 0;
  let dayCash = 0;
  let best = { key: "", gross: 0 };
  for (const key of dayKeys) {
    const bounds = dayBounds(key);
    const totals = rangeTotals(shifts, cash, settings, bounds.start, bounds.end, now);
    dayGross += totals.gross;
    dayCash += totals.cash;
    if (totals.gross > best.gross) best = { key, gross: totals.gross };
  }

  const weekKey = weekStartKey(now);
  const thisWeek = rangeTotals(
    shifts,
    cash,
    settings,
    dayBounds(weekKey).start,
    dayBounds(addDaysKey(weekKey, 7)).start,
    now,
  );
  const lastKey = addDaysKey(weekKey, -7);
  const lastWeek = rangeTotals(
    shifts,
    cash,
    settings,
    dayBounds(lastKey).start,
    dayBounds(weekKey).start,
    now,
  );

  const hourShare = (ms: number) => (totalMs > 0 ? `${Math.round((ms / totalMs) * 100)}%` : "0%");
  const sortedMinutes = [...startMinutes].sort((a, b) => a - b);
  const usual = sortedMinutes[Math.floor(sortedMinutes.length / 2)] ?? 0;
  const usualLabel = clockTime(new Date().setHours(0, 0, 0, 0) + usual * 60_000);
  const net = takeHome({ wages, cash: dayCash }, year.effective);

  return (
    <div className="grid gap-4 pt-6">
      <header>
        <h1 className="font-display text-4xl tracking-tight">Stats</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          From the shifts saved on this phone. A shift that runs past midnight stays on the day it started.
        </p>
      </header>

      <Panel>
        <p className="text-sm text-muted">Average shift, before tax</p>
        <p className="mt-3 font-display text-5xl leading-none tabular-nums tracking-tight text-green">{money(avgShiftPay)}</p>
        <p className="mt-3 text-sm tabular-nums text-muted">
          {hoursLabel(avgShiftMs)} · {money(blended)}/hr blended
        </p>
        <p className="mt-2 text-sm tabular-nums text-muted">
          {money(wages)} hourly so far · {money(net)} after tax, with cash
        </p>
      </Panel>

      <Panel>
        <Line label="Per day you worked" value={money(days > 0 ? dayGross / days : 0)} hint={`${days} ${days === 1 ? "day" : "days"}`} />
        <Line label="Cash on those days" value={money(days > 0 ? dayCash / days : 0)} hint="Not taxed" />
        <Line label="In the store" value={hourShare(storeMs)} hint={hoursLabel(storeMs)} />
        <Line label="Driving" value={hourShare(driveMs)} hint={hoursLabel(driveMs)} />
        <Line label="Overtime" value={hourShare(overtimeMs)} hint={hoursLabel(overtimeMs)} />
      </Panel>

      <Panel>
        <h2 className="text-base font-medium">Weeks</h2>
        <div className="mt-2">
          <Line
            label="This week"
            value={money(thisWeek.gross)}
            hint={hoursLabel(thisWeek.storeMs + thisWeek.driveMs + thisWeek.overtimeMs)}
          />
          <Line
            label="Last week"
            value={money(lastWeek.gross)}
            hint={hoursLabel(lastWeek.storeMs + lastWeek.driveMs + lastWeek.overtimeMs)}
          />
        </div>
      </Panel>

      <Panel>
        <Line label="Best day" value={best.gross > 0 ? money(best.gross) : "—"} hint={best.key ? dayTitle(best.key) : undefined} />
        <Line label="Longest shift" value={longest.ms > 0 ? durationLabel(longest.ms) : "—"} hint={longest.start ? dayTitle(dateKey(longest.start)) : undefined} />
        <Line label="Usual clock-in" value={usualLabel} />
        {sundayCount > 0 && otherCount > 0 ? (
          <Line
            label="Sunday shifts"
            value={money(sundayPay / sundayCount)}
            hint={`Other days ${money(otherPay / otherCount)}`}
          />
        ) : null}
      </Panel>
    </div>
  );
}
