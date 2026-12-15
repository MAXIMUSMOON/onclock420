import { dateKey, dayBounds, yearBounds } from "@/lib/format";
import type { CashEntry, Segment, Settings, Shift } from "@/lib/store";
import { taxOn, type TaxBill } from "@/lib/tax";

export type RangeTotals = {
  storeMs: number;
  driveMs: number;
  overtimeMs: number;
  storePay: number;
  drivePay: number;
  overtimePay: number;
  wages: number;
  cash: number;
  gross: number;
};

function overlap(a0: number, a1: number, b0: number, b1: number) {
  return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
}

/** A shift belongs to the day it started, even if it runs past midnight. */
export function shiftStarted(shift: Shift): number {
  let start = Number.POSITIVE_INFINITY;
  for (const seg of shift.segments) start = Math.min(start, seg.start);
  return start;
}

export function rangeTotals(
  shifts: Shift[],
  cash: CashEntry[],
  rates: Pick<Settings, "storeRate" | "driveRate">,
  start: number,
  end: number,
  now: number,
): RangeTotals {
  let storeMs = 0;
  let driveMs = 0;
  let overtimeMs = 0;
  let overtimePay = 0;
  for (const shift of shifts) {
    const started = shiftStarted(shift);
    if (!(started >= start && started < end)) continue;
    for (const seg of shift.segments) {
      const segEnd = seg.end ?? now;
      const ms = Math.max(0, segEnd - seg.start);
      if (ms === 0) continue;
      const rate = seg.zone === "store" ? rates.storeRate : rates.driveRate;
      const cut = shift.overtimeAt;
      let regular = ms;
      let ot = 0;
      if (seg.overtime) {
        regular = 0;
        ot = ms;
      } else if (cut != null) {
        regular = Math.max(0, Math.min(segEnd, cut) - seg.start);
        ot = Math.max(0, segEnd - Math.max(seg.start, cut));
      }
      if (regular > 0) {
        if (seg.zone === "store") storeMs += regular;
        else driveMs += regular;
      }
      if (ot > 0) {
        overtimeMs += ot;
        overtimePay += (ot / 3_600_000) * rate * 1.5;
      }
    }
  }
  const storePay = (storeMs / 3_600_000) * rates.storeRate;
  const drivePay = (driveMs / 3_600_000) * rates.driveRate;
  let cashSum = 0;
  for (const entry of cash) {
    const t = dayBounds(entry.date).start;
    if (t >= start && t < end) cashSum += entry.amount;
  }
  const wages = storePay + drivePay + overtimePay;
  return {
    storeMs,
    driveMs,
    overtimeMs,
    storePay,
    drivePay,
    overtimePay,
    wages,
    cash: cashSum,
    gross: wages + cashSum,
  };
}

export type Snapshot = {
  year: number;
  wages: number;
  cash: number;
  totalIncome: number;
  tax: TaxBill;
  effective: number;
};

export function yearSnapshot(
  shifts: Shift[],
  cash: CashEntry[],
  settings: Settings,
  now: number,
): Snapshot {
  const year = new Date(now).getFullYear();
  const { start, end } = yearBounds(year);
  const totals = rangeTotals(shifts, cash, settings, start, end, now);
  const totalIncome = Math.max(0, totals.wages + settings.otherIncome);
  const tax = taxOn(totalIncome, settings.filing);
  return {
    year,
    wages: totals.wages,
    cash: totals.cash,
    totalIncome,
    tax,
    effective: totalIncome > 0 ? tax.total / totalIncome : 0,
  };
}

export function afterTax(gross: number, effective: number) {
  return gross * (1 - effective);
}

/** Hourly pay after the estimate, plus cash in full. Cash is not taxed. */
export function takeHome(totals: Pick<RangeTotals, "wages" | "cash">, effective: number) {
  return afterTax(totals.wages, effective) + totals.cash;
}

export type DaySlice = {
  shiftId: string;
  segment: Segment;
  start: number;
  end: number;
  open: boolean;
  pay: number;
  spans: boolean;
};

export function slicesOnDay(
  shifts: Shift[],
  rates: Pick<Settings, "storeRate" | "driveRate">,
  key: string,
  now: number,
): DaySlice[] {
  const { start, end } = dayBounds(key);
  const slices: DaySlice[] = [];
  for (const shift of shifts) {
    if (!(shiftStarted(shift) >= start && shiftStarted(shift) < end)) continue;
    for (const segment of shift.segments) {
      const segEnd = segment.end ?? now;
      if (segEnd <= segment.start) continue;
      const rate = segment.zone === "store" ? rates.storeRate : rates.driveRate;
      const crosses = dateKey(segment.start) !== dateKey(Math.max(segment.start, segEnd - 1));
      const cut = shift.overtimeAt;
      const parts: { start: number; end: number; overtime: boolean }[] = [];
      if (segment.overtime || cut == null || segEnd <= cut || segment.start >= cut) {
        parts.push({
          start: segment.start,
          end: segEnd,
          overtime: segment.overtime === true || (cut != null && segment.start >= cut),
        });
      } else {
        parts.push({ start: segment.start, end: cut, overtime: false });
        parts.push({ start: cut, end: segEnd, overtime: true });
      }
      for (const part of parts) {
        if (part.end <= part.start) continue;
        slices.push({
          shiftId: shift.id,
          segment: { ...segment, overtime: part.overtime },
          start: part.start,
          end: part.end,
          open: segment.end === null && part.end === segEnd,
          pay: ((part.end - part.start) / 3_600_000) * rate * (part.overtime ? 1.5 : 1),
          spans: crosses,
        });
      }
    }
  }
  slices.sort((a, b) => a.start - b.start);
  return slices;
}

export function overlapsExisting(shifts: Shift[], start: number, end: number) {
  for (const shift of shifts) {
    for (const seg of shift.segments) {
      const segEnd = seg.end ?? Number.POSITIVE_INFINITY;
      if (overlap(seg.start, segEnd, start, end) > 60_000) return true;
    }
  }
  return false;
}
