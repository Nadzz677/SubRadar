<div align="center">
  <img src="src-tauri/icons/128x128.png" alt="SubRadar logo" width="96" height="96" />
  <h1>SubRadar</h1>
  <p>A calm, private Android app that helps you keep track of your subscriptions and catch free trials before they charge you.</p>

  <p>
    <a href="https://github.com/Nadzz677/SubRadar/releases/latest">
      <img src="https://img.shields.io/badge/Download_APK-v1.0.2-1E40AF?style=for-the-badge&logo=android&logoColor=white" alt="Download SubRadar APK" />
    </a>
    <a href="https://github.com/Nadzz677/SubRadar/actions/workflows/ci.yml">
      <img src="https://img.shields.io/github/actions/workflow/status/Nadzz677/SubRadar/ci.yml?branch=main&style=for-the-badge&label=CI" alt="CI Status" />
    </a>
    <a href="PRIVACY.md">
      <img src="https://img.shields.io/badge/Privacy-On--Device_First-15803D?style=for-the-badge" alt="On-Device Privacy" />
    </a>
  </p>

  <p>
    <a href="#screenshots">Screenshots</a> ·
    <a href="#whats-new">What's New</a> ·
    <a href="#features">Features</a> ·
    <a href="#what-subradar-provides-and-does-not-provide">What It Does</a> ·
    <a href="#tech-stack">Tech Stack</a> ·
    <a href="#privacy-and-usage">Privacy</a> ·
    <a href="#local-development">Development</a>
  </p>
</div>

---

## Overview

Most people forget about at least one recurring charge or free trial every year. **SubRadar** gives you one quiet place on your phone to see what you pay for, when the next bill is coming, and where to cancel if you no longer need a service.

There is no account sign-up required, no bank connection, and no ads. Everything stays on your phone by default, with optional local backup files and optional Google Drive backup saved only inside your own Google account.

---

## Screenshots

<p align="center">
  <img src="docs/screenshots/tour-1-overview.jpg" alt="Every plan in one calm place" width="21%" />
  <img src="docs/screenshots/tour-2-trials.jpg" alt="Catch free trials before they charge" width="21%" />
  <img src="docs/screenshots/tour-3-autofill.jpg" alt="Add a plan in seconds" width="21%" />
  <img src="docs/screenshots/tour-4-privacy.jpg" alt="Private on your phone" width="21%" />
</p>

---

## Download and Install (Android)

