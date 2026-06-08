# Exporting Standalone Android APK (Offline / No Metro dependency)

To run your Android app on a device without being connected to your computer or the Metro bundler, you must package the JavaScript bundle and assets inside the APK.

Follow these steps to generate a standalone Debug or Release APK:

> [!IMPORTANT]
> All commands in this guide must be run from the root of the **`mobile`** directory.

---

## Step 1: Clean previous builds (Recommended)
Before building, run the clean command to wipe out cached compilation files and ensure a fresh build:
```bash
cd android
./gradlew clean
```

<div style="background-color: #d9534f; color: white; padding: 15px; border-radius: 4px; margin: 15px 0; font-weight: bold;">
  ⚠️ WARNING: While running ./gradlew clean makes the next build take slightly longer (since it rebuilds everything from scratch), it is highly recommended to run it every time before exporting. This prevents old JavaScript code or assets from being cached inside the APK, ensuring the client gets the exact code currently in your editor.
</div>

---

## Step 2: Pre-bundle Javascript and Assets
Return to the `mobile` root directory and run the React Native CLI bundler command to compile all files into an offline bundle:

```bash
cd ..
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res
```

* **Output Files**:
  * **JS Bundle**: `mobile/android/app/src/main/assets/index.android.bundle`
  * **Bundled Assets (Images/Fonts)**: Saved inside resources folder `mobile/android/app/src/main/res/`

*Note: If the `android/app/src/main/assets` directory does not exist, create it first:*
* *PowerShell: `mkdir android/app/src/main/assets`*
* *Command Prompt: `mkdir android\app\src\main\assets`*

---

## Step 3: Build the Standalone APK using Gradle

### Option A: Build Standalone Debug APK (Easiest for testing)
Navigate into the `android` folder and build the debug APK:
```bash
cd android
./gradlew assembleDebug
```
* **Output APK File**: [app-debug.apk](file:///d:/Projects/antigravity/pharmaB2B/mobile/android/app/build/outputs/apk/debug/app-debug.apk) (Located at: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`)

---

### Option B: Build Release APK (For distribution / Production)
Navigate into the `android` folder and build the release APK:
```bash
cd android
./gradlew assembleRelease
```
* **Output APK File**: [app-release.apk](file:///d:/Projects/antigravity/pharmaB2B/mobile/android/app/build/outputs/apk/release/app-release.apk) (Located at: `mobile/android/app/build/outputs/apk/release/app-release.apk`)
* *Note: Ensure your keystore configurations are set up in `android/app/build.gradle` if generating a signed release APK for the Google Play Store.*

---

## Standalone Build Configurations & Developer Override

The application automatically changes its API configurations based on the build type. You can manually override these defaults at runtime using the hidden developer menu.

### Build Type Matrix

| Build Target | Compilation Command | Default API Endpoint | Default Mock Mode | Developer Settings Access |
| :--- | :--- | :--- | :--- | :--- |
| **Debug APK** | `./gradlew assembleDebug` | **Local Backend** (`http://10.0.2.2:5000`) | Disabled (`false` / Real DB) | **Yes** (Taps version 7x) |
| **Release APK** | `./gradlew assembleRelease` | **Production Backend** (`https://capsulit.onrender.com`) | Disabled (`false` / Real DB) | **Yes** (Taps version 7x) |

---

### Hidden Developer Settings Menu

#### 1. How to Open the Menu
At the bottom of the **Login Screen**, tap the version label (`v1.0.13 (Build 2)`) exactly **7 times** (within 2 seconds). A native settings selection dialog will pop up.

#### 2. Available Settings
* **Toggle Mock Mode**:
  * **Enabled**: App runs 100% offline using static mock JSON objects. No external network requests are sent.
  * **Disabled**: App connects to the database via live API requests.
* **Select API Environment**:
  * **Local Backend**: Routes API traffic to your computer's local development server.
  * **Production Backend**: Routes API traffic to the live Render.com web service.

#### 3. Mock Mode Dependencies
When **Mock Mode is Enabled**, the API Server Environment option is automatically **disabled/greyed out** (selecting it displays a warning dialog). This is because the app is running offline on mock data and is not making any network requests to any backend. To change your server environment, disable Mock Mode first.



