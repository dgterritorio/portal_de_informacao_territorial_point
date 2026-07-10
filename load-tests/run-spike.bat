@echo off
REM =============================================================================
REM PoInT Load Testing — Spike Test Runner
REM =============================================================================
REM Simulates a sudden traffic burst: 10→200→10 VUs.
REM Validates system recovery from unexpected load spikes.
REM =============================================================================

setlocal

echo.
echo ============================================
echo   PoInT Spike Test
echo ============================================
echo Target: https://point.dgterritorio.gov.pt
echo Profile: 10→200→10 VUs over 8 minutes
echo WARNING: Run during off-peak hours only!
echo.

REM Confirmation prompt
set /p CONFIRM="Are you sure you want to run the spike test? (yes/no): "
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

echo Running spike test...
echo.

k6 run scripts/full-suite.js ^
    --env AUTH_USERNAME=%AUTH_USERNAME% ^
    --env AUTH_PASSWORD=%AUTH_PASSWORD% ^
    --summary-export=results/spike-test-summary.json ^
    --out json=results/spike-test-metrics.json ^
    --stage 1m:10 ^
    --stage 30s:200 ^
    --stage 5m:200 ^
    --stage 30s:10 ^
    --stage 1m:0

if %ERRORLEVEL% equ 0 (
    echo.
    echo [PASS] Spike test completed — system recovered successfully.
) else (
    echo.
    echo [FAIL] Spike test failed — system did not handle the burst well.
    echo Review results/spike-test-summary.json and Grafana dashboards.
)

echo.
echo ============================================
echo   Spike Test Complete
echo ============================================
echo Results saved to:
echo   results/spike-test-summary.json
echo   results/spike-test-metrics.json

endlocal
