import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'https://vuong-ty.id.vn';
const LOADTEST_KEY = __ENV.K6_LOADTEST_BYPASS_KEY || '';

const cacheHit = new Counter('redis_cache_hit');
const cacheMiss = new Counter('redis_cache_miss');

function getHeader(headers, name) {
  const lower = name.toLowerCase();
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === lower) {
      return headers[key];
    }
  }
  return '';
}

export const options = {
  stages: [
    { duration: '5s', target: 10 },
    { duration: '15s', target: 25 },
    { duration: '5s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

const endpoints = [
  '/api/products/featured',
  '/api/products',
  '/api/products?brand=apple&sort=price_asc',
  '/api/products?q=Galaxy',
  '/api/products/prod-ip16pm',
  '/api/products/prod-s25u',
];

export default function () {
  const path = endpoints[Math.floor(Math.random() * endpoints.length)];
  const res = http.get(`${BASE_URL}${path}`, {
    headers: {
      'X-Loadtest-Key': LOADTEST_KEY,
    },
  });

  const xCache = getHeader(res.headers, 'x-cache');
  const cfRay = getHeader(res.headers, 'cf-ray');
  const serverHdr = getHeader(res.headers, 'server');

  check(res, {
    'status is 200': (r) => r.status === 200,
    'has X-Cache header (HIT/MISS)': () => xCache === 'HIT' || xCache === 'MISS',
    'proxied via Cloudflare (cf-ray)': () =>
      Boolean(cfRay) && String(serverHdr).toLowerCase().includes('cloudflare'),
  });

  if (xCache === 'HIT') {
    cacheHit.add(1);
  } else if (xCache === 'MISS') {
    cacheMiss.add(1);
  }

  sleep(0.2);
}
