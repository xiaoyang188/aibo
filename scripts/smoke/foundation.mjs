#!/usr/bin/env node
/**
 * 奠基期 API 联调冒烟（非压测）
 * 依赖：本机已启动 pnpm dev:api，MySQL/Redis 可用，SMS/WECHAT/OSS_MODE=test
 *
 *   node scripts/smoke/foundation.mjs
 *   node scripts/smoke/foundation.mjs --base http://127.0.0.1:7001
 */

import { writeFile, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';

const args = process.argv.slice(2);
const baseIdx = args.indexOf('--base');
const BASE =
  (baseIdx >= 0 && args[baseIdx + 1]) ||
  process.env.BASE_URL ||
  'http://127.0.0.1:7001';

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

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

async function api(method, path, { body, token, formData, expectHttp } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (formData) {
    payload = { method, headers, body: formData };
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = { method, headers, body: JSON.stringify(body) };
  } else {
    payload = { method, headers };
  }
  const res = await fetch(`${BASE}${path}`, payload);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  if (expectHttp != null && res.status !== expectHttp) {
    throw new Error(`HTTP ${res.status} (want ${expectHttp}): ${text.slice(0, 200)}`);
  }
  return { status: res.status, json, text, headers: res.headers };
}

async function main() {
  console.log(`\nAibo foundation smoke → ${BASE}\n`);

  // 1) health
  {
    const { status, json } = await api('GET', '/v1/common/health');
    if (status === 200 && json?.code === 0 && json.data?.status === 'ok') {
      ok('health', `mysql=${json.data.checks?.mysql?.status} redis=${json.data.checks?.redis?.status}`);
    } else {
      fail('health', JSON.stringify(json || { status }));
    }
  }

  // 2) admin sms login
  let adminToken = '';
  {
    const phone = '13800138000';
    const send = await api('POST', '/v1/common/sms/send', {
      body: {
        phone,
        captchaToken: 'test-captcha-ok',
        scene: 'admin_login',
      },
    });
    const code = send.json?.data?.debugCode;
    if (send.json?.code === 0 && code) {
      ok('sms/send', `debugCode=${code}`);
    } else {
      fail('sms/send', JSON.stringify(send.json));
    }

    const login = await api('POST', '/v1/admin/auth/sms-login', {
      body: { phone, code },
    });
    adminToken = login.json?.data?.accessToken || '';
    if (login.json?.code === 0 && adminToken) {
      ok('admin sms-login');
    } else {
      fail('admin sms-login', JSON.stringify(login.json));
    }

    const me = await api('GET', '/v1/admin/auth/me', { token: adminToken });
    if (me.json?.code === 0 && me.json.data?.userId) {
      ok('admin me', me.json.data.userId);
    } else {
      fail('admin me', JSON.stringify(me.json));
    }
  }

  // 3) unauth → 401
  {
    const r = await api('GET', '/v1/admin/auth/me', { expectHttp: 401 });
    if (r.json?.code === 40101) ok('admin unauth → 40101');
    else fail('admin unauth → 401', JSON.stringify(r.json));
  }

  // 4) upload + download + sign
  let fileKey = '';
  {
    const fd = new FormData();
    fd.append('file', new Blob([PNG_1X1], { type: 'image/png' }), 'smoke.png');
    fd.append('category', 'smoke');
    const up = await api('POST', '/v1/common/upload', {
      token: adminToken,
      formData: fd,
    });
    fileKey = up.json?.data?.key || '';
    const url = up.json?.data?.url || '';
    if (up.json?.code === 0 && fileKey && url) {
      ok('upload', fileKey);
      const dl = await fetch(url);
      const buf = Buffer.from(await dl.arrayBuffer());
      if (dl.ok && buf.length > 0) ok('download', `${buf.length} bytes`);
      else fail('download', `status=${dl.status} len=${buf.length}`);
    } else {
      fail('upload', JSON.stringify(up.json));
    }

    const sign = await api('POST', '/v1/common/files/sign', {
      token: adminToken,
      body: { key: fileKey },
    });
    if (sign.json?.code === 0 && sign.json.data?.url) ok('files/sign');
    else fail('files/sign', JSON.stringify(sign.json));

    const unauthUp = await api('POST', '/v1/common/upload', {
      formData: (() => {
        const f = new FormData();
        f.append('file', new Blob([PNG_1X1], { type: 'image/png' }), 'x.png');
        return f;
      })(),
      expectHttp: 401,
    });
    if (unauthUp.json?.code === 40101) ok('upload unauth → 40101');
    else fail('upload unauth', JSON.stringify(unauthUp.json));
  }

  // 5) mp login + profile + cross-type 403
  {
    const code = `smoke-${randomBytes(4).toString('hex')}`;
    const wx = await api('POST', '/v1/mp/auth/wx-login', { body: { code } });
    const sid = wx.json?.data?.wxSessionId;
    if (wx.json?.code === 0 && (sid || wx.json.data?.accessToken || wx.json.data?.tokens)) {
      ok('mp wx-login', sid ? 'needPhone' : 'already-bound');
    } else {
      fail('mp wx-login', JSON.stringify(wx.json));
    }

    let mpToken = wx.json?.data?.accessToken || wx.json?.data?.tokens?.accessToken || '';
    if (!mpToken && sid) {
      const phone = `139${String(Date.now()).slice(-8)}`;
      const bind = await api('POST', '/v1/mp/auth/bind-phone', {
        body: { wxSessionId: sid, phone },
      });
      mpToken = bind.json?.data?.accessToken || '';
      if (bind.json?.code === 0 && mpToken) ok('mp bind-phone', phone);
      else fail('mp bind-phone', JSON.stringify(bind.json));
    }

    const profile = await api('GET', '/v1/mp/user/profile', { token: mpToken });
    if (profile.json?.code === 0) ok('mp profile', profile.json.data?.phoneMask);
    else fail('mp profile', JSON.stringify(profile.json));

    const cross = await api('GET', '/v1/admin/auth/me', {
      token: mpToken,
      expectHttp: 403,
    });
    if (cross.json?.code === 40301) ok('mp token → admin 40301');
    else fail('mp token → admin 403', JSON.stringify(cross.json));
  }

  // optional: write tiny marker under tmp (cleanup)
  const marker = join(tmpdir(), `aibo-smoke-${Date.now()}.txt`);
  await writeFile(marker, 'ok');
  await unlink(marker);

  console.log(`\nResult: ${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error('\nSmoke crashed:', err);
  process.exit(2);
});
