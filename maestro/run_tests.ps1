# PowerShell script to run Maestro tests sequentially on physical device,
# clearing the app data before each test to bypass the pm clear SecurityException.

$env:JAVA_TOOL_OPTIONS = "-Dfile.encoding=UTF-8"

$flows = Get-ChildItem -Path .\flows -Filter *.yaml | Where-Object { $_.Name -notlike "subflow_*" -and $_.Name -ne "run_all.yaml" }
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
    adb shell run-as com.capsulit.app rm -rf files databases shared_prefs cache
    
    # 2. Run the maestro test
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
