export const ANDROID_VERSION_URL =
  "https://raw.githubusercontent.com/MAXIMUSMOON/onclock420/main/public/android-version.json";

export type AndroidRelease = {
  versionCode: number;
  versionName: string;
  apkUrl: string;
  notes: string;
};

export type AndroidBridge = {
  getVersionCode: () => number;
  getVersionName: () => string;
  checkForUpdate: () => void;
  installUpdate: (url: string) => void;
};

declare global {
  interface Window {
    OnClockAndroid?: AndroidBridge;
    __onclockUpdateResult?: (payload: string) => void;
    __onclockUpdateProgress?: (percent: number, message: string) => void;
  }
}

export function androidBridge(): AndroidBridge | null {
  if (typeof window === "undefined") return null;
  const bridge = window.OnClockAndroid;
  if (!bridge || typeof bridge.getVersionCode !== "function") return null;
  return bridge;
}

export function parseAndroidRelease(raw: string): AndroidRelease | null {
  try {
    const data = JSON.parse(raw) as Partial<AndroidRelease>;
    const versionCode = Number(data.versionCode);
    const versionName = typeof data.versionName === "string" ? data.versionName.trim() : "";
    const apkUrl = typeof data.apkUrl === "string" ? data.apkUrl.trim() : "";
    const notes = typeof data.notes === "string" ? data.notes.trim() : "";
    if (!Number.isInteger(versionCode) || versionCode < 1 || !versionName || !apkUrl) return null;
    return { versionCode, versionName, apkUrl, notes };
  } catch {
    return null;
  }
}

export async function fetchAndroidRelease(): Promise<AndroidRelease | null> {
  const response = await fetch(`${ANDROID_VERSION_URL}?t=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) return null;
  return parseAndroidRelease(await response.text());
}
