import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui";
import { money, ratePerHourLabel, secondsPerCent, stopwatch } from "@/lib/format";
import { afterTax, yearSnapshot } from "@/lib/pay";
import { useStore, type Zone } from "@/lib/store";
import { useNow } from "@/lib/use-tracker";

export const Route = createFileRoute("/meter")({
  head: () => ({ meta: [{ title: "Clock · Hours" }] }),
  component: MeterPage,
});

function MeterPage() {
  const settings = useStore((state) => state.settings);
  const shifts = useStore((state) => state.shifts);
  const cash = useStore((state) => state.cash);
  const [zone, setZone] = useState<Zone>("store");
  const [overtime, setOvertime] = useState(false);
  const [running, setRunning] = useState(false);
  const [held, setHeld] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const now = useNow(running);
  const year = yearSnapshot(shifts, cash, settings, now);
  const elapsed = held + (running && startedAt != null ? now - startedAt : 0);
  const base = zone === "store" ? settings.storeRate : settings.driveRate;
  const rate = overtime ? base * 1.5 : base;
  const gross = (Math.max(0, elapsed) / 3_600_000) * rate;
  const net = afterTax(gross, year.effective);
  const penny = secondsPerCent(rate);
  const frac = ((gross * 100) % 1 + 1) % 1;
  const lastDollar = useRef(0);

  useEffect(() => {
    const dollar = Math.floor(gross);
    if (running && dollar > lastDollar.current) navigator.vibrate?.(12);
    lastDollar.current = dollar;
  }, [gross, running]);

  function toggle() {
    if (running) {
      setHeld((value) => value + (startedAt == null ? 0 : Date.now() - startedAt));
      setStartedAt(null);
      setRunning(false);
      return;
    }
    setStartedAt(Date.now());
    setRunning(true);
  }

  function reset() {
    setRunning(false);
    setStartedAt(null);
    setHeld(0);
    lastDollar.current = 0;
  }

  return (
    <div className="flex flex-col pt-8">
      <p className="text-sm text-muted">Just for curiosity</p>
      <h1 className="mt-2 font-display text-3xl tracking-tight">Stopwatch</h1>
      <p className="mt-8 font-display text-6xl leading-none tabular-nums tracking-tight text-green">{money(gross)}</p>
      <p className="mt-3 text-base tabular-nums text-muted">
        <span className="text-fg">{money(net)}</span> after tax
      </p>
      <p className="mt-6 font-display text-4xl tabular-nums tracking-tight">{stopwatch(elapsed)}</p>
      <div className="mt-6 h-1 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div className="h-full bg-cyan" style={{ width: `${frac * 100}%` }} />
      </div>
      <p className="mt-3 text-sm text-muted">
        {ratePerHourLabel(rate)}
        {overtime ? " · time and a half" : ""} · a penny every {penny ? penny.toFixed(1) : "—"}s
      </p>
      <div className="mt-8 grid grid-cols-2 gap-2" role="group" aria-label="Rate for this timer">
        <Button
          variant={zone === "store" ? "primary" : "secondary"}
          aria-pressed={zone === "store"}
          onClick={() => setZone("store")}
        >
          Store · {money(settings.storeRate)}
        </Button>
        <Button
          variant={zone === "drive" ? "primary" : "secondary"}
          aria-pressed={zone === "drive"}
          onClick={() => setZone("drive")}
        >
          Driving · {money(settings.driveRate)}
        </Button>
      </div>
      <div className="mt-2">
        <Button
          variant={overtime ? "primary" : "secondary"}
          aria-pressed={overtime}
          onClick={() => setOvertime((on) => !on)}
        >
          {overtime ? "Overtime on" : "Overtime off"}
        </Button>
      </div>
      <div className="mt-2 grid gap-2">
        <Button onClick={toggle}>{running ? "Pause" : elapsed > 0 ? "Resume" : "Start"}</Button>
        {elapsed > 0 ? (
          <Button variant="ghost" onClick={reset}>
            Reset
          </Button>
        ) : null}
      </div>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        Nothing here is saved. It does not add to today’s pay.
      </p>
    </div>
  );
}
