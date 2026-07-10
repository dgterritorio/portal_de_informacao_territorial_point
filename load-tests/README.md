# PoInT Load Testing Suite

Load tests for the PoInT (Portal de Informação Territorial) production environment using [k6](https://grafana.com/docs/k6/latest/) by Grafana.

## Quick Start

### 1. Install k6

```bash
# macOS (Homebrew)
brew install k6

# Windows (winget)
winget install grafana.k6

# Or download from: https://grafana.com/docs/k6/latest/set-up/install-k6/
```

Verify installation:
```bash
k6 version
```

### 2. Create a Load Test User in Keycloak

Before running authenticated tests, create a dedicated user in the **point-frontend** Keycloak realm:

1. Log into Keycloak Admin Console at `https://point.dgterritorio.gov.pt/auth/admin`
2. Navigate to the **point-frontend** realm
3. Create a new user:
   - **Username:** `loadtest-user@dgterritorio.gov.pt`
   - **Email:** `loadtest@dgt.pt`
   - **Email Verified:** ON
4. Set a password (temporary = OFF)
5. No special roles needed — this is a regular citizen user

### 3. Configure Credentials

Edit [`config/env.production.js`](config/env.production.js:line:1) or set environment variables:

```bash
# Unix/macOS
export AUTH_USERNAME=loadtest-user@dgterritorio.gov.pt
export AUTH_PASSWORD=your-password-here

# Windows (cmd)
set AUTH_USERNAME=loadtest-user@dgterritorio.gov.pt
set AUTH_PASSWORD=your-password-here
```

### 4. Run the Smoke Test First

```bash
# Unix/macOS
./run-smoke.sh

# Windows
run-smoke.bat
```

This validates connectivity and that all endpoints respond correctly with 1 VU.

### 5. Run Load Tests (off-peak hours only!)

```bash
# Unix/macOS
./run-load.sh        # Average load test (50→100 VUs, 10 min)
./run-stress.sh      # Stress test (100→200 VUs, 15 min) — requires confirmation
./run-spike.sh       # Spike test (10→200→10 VUs, 8 min) — requires confirmation

# Windows
run-load.bat
run-stress.bat
run-spike.bat
```

---

## File Structure

```
load-tests/
├── config/
│   ├── env.production.js        # Production URLs, credentials, test data
│   └── thresholds.js            # Pass/fail performance thresholds
├── helpers/
│   ├── auth.js                  # Keycloak OAuth2 token acquisition
│   └── checks.js                # Reusable response validation functions
├── scripts/
│   ├── smoke-test.js            # 1 VU, hits every endpoint once
│   ├── public-api.js            # 16 public API endpoints
│   ├── authenticated-api.js     # 8 authenticated API endpoints
│   ├── frontend-pages.js        # 3 frontend page load scenarios
│   └── full-suite.js            # Combined: 60% public, 25% pages, 15% auth
├── run-smoke.sh                 # Smoke test runner (Unix/macOS)
├── run-smoke.bat                # Smoke test runner (Windows)
├── run-load.sh                  # Average load test runner (Unix/macOS)
├── run-load.bat                 # Average load test runner (Windows)
├── run-stress.sh                # Stress test runner (Unix/macOS)
├── run-stress.bat               # Stress test runner (Windows)
├── run-spike.sh                 # Spike test runner (Unix/macOS)
├── run-spike.bat                # Spike test runner (Windows)
├── results/                     # Test output (created at runtime)
└── README.md                    # This file
```

---

## Test Scenarios

### Public API (16 endpoints)

| # | Endpoint | Method | Description |
|---|----------|--------|-------------|
| P1 | `/api/catalog/search` | GET | Catalog search with query |
| P2 | `/api/catalog/filters/*` | GET | Filter vocabularies |
| P3 | `/api/ogc/search` | GET | Geographic search |
| P4 | `/api/ogc/point-search` | GET | Point-based search |
| P5 | `/api/ogc/categories` | GET | Category facets |
| P6 | `/api/observatorio/indicators` | GET | Statistical indicators |
| P7 | `/api/observatorio/indicators/{id}/aggregate` | GET | Aggregated data |
| P8 | `/api/observatorio/indicators/{id}/info` | GET | Indicator metadata |
| P9 | `/api/cms/content/{slot}` | GET | CMS slot content |
| P10 | `/api/cms/pages/by-path` | GET | CMS page by slug |
| P11 | `/api/dgt/navigation` | GET | Navigation menu |
| P12 | `/api/info-systems` | GET | Info systems list |
| P13 | `/api/v1/rndg/entries` | GET | RNDG catalog |
| P14 | `/api/v1/rndg/facets` | GET | RNDG facets |
| P15 | `/api/ogc/health` | GET | API health |
| P16 | `/api/intelligt/health` | GET | IntelliGT health |

### Authenticated API (8 endpoints)

| # | Endpoint | Method | Description |
|---|----------|--------|-------------|
| A1 | `/api/user/profile` | GET | User profile |
| A2 | `/api/v1/alerts` | GET | Alert subscriptions |
| A3 | `/api/user/search-history` | GET | Search history |
| A4 | `/api/user/messages` | GET | Messages inbox |
| A5 | `/api/user/messages/unread-count` | GET | Unread badge |
| A6 | `/api/intelligence/ask` | POST | AI question (rate-limited) |
| A7 | `/api/intelligt/generate` | POST | PDF generation |
| A8 | `/api/user/feedback` | POST | Feedback submission |

### Frontend Pages (3 scenarios)

| # | URL | Description |
|---|-----|-------------|
| F1 | `GET /` | Homepage SSR |
| F2 | `GET /?q=...` | Search results page |
| F3 | `GET /backoffice` | Backoffice login page |

---

## Load Profiles

| Profile | VUs | Duration | Script | Runner |
|---------|-----|----------|--------|--------|
| **Smoke** | 1 | 1 min | `smoke-test.js` | `run-smoke.sh` / `run-smoke.bat` |
| **Average Load** | 50→100 | 10 min | `public-api.js` + `frontend-pages.js` + `authenticated-api.js` | `run-load.sh` / `run-load.bat` |
| **Stress** | 100→200 | 15 min | `full-suite.js` | `run-stress.sh` / `run-stress.bat` |
| **Spike** | 10→200→10 | 8 min | `full-suite.js` | `run-spike.sh` / `run-spike.bat` |

---

## Performance Thresholds

| Metric | Threshold | Description |
|--------|-----------|-------------|
| `http_req_duration` p95 | < 800ms | 95th percentile overall |
| `http_req_duration` p99 | < 2000ms | 99th percentile overall |
| `http_req_failed` | < 1% | Error rate |
| `http_req_duration{type:api}` p95 | < 500ms | API endpoints |
| `http_req_duration{type:search}` p95 | < 1000ms | Search operations |
| `http_req_duration{type:page}` p95 | < 2000ms | Full page loads |
| `http_req_failed` abort | > 5% | Abort test immediately |

---

## Results Analysis Guide

### Where to Find Results

1. **JSON Summary Files** — `results/*-summary.json`
   - Contains aggregate metrics: total requests, error rate, p95/p99 durations
   - Check `thresholds_failed` — if > 0, some thresholds were breached

2. **JSON Metrics Files** — `results/*-metrics.json`
   - Per-request metrics stream (when using `--out json=...`)
   - Can be imported into analysis tools

3. **Grafana Dashboards** — `https://point.dgterritorio.gov.pt/grafana`
   - **Backoffice Overview** dashboard: Spring Boot JVM metrics, HTTP request rates
   - **Security Monitoring** dashboard: Auth failures, rate limiting hits
   - Watch during test execution for real-time insights

4. **Prometheus** — `https://point.dgterritorio.gov.pt/prometheus`
   - Query `http_server_requests_seconds_count` for request rates
   - Query `http_server_requests_seconds_sum / http_server_requests_seconds_count` for avg latency
   - Query `jvm_memory_used_bytes` for memory pressure

### How to Interpret Results

#### Healthy System Indicators
- p95 response time stays under 800ms throughout the test
- Error rate stays under 1%
- No 429 (rate limit) responses outside the `/api/intelligence/ask` endpoint
- JVM heap memory stable, no GC thrashing
- PostgreSQL connection pool not exhausted
- Redis cache hit rate remains high

#### Warning Signs
- p95 response time climbs above 1000ms during sustained load
- Error rate exceeds 1% (but under 5%)
- Occasional 502/504 from Nginx (backend timeouts)
- Gradual memory increase suggesting a leak
- Redis cache misses increasing

#### Critical Issues
- Error rate exceeds 5% (test auto-aborts)
- p99 response time exceeds 5000ms
- Frequent 502/504 errors
- JVM OutOfMemoryError in logs
- PostgreSQL connection pool exhaustion errors
- Nginx rate limiting kicking in for non-Intelligence endpoints

### Post-Test Checklist

- [ ] All smoke test checks passed
- [ ] Average load test thresholds met
- [ ] No errors in Loki logs during test window
- [ ] Grafana dashboards show stable resource usage
- [ ] Stress test identified the breaking point (if applicable)
- [ ] Spike test confirmed system recovery within 2 minutes
- [ ] Results documented and saved for baseline comparison

### Comparing Against Baselines

Save the summary JSON files after each test run. Over time, compare:

```
baseline-2026-06/
├── smoke-test-summary.json
├── load-public-api-summary.json
├── load-frontend-pages-summary.json
└── load-authenticated-api-summary.json
```

Key metrics to track over time:
- p95 response time trend
- Maximum throughput (req/s) before degradation
- Error rate at peak load
- Recovery time after spike

---

## Production Safety Rules

1. **Always run smoke test first** — never start with load/stress tests
2. **Run during off-peak hours** — after 20:00 Lisbon time (UTC+1)
3. **Monitor Grafana throughout** — watch for anomalies in real-time
4. **Abort if error rate exceeds 5%** — the scripts auto-abort, but you can also Ctrl+C
5. **No destructive operations** — all tests use GET or safe POST only
6. **Notify the team** — inform DevOps before running stress/spike tests
7. **Clean up** — delete the `loadtest-user@dgterritorio.gov.pt` from Keycloak when done (or keep for periodic testing)

---

## Customizing Tests

### Change Target URL

```bash
set BASE_URL=https://staging.point.dgterritorio.gov.pt
k6 run --env BASE_URL=%BASE_URL% scripts/public-api.js
```

### Custom VUs and Duration

```bash
k6 run --vus 50 --duration 5m scripts/public-api.js
```

### Custom Stages

```bash
k6 run scripts/full-suite.js ^
    --stage 2m:20 ^
    --stage 3m:50 ^
    --stage 2m:0
```

### Run a Single Scenario

```bash
k6 run scripts/public-api.js
k6 run scripts/authenticated-api.js
k6 run scripts/frontend-pages.js
```

---

## Troubleshooting

### "k6 is not recognized"
k6 is not installed or not in PATH. Install via `winget install grafana.k6` or download from grafana.com.

### "Auth failed: 401"
The load-test user credentials are wrong or the user doesn't exist in Keycloak. Verify in Keycloak admin console.

### "connection refused"
The target URL is unreachable. Check VPN connectivity and that the production URL is correct.

### "thresholds breached"
Some endpoints are slower than expected. Review the specific endpoint in the summary JSON and check Grafana for resource bottlenecks.

### "error rate > 5% — test aborted"
The system is under severe stress. Stop immediately, check Grafana/Loki for root cause, and do not retry until the issue is understood.
