# onClock420

Hours, pay, and take-home for store shifts and driving — built as a mobile web app, with an Android APK for sideloading.

<p align="center">
  <img src="screenshots/android-fixed-today.png" alt="onClock420 on a phone" width="280" />
</p>

## Android APK

**[Download OnClock420-android-1.1.apk](https://github.com/MAXIMUSMOON/onclock420/raw/main/public/downloads/OnClock420-android-1.1.apk)** (~6.3 MB, debug build, version 1.1)

Or open the in-app Android page after you run the web app: `/android`

### Install on Android

1. Download `OnClock420-android-1.1.apk` on the phone. This first install of 1.1 still comes from this page, because older builds cannot update themselves.
2. Open the file. If Android blocks it, allow **Install unknown apps** for Chrome or Files, then open the APK again.
3. Launch **onClock420** and allow location if you want the store circle and automatic store vs driving rates.
4. Later updates show up inside the app when the published version number is higher. Tap **Update now**. Android will ask you to confirm the install, and the first time it may ask you to allow installs from onClock420.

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
