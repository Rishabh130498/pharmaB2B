# PowerShell script to run Maestro tests sequentially on the emulator (emulator-5554)
$env:JAVA_TOOL_OPTIONS = "-Dfile.encoding=UTF-8"
$env:ANDROID_SERIAL = "emulator-5554"

$flows = Get-ChildItem -Path .\flows -Filter *.yaml | Where-Object { $_.Name -notlike "subflow_*" -and $_.Name -ne "run_all.yaml" }
$passed = 0
$failed = 0
$failedList = @()

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " Starting PharmaB2B Maestro Emulator Test Suite " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

foreach ($flow in $flows) {
    Write-Host "------------------------------------------" -ForegroundColor DarkGray
    Write-Host "Running Flow: $($flow.Name)" -ForegroundColor Yellow
    
    # Clear app data via run-as
    Write-Host "Clearing app data..." -ForegroundColor DarkGray
    adb -s emulator-5554 shell am force-stop com.capsulit.app
    adb -s emulator-5554 shell run-as com.capsulit.app rm -rf files databases shared_prefs cache
    
    # Run the maestro test
    maestro test "flows/$($flow.Name)"
    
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
