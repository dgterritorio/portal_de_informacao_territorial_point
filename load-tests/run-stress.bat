@echo off
REM =============================================================================
REM PoInT Load Testing — Stress Test Runner
REM =============================================================================
REM Pushes the system to 200 concurrent VUs to find the breaking point.
REM Run this ONLY after the average load test passes, during off-peak hours.
REM =============================================================================

setlocal

echo.
echo ============================================
echo   PoInT Stress Test
echo ============================================
echo Target: https://point.dgterritorio.gov.pt
echo Profile: 0→100→200→200→0 VUs over 15 minutes
echo WARNING: This is a DESTRUCTIVE test!
echo          Run ONLY during off-peak hours.
echo          Monitor Grafana dashboards throughout.
echo.

REM Confirmation prompt
set /p CONFIRM="Are you sure you want to run the stress test? (yes/no): "
if /i not "%CONFIRM%"=="yes" (
    echo Aborted.
    exit /b 0
)

REM Check if k6 is installed
where k6 >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] k6 is not installed.
    echo Install with: winget install grafana.k6
    exit /b 1
)

REM Create results directory if it doesn't exist
if not exist "results" mkdir "results"

REM Set auth credentials
if "%AUTH_USERNAME%"=="" set AUTH_USERNAME=loadtest-user@dgterritorio.gov.pt
if "%AUTH_PASSWORD%"=="" set AUTH_PASSWORD=CHANGE_ME_LOADTEST_PASSWORD

echo Auth User: %AUTH_USERNAME%
echo.

REM ---------------------------------------------------------------------------
REM Stress test uses the full-suite script with custom stages
REM ---------------------------------------------------------------------------

echo Running stress test (100→200 VUs, 15 min)...
echo.

k6 run scripts/full-suite.js ^
    --env AUTH_USERNAME=%AUTH_USERNAME% ^
    --env AUTH_PASSWORD=%AUTH_PASSWORD% ^
    --summary-export=results/stress-test-summary.json ^
    --out json=results/stress-test-metrics.json ^
    --stage 3m:100 ^
    --stage 3m:200 ^
    --stage 6m:200 ^
    --stage 3m:0

if %ERRORLEVEL% equ 0 (
    echo.
    echo [PASS] Stress test completed without aborting.
    echo The system handled 200 concurrent VUs successfully.
) else (
    echo.
    echo [FAIL] Stress test failed or was aborted.
    echo This indicates the system reached its breaking point.
    echo Review results/stress-test-summary.json and Grafana dashboards.
)

echo.
echo ============================================
echo   Stress Test Complete
echo ============================================
echo Results saved to:
echo   results/stress-test-summary.json
echo   results/stress-test-metrics.json

endlocal
