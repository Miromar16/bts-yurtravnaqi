import http from 'k6/http';
import { check } from 'k6';
import { Counter, Rate } from 'k6/metrics';

// Intentionally fixed: this script cannot be redirected to the production site.
const base = 'http://127.0.0.1:3391';
const catalogOK = new Counter('catalog_ok');
const loginDenied = new Counter('login_denied');
const throttled = new Counter('login_throttled');
const unexpected = new Rate('unexpected_response');
http.setResponseCallback(http.expectedStatuses(200, 400, 429));

export const options = {
  maxRedirects: 0,
  scenarios: {
    catalog: { executor: 'shared-iterations', exec: 'catalog', vus: 30, iterations: 600, maxDuration: '45s' },
    invalid_login: { executor: 'shared-iterations', exec: 'invalidLogin', vus: 12, iterations: 180, startTime: '10s', maxDuration: '30s' },
  },
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
    'http_req_duration{scenario:catalog}': ['p(95)<1500'],
    catalog_ok: ['count==600'],
    login_denied: ['count==180'],
    login_throttled: ['count>0'],
    unexpected_response: ['rate==0'],
    iterations: ['count==780'],
  },
};

export function setup() {
  const response = http.get(base + '/api/ready', { timeout: '10s' });
  if (response.status !== 200 || response.json('ok') !== true) throw new Error('Local temporary API is not ready');
}

export function catalog() {
  const response = http.get(base + '/api/programs', { timeout: '10s' });
  let valid = false;
  try { valid = response.status === 200 && response.json('programs').length === 8; } catch { /* Recorded below. */ }
  check(response, { 'catalog returns 8 programs': () => valid });
  catalogOK.add(valid ? 1 : 0);
  unexpected.add(!valid);
}

export function invalidLogin() {
  const response = http.post(base + '/api/auth/phone/verify', '{}', {
    timeout: '10s',
    headers: {
      'Content-Type': 'application/json', 'X-BST-Request': '1',
      'X-Forwarded-For': `198.51.100.${(__VU + __ITER) % 250 + 1}`,
      'X-BST-Client-IP': `203.0.113.${(__VU + __ITER) % 250 + 1}`,
    },
  });
  const denied = response.status === 400 || response.status === 429;
  check(response, { 'invalid login never succeeds': () => denied });
  loginDenied.add(denied ? 1 : 0);
  throttled.add(response.status === 429 ? 1 : 0);
  unexpected.add(!denied);
}

export function teardown() {
  const response = http.get(base + '/api/ready', { timeout: '10s' });
  check(response, { 'API remains ready after load': r => r.status === 200 && r.json('ok') === true });
}

export function handleSummary(data) {
  return { [__ENV.BST_K6_SUMMARY]: JSON.stringify(data, null, 2) };
}
