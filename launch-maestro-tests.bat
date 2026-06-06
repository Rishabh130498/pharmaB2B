@echo off
echo ==========================================
echo   Capsulit Maestro Test Runner
echo ==========================================
echo.
echo This will run Maestro tests in a separate
echo terminal so Antigravity stays free for work.
echo.

:: Find project root (where this .bat is located)
set "SCRIPT_DIR=%~dp0"
set "PROJECT_ROOT=%SCRIPT_DIR%"

:: Launch PowerShell in a new window, run the script
powershell -NoExit -Command "& '%PROJECT_ROOT%tools\maestro-runner.ps1' -ProjectRoot '%PROJECT_ROOT%'"
