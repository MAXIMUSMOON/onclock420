import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui";
import {
  androidBridge,
  fetchAndroidRelease,
  parseAndroidRelease,
  type AndroidRelease,
} from "@/lib/android-update";

type UpdateState = {
  currentName: string;
  currentCode: number;
  release: AndroidRelease | null;
  checking: boolean;
  installing: boolean;
  progress: number;
  message: string;
};

const initialState: UpdateState = {
  currentName: "",
  currentCode: 0,
  release: null,
  checking: false,
  installing: false,
  progress: 0,
  message: "",
};

function useAndroidUpdate() {
  const [state, setState] = useState<UpdateState>(initialState);
  const [bridgeReady, setBridgeReady] = useState(false);
  const bridge = bridgeReady ? androidBridge() : null;

  useEffect(() => {
    const attach = () => {
      const native = androidBridge();
      if (!native) return false;
      setBridgeReady(true);
      setState((prev) => ({
        ...prev,
        currentName: native.getVersionName(),
        currentCode: native.getVersionCode(),
      }));
      return true;
    };

    attach();

    window.__onclockUpdateResult = (payload) => {
      const release = parseAndroidRelease(payload);
      setState((prev) => ({
        ...prev,
        checking: false,
        release,
        message: release ? "" : "Could not read the latest version.",
      }));
    };
    window.__onclockUpdateProgress = (percent, message) => {
      setState((prev) => ({
        ...prev,
        installing: percent < 100 || message !== "ready",
        progress: Math.max(0, Math.min(100, percent)),
        message: message === "ready" ? "Android will ask you to confirm the install." : message,
      }));
    };

    const check = () => {
      const native = androidBridge();
      if (!native) return;
      attach();
      setState((prev) => ({ ...prev, checking: true, message: "" }));
      try {
        native.checkForUpdate();
      } catch {
        void fetchAndroidRelease()
          .then((release) => {
            setState((prev) => ({
              ...prev,
              checking: false,
              release,
              message: release ? "" : "Could not check for an update.",
            }));
          })
          .catch(() => {
            setState((prev) => ({
              ...prev,
              checking: false,
              message: "Could not check for an update.",
            }));
          });
      }
    };

    check();
    let started = Boolean(androidBridge());
    const timer = window.setInterval(() => {
      if (started) return;
      if (attach()) {
        started = true;
        check();
      }
    }, 500);
    const stop = window.setTimeout(() => window.clearInterval(timer), 4000);
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    const onReady = () => check();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("onclock-android-ready", onReady);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(stop);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("onclock-android-ready", onReady);
      delete window.__onclockUpdateResult;
      delete window.__onclockUpdateProgress;
    };
  }, []);

  const available =
    Boolean(bridge) && state.release != null && state.release.versionCode > state.currentCode;

  function install() {
    const native = androidBridge();
    if (!native || !state.release) return;
    setState((prev) => ({
      ...prev,
      installing: true,
      progress: 0,
      message: "Downloading the update…",
    }));
    native.installUpdate(state.release.apkUrl);
  }

  function checkAgain() {
    const native = androidBridge();
    if (!native) return;
    setState((prev) => ({ ...prev, checking: true, message: "" }));
    native.checkForUpdate();
  }

  return { bridge, state, available, install, checkAgain };
}

export function AndroidUpdateBanner() {
  const { available, state, install } = useAndroidUpdate();
  if (!available || !state.release) return null;

  return (
    <section className="mb-4 rounded-2xl border-2 border-cyan bg-bg p-4">
      <p className="text-sm text-muted">Update ready</p>
      <h2 className="mt-1 font-display text-2xl tracking-tight">Version {state.release.versionName}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {state.release.notes || "A newer Android build is ready to install from inside the app."}
      </p>
      <div className="mt-4">
        <Button onClick={install} disabled={state.installing}>
          {state.installing ? `Updating… ${state.progress}%` : "Update now"}
        </Button>
      </div>
      {state.message ? <p className="mt-2 text-sm text-muted">{state.message}</p> : null}
    </section>
  );
}

export function AndroidInstallPanel({ children }: { children: ReactNode }) {
  const { bridge } = useAndroidUpdate();
  if (bridge) return null;
  return <>{children}</>;
}

export function AndroidUpdatePanel() {
  const { bridge, state, available, install, checkAgain } = useAndroidUpdate();
  if (!bridge) return null;

  return (
    <section className="rounded-2xl border-2 border-border bg-surface p-5 shadow-sm">
      <h2 className="text-base font-medium">App update</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        This phone is on version {state.currentName || "…"} ({state.currentCode || "…"}). The app
        checks the published version number and offers the update here.
      </p>
      {available && state.release ? (
        <p className="mt-3 text-sm text-fg">
          Version {state.release.versionName} is ready.
          {state.release.notes ? ` ${state.release.notes}` : ""}
        </p>
      ) : (
        <p className="mt-3 text-sm text-muted">
          {state.checking ? "Checking for an update…" : "This is the latest version."}
        </p>
      )}
      <div className="mt-4 grid gap-2">
        {available ? (
          <Button onClick={install} disabled={state.installing}>
            {state.installing ? `Updating… ${state.progress}%` : "Update now"}
          </Button>
        ) : (
          <Button variant="secondary" onClick={checkAgain} disabled={state.checking || state.installing}>
            Check for update
          </Button>
        )}
      </div>
      {state.message ? <p className="mt-2 text-sm text-muted">{state.message}</p> : null}
    </section>
  );
}
