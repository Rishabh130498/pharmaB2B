# PowerShell script to run Maestro tests sequentially on physical device,
# clearing the app data before each test to bypass the pm clear SecurityException.

$env:JAVA_TOOL_OPTIONS = "-Dfile.encoding=UTF-8"

# 0. Check if at least one Android device/emulator is connected
Write-Host "Checking for connected Android devices..." -ForegroundColor DarkGray
$devices = adb devices | Select-String -Pattern "\b(device|emulator)\b"
if ($devices.Count -eq 0) {
    Write-Host "Error: No Android device or emulator detected. Please connect a device or start an emulator first." -ForegroundColor Red
    exit 1
} elseif ($devices.Count -gt 1) {
    Write-Host "Warning: Multiple devices detected. Maestro will use the default target." -ForegroundColor Yellow
} else {
    Write-Host "Device detected: $($devices[0].Line.Trim())" -ForegroundColor Green
}

$flows = Get-ChildItem -Path "$PSScriptRoot\flows" -Filter *.yaml | Where-Object { $_.Name -notlike "subflow_*" -and $_.Name -ne "run_all.yaml" }
$passed = 0
$failed = 0
$failedList = @()

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " Starting PharmaB2B Maestro Test Suite " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

foreach ($flow in $flows) {
    Write-Host "------------------------------------------" -ForegroundColor DarkGray
    Write-Host "Running Flow: $($flow.Name)" -ForegroundColor Yellow
    
    # 1. Clear app data via run-as since pm clear is blocked by SecurityException
    Write-Host "Clearing app data..." -ForegroundColor DarkGray
    adb shell am force-stop com.capsulit.app
    
    # Try to clear directories via run-as
    $clearResult = adb shell run-as com.capsulit.app sh -c "rm -rf files databases shared_prefs cache code_cache no_backup" 2>&1
    if ($LASTEXITCODE -ne 0 -or $clearResult -match "run-as:") {
        Write-Host "Warning: run-as failed. If the app is not a debug build, run-as will not work." -ForegroundColor Yellow
        Write-Host "Attempting fallback pm clear (may fail if blocked)..." -ForegroundColor DarkGray
        adb shell pm clear com.capsulit.app | Out-Null
    }
    
    # 2. Run the maestro test
    maestro test "$PSScriptRoot\flows\$($flow.Name)"
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Result: PASSED" -ForegroundColor Green
        $passed++
    } else {
        Write-Host "Result: FAILED" -ForegroundColor Red
        $failed++
        $failedList += $flow.Name
    }
}

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " Test Suite Summary" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Passed: $passed" -ForegroundColor Green
Write-Host "Failed: $failed" -ForegroundColor Red

if ($failed -gt 0) {
    Write-Host "Failed Flows:" -ForegroundColor Red
    foreach ($f in $failedList) {
        Write-Host " - $f" -ForegroundColor Red
    }
    exit 1
} else {
    Write-Host "All flows passed successfully!" -ForegroundColor Green
    exit 0
}
