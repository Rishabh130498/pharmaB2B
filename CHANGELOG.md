# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.15] (Mobile) - 2026-06-09

### Fixed
- **Developer Menu Display**: Fixed environment display fallback in `showEnvironmentSelection` and `showDeveloperMenu` to correctly show `LOCAL` in debug builds and `PRODUCTION` in release builds, matching the actual API client behavior.

## [1.0.14] (Mobile) - 2026-06-08

### Added
- **App Version Overlay**: Integrated a transparent overlay in [App.tsx](file:///d:/Projects/antigravity/pharmaB2B/mobile/src/App.tsx) to display the current app version (e.g., "v1.0.13") at the top-left corner in Development mode.

### Fixed
- **E2E Maestro Test Suite**: Resolved failures and layout/timing issues across multiple flow tests. Fixed keyboard coverage/blockages by introducing `hideKeyboard` steps during form entries (pincode, address, OTP, and registration flows). Resolved scroll syntax errors by migrating to standard swipe directions, added dynamic scrolling coordinates for horizontal card carousels, and handled content shift buttons. Dismissed modal GST file attachment dialogues prior to button text state validation.

## [1.0.13] (Mobile) - 2026-06-07

### Fixed
- **E2E Profile Completion & Pending Test Flows**: Resolved login blocking of pending and incomplete profile accounts in E2E tests by introducing mobile number suffix `6` (`9999999996`) for verified retailers with incomplete profiles, and updated the mock client's verify handler to match real backend behavior (allowing pending login routing to the `PendingScreen` instead of blocking with a 403 error).
- **Maestro Test Automation Scripts**: Replaced relative path `.\flows` with `"$PSScriptRoot\flows"` in `run_emulator_tests.ps1` and `run_tests.ps1` to ensure tests execute successfully when run from different directories (such as the project root).

## [1.0.12] (Mobile) / [1.0.5] (Backend) - 2026-06-07

### Added
- **Generalized Indian Pincodes**: Relaxed signup validations on both the React Native frontend and Express API validators to support any valid 6-digit Indian pincode (`/^[1-9]\d{5}$/`).
- **Dynamic B2B Distributor Mapping**: Introduced the `FORCE_SINGLE_DISTRIBUTOR` and `DEFAULT_DISTRIBUTOR_ID` environment configs. When `FORCE_SINGLE_DISTRIBUTOR` is disabled (`false`), the backend dynamically routes retailers to distributors serving their pincode (`pincodeCoverage` check) or rejects them with an `UNSERVED_PINCODE` error.

## [1.0.11] (Mobile) / [1.0.4] (Backend) - 2026-06-06

### Added
- **Minimal Retailer Signup Form**: Integrated a 7-field registration layout ([RegisterScreen.tsx](file:///d:/Projects/antigravity/pharmaB2B/mobile/src/screens/auth/RegisterScreen.tsx)) with custom document attachment simulation.
- **Distributor Review Dashboard**: Created [PendingRetailersScreen.tsx](file:///d:/Projects/antigravity/pharmaB2B/mobile/src/screens/distributor/PendingRetailersScreen.tsx) to list pending pharmacy access requests with simulated file viewer.
- **Deferred Profile Completion popup**: Added a modal popup in [RetailerTabNavigator.tsx](file:///d:/Projects/antigravity/pharmaB2B/mobile/src/navigation/RetailerTabNavigator.tsx) to collect profile email/GST fields upon first post-approval login.
- **Mock Service Interceptors**: Extended mobile API client interceptors in [client.ts](file:///d:/Projects/antigravity/pharmaB2B/mobile/src/api/client.ts) to simulate registration verification blocks, approvals/rejections, and profile completions offline.
- **Backend Integration Tests & E2E Flows**: Added a backend integration test suite ([onboarding.test.ts](file:///d:/Projects/antigravity/pharmaB2B/backend/tests/onboarding.test.ts)) and three E2E Maestro flows verifying registration, review, and completion stages.

## [1.0.10] (Mobile) - 2026-06-06

### Added
- **Headless Emulator Test Automation**: Implemented `maestro-runner.ps1`, `run_emulator_tests.ps1`, and `launch-maestro-tests.bat` to automate launching headless emulators, checking/installing APKs, running Maestro tests, and outputting local retry/re-run assets on failure.

### Fixed
- **E2E Maestro Flow Tests**: Corrected and updated all 34 Maestro yaml flows under `maestro/flows/` to handle timing race conditions, dynamic animations, and scrolling checks.

## [1.0.9] (Mobile) - 2026-06-06

### Added
- **Credit Limit Modal Configuration**: Added a custom cross-platform modal for configuring credit limits and blocked status of retailers under the Distributor role.

### Fixed
- **Dashboard & Menu Back-Navigation**: Fixed and preserved header back buttons and navigation stacks when opening sub-screens from Admin/Distributor dashboard menus.
- **Distributor Ledger Drilldown**: Removed ledger loading spinner header and added proper back-button support when viewing specific retailer ledgers.
- **Backend Mock Credit Endpoints**: Implemented API endpoints to handle credit changes locally in the mock client.

### Changed
- **Unsaved Changes Interception**: Integrated tab-switch confirmation alerts and background stack reset routines on bottom-tab transitions when Admin, Distributor, or Retailer forms have unsaved changes.
- **Agent Guidelines**: Updated AGENTS.md and skill.md to require that the agent always warn/suggest to the user not to push code without updating and running the Maestro tests.

## [1.0.8] (Mobile) / [1.0.3] (Backend) - 2026-06-05

### Added
- **Push Notification Service**: Created `mobile/src/services/notification.ts` with dynamic `@react-native-firebase/messaging` loading, background/foreground message handlers, unread badge indicators, deep-link navigation Ref, and a fallback console notification simulator (Mock Mode).
- **Zustand Notification Store & Hook**: Implemented `mobile/src/store/notificationStore.ts` and `mobile/src/hooks/useNotifications.ts` to coordinate notification unread lists, count metrics, and clearing actions across screens.
- **R2 Presigned Url File Uploads**: Added `mobile/src/services/upload.ts` to acquire presigned URLs from the backend and execute direct PUT binary uploads to Cloudflare R2 with progress event listeners. Supports mock simulation progress bars when in development mode.
- **Gallery & Camera Asset Selection**: Built `mobile/src/components/ImagePicker.tsx` utilizing `react-native-image-picker` with size limitations and MIME type validations.
- **Interactive PDF & Image Viewer**: Created `mobile/src/components/DocumentViewer.tsx` displaying PDFs (via `react-native-pdf`) and image formats inside a Modal, with zoom capabilities, shares, and simulated saving options.
- **Profile KYC Integration**: Integrated the `ImagePicker` and `DocumentViewer` components in `ProfileScreen.tsx` so retailers can edit, upload, and view their drug license document with interactive progress monitoring.
- **Dev Tools Notification Simulation**: Exposed simulated push triggers in the Retailer profile settings to enable testing deep links (Account Verification and Order Accepted) inside emulator configurations.
- **Express Backend Upload & User endpoints**: Exposed routes `POST /user/fcm-token` and `POST /upload/presigned-url` protected by authMiddleware.

### Changed
- **Logout Token Unregistration**: Updated `logout` inside `authStore.ts` to dynamically invoke `notificationService.deleteToken` to unregister client FCM tokens on the server.

## [1.0.7] (Mobile) - 2026-06-05

### Fixed
- **Retailer Catalog Category Card Stretching**: Removed standard flex-stretching on the inner container of `HomeScreen.tsx` and configured a fixed height constraint of `72` on `categoryCard` to prevent stock category tiles from expanding/distorting when catalog lists are empty.
- **Auth Screen Responsiveness (Keyboard White Screen)**: Removed the behavior config `'height'` from Android inside the `KeyboardAvoidingView` wrapper on `LoginScreen.tsx` and `OtpScreen.tsx`. This permits the native OS to handle window resizing (`adjustResize`) and resolves layout sizing glitches (which showed up as a blank white screen) when input focus is active.

## [1.0.6] (Mobile) - 2026-06-05

### Added
- **Maestro E2E Test Suite**: Introduced a comprehensive suite of 34 Maestro flow tests verifying Retailer, Distributor, and Admin application screens, workflows, and translation options sequentially on physical devices.
- **Test Automation Run Script**: Created `maestro/run_tests.ps1` for sequential flow execution on physical devices, including automated app state clearance via adb/run-as to bypass Android security blocks.

### Fixed
- **Checkout Navigation Mismatch**: Fixed a routing crash in `CheckoutScreen.tsx` where the app attempted to navigate to `'OrdersStack'` instead of the registered root-level `'OrdersTab'`.
- **Safe Orders State Processing**: Patched `OrdersListScreen.tsx` to safely handle backend responses returning the `{ orders: [], count: X }` wrapper object, preventing `.filter` crashes.
- **Distributor Screen Prop Mapping**: Added `navigation` route bindings to Distributor `ProfileScreen` and ledger navigation links to enable screen transition mappings.
- **Distributor Payments & Product Modals**: Refined the manual payment validation, catalog creation alerts, and input persistence in `AddProductScreen` and `EditProductScreen`.

## [1.0.5] (Mobile) - 2026-06-04

### Changed
- **Configurable Native Rebranding**: Upgraded `update-native-name.js` to dynamically synchronize package name, directory structure, Xcode project names, build configurations, and schemes from `app.json` (the single configuration location).
- **Project Rebranding**: Renamed native bundle IDs, target names, application namespace, and project settings from `TempApp` (`com.tempapp`) to `Capsulit` (`com.capsulit.app`).

## [1.0.4] (Mobile) - 2026-06-04

### Added
- feat(ui): build feature-complete admin dashboard with horizontal kpi cards
- feat(ui): build search-filtered retailers list with initial filter route bindings
- feat(ui): build detailed retailer dossier with kyc doc zoom, block options, and credit limits
- feat(ui): build search-filtered admin order logs with fulfillment status pipeline
- feat(ui): build detailed order auditor desk showing associated ledger logs
- feat(ui): build credit registry ledgers directories with search and overdue indicators
- feat(ui): build color-coded overdue debt tracker with send reminder mock alert
- feat(ui): build distributor configuration profile with active status toggles
- feat(ui): configure bottom tab dynamic badges for pending verification counts

---

## [1.0.3] (Mobile) / [1.0.2] (Backend) - 2026-06-04

### Added
- **Audited Ledger Redirection:** Enabled the Retailer Ledger screen to dynamically render the audited retailer's credit ledger log when accessed by an Administrator using administrative endpoints.
- **Backend Ledger Endpoints:** Exposed `/retailer/ledger` for retailers, `/admin/retailer/:id/ledger` for administrators, and updated profile details to compute outstanding credit amounts on the fly.

### Fixed
- **Mobile Screen Crash Safeguards:** Audited and updated all 24 screen files across Admin, Retailer, and Distributor roles to use robust optional chaining (`?.`), nullish coalescing (`??`), and safe default fallbacks to prevent `Cannot read property 'X' of undefined` errors.
- **Credit Limit Data Type Mismatches:** Protected screens and calculations against nested creditLimit structures and invalid/NaN arithmetic results.

---

## [1.0.2] (Mobile) / [1.0.1] (Backend) - 2026-06-04

### Fixed
- **Mobile Connection Ports:** Updated local dev API server port from `3000` to `5000` in the Axios base configuration and the token refresh fetch URL to match the backend port configuration and resolve hanging network requests.
- **Product ID in Catalog Query:** Restored the missing `id` field in the backend catalog query selection, fixing list key warnings and allowing correct cart item matching.
- **Pending Catalog Browsing:** Adjusted the backend catalog query access checks to allow `PENDING` accounts to load product catalog data in read-only mode, resolving failures on the `PendingScreen`.
- **Distributor Dashboard Access:** Moved backend `adminRoutes` role protection from global to individual route endpoints, opening `/admin/retailers` and `/admin/distributor` to `DISTRIBUTOR` role to enable profile and ledger management on the distributor dashboard.
- **Hermes/LogBox Exception Crash:** Sanitized error serialization in `logger.ts` to prevent React Native's LogBox from crashing the Hermes JavaScript engine with regex stack overflows when logging large Axios error objects.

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
