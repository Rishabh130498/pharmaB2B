#Requires -Version 5.1
<#
.SYNOPSIS
    Capsulit Maestro Test Runner
.DESCRIPTION
    Runs Maestro tests in separate terminal, generates reports, retry script, fix prompt.
#>

param(
    [string]$ProjectRoot = (Split-Path $PSScriptRoot -Parent),
    [string]$FlowsDir = "maestro\flows",
    [string]$ReportDir = "maestro\.maestro-reports",
    [string]$EmulatorName = "",
    [int]$EmulatorBootTimeout = 120,
    [switch]$SkipEmulatorCheck,
    [string[]]$SpecificFlows = @()
)

$ErrorActionPreference = "Stop"
$ReportPath = Join-Path $ProjectRoot $ReportDir
$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$ReportFile = Join-Path $ReportPath "report_$Timestamp.md"
$JsonReport = Join-Path $ReportPath "report_$Timestamp.json"
$RetryScript = Join-Path $ReportPath "retry-failed_$Timestamp.ps1"
$LatestReportLink = Join-Path $ReportPath "LATEST_REPORT.md"
$LatestJsonLink = Join-Path $ReportPath "LATEST_REPORT.json"
$LatestRetryLink = Join-Path $ReportPath "LATEST_RETRY.ps1"
$LogFile = Join-Path $ReportPath "run_$Timestamp.log"

New-Item -ItemType Directory -Path $ReportPath -Force | Out-Null

function Write-Log($Message, $Level = "INFO") {
    $line = "[$(Get-Date -Format 'HH:mm:ss')] [$Level] $Message"
    Write-Host $line
    Add-Content -Path $LogFile -Value $line -ErrorAction SilentlyContinue
}

function Ensure-Gitignore() {
    $gi = Join-Path $ProjectRoot ".gitignore"
    $marker = ".maestro-reports/"
    if (Test-Path $gi) {
        $content = Get-Content $gi -Raw -ErrorAction SilentlyContinue
        if ($content -notmatch [regex]::Escape($marker)) {
            Add-Content -Path $gi -Value "`n# Maestro auto-generated reports`n$marker`n" -ErrorAction SilentlyContinue
            Write-Log "Added $marker to .gitignore"
        }
    } else {
        Set-Content -Path $gi -Value "# Maestro auto-generated reports`n$marker`n" -ErrorAction SilentlyContinue
        Write-Log "Created .gitignore with $marker"
    }
}

function Start-Emulator() {
    if ($SkipEmulatorCheck) {
        Write-Log "Skipping emulator check"
        return
    }

    Write-Log "Checking for running Android emulator..."
    $running = adb devices | Select-String "emulator-\d+"
    if ($running) {
        Write-Log "Emulator already running: $($running.Line)"
        return
    }

    Write-Log "No emulator found. Starting one..."
    $sdk = $env:ANDROID_HOME
    if (-not $sdk) { $sdk = $env:ANDROID_SDK_ROOT }
    if (-not $sdk) {
        $candidates = @(
            "$env:LOCALAPPDATA\Android\Sdk",
            "$env:USERPROFILE\AppData\Local\Android\Sdk",
            "C:\Android\Sdk"
        )
        foreach ($c in $candidates) { if (Test-Path $c) { $sdk = $c; break } }
    }
    if (-not $sdk) {
        Write-Log "ANDROID_HOME not found. Please set it or pass -SkipEmulatorCheck." "ERROR"
        exit 1
    }

    $emulatorCmd = Join-Path $sdk "emulator\emulator.exe"
    if (-not (Test-Path $emulatorCmd)) {
        Write-Log "emulator.exe not found at $emulatorCmd" "ERROR"
        exit 1
    }

    if (-not $EmulatorName) {
        $avdList = & $emulatorCmd -list-avds 2>$null | Where-Object { $_ -and $_ -notmatch "INFO" }
        if (-not $avdList) {
            Write-Log "No AVDs found. Create one in Android Studio first." "ERROR"
            exit 1
        }
        $EmulatorName = $avdList | Select-Object -First 1
        Write-Log "Auto-selected AVD: $EmulatorName"
    }

    Write-Log "Launching emulator: $EmulatorName (headless)..."
    Start-Process -FilePath $emulatorCmd -ArgumentList "-avd", $EmulatorName, "-no-window", "-no-audio", "-gpu", "swiftshader_indirect" -WindowStyle Hidden

    Write-Log "Waiting for emulator to boot (max ${EmulatorBootTimeout}s)..."
    $timer = [Diagnostics.Stopwatch]::StartNew()
    while ($timer.Elapsed.TotalSeconds -lt $EmulatorBootTimeout) {
        Start-Sleep -Seconds 2
        $dev = adb devices | Select-String "device$"
        if ($dev) {
            $booted = adb shell getprop sys.boot_completed 2>$null
            if ($booted -match "1") {
                Write-Log "Emulator booted successfully in $($timer.Elapsed.TotalSeconds.ToString('F0'))s"
                $timer.Stop()
                return
            }
        }
        Write-Host "." -NoNewline
    }
    $timer.Stop()
    Write-Log "Emulator boot timed out. Continuing anyway..." "WARN"
}

