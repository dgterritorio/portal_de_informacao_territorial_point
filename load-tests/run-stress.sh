#!/usr/bin/env bash
# =============================================================================
# PoInT Load Testing — Stress Test Runner
# =============================================================================
# Pushes the system to 200 concurrent VUs to find the breaking point.
# Run this ONLY after the average load test passes, during off-peak hours.
# =============================================================================
set -euo pipefail

echo ""
echo "============================================"
echo "  PoInT Stress Test"
echo "============================================"
echo "Target: https://point.dgterritorio.gov.pt"
echo "Profile: 0→100→200→200→0 VUs over 15 minutes"
echo "WARNING: This is a DESTRUCTIVE test!"
echo "         Run ONLY during off-peak hours."
echo "         Monitor Grafana dashboards throughout."
echo ""

# Confirmation prompt
read -r -p "Are you sure you want to run the stress test? (yes/no): " CONFIRM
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

# ---------------------------------------------------------------------------
# Stress test uses the full-suite script with custom stages
# ---------------------------------------------------------------------------

echo "Running stress test (100→200 VUs, 15 min)..."
echo ""

if k6 run scripts/full-suite.js \
    --env AUTH_USERNAME="$AUTH_USERNAME" \
    --env AUTH_PASSWORD="$AUTH_PASSWORD" \
    --summary-export=results/stress-test-summary.json \
    --out json=results/stress-test-metrics.json \
    --stage 3m:100 \
    --stage 3m:200 \
    --stage 6m:200 \
    --stage 3m:0; then
    echo ""
    echo "[PASS] Stress test completed without aborting."
    echo "The system handled 200 concurrent VUs successfully."
else
    echo ""
    echo "[FAIL] Stress test failed or was aborted."
    echo "This indicates the system reached its breaking point."
    echo "Review results/stress-test-summary.json and Grafana dashboards."
    exit 1
fi

echo ""
echo "============================================"
echo "  Stress Test Complete"
echo "============================================"
echo "Results saved to:"
echo "  results/stress-test-summary.json"
echo "  results/stress-test-metrics.json"
