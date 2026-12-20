import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, MapPin, ShieldCheck, Smartphone } from "lucide-react";
import { Panel } from "@/components/ui";

const APK_PATH = "/downloads/OnClock420-android-2.0.apk";
const GITHUB_APK =
  "https://github.com/MAXIMUSMOON/onclock420/raw/main/public/downloads/OnClock420-android-2.0.apk";
const GITHUB_REPO = "https://github.com/MAXIMUSMOON/onclock420";

export const Route = createFileRoute("/android")({
  head: () => ({ meta: [{ title: "Android · onClock420" }] }),
  component: AndroidPage,
});

function AndroidPage() {
  return (
    <div className="grid gap-4 pb-6 pt-6">
      <header>
        <p className="text-sm text-muted">Install on Android</p>
        <h1 className="mt-1 font-display text-5xl tracking-tight">onClock420</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Native Android app for clock in and out, store vs driving pay, overtime, cash,
          calendar, stats, and tax estimate. Location keeps checking in the background while a
          shift is open.
        </p>
      </header>

      <Panel>
        <div className="flex items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-fg">
            <Smartphone className="size-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-medium">Download the APK</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Version 2.0 · debug build for sideloading · about 12 MB · Android 8+
            </p>
          </div>
        </div>

        <a
          href={APK_PATH}
          download="OnClock420-android-2.0.apk"
          className="press mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-cyan px-4 text-center text-base font-medium text-bg"
        >
          <Download className="size-5" strokeWidth={2} aria-hidden="true" />
          Download OnClock420-android-2.0.apk
        </a>

        <a
          href={GITHUB_APK}
          className="press mt-2 inline-flex h-12 w-full items-center justify-center rounded-lg border border-border bg-surface-2 px-4 text-sm font-medium text-fg"
        >
          Or download from GitHub
        </a>
      </Panel>

      <Panel>
        <h2 className="text-base font-medium">Install on your phone</h2>
        <ol className="mt-4 grid gap-4">
          <li className="flex gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-bg text-sm font-medium text-fg">
              1
            </span>
            <div>
              <p className="font-medium">Download the file</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Tap the button above. If Chrome asks, keep the download.
              </p>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-bg text-sm font-medium text-fg">
              2
            </span>
            <div>
              <p className="font-medium">Allow installs from this source</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Open the APK. If Android blocks it, allow Install unknown apps for Chrome or Files,
                then open the APK again.
              </p>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-bg text-sm font-medium text-fg">
              3
            </span>
            <div>
              <p className="font-medium">Open onClock420 and allow location</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Allow location all the time so a clocked-in shift can keep checking in the
                background. You can still switch rates by hand if you skip it.
              </p>
            </div>
          </li>
        </ol>
      </Panel>

      <Panel>
        <div className="flex items-center gap-2">
          <MapPin className="size-4 text-store" strokeWidth={1.75} aria-hidden="true" />
          <h2 className="text-base font-medium">What you get</h2>
        </div>
        <ul className="mt-3 grid gap-2 text-sm leading-relaxed text-muted">
          <li>Clock in / out with live pay</li>
          <li>Store and driving rates</li>
          <li>GPS fence, overtime, cash tips</li>
          <li>Calendar, stats, tax estimate</li>
          <li>Hours stay on this phone</li>
        </ul>
      </Panel>

      <Panel>
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-drive" strokeWidth={1.75} aria-hidden="true" />
          <h2 className="text-base font-medium">Sideload note</h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          This is a debug APK for testing, not a Play Store listing. Android may warn that the
          installer is unknown. That is expected for a direct APK install.
        </p>
      </Panel>

      <Panel>
        <h2 className="text-base font-medium">Source</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          The web app and this Android build live in the public GitHub repo.
        </p>
        <a
          href={GITHUB_REPO}
          target="_blank"
          rel="noreferrer"
          className="press mt-4 inline-flex h-12 w-full items-center justify-center rounded-lg border border-border bg-surface-2 px-4 text-sm font-medium text-fg"
        >
          Open MAXIMUSMOON/onclock420
        </a>
        <p className="mt-4 text-center text-sm text-muted">
          <Link to="/settings" className="text-fg underline-offset-2 hover:underline">
            Back to Setup
          </Link>
        </p>
      </Panel>
    </div>
  );
}
