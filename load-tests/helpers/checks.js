// =============================================================================
// PoInT Load Testing — Reusable Check Functions
// =============================================================================
// Standardized response validation checks for all test scripts.
// =============================================================================

import { check } from 'k6';

// ---------------------------------------------------------------------------
// checkOk — basic 200 OK check with optional JSON body validation
// ---------------------------------------------------------------------------
export function checkOk(res, name = 'request') {
  const passed = check(res, {
    [`${name} — status 200`]: (r) => r.status === 200,
    [`${name} — response time < 5s`]: (r) => r.timings.duration < 5000,
  });

  if (!passed) {
    console.warn(`${name} FAILED — status: ${res.status}, duration: ${res.timings.duration}ms`);
  }

  return passed;
}

// ---------------------------------------------------------------------------
// checkJson — validates JSON response with status 200
// ---------------------------------------------------------------------------
export function checkJson(res, name = 'request') {
  const passed = check(res, {
    [`${name} — status 200`]: (r) => r.status === 200,
    [`${name} — valid JSON`]: (r) => {
      try {
        r.json();
        return true;
      } catch (_) {
        return false;
      }
    },
    [`${name} — response time < 5s`]: (r) => r.timings.duration < 5000,
  });

  if (!passed) {
    console.warn(`${name} FAILED — status: ${res.status}, duration: ${res.timings.duration}ms`);
  }

  return passed;
}

// ---------------------------------------------------------------------------
// checkSearch — validates search response with results
// ---------------------------------------------------------------------------
export function checkSearch(res, name = 'search') {
  const passed = check(res, {
    [`${name} — status 200`]: (r) => r.status === 200,
    [`${name} — valid JSON`]: (r) => {
      try {
        r.json();
        return true;
      } catch (_) {
        return false;
      }
    },
    [`${name} — response time < 3s`]: (r) => r.timings.duration < 3000,
  });

  if (!passed) {
    console.warn(`${name} FAILED — status: ${res.status}, duration: ${res.timings.duration}ms`);
  }

  return passed;
}

// ---------------------------------------------------------------------------
// checkRateLimited — validates 429 response for rate-limited endpoints
// ---------------------------------------------------------------------------
export function checkRateLimited(res, name = 'rate-limited') {
  const passed = check(res, {
    [`${name} — status 200 or 429`]: (r) => r.status === 200 || r.status === 429,
    [`${name} — response time < 5s`]: (r) => r.timings.duration < 5000,
  });

  return passed;
}

// ---------------------------------------------------------------------------
// checkPage — validates full page HTML response
// ---------------------------------------------------------------------------
export function checkPage(res, name = 'page') {
  const passed = check(res, {
    [`${name} — status 200`]: (r) => r.status === 200,
    [`${name} — HTML content`]: (r) => r.body.includes('<!DOCTYPE html>') || r.body.includes('<html'),
    [`${name} — response time < 5s`]: (r) => r.timings.duration < 5000,
  });

  if (!passed) {
    console.warn(`${name} FAILED — status: ${res.status}, duration: ${res.timings.duration}ms`);
  }

  return passed;
}

// ---------------------------------------------------------------------------
// checkHealth — validates health endpoint response
// ---------------------------------------------------------------------------
export function checkHealth(res, name = 'health') {
  const passed = check(res, {
    [`${name} — status 200`]: (r) => r.status === 200,
    [`${name} — response time < 1s`]: (r) => r.timings.duration < 1000,
  });

  return passed;
}


