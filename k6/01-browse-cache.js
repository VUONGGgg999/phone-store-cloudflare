import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'https://vuong-ty.id.vn';
const LOADTEST_KEY = __ENV.K6_LOADTEST_BYPASS_KEY || 'k6-phonestore-loadtest-secret-2026';

const cacheHit = new Counter('kv_cache_hit');
const cacheMiss = new Counter('kv_cache_miss');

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

  check(res, {
    'status is 200': (r) => r.status === 200,
    'has X-Cache header': (r) => r.headers['X-Cache'] === 'HIT' || r.headers['X-Cache'] === 'MISS',
  });

  if (res.headers['X-Cache'] === 'HIT') {
    cacheHit.add(1);
  } else if (res.headers['X-Cache'] === 'MISS') {
    cacheMiss.add(1);
  }

  sleep(0.2);
}
