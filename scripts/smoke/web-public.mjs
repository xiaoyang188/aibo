#!/usr/bin/env node
/**
 * 官网公开 API 冒烟
 *   node scripts/smoke/web-public.mjs
 */

const args = process.argv.slice(2);
const baseIdx = args.indexOf('--base');
const BASE =
  (baseIdx >= 0 && args[baseIdx + 1]) ||
  process.env.BASE_URL ||
  'http://127.0.0.1:7001';

let passed = 0;
let failed = 0;

function ok(name, detail = '') {
  passed += 1;
  console.log(`  ✓ ${name}${detail ? ` — ${detail}` : ''}`);
}

function fail(name, detail) {
  failed += 1;
  console.error(`  ✗ ${name} — ${detail}`);
}

async function api(method, path, body) {
  const headers = {};
  const opts = { method, headers };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${BASE}${path}`, opts);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, json, text };
}

async function expectOk(name, method, path, body) {
  const { status, json, text } = await api(method, path, body);
  if (status === 200 && json?.code === 0) {
    ok(name);
    return json.data;
  }
  fail(name, text.slice(0, 240));
  return null;
}

async function main() {
  console.log(`\nAibo web-public smoke → ${BASE}\n`);

  await expectOk('site-config', 'GET', '/v1/web/site-config');
  await expectOk('home', 'GET', '/v1/web/home');
  await expectOk('ads', 'GET', '/v1/web/ads?slot=home_banner');
  await expectOk('solution-categories', 'GET', '/v1/web/solution-categories');
  const sols = await expectOk('solutions', 'GET', '/v1/web/solutions?pageSize=5');
  if (sols?.list?.[0]?.id) {
    await expectOk(
      'solution detail',
      'GET',
      `/v1/web/solutions/${sols.list[0].id}`
    );
  }
  await expectOk('articles', 'GET', '/v1/web/articles?category=about');
  await expectOk('page /about', 'GET', '/v1/web/pages?path=/about');

  const lead = await expectOk('coop-leads', 'POST', '/v1/web/coop-leads', {
    contactName: '官网冒烟',
    phone: '13900001111',
    city: '深圳',
    monthlyVolume: '10-20包纸',
    industryNeed: 'smoke test',
    captchaToken: 'test-captcha-ok',
  });
  if (lead?.code) ok('coop code', lead.code);

  // no auth required: should not 401
  const unauth = await api('GET', '/v1/web/site-config');
  if (unauth.status === 200 && unauth.json?.code === 0) {
    ok('public no-auth');
  } else {
    fail('public no-auth', JSON.stringify(unauth.json).slice(0, 120));
  }

  console.log(`\nDone: ${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
