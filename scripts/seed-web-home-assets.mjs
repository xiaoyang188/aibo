#!/usr/bin/env node
/**
 * 下载素材已落在 apps/web/public/assets/mock/
 * 本脚本：管理员登录 → 上传 OSS → 写入广告位 / 首页优势文案 / 方案样例
 *
 *   node scripts/seed-web-home-assets.mjs
 */
import { readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const MOCK = join(ROOT, 'apps/web/public/assets/mock');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:7001';

async function api(method, path, { body, token, formData } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload = { method, headers };
  if (formData) {
    payload = { method, headers, body: formData };
  } else if (body !== undefined) {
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

async function upload(token, filename, category = 'web_home') {
  const buf = await readFile(join(MOCK, filename));
  const mime = filename.endsWith('.png') ? 'image/png' : 'image/jpeg';
  const fd = new FormData();
  fd.append('file', new Blob([buf], { type: mime }), filename);
  fd.append('category', category);
  const up = await api('POST', '/v1/common/upload', { token, formData: fd });
  if (up.json?.code !== 0) {
    throw new Error(`upload ${filename}: ${up.text.slice(0, 200)}`);
  }
  return up.json.data;
}

async function main() {
  console.log(`\nSeed web home assets → ${BASE}\n`);

  const send = await api('POST', '/v1/common/sms/send', {
    body: {
      phone: '13800138000',
      captchaToken: 'test-captcha-ok',
      scene: 'admin_login',
    },
  });
  const code = send.json?.data?.debugCode;
  if (!code) throw new Error('sms send failed: ' + JSON.stringify(send.json));

  const login = await api('POST', '/v1/admin/auth/sms-login', {
    body: { phone: '13800138000', code },
  });
  const token = login.json?.data?.accessToken;
  if (!token) throw new Error('login failed: ' + JSON.stringify(login.json));
  console.log('  ✓ admin login');

  const files = [
    'hero-banner-01.png',
    'dual-office.jpg',
    'dual-label.jpg',
    'warehouse.jpg',
    'building.jpg',
    'map-dark.jpg',
  ];
  const uploaded = {};
  for (const f of files) {
    uploaded[f] = await upload(token, f);
    console.log(`  ✓ upload ${f} → ${uploaded[f].key}`);
  }

  // 官网静态路径稳定可访问；imageKey 保留 OSS 对象便于后台管理
  const ads = [
    {
      id: 'ad_demo_1',
      title: '免押金租赁·即租即用',
      slot: 'home_banner',
      imageUrl: '/assets/mock/hero-banner-01.png',
      imageKey: uploaded['hero-banner-01.png'].key,
      linkUrl: '/consult.html',
      status: 1,
      sort: 1,
    },
    {
      id: 'ad_home_2',
      title: '企业 IT 租赁服务',
      slot: 'home_banner',
      imageUrl: '/assets/mock/hero-banner-01.png',
      imageKey: uploaded['hero-banner-01.png'].key,
      linkUrl: '/consult.html',
      status: 1,
      sort: 2,
    },
    {
      id: 'ad_demo_2',
      title: '办公 · 耗材租赁',
      slot: 'promo_banner',
      imageUrl: '/assets/mock/dual-office.jpg',
      imageKey: uploaded['dual-office.jpg'].key,
      linkUrl: '/consult.html',
      status: 1,
      sort: 1,
    },
    {
      id: 'ad_promo_2',
      title: '标签云打印',
      slot: 'promo_banner',
      imageUrl: '/assets/mock/dual-label.jpg',
      imageKey: uploaded['dual-label.jpg'].key,
      linkUrl: '/consult.html',
      status: 1,
      sort: 2,
    },
    {
      id: 'ad_media_1',
      title: '仓配服务网络',
      slot: 'strength_banner',
      imageUrl: '/assets/mock/warehouse.jpg',
      imageKey: uploaded['warehouse.jpg'].key,
      linkUrl: '/about.html',
      status: 1,
      sort: 1,
    },
    {
      id: 'ad_strength_1',
      title: '企业视频介绍',
      slot: 'strength_banner',
      imageUrl: '/assets/mock/building.jpg',
      imageKey: uploaded['building.jpg'].key,
      linkUrl: '/about.html',
      status: 1,
      sort: 2,
    },
    {
      id: 'ad_map_1',
      title: '全球服务与支持网点',
      slot: 'map_banner',
      imageUrl: '/assets/mock/map-dark.jpg',
      imageKey: uploaded['map-dark.jpg'].key,
      linkUrl: '/about.html',
      status: 1,
      sort: 1,
    },
  ];

  for (const ad of ads) {
    const { id, ...body } = ad;
    // 先尝试更新；不存在则创建
    const put = await api('PUT', `/v1/admin/cms/ads/${id}`, { token, body });
    if (put.json?.code === 0) {
      console.log(`  ✓ update ad ${id}`);
      continue;
    }
    const post = await api('POST', '/v1/admin/cms/ads', {
      token,
      body: { ...body, id },
    });
    if (post.json?.code === 0) {
      console.log(`  ✓ create ad ${id}`);
    } else {
      // 部分实现不接受 body.id，再试无 id
      const post2 = await api('POST', '/v1/admin/cms/ads', { token, body });
      if (post2.json?.code === 0) console.log(`  ✓ create ad ${body.title}`);
      else console.error(`  ✗ ad ${id}`, (post2.text || put.text).slice(0, 180));
    }
  }

  const home = {
    deviceIds: ['', '', '', ''],
    advantages: [
      { title: '品牌租机', desc: '主流品牌设备可选\n灵活配置，一台起租' },
      { title: '0 元试用', desc: '新客可申请试用体验\n满意后再签约续租' },
      { title: '一站式服务', desc: '配送 · 安装 · 耗材\n运维托管一体化' },
      { title: '售后保障', desc: '4 小时上门响应\n专业技术支持无忧' },
    ],
  };
  const homeRes = await api('PUT', '/v1/admin/settings/home', { token, body: home });
  if (homeRes.json?.code === 0) console.log('  ✓ home_config advantages');
  else console.error('  ✗ home_config', homeRes.text.slice(0, 180));

  const extraSolutions = [
    {
      id: 'sol_demo_3',
      title: '政务文印结算方案',
      categoryId: 'scat_office',
      summary: '按印量结算，含耗材配送与上门维护',
      content: '面向政务与大型办公场景的文印托管方案。',
      status: 1,
    },
    {
      id: 'sol_demo_4',
      title: '零售门店标签方案',
      categoryId: 'scat_office',
      summary: '标签机 + 云打印，门店即打即用',
      content: '覆盖零售、仓储物流标签打印。',
      status: 1,
    },
    {
      id: 'sol_demo_5',
      title: '智慧教室打印方案',
      categoryId: 'scat_edu',
      summary: '教室 / 图书馆自助文印一体部署',
      content: '适合智慧校园多点部署。',
      status: 1,
    },
    {
      id: 'sol_demo_6',
      title: '财务票据安全方案',
      categoryId: 'scat_office',
      summary: '票据专打 + 碎纸回收闭环',
      content: '满足财务与合规场景。',
      status: 1,
    },
    {
      id: 'sol_demo_7',
      title: '连锁门店 IT 组合',
      categoryId: 'scat_office',
      summary: '笔记本 + 打印机按店配置起租',
      content: '适合成长型连锁企业。',
      status: 1,
    },
    {
      id: 'sol_demo_8',
      title: '考试机房短期租赁',
      categoryId: 'scat_edu',
      summary: '短期批量设备，考后即还',
      content: '覆盖考试 / 会展短期项目。',
      status: 1,
    },
  ];

  for (const s of extraSolutions) {
    const { id, ...body } = s;
    const put = await api('PUT', `/v1/admin/cms/solutions/${id}`, { token, body });
    if (put.json?.code === 0) {
      console.log(`  ✓ update solution ${id}`);
      continue;
    }
    const post = await api('POST', '/v1/admin/cms/solutions', { token, body });
    if (post.json?.code === 0) console.log(`  ✓ create solution ${body.title}`);
    else console.error(`  ✗ solution ${id}`, post.text.slice(0, 160));
  }

  console.log('\nDone.\n');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
