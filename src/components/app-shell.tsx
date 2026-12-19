import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { BarChart3, CalendarDays, Clock, SlidersHorizontal, Timer } from "lucide-react";
import { durationLabel } from "@/lib/format";
import { openShift, useStore, type Zone } from "@/lib/store";
import { useShiftTracker } from "@/lib/use-tracker";
import { AndroidUpdateBanner } from "@/components/android-update";
import { Button, Field, TextInput } from "@/components/ui";

const tabs = [
  { to: "/", label: "Today", icon: Clock, exact: true },
  { to: "/calendar", label: "Calendar", icon: CalendarDays, exact: false },
  { to: "/meter", label: "Clock", icon: Timer, exact: false },
  { to: "/stats", label: "Stats", icon: BarChart3, exact: false },
  { to: "/settings", label: "Setup", icon: SlidersHorizontal, exact: false },
] as const;

function zoneName(zone: Zone) {
  return zone === "store" ? "store" : "driving";
}

function Alerts() {
  const gap = useStore((state) => state.gap);
  const shifts = useStore((state) => state.shifts);
  const resolveGap = useStore((state) => state.resolveGap);
  const endShift = useStore((state) => state.endShift);
  const shift = openShift(shifts);
  const [now, setNow] = useState(() => Date.now());
  const shiftId = shift?.id ?? null;

  useEffect(() => {
    if (!shiftId) return;
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [shiftId]);

  const started = shift?.segments[0]?.start ?? now;
  const long = shift != null && now - started >= 16 * 3_600_000;
  if (!gap && !long) return null;

  return (
    <div className="mb-4 grid gap-3">
      {gap ? (
        <section className="rounded-2xl bg-surface p-4">
          <h2 className="font-display text-2xl tracking-tight">
            Away for {durationLabel(gap.gapEnd - gap.gapStart)}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            That stretch is still on {zoneName(gap.assumedZone)} pay.
            {gap.gapEnd - gap.gapStart > 8 * 3_600_000
              ? " If you were already off the clock, don't count it."
              : " Location stopped for that stretch, so check the rate before it sticks."}
          </p>
          <div className="mt-4 grid gap-2">
            <Button onClick={() => resolveGap("keep")}>Keep as {zoneName(gap.assumedZone)}</Button>
            <Button
              variant="secondary"
              onClick={() => resolveGap(gap.assumedZone === "store" ? "drive" : "store")}
            >
              Count it as {gap.assumedZone === "store" ? "driving" : "store"}
            </Button>
            <Button variant="danger" onClick={() => resolveGap("drop")}>
              Don't count it
            </Button>
          </div>
        </section>
      ) : null}
      {long && shift ? (
        <section className="rounded-2xl border border-border p-4">
          <p className="text-sm leading-relaxed text-muted">
            This shift has been open for {durationLabel(now - started)}. End it if you already left.
          </p>
          <div className="mt-3">
            <Button variant="secondary" onClick={endShift}>
              End shift
            </Button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function Kitten() {
  return <img src="/kitten.png?v=9" alt="" className="kitten-bg" />;
}

function Mark() {
  return (
    <p className="onclock-mark" aria-label="onClock420">
      onClock<span className="onclock-num">420</span>
    </p>
  );
}

function useScrollWhenNeeded(active: boolean, pathname: string) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const nav = document.querySelector("nav[aria-label='Sections']");
      const navHeight = nav instanceof HTMLElement ? nav.getBoundingClientRect().height : 0;
      el.style.paddingBottom = `${Math.ceil(navHeight + 12)}px`;
      const needsScroll = el.scrollHeight - el.clientHeight > 1;
      el.style.overflowY = needsScroll ? "auto" : "hidden";
      if (!needsScroll) el.scrollTop = 0;
    };

    update();
    const resize = new ResizeObserver(update);
    resize.observe(el);
    for (const child of el.children) resize.observe(child);
    const mutations = new MutationObserver(update);
    mutations.observe(el, { childList: true, subtree: true, characterData: true, attributes: true });
    window.addEventListener("resize", update);
    return () => {
      resize.disconnect();
      mutations.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [active, pathname]);

  return ref;
}

function Welcome() {
  const setName = useStore((state) => state.setName);
  const [value, setValue] = useState("");
  const name = value.trim().replace(/\s+/g, " ");

  return (
    <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-md flex-col justify-end px-4 safe-top">
      <form
        className="pb-8"
        onSubmit={(event) => {
          event.preventDefault();
          if (name) setName(name);
        }}
      >
        <h1 className="font-display text-5xl tracking-tight">Welcome</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">Enter your name to start.</p>
        <div className="mt-6">
          <Field label="Name">
            <TextInput
              autoFocus
              autoCapitalize="words"
              autoComplete="given-name"
              enterKeyHint="done"
              maxLength={40}
              placeholder="Name"
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
          </Field>
        </div>
        <div className="mt-4">
          <Button type="submit" disabled={!name}>
            Continue
          </Button>
        </div>
      </form>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const name = useStore((state) => state.name);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const scrollRef = useScrollWhenNeeded(ready && Boolean(name), pathname);

  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => {
      setReady(true);
      useStore.getState().resumeFromBackground();
    });
    if (useStore.persist.hasHydrated()) setReady(true);
    void useStore.persist.rehydrate();
    const storage = navigator.storage;
    if (storage?.persist) void storage.persist().catch(() => undefined);
    return unsub;
  }, []);
  useShiftTracker();

  if (!ready) return <div className="min-h-dvh" />;
  const onAndroidPage = pathname === "/android" || pathname.startsWith("/android/");
  if (!name && !onAndroidPage) return <Welcome />;

  return (
    <div className="mx-auto flex h-dvh w-full max-w-md flex-col">
      <div className="app-top flex shrink-0 items-center justify-between gap-3 px-4 safe-top">
        <Mark />
        <Kitten />
      </div>
      <div ref={scrollRef} className="app-scroll min-h-0 flex-1 px-4">
        {pathname === "/settings" ? null : <AndroidUpdateBanner />}
        <Alerts />
        {children}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20">
        <nav
          className="mx-auto grid max-w-md grid-cols-5 border-t-2 border-border bg-surface safe-bottom"
          aria-label="Sections"
        >
          {tabs.map((tab) => {
            const active = tab.exact ? pathname === tab.to : pathname.startsWith(tab.to);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                aria-current={active ? "page" : undefined}
                className={`tab-link flex flex-col items-center justify-center gap-1 text-xs font-medium ${active ? "text-cyan" : "text-muted"}`}
              >
                <Icon className="size-6" aria-hidden="true" strokeWidth={1.75} />
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