function Disable-Animations() {
    Write-Log "Disabling animations on device..."
    adb shell settings put global window_animation_scale 0 2>$null | Out-Null
    adb shell settings put global transition_animation_scale 0 2>$null | Out-Null
    adb shell settings put global animator_duration_scale 0 2>$null | Out-Null
}

function Install-Apk() {
    $apkDebug = Join-Path $ProjectRoot "mobile\android\app\build\outputs\apk\debug\app-debug.apk"
    $apkRelease = Join-Path $ProjectRoot "mobile\android\app\build\outputs\apk\release\app-release.apk"
    $apk = $null
    if (Test-Path $apkRelease) { $apk = $apkRelease }
    elseif (Test-Path $apkDebug) { $apk = $apkDebug }

    if ($apk) {
        Write-Log "Installing APK: $apk"
        adb install -r $apk 2>&1 | Tee-Object -FilePath $LogFile -Append | Out-Null
    } else {
        Write-Log "No APK found. Skipping install. Ensure app is already on device." "WARN"
    }
}

function Invoke-MaestroTests() {
    $flowsFullPath = Join-Path $ProjectRoot $FlowsDir
    if (-not (Test-Path $flowsFullPath)) {
        Write-Log "Flows directory not found: $flowsFullPath" "ERROR"
        exit 1
    }

    $flows = @()
    if ($SpecificFlows -and $SpecificFlows.Count -gt 0) {
        foreach ($sf in $SpecificFlows) {
            $resolved = if ([System.IO.Path]::IsPathRooted($sf)) { $sf } else { Join-Path $ProjectRoot $sf }
            if (Test-Path $resolved) {
                $flows += $resolved
            } else {
                Write-Log "Specific flow path not found: $resolved" "WARN"
            }
        }
    } else {
        $flows = Get-ChildItem -Path $flowsFullPath -Filter "*.yaml" -Recurse | 
                 Where-Object { $_.Name -notlike "subflow_*" -and $_.Name -ne "run_all.yaml" } |
                 Select-Object -ExpandProperty FullName
    }

    if (-not $flows) {
        Write-Log "No matching .yaml flow files found to run." "ERROR"
        exit 1
    }

    Write-Log "Found $($flows.Count) flow(s) to run."

    $results = @()
    $failedFlows = @()
    $passed = 0
    $failed = 0
    $total = $flows.Count
    $idx = 0

    foreach ($flow in $flows) {
        $idx++
        $flowName = Split-Path $flow -Leaf
        Write-Log "[$idx/$total] Running: $flowName"

        $flowLog = Join-Path $ReportPath "flow_${flowName}_${Timestamp}.log"
        $flowLogErr = "$flowLog.err"
        $start = Get-Date

        $proc = Start-Process -FilePath "maestro" -ArgumentList "test", "$flow", "--format", "junit" -PassThru -Wait -RedirectStandardOutput $flowLog -RedirectStandardError $flowLogErr -WindowStyle Hidden
        $exitCode = $proc.ExitCode
        if (Test-Path $flowLogErr) {
            Get-Content $flowLogErr -ErrorAction SilentlyContinue | Add-Content $flowLog -ErrorAction SilentlyContinue
            Remove-Item $flowLogErr -Force -ErrorAction SilentlyContinue
        }
        $duration = (Get-Date) - $start

        $status = if ($exitCode -eq 0) { "PASSED" } else { "FAILED" }
        $errorText = ""
        if ($exitCode -ne 0) {
            $errorText = Get-Content $flowLog -Raw -ErrorAction SilentlyContinue
            $failedFlows += $flow
        }

        $results += [PSCustomObject]@{
            Flow = $flowName
            Path = $flow
            Status = $status
            ExitCode = $exitCode
            Duration = $duration.ToString("mm\:ss")
            DurationSeconds = $duration.TotalSeconds
            LogFile = $flowLog
            ErrorSnippet = if ($errorText.Length -gt 800) { $errorText.Substring(0,800) + "..." } else { $errorText }
        }

        if ($status -eq "PASSED") { $passed++ } else { $failed++ }
        Write-Log "  Result: $status | Duration: $($duration.ToString('mm\:ss'))"
    }

    return @{ Results = $results; FailedFlows = $failedFlows; Passed = $passed; Failed = $failed; Total = $total }
}

