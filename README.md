# SubRadar

A private, local-first subscription and free-trial tracker built as a Tauri v2 Android app (`com.nadzz677.subradar`).

## Stack

- **App shell & mobile runtime:** Tauri v2 (Android)
- **Backend:** Rust (`rusqlite` with bundled SQLite, `serde`, `tauri-plugin-notification`, `tauri-plugin-opener`)
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`
- **Testing:** Vitest + jsdom, `cargo test`

## Architecture

```text
src/
  styles/tokens.css         # Warm cream light & dark CSS variables
  types/subscription.ts     # Shared TypeScript interfaces (integer cents)
  lib/commands.ts           # Typed invoke wrappers for Rust commands
  components/BottomNav.tsx  # Floating 2-1-2 pill nav with safe-area padding
  screens/                  # WelcomeTour, Home, MyPlans, AddPlan, PlanDetails, Alerts, Settings
  App.tsx / main.tsx        # App shell & theme wiring
src-tauri/
  capabilities/default.json # Least-privilege plugin permissions
  src/
    models.rs               # Shared Rust structs & https:// URL validation
    db.rs                   # Schema + idempotent migrations (plans, app_settings, alert_history)
    commands.rs             # Tauri command contract stubs
    parser.rs               # Length-limited receipt email parser stub
    notifications.rs        # Custom-offset local reminder stub
    lib.rs / main.rs        # App entrypoints
```

All monetary values are stored as integer cents (`priceCents` / `price_cents`) to avoid floating-point math. No account or login is required.

## Local Setup

```bash
# Install frontend dependencies
npm install

# Run checks & tests
npx tsc --noEmit
npm test -- --run
cargo check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml

# Initialize or run on Android (requires JDK 17, Android SDK, and NDK)
npm run tauri android init
npm run tauri android dev
```

## Release Signing Secrets

`.github/workflows/release-android.yml` builds and attaches a signed APK to a GitHub Release on `v*` tags using these GitHub Secrets:

- `UPLOAD_KEYSTORE_BASE64`
- `KEYSTORE_PASSWORD`
- `KEY_ALIAS`
- `KEY_PASSWORD`

Never commit `*.jks`, `*.keystore`, `keystore.properties`, `.env*`, or `src-tauri/gen/android/local.properties`.

## Roadmap

1. **Phase 1 (Complete):** Project scaffold, design tokens, shared types, screen/nav stubs, Rust modules & least-privilege capabilities, Android skeleton, and CI/CD workflows.
2. **Phase 2:** Local persistence CRUD (`plans`, `app_settings`, `alert_history`), Home dashboard calculations, and My Plans filtering.
3. **Phase 3:** Add/Edit plan flow, logo picker, safe receipt email parsing, and Plan Details with `https://` cancel links.
4. **Phase 4:** Local scheduled reminders (custom offset days + Android notification channel) and Alerts history.
5. **Phase 5:** Settings (currency, light/dark theme, local backup/restore, optional Google Drive backup), polish, and release signing verification.
