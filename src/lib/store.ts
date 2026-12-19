import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { clampRadiusM, classify, DEFAULT_RADIUS_M, type Zone } from "@/lib/geo";
import { dayBounds } from "@/lib/format";
import { overlapsExisting } from "@/lib/pay";
import type { Filing } from "@/lib/tax";

export type { Zone } from "@/lib/geo";

export type SegmentSource = "gps" | "manual" | "pinned";

export type Segment = {
  id: string;
  zone: Zone;
  start: number;
  end: number | null;
  source: SegmentSource;
  /** Time and a half on this block's store or driving rate. */
  overtime?: boolean;
};

export type Shift = {
  id: string;
  segments: Segment[];
  /** Once set, time and a half stays on until this shift ends. */
  overtimeAt?: number;
};

export type CashEntry = {
  id: string;
  date: string;
  amount: number;
  note: string;
};

export type Fence = {
  lat: number;
  lng: number;
  radiusM: number;
  label: string;
};

export type Settings = {
  storeRate: number;
  driveRate: number;
  fence: Fence | null;
  filing: Filing;
  otherIncome: number;
  dismissedPin: boolean;
};

export type Gap = {
  shiftId: string;
  segmentId: string;
  gapStart: number;
  gapEnd: number;
  assumedZone: Zone;
};

export type BackgroundMark = {
  at: number;
  shiftId: string;
  segmentId: string;
  zone: Zone;
};

export type GpsStatus = "idle" | "searching" | "watching" | "denied" | "unavailable";

export type Gps = {
  status: GpsStatus;
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  distanceM: number | null;
  lastFixAt: number | null;
  wakeLock: boolean;
};

type Persisted = {
  name: string;
  settings: Settings;
  shifts: Shift[];
  cash: CashEntry[];
  override: Zone | null;
  gap: Gap | null;
  background: BackgroundMark | null;
};

export const WORK_FENCE: Fence = {
  lat: 32.49823191113675,
  lng: -93.69295276884927,
  radiusM: DEFAULT_RADIUS_M,
  label: "Work",
};

export const defaultSettings: Settings = {
  storeRate: 10,
  driveRate: 5,
  fence: WORK_FENCE,
  filing: "single",
  otherIncome: 0,
  dismissedPin: true,
};

function freshGps(): Gps {
  return {
    status: "idle",
    lat: null,
    lng: null,
    accuracy: null,
    distanceM: null,
    lastFixAt: null,
    wakeLock: false,
  };
}

function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function saneRate(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 500
    ? Math.round(value * 100) / 100
    : fallback;
}

function saneIncome(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 2_000_000
    ? Math.round(value)
    : 0;
}

function saneZone(value: unknown): Zone | null {
  return value === "store" || value === "drive" ? value : null;
}

function saneSource(value: unknown): SegmentSource {
  return value === "gps" || value === "manual" || value === "pinned" ? value : "manual";
}

function saneFiling(value: unknown): Filing {
  return value === "single" || value === "married" || value === "hoh" ? value : "single";
}

