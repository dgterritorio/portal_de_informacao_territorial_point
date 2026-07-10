#!/usr/bin/env bash
# =============================================================================
# PoInT Load Testing — Spike Test Runner
# =============================================================================
# Simulates a sudden traffic burst: 10→200→10 VUs.
# Validates system recovery from unexpected load spikes.
# =============================================================================
set -euo pipefail

echo ""
echo "============================================"
echo "  PoInT Spike Test"
echo "============================================"
echo "Target: https://point.dgterritorio.gov.pt"
echo "Profile: 10→200→10 VUs over 8 minutes"
echo "WARNING: Run during off-peak hours only!"
echo ""

# Confirmation prompt
read -r -p "Are you sure you want to run the spike test? (yes/no): " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
    echo "Aborted."
    exit 0
fi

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

echo "Running spike test..."
echo ""

if k6 run scripts/full-suite.js \
    --env AUTH_USERNAME="$AUTH_USERNAME" \
    --env AUTH_PASSWORD="$AUTH_PASSWORD" \
    --summary-export=results/spike-test-summary.json \
    --out json=results/spike-test-metrics.json \
    --stage 1m:10 \
    --stage 30s:200 \
    --stage 5m:200 \
    --stage 30s:10 \
    --stage 1m:0; then
    echo ""
    echo "[PASS] Spike test completed — system recovered successfully."
else
    echo ""
    echo "[FAIL] Spike test failed — system did not handle the burst well."
    echo "Review results/spike-test-summary.json and Grafana dashboards."
    exit 1
fi

echo ""
echo "============================================"
echo "  Spike Test Complete"
echo "============================================"
echo "Results saved to:"
echo "  results/spike-test-summary.json"
echo "  results/spike-test-metrics.json"
