import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'https://vuong-ty.id.vn';
const rateLimited429 = new Counter('rate_limited_429');

export const options = {
  vus: 1,
  iterations: 16,
  thresholds: {
    rate_limited_429: ['count>0'],
  },
};

export default function () {
  const res = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({
      email: 'khachhang@vuong-ty.id.vn',
      password: 'WrongPassword123',
      turnstileToken: 'dummy',
    }),
    {
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  if (res.status === 429) {
    rateLimited429.add(1);
  }

  check(res, {
    'either 400/401 or 429 Too Many Requests': (r) =>
      r.status === 400 || r.status === 401 || r.status === 429,
  });
}
