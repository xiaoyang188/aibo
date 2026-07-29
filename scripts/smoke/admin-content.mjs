#!/usr/bin/env node
/**
 * 内容运营 / 商品配置 / 系统设置 后台 API 冒烟
 *
 *   node scripts/smoke/admin-content.mjs
 *   node scripts/smoke/admin-content.mjs --base http://127.0.0.1:7001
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

async function api(method, path, { body, token } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload = { method, headers };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = { method, headers, body: JSON.stringify(body) };
  }
  const res = await fetch(`${BASE}${path}`, payload);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, json, text };
}

async function expectOk(name, method, path, opts = {}) {
  const { status, json, text } = await api(method, path, opts);
  if (status === 200 && json?.code === 0) {
    ok(name);
    return json.data;
  }
  fail(name, text.slice(0, 240));
  return null;
}

async function main() {
  console.log(`\nAibo admin-content smoke → ${BASE}\n`);

  // login
  const send = await api('POST', '/v1/common/sms/send', {
    body: {
      phone: '13800138000',
      captchaToken: 'test-captcha-ok',
      scene: 'admin_login',
    },
  });
  const code = send.json?.data?.debugCode;
  if (!code) {
    fail('sms send', JSON.stringify(send.json || send.text).slice(0, 200));
    process.exit(1);
  }
  ok('sms send', `code=${code}`);

  const login = await api('POST', '/v1/admin/auth/sms-login', {
    body: { phone: '13800138000', code },
  });
  const token = login.json?.data?.accessToken;
  if (!token) {
    fail('sms login', JSON.stringify(login.json || login.text).slice(0, 200));
    process.exit(1);
  }
  ok('sms login');

  const auth = { token };

  // settings
  const site = await expectOk('GET settings/site', 'GET', '/v1/admin/settings/site', auth);
  if (site) {
    await expectOk('PUT settings/site', 'PUT', '/v1/admin/settings/site', {
      ...auth,
      body: { ...site },
    });
  }
  const home = await expectOk('GET settings/home', 'GET', '/v1/admin/settings/home', auth);
  if (home) {
    await expectOk('PUT settings/home', 'PUT', '/v1/admin/settings/home', {
      ...auth,
      body: { ...home },
    });
  }

  // categories
  const cats = await expectOk(
    'GET solution-categories',
    'GET',
    '/v1/admin/cms/solution-categories',
    auth
  );
  const catId = cats?.list?.[0]?.id;
  if (catId) {
    await expectOk(
      'GET solution-category/:id',
      'GET',
      `/v1/admin/cms/solution-categories/${catId}`,
      auth
    );
    const st = cats.list[0].status === 1 ? 1 : 0;
    await expectOk(
      'POST solution-category status',
      'POST',
      `/v1/admin/cms/solution-categories/${catId}/status`,
      { ...auth, body: { status: st } }
    );
  }

  // solutions
  const sols = await expectOk('GET solutions', 'GET', '/v1/admin/cms/solutions?pageSize=5', auth);
  const solId = sols?.list?.[0]?.id;
  if (solId) {
    await expectOk('GET solution/:id', 'GET', `/v1/admin/cms/solutions/${solId}`, auth);
    await expectOk('POST solution status', 'POST', `/v1/admin/cms/solutions/${solId}/status`, {
      ...auth,
      body: { status: sols.list[0].status === 1 ? 1 : 0 },
    });
  }

  // ads
  const ads = await expectOk('GET ads', 'GET', '/v1/admin/cms/ads?pageSize=5', auth);
  let adId = ads?.list?.[0]?.id;
  if (!adId) {
    const created = await expectOk('POST ads', 'POST', '/v1/admin/cms/ads', {
      ...auth,
      body: {
        title: `smoke-ad-${Date.now()}`,
        slot: 'home_banner',
        status: 1,
        sort: 0,
      },
    });
    adId = created?.id;
  }
  if (adId) {
    await expectOk('GET ad/:id', 'GET', `/v1/admin/cms/ads/${adId}`, auth);
    await expectOk('POST ad status', 'POST', `/v1/admin/cms/ads/${adId}/status`, {
      ...auth,
      body: { status: 1 },
    });
  }

  // articles
  const arts = await expectOk('GET articles', 'GET', '/v1/admin/cms/articles?pageSize=5', auth);
  const artId = arts?.list?.[0]?.id;
  if (artId) {
    await expectOk('GET article/:id', 'GET', `/v1/admin/cms/articles/${artId}`, auth);
    await expectOk('POST article status', 'POST', `/v1/admin/cms/articles/${artId}/status`, {
      ...auth,
      body: { status: arts.list[0].status === 1 ? 1 : 0 },
    });
  }

  // pages
  const pages = await expectOk('GET pages', 'GET', '/v1/admin/cms/pages?pageSize=5', auth);
  const pageId = pages?.list?.[0]?.id;
  if (pageId) {
    await expectOk('GET page/:id', 'GET', `/v1/admin/cms/pages/${pageId}`, auth);
    await expectOk('POST page status', 'POST', `/v1/admin/cms/pages/${pageId}/status`, {
      ...auth,
      body: { status: pages.list[0].status === 1 ? 1 : 0 },
    });
  }

  // messages
  const msgs = await expectOk('GET messages', 'GET', '/v1/admin/cms/messages?pageSize=5', auth);
  let msgId = msgs?.list?.find((m) => m.status === 'draft')?.id;
  if (!msgId) {
    const created = await expectOk('POST message draft', 'POST', '/v1/admin/cms/messages', {
      ...auth,
      body: {
        title: `smoke-msg-${Date.now()}`,
        audience: 'all',
        content: 'smoke',
        status: 'draft',
      },
    });
    msgId = created?.id;
  }
  if (msgId) {
    await expectOk('GET message/:id', 'GET', `/v1/admin/cms/messages/${msgId}`, auth);
    await expectOk('POST message send', 'POST', `/v1/admin/cms/messages/${msgId}/send`, auth);
    // idempotent send
    await expectOk('POST message send idempotent', 'POST', `/v1/admin/cms/messages/${msgId}/send`, auth);
  }

  // product
  await expectOk(
    'GET device-categories',
    'GET',
    '/v1/admin/device-categories',
    auth
  );
  await expectOk('GET devices', 'GET', '/v1/admin/devices?pageSize=5', auth);
  await expectOk('GET regions', 'GET', '/v1/admin/regions', auth);

  // feedback
  await expectOk('GET feedback', 'GET', '/v1/admin/cms/feedback?pageSize=5', auth);

  console.log(`\nDone: ${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
