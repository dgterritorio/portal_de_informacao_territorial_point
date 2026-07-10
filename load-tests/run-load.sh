#!/usr/bin/env bash
# =============================================================================
# PoInT Load Testing — Average Load Test Runner
# =============================================================================
# Simulates typical production traffic: 50→100 VUs over 10 minutes.
# Run this AFTER a successful smoke test, during off-peak hours.
# =============================================================================
set -euo pipefail

echo ""
echo "============================================"
echo "  PoInT Average Load Test"
echo "============================================"
echo "Target: https://point.dgterritorio.gov.pt"
echo "Profile: 0→50→100→100→0 VUs over 10 minutes"
echo "WARNING: Run during off-peak hours only!"
echo ""

# Check if k6 is installed
if ! command -v k6 >/dev/null 2>&1; then
    echo "[ERROR] k6 is not installed."
    echo "Install with: brew install k6"
    exit 1
fi

# Create results directory if it doesn't exist
mkdir -p results

# Set auth credentials (override these via environment variables)
: "${AUTH_USERNAME:=loadtest-user@dgterritorio.gov.pt}"
: "${AUTH_PASSWORD:=CHANGE_ME_LOADTEST_PASSWORD}"

echo "Auth User: $AUTH_USERNAME"
echo ""

# ---------------------------------------------------------------------------
# Run each test scenario sequentially to isolate metrics.
# Disable set -e around each k6 invocation so threshold breaches are reported
# as warnings rather than aborting the entire suite.
# ---------------------------------------------------------------------------

echo "[1/3] Running public API test (50→100 VUs, 10 min)..."
if ! k6 run scripts/public-api.js \
    --env AUTH_USERNAME="$AUTH_USERNAME" \
    --env AUTH_PASSWORD="$AUTH_PASSWORD" \
    --summary-export=results/load-public-api-summary.json \
    --out json=results/load-public-api-metrics.json; then
    echo "[WARN] Public API test had threshold breaches."
fi

echo ""
echo "[2/3] Running frontend pages test (20→50 VUs, 10 min)..."
if ! k6 run scripts/frontend-pages.js \
    --summary-export=results/load-frontend-pages-summary.json \
    --out json=results/load-frontend-pages-metrics.json; then
    echo "[WARN] Frontend pages test had threshold breaches."
fi

echo ""
echo "[3/3] Running authenticated API test (10→30 VUs, 7 min)..."
if ! k6 run scripts/authenticated-api.js \
    --env AUTH_USERNAME="$AUTH_USERNAME" \
    --env AUTH_PASSWORD="$AUTH_PASSWORD" \
    --summary-export=results/load-authenticated-api-summary.json \
    --out json=results/load-authenticated-api-metrics.json; then
    echo "[WARN] Authenticated API test had threshold breaches."
fi

echo ""
echo "============================================"
echo "  Load Test Complete"
echo "============================================"
echo "Results saved to:"
echo "  results/load-public-api-summary.json"
echo "  results/load-frontend-pages-summary.json"
echo "  results/load-authenticated-api-summary.json"
echo ""
echo "Review the summary files and Grafana dashboards for analysis."
