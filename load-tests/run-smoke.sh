#!/usr/bin/env bash
# =============================================================================
# PoInT Load Testing — Smoke Test Runner
# =============================================================================
# Quick validation: 1 VU, 1 minute, hits every endpoint once.
# Run this FIRST before any load test to verify connectivity.
# =============================================================================
set -euo pipefail

echo ""
echo "============================================"
echo "  PoInT Smoke Test"
echo "============================================"
echo "Target: https://point.dgterritorio.gov.pt"
echo "Profile: 1 VU, 1 minute, 1 iteration per endpoint"
echo ""

# Check if k6 is installed
if ! command -v k6 >/dev/null 2>&1; then
    echo "[ERROR] k6 is not installed."
    echo "Install with: brew install k6"
    echo "Or download from: https://grafana.com/docs/k6/latest/set-up/install-k6/"
    exit 1
fi

# Create results directory if it doesn't exist
mkdir -p results

# Set auth credentials (override these via environment variables)
: "${AUTH_USERNAME:=loadtest-user@dgterritorio.gov.pt}"
: "${AUTH_PASSWORD:=CHANGE_ME_LOADTEST_PASSWORD}"

echo "Auth User: $AUTH_USERNAME"
echo ""

echo "Running smoke test..."
if k6 run scripts/smoke-test.js \
    --env AUTH_USERNAME="$AUTH_USERNAME" \
    --env AUTH_PASSWORD="$AUTH_PASSWORD" \
    --summary-export=results/smoke-test-summary.json; then
    echo ""
    echo "[PASS] Smoke test completed successfully."
    echo "Results saved to: results/smoke-test-summary.json"
else
    echo ""
    echo "[FAIL] Smoke test failed or thresholds were breached."
    echo "Check results/smoke-test-summary.json for details."
    exit 1
fi
