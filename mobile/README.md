# Capsulit B2B Mobile Application Configuration Guide

This guide describes how to customize the application branding and display name for different clients from a single centralized location in the codebase.

## 1. How to Change the App Branding

All client-specific branding values are configured in the [`app.json`](file:///d:/Projects/antigravity/pharmaB2B/mobile/app.json) file at the root of the `mobile/` directory:

```json
{
  "name": "TempApp",
  "displayName": "Capsulit",
  "companyName": "Capsulit Labs",
  "wholesalerName": "Capsulit Wholesalers",
  "shopName": "Capsulit Shop"
}
```

### Configurable Fields:
- **`displayName`**: The primary user-facing name of the app. It sets the launcher icon name and titles on splash/login screens.
- **`companyName`**: The product manufacturer/company name used in product listings.
- **`wholesalerName`**: The distributor's business name shown in order histories, invoices, and ledgers.
- **`shopName`**: The tab/header title shown in the retailer catalog screen.

---

## 2. Steps to Apply and Reflect Changes

To update the branding throughout the application, follow these steps:

### Step 1: Update the configuration
Open [`app.json`](file:///d:/Projects/antigravity/pharmaB2B/mobile/app.json) and change any of the branding strings to your client's required names.

### Step 2: Synchronize configurations
Run the sync script to update native configurations:
```bash
npm run update-name
```
*Note: This script runs automatically whenever you start or run the app (`npm run start`, `npm run android`, `npm run ios`), so you don't need to run it manually unless you want to inspect native files.*

### Step 3: Rebuild the application
Because native settings (like the launcher name under the app icon) are compiled into the binary, you must rebuild the application to see native updates:

- **For Android:**
  ```bash
  npm run android
  ```
- **For iOS:**
  ```bash
  npm run ios
  ```

---

## 3. Where the Changes Reflect

Once updated, the configuration propagates to the following layers:

### A. Native OS Layer
- **Android App Launcher Name:** Configured in `strings.xml` (`app_name`), changing the label beneath the app icon on the home screen.
- **iOS App Launcher Name:** Configured in `Info.plist` (`CFBundleDisplayName`), changing the label on the springboard screen.

### B. JavaScript/TypeScript UI Layer
- **Splash Screen:** Capitalized title updates dynamically (`SplashScreen.tsx`).
- **Login Screen:** Brand header title updates dynamically (`LoginScreen.tsx`).
- **Tab Headers:** The retail store tab title updates to match `shopName` (`RetailerTabNavigator.tsx`).
- **KYC Pending Catalog Header:** Updates to show custom catalog title (`PendingScreen.tsx`).

### C. Mock Database API Layer
- **Product Details:** Manufacturer labels update to use `companyName` (`client.ts`).
- **Orders & Invoices:** Wholesaler and distributor names update to use `wholesalerName` (`client.ts`).
