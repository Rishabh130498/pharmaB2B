# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.1] - 2026-06-03

### Added
- **Dedicated Distributor Screens:** Added custom distributor-facing components: `OrderDetailScreen` (order status pipeline and payments mark), `LedgerScreen` (retailer list with search and detailed ledger statements), and `ProfileScreen` (company profile coordinates).
- **Navigation Routing:** Configured `DistributorTabNavigator` to reference dedicated distributor screens.

---

## [1.0.0] - 2026-06-03

### Added
- **Mobile Versioning & Build Sync:** Centralized version tracking in `mobile/app.json` (set at `v1.0.0` Build `1`) synced dynamically to Android `build.gradle` and iOS `Info.plist` via `update-native-name.js`.
- **Backend Versioning:** Dedicated `GET /version` API route and boot log notifications in the backend (set at `v1.0.0` in `package.json`).
- **Telemetry & Custom Headers:** Axios request interceptors automatically appending `X-App-Version`, `X-App-Build`, and `X-Platform` headers to all API calls.
- **Structured Logger Utility:** Structured `logger` service supporting severity levels (`DEBUG`, `INFO`, `WARN`, `ERROR`) and safe, circular-reference-proof JSON stringification.
- **Graceful Error Recovery:** Custom React `ErrorBoundary` wrapper with an interactive fallback UI, alongside global JS exception and promise rejection trackers.
- **UI Version Footers:** Displayed active version labels at the bottom of the Login and Profile screens.
- **Base Mobile Application Scaffold:** Pre-configured role-based (Retailer, Distributor, Admin) tab navigators, state stores (Zustand, MMKV), internationalization support (English/Hindi), and interactive mockup screens.
- **Backend Core Modules:** Setup database seeding, schema definitions (Prisma), user authentication, retailer onboarding, and order fulfillment flows.

### Changed
- **Branding Alignment:** Fully migrated app naming conventions, copies, alert messages, and mock ledger objects from "Capsulix" to "Capsulit".
- **Dynamic Component Registration:** Wired up React Native `AppRegistry.registerComponent` to read the key dynamically from the config file, correcting native bundle loading mismatches.

### Fixed
- **Metro Bundler Compilation (500 Error):** Configured Babel with `@babel/plugin-transform-private-methods` to support private method parsing used by TanStack Query v5.
- **Gesture Handler Compatibility:** Downgraded gesture handler to compatible `2.16.2` to match Android SDK compilation requirements.