function Export-Reports($data) {
    Write-Log "Generating reports..."
    $data.Results | ConvertTo-Json -Depth 3 | Set-Content -Path $JsonReport

    $md = "# Capsulit Maestro Test Report`n`n"
    $md += "**Generated:** $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")`n"
    $md += "**Total:** $($data.Total) | **Passed:** $($data.Passed) :white_check_mark: | **Failed:** $($data.Failed) :x:`n"
    $md += "`n---`n`n"
    $md += "## Summary`n`n"
    $md += "| # | Flow | Status | Duration | Log |`n"
    $md += "|---|------|--------|----------|-----|`n"

    $i = 0
    foreach ($r in $data.Results) {
        $i++
        $icon = if ($r.Status -eq "PASSED") { ":white_check_mark:" } else { ":x:" }
        $logLink = Split-Path $r.LogFile -Leaf
        $md += "| $i | $($r.Flow) | $icon $($r.Status) | $($r.Duration) | [$logLink]($logLink) |`n"
    }

    if ($data.Failed -gt 0) {
        $md += "`n---`n`n"
        $md += "## Failed Tests Details`n`n"
        foreach ($r in ($data.Results | Where-Object { $_.Status -eq "FAILED" })) {
            $md += "### :x: $($r.Flow)`n"
            $md += "- **File:** ``$($r.Path)`` `n"
            $md += "- **Duration:** $($r.Duration)`n"
            $md += "- **Exit Code:** $($r.ExitCode)`n"
            $md += "- **Log:** ``$($r.LogFile)`` `n"
            $md += "`n**Error Snippet:**`n"
            $md += "```````n"
            $md += $r.ErrorSnippet
            $md += "`n```````n"
            $md += "`n---`n`n"
        }
    } else {
        $md += "`n---`n`n"
        $md += ":tada: All tests passed! No failures to report.`n"
    }

    $md += "`n---`n`n"
    $md += "*Report generated by Capsulit Maestro Runner*"

    Set-Content -Path $ReportFile -Value $md

    if (Test-Path $LatestReportLink) { Remove-Item $LatestReportLink -Force }
    if (Test-Path $LatestJsonLink) { Remove-Item $LatestJsonLink -Force }
    Copy-Item $ReportFile $LatestReportLink -Force
    Copy-Item $JsonReport $LatestJsonLink -Force

    Write-Log "Report saved: $ReportFile"
    Write-Log "JSON saved: $JsonReport"
}

