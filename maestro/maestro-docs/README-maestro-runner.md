# Capsulit Maestro Test Runner — Setup Guide

## What This Does
Runs all Maestro E2E tests in a **separate PowerShell terminal** so your Antigravity IDE stays free for other work. After completion, it generates:
1. **HTML/Markdown report** of all test results (pass/fail + error logs)
2. **Retry script** (`retry-failed_*.ps1` and `.bat`) that runs ONLY the failed tests with live console logging
3. **Fix prompt** (`fix-prompt_*.md`) ready to paste into Antigravity for auto-fixing

All reports are saved in `.maestro-reports/` (gitignored automatically).

---

## Files

| File | Purpose | Where to Put |
|------|---------|-------------|
| `maestro-runner.ps1` | Main test runner script | `tools/maestro-runner.ps1` in your project root |
| `launch-maestro-tests.bat` | Double-click launcher | Project root (next to `package.json`) |
| `fix-prompt-template.md` | Template for Antigravity prompt | Reference only — auto-generated per run |

---

## Setup Steps

### 1. Place Files
```
Capsulit/
├── package.json
├── flows/
│   ├── login-test.yaml
│   └── checkout-test.yaml
├── tools/
│   └── maestro-runner.ps1      <-- PUT HERE
├── launch-maestro-tests.bat      <-- PUT HERE
└── .gitignore                    <-- Auto-updated by script
```

### 2. Ensure Prerequisites
- **Android Studio** installed with at least one emulator AVD created
- **Maestro CLI** installed: `npm install -g @mobile-dev-inc/maestro` or via [docs.maestro.dev](https://docs.maestro.dev)
- **ADB** in PATH (comes with Android Studio)
- **React Native app** built at least once (`cd android && .\gradlew assembleDebug` or `assembleRelease`)

### 3. Configure (Optional)
Edit `tools/maestro-runner.ps1` top section if needed:
```powershell
[string]$FlowsDir = "flows"          # Change if your flows are elsewhere
[string]$EmulatorName = ""           # Leave empty for auto-select, or set "Pixel_8_API_34"
```

### 4. Run Tests
**Option A — Double-click:**
```
launch-maestro-tests.bat
```

**Option B — PowerShell directly:**
```powershell
.\tools\maestro-runner.ps1
```

**Option C — With specific emulator:**
```powershell
.\tools\maestro-runner.ps1 -EmulatorName "Pixel_8_API_34"
```

**Option D — Skip emulator check (if already running):**
```powershell
.\tools\maestro-runner.ps1 -SkipEmulatorCheck
```

---

## What Happens During Run

1. **Checks/starts Android emulator** (headless, fast)
2. **Disables animations** on device for speed
3. **Installs latest APK** (debug or release, whichever exists)
4. **Runs all `.yaml` flows** in `flows/` directory sequentially
5. **Captures logs** per flow in `.maestro-reports/`
6. **Generates reports:**
   - `report_YYYYMMDD_HHMMSS.md` — Human-readable Markdown report
   - `report_YYYYMMDD_HHMMSS.json` — Machine-readable JSON
   - `retry-failed_YYYYMMDD_HHMMSS.ps1` — Script to re-run only failures
   - `fix-prompt_YYYYMMDD_HHMMSS.md` — Ready-to-paste Antigravity prompt
7. **Creates `LATEST_*` symlinks** so you always know which is the most recent

---

## After Run: Fast Fix Loop

### If tests passed:
🎉 Done. No action needed.

### If tests failed:

**Step 1 — Open the fix prompt in Antigravity:**
```
Open file: .maestro-reports/LATEST_FIX_PROMPT.md
Copy its contents
Paste into Antigravity chat as a new prompt
```

**Step 2 — Antigravity fixes the YAML files:**
- Antigravity reads the error logs and current flow files
- Applies minimal fixes to selectors, waits, or steps
- Saves the updated `.yaml` files

**Step 3 — Re-run only failed tests:**
You can re-run only the failed tests with the exact same logging output as the main script:

**Option A — Double-click:**
```
Double-click: maestro/.maestro-reports/LATEST_RETRY.bat
```

**Option B — PowerShell:**
```powershell
cd maestro/.maestro-reports
.\LATEST_RETRY.ps1
```

**Step 4 — Repeat until green:**
If still failing, the retry script will show new errors. Go back to Step 1 with the new `LATEST_FIX_PROMPT.md`.

---

## Speed Tips

| Bottleneck | Fix |
|-----------|-----|
| Physical device slow | Use emulator (`-no-window` headless mode) |
| Animations delay tests | Auto-disabled by script |
| Long static waits | Replace with `extendedWaitUntil` in flows |
| Re-running all tests | Use `LATEST_RETRY.ps1` to run only failures |
| Antigravity busy | Tests run in separate terminal, IDE stays free |

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "No AVDs found" | Open Android Studio → Virtual Device Manager → Create Pixel emulator |
| "ANDROID_HOME not set" | Set environment variable or pass `-SkipEmulatorCheck` |
| "maestro not found" | Install: `npm install -g @mobile-dev-inc/maestro` |
| "No device found" | Ensure emulator is booted or pass `-SkipEmulatorCheck` |
| APK not found | Build first: `cd android && .\gradlew assembleRelease` |

---

## Project Structure After Setup

```
Capsulit/
├── .maestro-reports/           # Auto-created, gitignored
│   ├── LATEST_REPORT.md
│   ├── LATEST_REPORT.json
│   ├── LATEST_RETRY.ps1        # PowerShell script launcher for failed tests
│   ├── LATEST_RETRY.bat        # Double-click helper to retry failed tests
│   ├── LATEST_FIX_PROMPT.md
│   ├── report_20250606_143022.md
│   ├── retry-failed_20250606_143022.ps1
│   ├── retry-failed_20250606_143022.bat
│   └── fix-prompt_20250606_143022.md
├── flows/
│   ├── login-test.yaml
│   └── checkout-test.yaml
├── tools/
│   └── maestro-runner.ps1
├── launch-maestro-tests.bat
├── .gitignore                  # Auto-updated with .maestro-reports/
└── package.json
```
