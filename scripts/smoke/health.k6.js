import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 100,
  duration: '5m',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

const baseUrl = __ENV.BASE_URL || 'http://127.0.0.1:7001';

export default function () {
  const res = http.get(`${baseUrl}/v1/common/health`);
  check(res, {
    'status is 200': (r) => r.status === 200,
    'code is 0': (r) => r.json('code') === 0,
  });
  sleep(0.1);
}
