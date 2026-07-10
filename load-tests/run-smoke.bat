@echo off
REM =============================================================================
REM PoInT Load Testing — Smoke Test Runner
REM =============================================================================
REM Quick validation: 1 VU, 1 minute, hits every endpoint once.
REM Run this FIRST before any load test to verify connectivity.
REM =============================================================================

setlocal

echo.
echo ============================================
echo   PoInT Smoke Test
echo ============================================
echo Target: https://point.dgterritorio.gov.pt
echo Profile: 1 VU, 1 minute, 1 iteration per endpoint
echo.

REM Check if k6 is installed
where k6 >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] k6 is not installed.
    echo Install with: winget install grafana.k6
    echo Or download from: https://grafana.com/docs/k6/latest/set-up/install-k6/
    exit /b 1
)

REM Create results directory if it doesn't exist
if not exist "results" mkdir "results"

REM Set auth credentials (override these via environment variables)
if "%AUTH_USERNAME%"=="" set AUTH_USERNAME=loadtest-user@dgterritorio.gov.pt
if "%AUTH_PASSWORD%"=="" set AUTH_PASSWORD=CHANGE_ME_LOADTEST_PASSWORD

echo Auth User: %AUTH_USERNAME%
echo.

echo Running smoke test...
k6 run scripts/smoke-test.js ^
    --env AUTH_USERNAME=%AUTH_USERNAME% ^
    --env AUTH_PASSWORD=%AUTH_PASSWORD% ^
    --summary-export=results/smoke-test-summary.json

if %ERRORLEVEL% equ 0 (
    echo.
    echo [PASS] Smoke test completed successfully.
    echo Results saved to: results/smoke-test-summary.json
) else (
    echo.
    echo [FAIL] Smoke test failed or thresholds were breached.
    echo Check results/smoke-test-summary.json for details.
)

endlocal
