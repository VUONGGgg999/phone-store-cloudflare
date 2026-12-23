import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'https://vuong-ty.id.vn';
const LOADTEST_KEY = __ENV.K6_LOADTEST_BYPASS_KEY || 'k6-phonestore-loadtest-secret-2026';
const TARGET_PRODUCT_ID = 'prod-ip16pm';
const TARGET_VARIANT_ID = 'var-ip16pm-256-desert'; // Seeded with exact stock = 5
const IDEM_TEST_VARIANT_ID = 'var-ip16pm-256-black';

const orders201 = new Counter('orders_created_201');
const orders409 = new Counter('orders_rejected_409');

export const options = {
  scenarios: {
    race_condition: {
      executor: 'per-vu-iterations',
      vus: 30,
      iterations: 1,
      maxDuration: '30s',
    },
  },
  thresholds: {
    orders_created_201: ['count==5'],
    orders_rejected_409: ['count==25'],
  },
};

export function setup() {
  const loginRes = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({
      email: 'khachhang@vuong-ty.id.vn',
      password: 'User@123456',
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        'X-Loadtest-Key': LOADTEST_KEY,
      },
    }
  );
  check(loginRes, { 'login ok': (r) => r.status === 200 });
  const token = loginRes.json('token');

  const prodRes = http.get(`${BASE_URL}/api/products/${TARGET_PRODUCT_ID}`, {
    headers: { 'X-Loadtest-Key': LOADTEST_KEY },
  });
  const variants = prodRes.json('product.variants');
  const target = variants.find((v) => v.id === TARGET_VARIANT_ID);
  console.log(`Initial stock for ${TARGET_VARIANT_ID}: ${target ? target.stock : 'NOT FOUND'}`);

  return { token };
}

export default function (data) {
  const idemKey = `k6-atomic-${__VU}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const res = http.post(
    `${BASE_URL}/api/orders`,
    JSON.stringify({
      shippingName: `Khách Test VU ${__VU}`,
      shippingPhone: '0901234567',
      shippingAddress: 'TP. Hồ Chí Minh',
      items: [{ variantId: TARGET_VARIANT_ID, quantity: 1 }],
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${data.token}`,
        'Idempotency-Key': idemKey,
        'X-Loadtest-Key': LOADTEST_KEY,
      },
    }
  );

  if (res.status === 201) {
    orders201.add(1);
  } else if (res.status === 409) {
    orders409.add(1);
  }

  check(res, {
    'status is 201 or 409': (r) => r.status === 201 || r.status === 409,
  });
}

export function teardown(data) {
  // 1. Verify final stock is exactly 0 (never negative)
  const prodRes = http.get(`${BASE_URL}/api/products/${TARGET_PRODUCT_ID}`, {
    headers: { 'X-Loadtest-Key': LOADTEST_KEY },
  });
  const variants = prodRes.json('product.variants');
  const target = variants.find((v) => v.id === TARGET_VARIANT_ID);
  const finalStock = target ? target.stock : -1;
  console.log(`Final stock for ${TARGET_VARIANT_ID}: ${finalStock}`);
  check(finalStock, {
    'final stock is 0 (no oversell)': (s) => s === 0,
  });

  // 2. Verify Idempotency-Key prevents duplicate orders on retry
  const replayKey = `k6-idem-replay-${Date.now()}`;
  const payload = JSON.stringify({
    shippingName: 'Idempotency Test',
    shippingPhone: '0909999999',
    shippingAddress: 'Hà Nội',
    items: [{ variantId: IDEM_TEST_VARIANT_ID, quantity: 1 }],
  });
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${data.token}`,
    'Idempotency-Key': replayKey,
    'X-Loadtest-Key': LOADTEST_KEY,
  };

  const first = http.post(`${BASE_URL}/api/orders`, payload, { headers });
  const second = http.post(`${BASE_URL}/api/orders`, payload, { headers });

  check(first, { 'first idempotent order is 201': (r) => r.status === 201 });
  check(second, {
    'second replay is 200': (r) => r.status === 200,
    'same order id returned': (r) => r.json('order.id') === first.json('order.id'),
  });
  console.log(
    `Idempotency check: first=${first.status} (${first.json('order.id')}), second=${second.status} (${second.json('order.id')})`
  );
}