1. Go to the [latest GitHub Release](https://github.com/Nadzz677/SubRadar/releases/latest).
2. Download **`SubRadar1.0.2.apk`**.
3. Open the file on your Android phone (Android 7.0 or newer) and allow installs from your browser or file manager if asked.
4. Future releases install cleanly right over the previous version without losing your saved plans.

---

## What's New

### v1.0.2
- Moved **Google Drive Sync** and **Local Backup** to the top of Settings, with **Reminders** directly below.
- Changed the Google Drive action buttons (**Sync Now**, **Restore from Google Drive**, and **Sign out**) into clean full-width horizontal buttons for easier tapping.
- Removed unused helper exports and optimized backup restore by eliminating repeated database lookups.

### v1.0.1
- Set **MYR (RM)** as the default currency for fresh installs.
- Added automatic Google Drive sync whenever you add, edit, renew, cancel, resume, or remove a plan while signed in.
- Split Settings backup controls into two clear cards: **Google Drive Sync** and **Local Backup**.
- Added a **Sign Out** confirmation dialog so you cannot accidentally disconnect Google Drive.
- Fixed local backup restore on Android using Android's native document picker.

### v1.0.0
- Initial signed Android release with Monthly and Yearly bar/pie spending views, 75+ dark-tile service icons, verified official cancel links, 8 themes, 13 currencies, local reminders, and optional Google Drive backup.

---

## Features

- **Clear spending overview:** Switch between Monthly and Yearly totals outside the card, and explore your breakdown using either a bar view or a donut pie chart showing every active plan by name.
- **Free-trial alerts before you get charged:** Pick your own reminder timing for each plan, including same day, 1 day, 3 days, 1 week, or any custom number of days before renewal.
- **Add plans in seconds:** Type details manually or paste a signup or receipt email so SubRadar can prefill the name, price, currency, cycle, and date locally on your phone.
- **75+ dark-tile service icons and official links:** Choose from popular apps like Spotify, YouTube, Netflix, ChatGPT, Google Gemini, OneDrive, Claude, and more, complete with verified `https://` account and cancel links that auto-fill when empty. You can also upload a custom image from your gallery.
- **Smart renewal and sorting:** Roll active plans forward to the next cycle with one tap, resume canceled plans anytime, and sort your list by next charge date, highest monthly cost, or name A to Z.
- **8 calm themes and 13 currencies:** Pick Cream, Sage, Lavender, Ocean, Dark, Midnight, Forest, Espresso, or Match phone, and track plans in USD, MYR, EUR, GBP, SGD, AUD, CAD, JPY, KRW, INR, IDR, PHP, or THB.
- **Flexible backups:** Keep local JSON backup files using Android's native save dialog, or turn on optional Google Drive backup saved strictly in your own hidden app folder.

---

## What SubRadar Provides and Does Not Provide

### What it provides
- A private space on your phone to track free trials, active subscriptions, and canceled plans.
- On-device reminders before a trial or renewal charges you.
- Quick plan entry through manual input or local receipt email parsing.
- Exact cent-based monthly and yearly spending totals with bar and pie charts across 13 currencies.
- Local backup and restore files plus optional Google Drive app-private backup.

### What it does not provide
- No bank account, credit card, or email inbox connections, and no automatic transaction scanning.
- SubRadar cannot cancel a subscription for you. You always confirm cancellation directly with each provider.
- No automatic exchange-rate conversion between different currencies.
- No refunds, billing dispute handling, or financial advice.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Mobile shell | Tauri v2 (Android) |
| Backend | Rust, `rusqlite` (bundled SQLite), `tauri-plugin-notification`, `tauri-plugin-opener` |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4 |
| Icons | `lucide-react`, `simple-icons` (75+ dark-tile brand marks) |
| Android native bridge | Kotlin, Chrome Custom Tabs (OAuth 2.0 PKCE), Android Keystore (`AES-256-GCM`), Storage Access Framework |
| Testing and CI/CD | Vitest, jsdom, Cargo Test, Clippy, GitHub Actions (automated CI + signed APK releases on `v*` tags) |

---

## Privacy and Usage

SubRadar is built to be **local-first and private**:

- Your plans, notes, reminder schedules, alert history, and custom logo images stay inside private app storage on your phone.
- When you paste a receipt email to prefill a plan, it is read locally on your device and cleared when you leave the form.
- If you choose to connect **Google Drive backup**, SubRadar only asks for `openid`, `email`, and the non-sensitive `drive.appdata` scope so it can read and write only its own hidden `subradar-backup.json` file. It can never view your other Google Drive files.
- OAuth tokens are encrypted using Android Keystore (`AES-256-GCM`) and never touch WebView `localStorage`.
- Release builds block cleartext HTTP traffic, disable Android auto-backup extraction, validate external links strictly as `https://`, and verify uploaded image headers by magic bytes.

Read the full documents anytime:
- [Privacy Policy](PRIVACY.md)
- [Terms of Service](TERMS.md)
- [Security Policy](SECURITY.md)

---

## Local Development

### Prerequisites
- Node.js 22+
- Rust stable toolchain (plus Android targets for mobile builds)
- Android SDK, NDK, and JDK 17 (for building APKs locally)

### Setup and checks

```bash
# Install dependencies
npm ci

# Optional: enable Google Drive backup in local debug builds
cp .env.example .env
# Then add your Android OAuth Client ID to VITE_GOOGLE_CLIENT_ID

# Run frontend checks and tests
npx tsc --noEmit
npm test -- --run

# Run Rust backend checks and tests
cd src-tauri
cargo test --locked
cargo clippy --all-targets -- -D warnings
```

### Build Android APK

```bash
# Debug APK for local testing
npm run tauri android build -- --apk --debug --target aarch64
```

Signed release APKs are built and published automatically on GitHub whenever a version tag like `v1.0.0` is pushed.

---

## Author and Feedback

Built by **[Nadzz677](https://github.com/Nadzz677)**. Found a bug or have an idea? Open an issue on [GitHub Issues](https://github.com/Nadzz677/SubRadar/issues).