/** Reads a Save file. Rejects anything that is not this app's backup. */
export function readBackup(raw: unknown):
  | { ok: true; name: string; settings: Settings; shifts: Shift[]; cash: CashEntry[] }
  | { ok: false; reason: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "That file isn't an hours backup." };
  }
  const file = raw as Record<string, unknown>;
  if (file.kind !== "hours-backup") {
    return { ok: false, reason: "That file isn't an hours backup." };
  }
  if (!Array.isArray(file.shifts) || file.shifts.length > 2000) {
    return { ok: false, reason: "That file isn't an hours backup." };
  }
  if (!Array.isArray(file.cash) || file.cash.length > 5000) {
    return { ok: false, reason: "That file isn't an hours backup." };
  }
  const shifts: Shift[] = [];
  for (const item of file.shifts) {
    if (!item || typeof item !== "object") return { ok: false, reason: "That file isn't an hours backup." };
    const rec = item as { id?: unknown; segments?: unknown; overtimeAt?: unknown };
    if (typeof rec.id !== "string" || !Array.isArray(rec.segments) || rec.segments.length === 0 || rec.segments.length > 80) {
      return { ok: false, reason: "That file isn't an hours backup." };
    }
    const segments: Segment[] = [];
    for (const seg of rec.segments) {
      if (!seg || typeof seg !== "object") return { ok: false, reason: "That file isn't an hours backup." };
      const row = seg as Partial<Segment>;
      const zone = saneZone(row.zone);
      const start = Number(row.start);
      const end = row.end === null ? null : Number(row.end);
      if (!zone || typeof row.id !== "string" || !Number.isFinite(start)) {
        return { ok: false, reason: "That file isn't an hours backup." };
      }
      if (end !== null && (!Number.isFinite(end) || end < start)) {
        return { ok: false, reason: "That file isn't an hours backup." };
      }
      segments.push({
        id: row.id.slice(0, 80),
        zone,
        start,
        end,
        source: saneSource(row.source),
        overtime: row.overtime === true,
      });
    }
    const overtimeAt = Number(rec.overtimeAt);
    shifts.push({
      id: rec.id.slice(0, 80),
      segments,
      ...(Number.isFinite(overtimeAt) ? { overtimeAt } : {}),
    });
  }
  const cash: CashEntry[] = [];
  for (const item of file.cash) {
    if (!item || typeof item !== "object") return { ok: false, reason: "That file isn't an hours backup." };
    const row = item as Partial<CashEntry>;
    const amount = Number(row.amount);
    if (typeof row.id !== "string" || typeof row.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) {
      return { ok: false, reason: "That file isn't an hours backup." };
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000) {
      return { ok: false, reason: "That file isn't an hours backup." };
    }
    cash.push({
      id: row.id.slice(0, 80),
      date: row.date,
      amount: Math.round(amount * 100) / 100,
      note: typeof row.note === "string" ? row.note.slice(0, 80) : "",
    });
  }
  const savedSettings = file.settings && typeof file.settings === "object" ? (file.settings as Partial<Settings>) : {};
  const settings: Settings = {
    ...defaultSettings,
    storeRate: saneRate(savedSettings.storeRate, 10),
    driveRate: saneRate(savedSettings.driveRate, 5),
    otherIncome: saneIncome(savedSettings.otherIncome),
    filing: saneFiling(savedSettings.filing),
    dismissedPin: savedSettings.dismissedPin !== false,
    fence: null,
  };
  const fence = savedSettings.fence;
  if (fence && typeof fence === "object") {
    const lat = Number(fence.lat);
    const lng = Number(fence.lng);
    const radius = Number(fence.radiusM);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      settings.fence = {
        lat,
        lng,
        radiusM: Number.isFinite(radius) ? clampRadiusM(radius) : DEFAULT_RADIUS_M,
        label: typeof fence.label === "string" ? fence.label.slice(0, 80) : "Store",
      };
    }
  }
  return { ok: true, name: cleanName(file.name), settings, shifts, cash };
}

export function cleanName(value: unknown) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001F]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 40);
}

export function openShift(shifts: Shift[]) {
  return shifts.find((shift) => shift.segments.some((seg) => seg.end === null)) ?? null;
}

export function openSegment(shift: Shift | null) {
  return shift?.segments.find((seg) => seg.end === null) ?? null;
}

const memory = new Map<string, string>();

const deviceStorage: Storage = {
  get length() {
    return memory.size;
  },
  key: () => null,
  clear: () => memory.clear(),
  getItem: (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return memory.get(key) ?? null;
    }
  },
  setItem: (key, value) => {
    memory.set(key, value);
    try {
      localStorage.setItem(key, value);
    } catch {
      // Private mode or a full disk. The in-memory copy still covers this visit.
    }
  },
  removeItem: (key) => {
    memory.delete(key);
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore. The key is already gone from this visit.
    }
  },
};

const noopStorage: Storage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
  key: () => null,
  length: 0,
  clear: () => {},
};

