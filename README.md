# onClock420

Hours, pay, and take-home for store shifts and driving — built as a mobile web app, with an Android APK for sideloading.

<p align="center">
  <img src="screenshots/android-fixed-today.png" alt="onClock420 on a phone" width="280" />
</p>

## Android APK

**[Download OnClock420-android.apk](https://github.com/MAXIMUSMOON/onclock420/raw/main/public/downloads/OnClock420-android.apk)** (~12.4 MB, debug build)

Or open the in-app Android page after you run the web app: `/android`

### Install on Android

1. Download `OnClock420-android.apk` on the phone.
2. Open the file. If Android blocks it, allow **Install unknown apps** for Chrome or Files, then open the APK again.
3. Launch **onClock420** and allow location if you want the store circle and automatic store vs driving rates.

This APK is for testing. It is not a Play Store listing, so Android may warn that the installer is unknown.

## What the app does

- Clock in and out with live pay
- Separate store and driving rates, plus overtime
- GPS store fence
- Cash tips, calendar, stats, and a take-home tax estimate
- Records stay on the device

## Run the web app

```bash
npm install
npm run dev
```

Then open the local URL Vite prints (usually `http://localhost:8080`).

## Screenshots

| Today | Clock |
| --- | --- |
| ![Today](screenshots/android-fixed-today.png) | ![Clock on](screenshots/android-fixed-clock.png) |
