@echo off
REM =============================================================================
REM PoInT Load Testing — Average Load Test Runner
REM =============================================================================
REM Simulates typical production traffic: 50→100 VUs over 10 minutes.
REM Run this AFTER a successful smoke test, during off-peak hours.
REM =============================================================================

setlocal

echo.
echo ============================================
echo   PoInT Average Load Test
echo ============================================
echo Target: https://point.dgterritorio.gov.pt
echo Profile: 0→50→100→100→0 VUs over 10 minutes
echo WARNING: Run during off-peak hours only!
echo.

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
REM Run each test scenario sequentially to isolate metrics
REM ---------------------------------------------------------------------------

echo [1/3] Running public API test (50→100 VUs, 10 min)...
k6 run scripts/public-api.js ^
    --env AUTH_USERNAME=%AUTH_USERNAME% ^
    --env AUTH_PASSWORD=%AUTH_PASSWORD% ^
    --summary-export=results/load-public-api-summary.json ^
    --out json=results/load-public-api-metrics.json

if %ERRORLEVEL% neq 0 (
    echo [WARN] Public API test had threshold breaches.
)

echo.
echo [2/3] Running frontend pages test (20→50 VUs, 10 min)...
k6 run scripts/frontend-pages.js ^
    --summary-export=results/load-frontend-pages-summary.json ^
    --out json=results/load-frontend-pages-metrics.json

if %ERRORLEVEL% neq 0 (
    echo [WARN] Frontend pages test had threshold breaches.
)

echo.
echo [3/3] Running authenticated API test (10→30 VUs, 7 min)...
k6 run scripts/authenticated-api.js ^
    --env AUTH_USERNAME=%AUTH_USERNAME% ^
    --env AUTH_PASSWORD=%AUTH_PASSWORD% ^
    --summary-export=results/load-authenticated-api-summary.json ^
    --out json=results/load-authenticated-api-metrics.json

if %ERRORLEVEL% neq 0 (
    echo [WARN] Authenticated API test had threshold breaches.
)

echo.
echo ============================================
echo   Load Test Complete
echo ============================================
echo Results saved to:
echo   results/load-public-api-summary.json
echo   results/load-frontend-pages-summary.json
echo   results/load-authenticated-api-summary.json
echo.
echo Review the summary files and Grafana dashboards for analysis.

endlocal