function Export-RetryScript($failedFlows) {
    if (-not $failedFlows) {
        Write-Log "No failures. Retry script not needed."
        return
    }

    $flowCount = $failedFlows.Count
    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

    # Build retry script to call maestro-runner.ps1 with -SpecificFlows
    # Note that LATEST_RETRY.ps1 is in maestro/.maestro-reports/, so ProjectRoot is two levels up.
    $content = '#Requires -Version 5.1' + "`n"
    $content += '# Auto-generated retry script for FAILED Maestro tests only' + "`n"
    $content += '# Generated: ' + $ts + "`n"
    $content += '# Source: Test run identified ' + $flowCount + ' failure(s)' + "`n"
    $content += "`n"
    $content += 'param([string]$ProjectRoot = (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent))' + "`n"
    $content += "`n"
    $content += '$runner = Join-Path $ProjectRoot "tools\maestro-runner.ps1"' + "`n"
    $content += 'if (-not (Test-Path $runner)) {' + "`n"
    $content += '    Write-Host "Runner script not found at $runner" -ForegroundColor Red' + "`n"
    $content += '    exit 1' + "`n"
    $content += '}' + "`n"
    $content += "`n"
    
    $content += 'Write-Host "Re-running ' + $flowCount + ' failed test(s) via Maestro Runner..." -ForegroundColor Cyan' + "`n"
    $content += "`n"
    
    $flowPathsList = @()
    foreach ($flow in $failedFlows) {
        $relative = $flow
        if ($flow.StartsWith($ProjectRoot)) {
            $relative = $flow.Substring($ProjectRoot.Length).TrimStart([char]92 -join '\')
        }
        $flowPathsList += '"' + $relative + '"'
    }
    
    $flowsStr = $flowPathsList -join ", "
    $content += '& $runner -ProjectRoot $ProjectRoot -SpecificFlows @(' + $flowsStr + ') -SkipEmulatorCheck' + "`n"
    
    Set-Content -Path $RetryScript -Value $content

    if (Test-Path $LatestRetryLink) { Remove-Item $LatestRetryLink -Force }
    Copy-Item $RetryScript $LatestRetryLink -Force

    Write-Log "Retry script saved: $RetryScript"
    
    # Also generate LATEST_RETRY.bat for easy double-clicking (like launch-maestro-tests.bat)
    $batFile = Join-Path $ReportPath "retry-failed_$Timestamp.bat"
    $latestBatLink = Join-Path $ReportPath "LATEST_RETRY.bat"
    
    $batContent = "@echo off`r`n"
    $batContent += "set `"SCRIPT_DIR=%~dp0`"`r`n"
    $batContent += "powershell -NoExit -Command `"& '%SCRIPT_DIR%LATEST_RETRY.ps1'`"`r`n"
    
    Set-Content -Path $batFile -Value $batContent
    if (Test-Path $latestBatLink) { Remove-Item $latestBatLink -Force }
    Copy-Item $batFile $latestBatLink -Force
    Write-Log "Retry batch launcher saved: $batFile"
}

function Export-FixPrompt($data) {
    if ($data.Failed -eq 0) { return }

    $promptFile = Join-Path $ReportPath "fix-prompt_$Timestamp.md"
    $failedDetails = $data.Results | Where-Object { $_.Status -eq "FAILED" }

    $p = "Created At: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')`r`n`r`n# Antigravity Fix Prompt - Maestro Test Failures (Auto-Generated)`n`n"
    $p += "## Context`n"
    $p += "You are working on the **Capsulit** React Native app. Maestro E2E tests were run in a **separate terminal** (not inside this IDE) and some failed. Your job is to fix the failing Maestro flow YAML files so they pass on the next retry run.`n"
    $p += "`n"
    $p += "## Rules`n"
    $p += "1. **ONLY modify the Maestro .yaml flow files.** Do NOT modify React Native app code, package.json, or any source code.`n"
    $p += "2. Use the error snippets and UI hierarchy hints below to diagnose the issue.`n"
    $p += "3. Common fixes (in order of likelihood):`n"
    $p += "   - **Element not found** -> Update tapOn/assertVisible text to match actual UI text (case-sensitive, check for extra spaces)`n"
    $p += "   - **Timeout** -> Add extendedWaitUntil or increase timeout in existing waits`n"
    $p += "   - **Wrong screen** -> Add an assertVisible step to confirm you are on the right screen before tapping`n"
    $p += "   - **Loading state** -> Add waitForAnimationToEnd or wait for loading spinner to disappear`n"
    $p += "   - **Modal/Toast blocking** -> Add tapOn to dismiss modal or wait for toast to disappear`n"
    $p += "   - **Scroll needed** -> Add scrollUntilVisible before tapping elements below fold`n"
    $p += "   - **Coordinate tap** -> Replace tapOn with coordinates only if text matching is unreliable`n"
    $p += "4. After fixing, ensure the flow is **syntactically valid Maestro YAML**.`n"
    $p += "5. Do not add comments explaining the fix inside the YAML - keep it clean.`n"
    $p += "`n"
    $p += "## Failed Tests Summary`n"
    $p += "`n"
    foreach ($f in $failedDetails) {
        $p += "### $($f.Flow)`n"
        $p += "- **File:** ``$($f.Path)`` `n"
        $p += "- **Error:**`n"
        $p += "```````n"
        $p += $f.ErrorSnippet
        $p += "`n```````n"
        $p += "`n"
    }

    $p += "## How to Fix`n"
    $p += "1. Open each failing .yaml file from the paths above.`n"
    $p += "2. Compare the error message against the current flow steps.`n"
    $p += "3. Apply the **minimal fix** needed (selector update, wait addition, step reordering).`n"
    $p += "4. Save the file.`n"
    $p += "5. The user will run LATEST_RETRY.ps1 to verify only the failed tests.`n"
    $p += "`n"
    $p += "## Output Format`n"
    $p += "After fixing, provide a concise summary in this exact format:`n"
    $p += "`n"
    $p += "````n"
    $p += "## Fix Summary`n"
    $p += "`n"
    $p += "### flow_name.yaml`n"
    $p += "- **Issue:** [One-line description]`n"
    $p += "- **Fix:** [What changed]`n"
    $p += "- **Lines affected:** [Line numbers]`n"
    $p += "````n"

    Set-Content -Path $promptFile -Value $p
    Write-Log "Fix prompt saved: $promptFile"

    $latestPrompt = Join-Path $ReportPath "LATEST_FIX_PROMPT.md"
    if (Test-Path $latestPrompt) { Remove-Item $latestPrompt -Force }
    Copy-Item $promptFile $latestPrompt -Force
}

# ==================== MAIN ====================
Write-Log "=========================================="
Write-Log "   Capsulit Maestro Test Runner"
Write-Log "   Project: $ProjectRoot"
Write-Log "=========================================="

Ensure-Gitignore
Start-Emulator
Disable-Animations
Install-Apk

$testData = Invoke-MaestroTests
Export-Reports $testData
Export-RetryScript $testData.FailedFlows
Export-FixPrompt $testData

Write-Log "=========================================="
Write-Log "   RUN COMPLETE"
Write-Log "   Total: $($testData.Total) | Passed: $($testData.Passed) | Failed: $($testData.Failed)"
Write-Log "=========================================="

if ($testData.Failed -gt 0) {
    Write-Host "`n[X] $($testData.Failed) test(s) failed." -ForegroundColor Red
    Write-Host "Report: $ReportFile" -ForegroundColor Yellow
    Write-Host "Retry Script: $RetryScript" -ForegroundColor Yellow
    Write-Host "Fix Prompt: $(Join-Path $ReportPath "fix-prompt_$Timestamp.md")" -ForegroundColor Cyan
    Write-Host "`nNext steps:"
    Write-Host "   1. Open the Fix Prompt in Antigravity (LATEST_FIX_PROMPT.md)"
    Write-Host "   2. Let Antigravity fix the failing YAML files"
    Write-Host "   3. Run LATEST_RETRY.ps1 to re-test only failed flows"
} else {
    Write-Host "`n[OK] All tests passed!" -ForegroundColor Green
}

Write-Host "`nPress Enter to exit..."
Read-Host
