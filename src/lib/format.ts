export function dateKey(ms: number) {
  const d = new Date(ms);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function isDateKey(key: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function dayBounds(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  const start = new Date(y!, (m ?? 1) - 1, d ?? 1).getTime();
  const end = new Date(y!, (m ?? 1) - 1, (d ?? 1) + 1).getTime();
  return { start, end };
}

export function yearBounds(year: number) {
  return {
    start: new Date(year, 0, 1).getTime(),
    end: new Date(year + 1, 0, 1).getTime(),
  };
}

export function addDaysKey(key: string, days: number) {
  const [y, m, d] = key.split("-").map(Number);
  return dateKey(new Date(y!, (m ?? 1) - 1, (d ?? 1) + days).getTime());
}

/** Monday of the week that contains this moment. */
export function weekStartKey(ms: number) {
  const day = new Date(ms).getDay();
  const sinceMonday = day === 0 ? 6 : day - 1;
  return addDaysKey(dateKey(ms), -sinceMonday);
}

export function money(n: number) {
  const rounded = Math.round(n * 100) / 100;
  const abs = Math.abs(rounded).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
  return rounded < 0 ? `-${abs}` : abs;
}

export function cellMoney(n: number) {
  if (n < 0.5) return "";
  if (n >= 1000) {
    const k = n / 1000;
    return `$${k >= 10 ? Math.round(k) : k.toFixed(1)}k`;
  }
  if (n >= 10) return `$${Math.round(n)}`;
  return `$${n.toFixed(n % 1 < 0.05 ? 0 : 2)}`;
}

export function hoursLabel(ms: number) {
  const mins = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

export function durationLabel(ms: number) {
  const mins = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h <= 0) return `${m} min`;
  return `${h}h ${m}m`;
}

export function stopwatch(ms: number) {
  const clamped = Math.max(0, ms);
  const total = Math.floor(clamped / 1000);
  const hh = Math.floor(total / 3600);
  const mm = Math.floor((total % 3600) / 60);
  const ss = total % 60;
  const tenth = Math.floor((clamped % 1000) / 100);
  const core = [hh, mm, ss].map((n) => String(n).padStart(2, "0")).join(":");
  return `${core}.${tenth}`;
}

export function clockTime(ms: number) {
  return new Date(ms).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function dayTitle(key: string) {
  return new Date(dayBounds(key).start).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function monthTitle(year: number, month: number) {
  return new Date(year, month, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export function parseMoney(raw: string) {
  const n = Number(raw.replace(/[$,\s]/g, ""));
  if (!Number.isFinite(n) || n <= 0 || n > 100_000) return null;
  return Math.round(n * 100) / 100;
}

export function ratePerHourLabel(rate: number) {
  return `${money(rate)}/hr`;
}

export function secondsPerCent(rate: number) {
  if (rate <= 0) return null;
  return 36 / rate;
}