type Store = Persisted & {
  gps: Gps;
  setName: (name: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setFence: (fence: Fence) => void;
  clearFence: () => void;
  dismissPin: () => void;
  startShift: (zone: Zone) => void;
  endShift: () => void;
  setZone: (zone: Zone, source: SegmentSource) => void;
  toggleOvertime: () => void;
  setOverride: (zone: Zone | null) => void;
  followLocation: () => void;
  deleteShift: (shiftId: string) => void;
  deleteSegment: (shiftId: string, segmentId: string) => void;
  flipSegment: (shiftId: string, segmentId: string) => void;
  markDrivingOvertime: (dayKey: string, segmentId?: string) => void;
  setDayOvertime: (dayKey: string, on: boolean) => void;
  addManual: (start: number, end: number, zone: Zone) => { ok: true } | { ok: false; reason: string };
  addSplitHours: (
    start: number,
    end: number,
    driveRatio: number,
    overtime?: boolean,
  ) => { ok: true } | { ok: false; reason: string };
  setDayHours: (
    dayKey: string,
    storeHours: number,
    driveHours: number,
  ) => { ok: true } | { ok: false; reason: string };
  loadRecords: (raw: unknown) => { ok: true } | { ok: false; reason: string };
  addCash: (date: string, amount: number, note: string) => void;
  deleteCash: (id: string) => void;
  markBackground: () => void;
  resumeFromBackground: () => void;
  resolveGap: (action: "keep" | "store" | "drive" | "drop") => void;
  setGpsFix: (fix: { lat: number; lng: number; accuracy: number; distanceM: number | null }) => void;
  setGpsStatus: (status: GpsStatus) => void;
  setWakeLock: (on: boolean) => void;
  resetAll: () => void;
};

function cleanShifts(shifts: Shift[]) {
  return shifts
    .map((shift) => ({
      ...shift,
      segments: shift.segments.filter((seg) => seg.end === null || seg.end - seg.start >= 1000),
    }))
    .filter((shift) => shift.segments.length > 0);
}

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      settings: defaultSettings,
      name: "",
      shifts: [],
      cash: [],
      override: null,
      gap: null,
      background: null,
      gps: freshGps(),

      setName: (name) => set({ name: cleanName(name) }),

      updateSettings: (patch) =>
        set((state) => ({ settings: { ...state.settings, ...patch } })),

      setFence: (fence) =>
        set((state) => ({
          settings: {
            ...state.settings,
            fence: { ...fence, radiusM: clampRadiusM(fence.radiusM) },
            dismissedPin: true,
          },
        })),

      clearFence: () =>
        set((state) => ({
          settings: { ...state.settings, fence: null },
          override: null,
        })),

      dismissPin: () =>
        set((state) => ({ settings: { ...state.settings, dismissedPin: true } })),

      startShift: (zone) => {
        if (openShift(get().shifts)) return;
        const now = Date.now();
        set((state) => ({
          override: null,
          shifts: [
            ...state.shifts,
            {
              id: uid(),
              segments: [{ id: uid(), zone, start: now, end: null, source: "manual" }],
            },
          ],
        }));
      },

      endShift: () => {
        const now = Date.now();
        set((state) => ({
          override: null,
          shifts: cleanShifts(
            state.shifts.map((shift) => ({
              ...shift,
              segments: shift.segments.map((seg) =>
                seg.end === null ? { ...seg, end: now } : seg,
              ),
            })),
          ),
        }));
      },

      setZone: (zone, source) => {
        const now = Date.now();
        set((state) => ({
          shifts: state.shifts.map((shift) => {
            const open = shift.segments.find((seg) => seg.end === null);
            if (!open || open.zone === zone) return shift;
            const young = now - open.start < 45_000;
            if (source === "gps" && young && open.source === "gps") {
              return {
                ...shift,
                segments: shift.segments.map((seg) =>
                  seg.id === open.id ? { ...seg, zone, source: "gps" } : seg,
                ),
              };
            }
            return {
              ...shift,
              overtimeAt: shift.overtimeAt ?? (open.overtime ? open.start : undefined),
              segments: [
                ...shift.segments.map((seg) =>
                  seg.id === open.id ? { ...seg, end: now } : seg,
                ),
                {
                  id: uid(),
                  zone,
                  start: now,
                  end: null,
                  source,
                  overtime: shift.overtimeAt != null || open.overtime === true,
                },
              ],
            };
          }),
        }));
      },

      setOverride: (zone) => set({ override: zone }),

      toggleOvertime: () => {
        const now = Date.now();
        set((state) => ({
          shifts: state.shifts.map((shift) => {
            const open = shift.segments.find((seg) => seg.end === null);
            if (!open || shift.overtimeAt != null) return shift;
            return { ...shift, overtimeAt: open.overtime ? open.start : now };
          }),
        }));
      },

      followLocation: () => {
        const { gps, settings } = get();
        set({ override: null });
        if (!settings.fence || gps.distanceM == null || gps.accuracy == null) return;
        const zone = classify(gps.distanceM, gps.accuracy, settings.fence.radiusM);
        if (zone) get().setZone(zone, "gps");
      },

      deleteShift: (shiftId) =>
        set((state) => ({
          shifts: state.shifts.filter((shift) => shift.id !== shiftId),
          gap: state.gap?.shiftId === shiftId ? null : state.gap,
        })),

      deleteSegment: (shiftId, segmentId) =>
        set((state) => ({
          gap: state.gap?.segmentId === segmentId ? null : state.gap,
          shifts: state.shifts
            .map((shift) => {
              if (shift.id !== shiftId) return shift;
              return {
                ...shift,
                segments: shift.segments.filter(
                  (seg) => seg.id !== segmentId || seg.end === null,
                ),
              };
            })
            .filter((shift) => shift.segments.length > 0),
        })),

      flipSegment: (shiftId, segmentId) =>
        set((state) => {
          let opened: Zone | null = null;
          const shifts = state.shifts.map((shift) => {
            if (shift.id !== shiftId) return shift;
            return {
              ...shift,
              segments: shift.segments.map((seg) => {
                if (seg.id !== segmentId) return seg;
                const zone: Zone = seg.zone === "store" ? "drive" : "store";
                const source: SegmentSource = seg.end === null ? "pinned" : "manual";
                if (seg.end === null) opened = zone;
                return {
                  ...seg,
                  zone,
                  source,
                };
              }),
            };
          });
          return { shifts, override: opened ?? state.override };
        }),

      markDrivingOvertime: (dayKey, segmentId) => {
        const { start, end } = dayBounds(dayKey);
        set((state) => ({
          shifts: state.shifts.map((shift) => {
            const began = Math.min(...shift.segments.map((seg) => seg.start));
            if (!(began >= start && began < end)) return shift;
            return {
              ...shift,
              segments: shift.segments.map((seg) => {
                if (seg.zone !== "drive") return seg;
                if (segmentId && seg.id !== segmentId) return seg;
                return { ...seg, overtime: true };
              }),
            };
          }),
        }));
      },

      setDayOvertime: (dayKey, on) => {
        const { start, end } = dayBounds(dayKey);
        set((state) => ({
          shifts: state.shifts.map((shift) => {
            const began = Math.min(...shift.segments.map((seg) => seg.start));
            if (!(began >= start && began < end)) return shift;
            return {
              ...shift,
              overtimeAt: on ? (shift.overtimeAt ?? began) : undefined,
              segments: shift.segments.map((seg) => ({ ...seg, overtime: on })),
            };
          }),
        }));
      },

      addManual: (start, end, zone) => {
        if (!(end > start)) return { ok: false, reason: "End has to be after the start." };
        if (end - start < 60_000) return { ok: false, reason: "That's under a minute." };
        if (end - start > 18 * 3_600_000) {
          return { ok: false, reason: "That's over 18 hours. Split it into two blocks." };
        }
        if (overlapsExisting(get().shifts, start, end)) {
          return { ok: false, reason: "That overlaps time already logged." };
        }
        set((state) => ({
          shifts: [
            ...state.shifts,
            {
              id: uid(),
              segments: [{ id: uid(), zone, start, end, source: "manual" }],
            },
          ],
        }));
        return { ok: true };
      },

      addSplitHours: (start, end, driveRatio, overtime) => {
        if (!(end > start)) return { ok: false, reason: "End has to be after the start." };
        if (end - start < 60_000) return { ok: false, reason: "That's under a minute." };
        if (end - start > 18 * 3_600_000) {
          return { ok: false, reason: "That's over 18 hours. Split it into two blocks." };
        }
        if (overlapsExisting(get().shifts, start, end)) {
          return { ok: false, reason: "That overlaps time already logged." };
        }
        const ratio = Math.min(1, Math.max(0, driveRatio));
        const total = end - start;
        let driveMs = Math.round(total * ratio);
        let storeMs = total - driveMs;
        if (storeMs > 0 && storeMs < 60_000) {
          driveMs += storeMs;
          storeMs = 0;
        }
        if (driveMs > 0 && driveMs < 60_000) {
          storeMs += driveMs;
          driveMs = 0;
        }
        const segments: Segment[] = [];
        if (storeMs >= 60_000) {
          segments.push({
            id: uid(),
            zone: "store",
            start,
            end: start + storeMs,
            source: "manual",
            overtime: overtime === true,
          });
        }
        if (driveMs >= 60_000) {
          segments.push({
            id: uid(),
            zone: "drive",
            start: start + storeMs,
            end,
            source: "manual",
            overtime: overtime === true,
          });
        }
        if (segments.length === 0) return { ok: false, reason: "That's under a minute." };
        set((state) => ({
          shifts: [...state.shifts, { id: uid(), segments }],
        }));
        return { ok: true };
      },

      setDayHours: (dayKey, storeHours, driveHours) => {
        const storeH = Number(storeHours);
        const driveH = Number(driveHours);
        if (!Number.isFinite(storeH) || !Number.isFinite(driveH) || storeH < 0 || driveH < 0) {
          return { ok: false, reason: "Enter hours as a number, or 0." };
        }
        if (storeH > 18 || driveH > 18) {
          return { ok: false, reason: "That's over 18 hours." };
        }
        const { start, end } = dayBounds(dayKey);
        const onDay = get().shifts.filter((shift) => {
          const began = Math.min(...shift.segments.map((seg) => seg.start));
          return began >= start && began < end;
        });
        if (onDay.some((shift) => shift.segments.some((seg) => seg.end === null))) {
          return { ok: false, reason: "Clock out before editing this day." };
        }
        const segments: Segment[] = [];
        let cursor = start;
        const addBlock = (hours: number, zone: Zone) => {
          const ms = Math.round(hours * 3_600_000);
          if (ms < 60_000) return;
          segments.push({ id: uid(), zone, start: cursor, end: cursor + ms, source: "manual" });
          cursor += ms;
        };
        addBlock(storeH, "store");
        addBlock(driveH, "drive");
        const drop = new Set(onDay.map((shift) => shift.id));
        set((state) => ({
          gap: state.gap && drop.has(state.gap.shiftId) ? null : state.gap,
          shifts: [
            ...state.shifts.filter((shift) => !drop.has(shift.id)),
            ...(segments.length > 0 ? [{ id: uid(), segments }] : []),
          ],
        }));
        return { ok: true };
      },

      loadRecords: (raw) => {
        const parsed = readBackup(raw);
        if (!parsed.ok) return parsed;
        set({
          name: parsed.name,
          settings: parsed.settings,
          shifts: parsed.shifts,
          cash: parsed.cash,
          override: null,
          gap: null,
          background: null,
          gps: freshGps(),
        });
        return { ok: true };
      },

      addCash: (date, amount, note) =>
        set((state) => ({
          cash: [...state.cash, { id: uid(), date, amount, note: note.slice(0, 80) }],
        })),

      deleteCash: (id) => set((state) => ({ cash: state.cash.filter((entry) => entry.id !== id) })),

      markBackground: () => {
        if (get().background) return;
        const shift = openShift(get().shifts);
        const seg = openSegment(shift);
        if (!shift || !seg) return;
        set({
          background: { at: Date.now(), shiftId: shift.id, segmentId: seg.id, zone: seg.zone },
        });
      },

      resumeFromBackground: () => {
        const bg = get().background;
        if (!bg) return;
        const lastFix = get().gps.lastFixAt;
        const trackedUntil = lastFix != null && lastFix > bg.at ? lastFix : bg.at;
        const silent = Date.now() - trackedUntil;
        if (silent < 120_000) {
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
            gapStart: trackedUntil,
            gapEnd: Date.now(),
            assumedZone: seg.zone,
          },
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
            const segments: Segment[] = [];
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
              if (gs > seg.start) {
                segments.push({ ...seg, id: uid(), end: gs });
              }
              if (action !== "drop") {
                segments.push({
                  id: uid(),
                  zone: action,
                  start: gs,
                  end: ge,
                  source: "manual",
                  overtime: seg.overtime === true,
                });
              }
              if (segEnd == null || segEnd > ge) {
                segments.push({
                  id: uid(),
                  zone: seg.zone,
                  start: ge,
                  end: segEnd,
                  source: seg.source,
                });
              }
            }
            return { ...shift, segments };
          }),
        }));
      },

      setGpsFix: (fix) =>
        set((state) => ({
          gps: { ...state.gps, ...fix, status: "watching", lastFixAt: Date.now() },
        })),

      setGpsStatus: (status) => set((state) => ({ gps: { ...state.gps, status } })),

      setWakeLock: (on) => set((state) => ({ gps: { ...state.gps, wakeLock: on } })),

      resetAll: () =>
        set({
          name: "",
          settings: { ...defaultSettings },
          shifts: [],
          cash: [],
          override: null,
          gap: null,
          background: null,
          gps: freshGps(),
        }),
    }),
    {
      name: "lotline-v1",
      version: 3,
      skipHydration: true,
      storage: createJSONStorage(() =>
        typeof window === "undefined" ? noopStorage : deviceStorage,
      ),
      partialize: (state): Persisted => ({
        name: state.name,
        settings: state.settings,
        shifts: state.shifts,
        cash: state.cash,
        override: state.override,
        gap: state.gap,
        background: state.background,
      }),
      migrate: (persisted, fromVersion) => {
        const saved = (persisted ?? {}) as Partial<Persisted>;
        if (fromVersion < 3) {
          const settings = { ...defaultSettings, ...saved.settings };
          if (fromVersion < 2 && !settings.fence) {
            settings.fence = { ...WORK_FENCE };
            settings.dismissedPin = true;
          }
          if (settings.fence && Math.round(Number(settings.fence.radiusM)) === 90) {
            settings.fence = { ...settings.fence, radiusM: DEFAULT_RADIUS_M };
          }
          return { ...saved, settings };
        }
        return saved;
      },
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Persisted>;
        const settings = { ...defaultSettings, ...saved.settings };
        settings.storeRate = saneRate(settings.storeRate, 10);
        settings.driveRate = saneRate(settings.driveRate, 5);
        settings.otherIncome = saneIncome(settings.otherIncome);
        if (settings.fence) {
          const fence = settings.fence;
          const radius = Number(fence.radiusM);
          settings.fence = {
            lat: Number(fence.lat),
            lng: Number(fence.lng),
            radiusM: Number.isFinite(radius) ? clampRadiusM(radius) : DEFAULT_RADIUS_M,
            label: typeof fence.label === "string" ? fence.label.slice(0, 80) : "Store",
          };
          if (!Number.isFinite(settings.fence.lat) || !Number.isFinite(settings.fence.lng)) {
            settings.fence = null;
          }
        }
        return {
          ...current,
          ...saved,
          settings,
          name: cleanName(saved.name),
          shifts: Array.isArray(saved.shifts) ? saved.shifts : [],
          cash: Array.isArray(saved.cash) ? saved.cash : [],
          gps: freshGps(),
        };
      },
    },
  ),
);
