import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AndroidInstallPanel, AndroidUpdatePanel } from "@/components/android-update";
import { FenceMap } from "@/components/fence-map";
import { Button, Field, Panel, TextInput } from "@/components/ui";
import { dateKey, money } from "@/lib/format";
import { DEFAULT_RADIUS_M, feetToRadiusM, formatRadius, MAX_RADIUS_FT, MIN_RADIUS_FT, radiusFeet } from "@/lib/geo";
import { primeLocation } from "@/lib/location";
import { yearSnapshot } from "@/lib/pay";
import { searchPlaces, type PlaceHit } from "@/lib/places";
import { readBackup, useStore } from "@/lib/store";
import { FILING_LABEL, type Filing } from "@/lib/tax";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Setup · Hours" }] }),
  component: SettingsPage,
});

function rateText(n: number) {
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
  const loadRecords = useStore((state) => state.loadRecords);
  const name = useStore((state) => state.name);
  const setName = useStore((state) => state.setName);
  const snapshot = yearSnapshot(shifts, cash, settings, Date.now());
  const [storeRate, setStoreRate] = useState(rateText(settings.storeRate));
  const [driveRate, setDriveRate] = useState(rateText(settings.driveRate));
  const [other, setOther] = useState(settings.otherIncome ? String(settings.otherIncome) : "");
  const [draftName, setDraftName] = useState(name);
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<PlaceHit[]>([]);
  const [searchNote, setSearchNote] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [pinNote, setPinNote] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);
  const [backupNote, setBackupNote] = useState<string | null>(null);
  const [pending, setPending] = useState<{ shifts: number; cash: number; raw: unknown } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 3) {
      setPlaces([]);
      setSearchNote(null);
      return;
    }
    let dead = false;
    const timer = window.setTimeout(() => {
      setSearching(true);
      void searchPlaces({ data: text })
        .then((result) => {
          if (dead) return;
          if (!result.ok) {
            setPlaces([]);
            setSearchNote(result.message);
            return;
          }
          setPlaces(result.places);
          setSearchNote(result.places.length ? null : "Nothing matched. Try the street and city.");
        })
        .catch(() => {
          if (!dead) setSearchNote("Couldn't search just now. Drop a pin from where you're standing instead.");
        })
        .finally(() => {
          if (!dead) setSearching(false);
        });
    }, 450);
    return () => {
      dead = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  function commitRate(raw: string, key: "storeRate" | "driveRate") {
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || n > 500) return;
    updateSettings({ [key]: Math.round(n * 100) / 100 });
  }

  async function dropPin() {
    setPinNote(null);
    const ok = await primeLocation();
    if (!ok) {
      setPinNote(
        useStore.getState().gps.status === "denied"
          ? "Location is blocked for this site. Allow it in the browser settings, then try again."
          : "No fix yet. Step near a window and try again.",
      );
      return;
    }
    const fix = useStore.getState().gps;
    if (fix.lat == null || fix.lng == null) return;
    const radiusM = settings.fence?.radiusM ?? DEFAULT_RADIUS_M;
    setFence({ lat: fix.lat, lng: fix.lng, radiusM, label: "Where I was standing" });
    if ((fix.accuracy ?? 0) > 100) {
      setPinNote(`Saved, but the fix was only good to about ${Math.round(fix.accuracy ?? 0)} m. Move the circle if the building feels wrong.`);
    }
  }

  function rememberForm(nextName: string, nextSettings: { storeRate: number; driveRate: number; otherIncome: number }) {
    setDraftName(nextName);
    setStoreRate(rateText(nextSettings.storeRate));
    setDriveRate(rateText(nextSettings.driveRate));
    setOther(nextSettings.otherIncome ? String(nextSettings.otherIncome) : "");
  }

  async function saveBackup() {
    setBackupNote(null);
    setPending(null);
    const state = useStore.getState();
    const body = JSON.stringify(
      {
        kind: "hours-backup",
        version: 1,
        savedAt: Date.now(),
        name: state.name,
        settings: state.settings,
        shifts: state.shifts,
        cash: state.cash,
      },
      null,
      2,
    );
    const file = new File([body], `hours-${dateKey(Date.now())}.json`, { type: "application/json" });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Hours backup" });
        setBackupNote("Saved. Keep that file somewhere besides this phone.");
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    URL.revokeObjectURL(url);
    setBackupNote("Saved. Keep that file somewhere besides this phone.");
  }

  async function pickBackup(file: File | undefined) {
    setBackupNote(null);
    setPending(null);
    if (!file) return;
    if (file.size > 1_500_000) {
      setBackupNote("That file is too large to be an hours backup.");
      return;
    }
    let raw: unknown;
    try {
      raw = JSON.parse(await file.text());
    } catch {
      setBackupNote("That file isn't an hours backup.");
      return;
    }
    const parsed = readBackup(raw);
    if (!parsed.ok) {
      setBackupNote(parsed.reason);
      return;
    }
    setPending({ shifts: parsed.shifts.length, cash: parsed.cash.length, raw });
  }

  return (
    <div className="grid gap-4 pt-6">
      <header>
        <h1 className="font-display text-4xl tracking-tight">Setup</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Rates, the store circle, and how the Bossier City estimate is figured. Shifts stay on this phone.
        </p>
      </header>

      <Panel>
        <h2 className="text-base font-medium">Your name</h2>
        <div className="mt-4">
          <Field label="Shown on the home screen">
            <TextInput
              autoCapitalize="words"
              autoComplete="given-name"
              maxLength={40}
              value={draftName}
              onChange={(event) => {
                setDraftName(event.target.value);
                const next = event.target.value.trim().replace(/\s+/g, " ");
                if (next) setName(next);
              }}
              onBlur={() => {
                if (!draftName.trim()) setDraftName(name);
              }}
            />
          </Field>
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-medium">Hourly rates</h2>
        <div className="mt-4 grid gap-3">
          <Field label="In the store">
            <TextInput
              inputMode="decimal"
              value={storeRate}
              onChange={(event) => {
                setStoreRate(event.target.value);
                commitRate(event.target.value, "storeRate");
              }}
            />
          </Field>
          <Field label="Driving">
            <TextInput
              inputMode="decimal"
              value={driveRate}
              onChange={(event) => {
                setDriveRate(event.target.value);
                commitRate(event.target.value, "driveRate");
              }}
            />
          </Field>
        </div>
        <p className="mt-3 text-sm text-muted">Changing these recalculates days you've already logged.</p>
      </Panel>

      <Panel>
        <h2 className="text-base font-medium">Store circle</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Inside is store pay. Outside, while a shift is running, is driving pay. A fuzzy GPS fix holds the last rate instead of flipping every few seconds. If you tap Store or Driving, that choice sticks until you follow location again.
        </p>
        {settings.fence ? (
          <>
            <p className="mt-3 text-sm">{settings.fence.label}</p>
            <p className="text-sm tabular-nums text-muted">
              {settings.fence.lat.toFixed(5)}, {settings.fence.lng.toFixed(5)}
            </p>
            <FenceMap fence={settings.fence} gps={gps} />
            <div className="mt-4 rounded-xl border-2 border-border bg-bg px-3 py-3">
              <Field label={`Circle size · ${formatRadius(settings.fence.radiusM)}`}>
                <input
                  type="range"
                  min={MIN_RADIUS_FT}
                  max={MAX_RADIUS_FT}
                  step={5}
                  value={radiusFeet(settings.fence.radiusM)}
                  aria-label="Store circle radius"
                  onChange={(event) => {
                    const fence = useStore.getState().settings.fence;
                    if (!fence) return;
                    setFence({ ...fence, radiusM: feetToRadiusM(Number(event.target.value)) });
                  }}
                />
              </Field>
            </div>
            <p className="mt-2 text-sm text-muted">
              Cover the building, not the parking lot. The circle starts at 150 ft.
            </p>
          </>
        ) : (
          <p className="mt-3 text-sm text-muted">No pin yet. Stand in the store, or search the address.</p>
        )}
        <div className="mt-4 grid gap-2">
          <Button onClick={() => void dropPin()}>
            {settings.fence ? "Move pin to where I'm standing" : "Drop a pin where I'm standing"}
          </Button>
          {settings.fence ? (
            <Button variant="ghost" onClick={clearFence}>
              Remove pin
            </Button>
          ) : null}
        </div>
        {pinNote ? <p className="mt-3 text-sm text-muted">{pinNote}</p> : null}
        <div className="mt-4">
          <Field label="Search an address">
            <TextInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Street, Bossier City"
            />
          </Field>
          {searching ? <p className="mt-2 text-sm text-muted">Searching…</p> : null}
          {searchNote ? <p className="mt-2 text-sm text-muted">{searchNote}</p> : null}
          {places.length > 0 ? (
            <ul className="mt-2 grid gap-2">
              {places.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    className="press w-full rounded-lg border border-border px-3 py-3 text-left text-sm leading-relaxed"
                    onClick={() => {
                      setFence({
                        lat: place.lat,
                        lng: place.lng,
                        radiusM: settings.fence?.radiusM ?? DEFAULT_RADIUS_M,
                        label: place.label.slice(0, 80),
                      });
                      setQuery("");
                      setPlaces([]);
                    }}
                  >
                    {place.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-2 text-sm text-muted">
            Address search sends the text you type to a map service. Your shifts and pin do not leave the phone.
          </p>
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-medium">Tax estimate</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          2026 rules for someone working in Bossier City. Federal tax uses the standard deduction and the ordinary brackets. Louisiana is a flat 3% after its own deduction. Social Security is 6.2% and Medicare is 1.45%. Bossier City and Bossier Parish don't withhold a local wage tax. Cash is not taxed. This is an estimate on hourly pay, not a filing.
        </p>
        <div className="mt-4 grid gap-2" role="radiogroup" aria-label="Filing status">
          {(Object.keys(FILING_LABEL) as Filing[]).map((filing) => (
            <button
              key={filing}
              type="button"
              role="radio"
              aria-checked={settings.filing === filing}
              onClick={() => updateSettings({ filing })}
              className={`press h-12 rounded-lg border-2 px-3 text-left text-base ${settings.filing === filing ? "border-cyan bg-bg text-fg" : "border-border bg-bg text-fg"}`}
            >
              {FILING_LABEL[filing]}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <Field label="Other wages you expect this year">
            <TextInput
              inputMode="decimal"
              value={other}
              placeholder="0"
              onChange={(event) => {
                setOther(event.target.value);
                const n = Number(event.target.value.replace(/[$,\s]/g, ""));
                if (event.target.value.trim() === "") {
                  updateSettings({ otherIncome: 0 });
                  return;
                }
                if (Number.isFinite(n) && n >= 0 && n <= 2_000_000) {
                  updateSettings({ otherIncome: Math.round(n) });
                }
              }}
            />
          </Field>
          <p className="mt-2 text-sm text-muted">
            Leave this at 0 if this is your only pay. It keeps the bracket from being too low when you also work somewhere else.
          </p>
        </div>
        {snapshot.totalIncome > 0 ? (
          <p className="mt-4 text-sm leading-relaxed tabular-nums text-muted">
            On {money(snapshot.totalIncome)} of hourly pay this year, the estimate is {money(snapshot.tax.federal)} federal,{" "}
            {money(snapshot.tax.state)} Louisiana, {money(snapshot.tax.socialSecurity)} Social Security, and{" "}
            {money(snapshot.tax.medicare)} Medicare. You keep about {Math.round((1 - snapshot.effective) * 100)}¢ of each hourly dollar. Cash is left alone.
          </p>
        ) : (
          <p className="mt-4 text-sm text-muted">Log a shift and the split shows up here.</p>
        )}
      </Panel>

      <AndroidUpdatePanel />

      <AndroidInstallPanel>
        <Panel>
          <h2 className="text-base font-medium">Android app</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Install onClock420 as an APK on an Android phone. Same clock, rates, GPS fence, and saved
            hours.
          </p>
          <div className="mt-4">
            <Link
              to="/android"
              className="press inline-flex h-12 w-full items-center justify-center rounded-lg bg-cyan px-4 text-center text-base font-medium text-bg"
            >
              Get the Android APK
            </Link>
          </div>
        </Panel>
      </AndroidInstallPanel>

      <Panel>
        <h2 className="text-base font-medium">Saved on this device</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Shifts, cash, rates, and your name are written to this device as you go. A lost connection does not remove them, and nothing is sent to an account.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          On iPhone, use Share, then Add to Home Screen, and open it from the icon. Records in Safari stay separate from the icon, and Safari can clear a site that has not been opened for about a week. The icon is not part of that cleanup. On Android, use the browser menu, then Install app or Add to Home screen. Records stay in Chrome either way.
        </p>
      </Panel>

      <Panel>
        <h2 className="text-base font-medium">Save and load</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Save a copy of your hours, cash, rates, and name. Load puts that copy back on this phone and replaces what is here now.
        </p>
        <div className="mt-4 grid gap-2">
          <Button variant="secondary" onClick={() => void saveBackup()}>
            Save a copy
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            Load a copy
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              void pickBackup(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>
        {pending ? (
          <div className="mt-4 grid gap-2">
            <p className="text-sm leading-relaxed text-muted">
              This file has {pending.shifts} {pending.shifts === 1 ? "shift" : "shifts"} and {pending.cash} cash{" "}
              {pending.cash === 1 ? "entry" : "entries"}. Replace the hours on this phone?
            </p>
            <Button
              onClick={() => {
                const result = loadRecords(pending.raw);
                if (!result.ok) {
                  setBackupNote(result.reason);
                  setPending(null);
                  return;
                }
                const next = useStore.getState();
                rememberForm(next.name, next.settings);
                setPending(null);
                setBackupNote("Loaded. The hours on this phone now match that file.");
              }}
            >
              Replace what's on this phone
            </Button>
            <Button variant="ghost" onClick={() => setPending(null)}>
              Cancel
            </Button>
          </div>
        ) : null}
        {backupNote ? <p className="mt-3 text-sm leading-relaxed text-muted">{backupNote}</p> : null}
      </Panel>

      <Panel>
        <h2 className="text-base font-medium">On this phone</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Erasing clears shifts, cash, rates, your name, and the store pin from this browser. It can't be undone.
        </p>
        <div className="mt-4">
          <Button
            variant="danger"
            onClick={() => {
              if (!armed) {
                setArmed(true);
                return;
              }
              resetAll();
              setStoreRate("10");
              setDriveRate("5");
              setOther("");
              setArmed(false);
            }}
          >
            {armed ? "Confirm erase" : "Erase everything on this phone"}
          </Button>
        </div>
      </Panel>
    </div>
  );
}
