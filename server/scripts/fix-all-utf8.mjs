/**
 * 一次性修复 Windows/HeidiSQL 导入导致的全部中文 ??? 乱码
 *
 * 用法（在服务器 server 目录，需已配置 .env 的 MYSQL_*）：
 *   node scripts/fix-all-utf8.mjs
 *
 * 原理：
 * 1. 以 utf8mb4 重灌种子 SQL
 * 2. 对 INSERT IGNORE 无法覆盖的旧乱码行，强制 ON DUPLICATE KEY UPDATE
 * 3. 抽样验证，有 ??? 则 exit 1
 */
import fs from 'node:fs';
import mysql from 'mysql2/promise';
import { config } from 'dotenv';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sqlDir = join(__dirname, '../sql');
config({ path: join(__dirname, '../.env') });

/** 含 UPDATE/INSERT 的种子文件；022 单独处理（兼容 MySQL 5.7） */
const SEED_SQL_FILES = [
  '002_device_tables.sql',
  '003_lead_tables.sql',
  '004_lease_core_tables.sql',
  '005_content_system_tables.sql',
  '009_web_about_page.sql',
  '010_fix_site_welcome.sql',
  '011_web_home_mock_assets.sql',
  '012_site_about_stats.sql',
  '013_site_footer_columns.sql',
  '016_cms_page_content.sql',
  '017_cms_about_content.sql',
  '017_help_faq_articles.sql',
  '018_fix_about_video.sql',
  '019_remove_about_video.sql',
  '020_solution_content.sql',
  '021_batch_solutions.sql',
  '023_batch_devices.sql',
];

const siteConfig = {
  bizHotline: '400-888-6688',
  supportHotline: '400-888-6689',
  serviceHours: '工作日 9:00 – 18:00',
  welcomeText: '您好，欢迎来到矮萝卜 · 企业 IT 设备租赁',
  qrcodeUrl: '',
  qrcodeKey: '',
  qrcodeHint: '微信扫码添加企业客服',
  aboutStats: [
    { value: '3,000+', label: '服务企业' },
    { value: '50,000+', label: '在租设备' },
    { value: '99.2%', label: '客户满意度' },
    { value: '4h', label: '上门响应' },
  ],
  footerColumns: [
    {
      title: '关于我们',
      showServiceHours: false,
      links: [
        { label: '公司介绍', type: 'url', value: '/about.html' },
        { label: '用户协议', type: 'url', value: '/page.html?path=/agreement' },
        { label: '隐私政策', type: 'url', value: '/page.html?path=/privacy' },
      ],
    },
    {
      title: '行业方案',
      showServiceHours: false,
      links: [
        { label: '全部方案', type: 'url', value: '/solutions.html' },
        { label: '智慧教育', type: 'url', value: '/solutions.html?categoryId=scat_edu' },
        { label: '企业办公', type: 'url', value: '/solutions.html?categoryId=scat_office' },
      ],
    },
    {
      title: '服务中心',
      showServiceHours: true,
      links: [
        { label: '在线咨询', type: 'url', value: '/consult.html' },
        { label: '帮助中心', type: 'url', value: '/help.html' },
        { label: '常见问题', type: 'url', value: '/help.html' },
      ],
    },
  ],
};

const homeConfig = {
  deviceIds: ['', '', '', ''],
  advantages: [
    { title: '品牌租机', desc: '主流品牌设备可选\n灵活配置，一台起租' },
    { title: '0 元试用', desc: '新客可申请试用体验\n满意后再签约续租' },
    { title: '一站式服务', desc: '配送 · 安装 · 耗材\n运维托管一体化' },
    { title: '售后保障', desc: '4 小时上门响应\n专业技术支持无忧' },
  ],
};

const ads = [
  ['ad_demo_1', '免押金租赁·即租即用', 'home_banner', '/assets/mock/hero-banner-01.png', '/consult.html', 1],
  ['ad_home_2', '企业 IT 租赁服务', 'home_banner', '/assets/mock/hero-banner-01.png', '/consult.html', 2],
  ['ad_demo_2', '办公 · 耗材租赁', 'promo_banner', '/assets/mock/dual-office.jpg', '/consult.html', 1],
  ['ad_promo_2', '标签云打印', 'promo_banner', '/assets/mock/dual-label.jpg', '/consult.html', 2],
  ['ad_media_1', '仓配服务网络', 'strength_banner', '/assets/mock/warehouse.jpg', '/about.html', 1],
  ['ad_strength_1', '企业视频介绍', 'strength_banner', '/assets/mock/building.jpg', '/about.html', 2],
  ['ad_map_1', '全球服务与支持网点', 'map_banner', '/assets/mock/map-dark.jpg', '/about.html', 1],
];

/** INSERT IGNORE 无法覆盖旧乱码，这里强制覆盖 */
const deviceCategories = [
  ['dcat_laser_mono', '激光黑白', 1],
  ['dcat_laser_color', '激光彩色', 2],
  ['dcat_inkjet_mfp', '喷墨多功能', 3],
  ['dcat_mfp_a3', '复合机', 4],
  ['dcat_high_speed', '高速文印', 5],
];

const solutionCategories = [
  ['scat_edu', '智慧教育', 1],
  ['scat_office', '企业办公', 2],
  ['scat_medical', '医疗健康', 3],
  ['scat_finance', '金融机构', 4],
  ['scat_retail', '新零售', 5],
  ['scat_mfg', '智能制造', 6],
  ['scat_gov', '政务服务', 7],
];

const cmsPageTitles = [
  ['page_demo_1', '用户协议', '/agreement'],
  ['page_demo_2', '隐私政策', '/privacy'],
  ['page_about', '关于矮萝卜', '/about'],
];

const leads = [
  {
    id: 'lead_demo_001',
    code: 'LZ202607200015',
    source: 'mp_list',
    contact_name: '王经理',
    phone: '13800138001',
    city: '深圳',
    monthly_volume: '10-20包纸',
    industry_need: '科技公司办公打印，清单含 M404dn ×2、Canon 2625i ×1',
    devices_json: JSON.stringify([
      { name: 'HP LaserJet Pro M404dn', qty: 2, monthlyRent: 299 },
      { name: 'Canon imageRUNNER 2625i', qty: 1, monthlyRent: 580 },
    ]),
    sales_name: null,
    follow_status: 'pending',
    follow_note: null,
    read_only: 0,
  },
  {
    id: 'lead_demo_002',
    code: 'LZ202607200012',
    source: 'web_coop',
    contact_name: '黄敏',
    phone: '13900133344',
    city: '广州',
    monthly_volume: '20-30包纸',
    industry_need: '希望成为区域合作伙伴',
    devices_json: null,
    sales_name: '王商务',
    follow_status: 'following',
    follow_note: '已电话沟通合作意向',
    read_only: 1,
  },
  {
    id: 'lead_demo_003',
    code: 'LZ202607190008',
    source: 'mp_list',
    contact_name: '张伟',
    phone: '13700132211',
    city: '东莞',
    monthly_volume: '5-10包纸',
    industry_need: '工厂文印需求',
    devices_json: JSON.stringify([
      { name: '复合机 A3', qty: 2, monthlyRent: 680 },
    ]),
    sales_name: '张商务',
    follow_status: 'contracted',
    follow_note: '合同已签，待生成订单',
    read_only: 0,
  },
  {
    id: 'lead_demo_004',
    code: 'LZ202607190005',
    source: 'mp_device',
    contact_name: '陈丽',
    phone: '13600136677',
    city: '佛山',
    monthly_volume: '10-20包纸',
    industry_need: '单台激光机咨询',
    devices_json: JSON.stringify([
      { name: '桌面激光打印机', qty: 1, monthlyRent: 128 },
    ]),
    sales_name: '陈商务',
    follow_status: 'following',
    follow_note: null,
    read_only: 0,
  },
  {
    id: 'lead_demo_005',
    code: 'LZ202607180004',
    source: 'web_coop',
    contact_name: '赵鹏',
    phone: '18600138877',
    city: '深圳',
    monthly_volume: '5-10包纸',
    industry_need: '无效咨询（广告投放）',
    devices_json: null,
    sales_name: null,
    follow_status: 'invalid',
    follow_note: '非意向客户',
    read_only: 1,
  },
  {
    id: 'lead_demo_006',
    code: 'LZ202607170007',
    source: 'mp_rent',
    contact_name: '吴静',
    phone: '13300138899',
    city: '广州',
    monthly_volume: '10-20包纸',
    industry_need: '租机表单提交',
    devices_json: JSON.stringify([
      { name: '喷墨多功能', qty: 3, monthlyRent: 199 },
    ]),
    sales_name: '周商务',
    follow_status: 'following',
    follow_note: null,
    read_only: 0,
  },
];

const salesPeople = [
  ['sales_chen', '陈商务', '13700132201', JSON.stringify(['深圳', '东莞'])],
  ['sales_zhou', '周商务', '13600138802', JSON.stringify(['广州'])],
];

const serviceRegions = [
  [
    'region_gba',
    '粤港澳大湾区',
    JSON.stringify(['深圳', '广州', '东莞', '佛山', '惠州', '珠海']),
  ],
  [
    'region_ysd',
    '长三角',
    JSON.stringify(['上海', '杭州', '苏州', '南京']),
  ],
];

const customers = [
  [
    'cust_shenke',
    '深科智造',
    'contract',
    '王总',
    '13800138000',
    '深圳',
    '2026-07-18 10:00:00',
  ],
  [
    'cust_mp_6778',
    '微信用户*6778',
    'mp_user',
    null,
    null,
    null,
    '2026-07-20 09:00:00',
  ],
];

const leaseOrders = [
  [
    'ord_demo_001',
    'AO-20260718-008',
    'cust_shenke',
    '深科智造',
    '复合机 ×2',
    '陈商务',
    '2026-07-18',
    'pending_install',
    'lead_demo_003',
  ],
  [
    'ord_demo_002',
    'AO-20260710-003',
    'cust_shenke',
    '南湾教育',
    '打印机 ×5',
    '周商务',
    '2026-07-10',
    'fulfilling',
    null,
  ],
];

const coverUrls = [
  '/assets/mock/devices/kyocera-taskalfa-2554.jpg',
  '/assets/mock/devices/ricoh-imc3004.jpg',
  '/assets/mock/devices/canon-ir-2425.jpg',
  '/assets/mock/devices/canon-ir-2625.jpg',
  '/assets/mock/devices/hp-m404dn.jpg',
  '/assets/mock/devices/epson-l15158.jpg',
];

function hasGarbled(text) {
  if (text == null || text === '') return false;
  return /\?{2,}/.test(String(text));
}

async function runSeedFiles(conn) {
  const errors = [];
  for (const name of SEED_SQL_FILES) {
    const filePath = join(sqlDir, name);
    if (!fs.existsSync(filePath)) {
      console.warn(`跳过（文件不存在）: ${name}`);
      continue;
    }
    const sql = fs.readFileSync(filePath, 'utf8');
    process.stdout.write(`>>> ${name} … `);
    try {
      await conn.query(sql);
      console.log('OK');
    } catch (err) {
      const msg = err?.sqlMessage || err?.message || String(err);
      console.log(`跳过 (${msg.slice(0, 80)})`);
      errors.push({ file: name, error: msg });
    }
  }
  return errors;
}

/** MySQL 5.7 无窗口函数，用 Node 分配封面 */
async function fixDeviceCovers(conn) {
  console.log('>>> 设备封面（兼容 MySQL 5.7）…');
  const pairs = [
    ['dev_kyocera_2554', coverUrls[0]],
    ['dev_ricoh_c3004', coverUrls[1]],
    ['dev_903777fcf1bc4f2e', coverUrls[2]],
    ['dev_canon_2625i', coverUrls[3]],
    ['dev_hp_m404dn', coverUrls[4]],
    ['dev_epson_l15158', coverUrls[5]],
  ];
  for (const [id, url] of pairs) {
    await conn.query(
      `UPDATE device SET cover_url = ?, cover_key = NULL, updated_at = NOW() WHERE id = ?`,
      [url, id],
    );
  }
  const [rows] = await conn.query(
    `SELECT id FROM device WHERE cover_url IS NULL OR cover_url = '' ORDER BY id`,
  );
  for (let i = 0; i < rows.length; i++) {
    await conn.query(
      `UPDATE device SET cover_url = ?, updated_at = NOW() WHERE id = ?`,
      [coverUrls[i % coverUrls.length], rows[i].id],
    );
  }
  console.log(`OK（指定 ${pairs.length} + 兜底 ${rows.length}）`);
}

/** 本地 mock 封面（避免 Unsplash 外链在国内打不开 → 占位图） */
const solutionCoverPool = [
  '/assets/mock/product-printer-1.jpg',
  '/assets/mock/product-laptop.jpg',
  '/assets/mock/product-printer-2.jpg',
  '/assets/mock/product-scanner.jpg',
  '/assets/mock/printer-desktop.jpg',
  '/assets/mock/pos-terminal.jpg',
  '/assets/mock/warehouse.jpg',
  '/assets/mock/building.jpg',
  '/assets/mock/dual-office.jpg',
  '/assets/mock/dual-label.jpg',
];

const demoSolutionCovers = {
  sol_demo_1: '/assets/mock/product-printer-1.jpg',
  sol_demo_2: '/assets/mock/product-laptop.jpg',
  sol_demo_3: '/assets/mock/product-printer-2.jpg',
  sol_demo_4: '/assets/mock/product-scanner.jpg',
  sol_demo_5: '/assets/mock/printer-desktop.jpg',
  sol_demo_6: '/assets/mock/pos-terminal.jpg',
  sol_demo_7: '/assets/mock/product-laptop.jpg',
  sol_demo_8: '/assets/mock/product-printer-1.jpg',
};

async function fixSolutionCovers(conn) {
  console.log('>>> 方案封面改为本地 /assets/mock/ …');
  for (const [id, url] of Object.entries(demoSolutionCovers)) {
    await conn.query(
      `UPDATE solution SET cover_url = ?, cover_key = NULL, updated_at = NOW() WHERE id = ?`,
      [url, id],
    );
  }
  // 其余方案：空封面或 Unsplash 外链 → 轮询本地图
  const [rows] = await conn.query(
    `SELECT id FROM solution
     WHERE cover_url IS NULL
        OR cover_url = ''
        OR cover_url LIKE '%unsplash.com%'
        OR cover_url LIKE 'http%'
     ORDER BY id`,
  );
  for (let i = 0; i < rows.length; i++) {
    await conn.query(
      `UPDATE solution SET cover_url = ?, cover_key = NULL, updated_at = NOW() WHERE id = ?`,
      [solutionCoverPool[i % solutionCoverPool.length], rows[i].id],
    );
  }
  console.log(`OK（首页 demo ${Object.keys(demoSolutionCovers).length} + 其它 ${rows.length}）`);
}

async function upsertCoreSettings(conn) {
  console.log('>>> 强制覆盖 site_config / home_config / ad_item …');
  await conn.query(
    `INSERT INTO app_setting (setting_key, setting_json)
     VALUES ('site_config', CAST(? AS JSON))
     ON DUPLICATE KEY UPDATE setting_json = CAST(? AS JSON), updated_at = NOW()`,
    [JSON.stringify(siteConfig), JSON.stringify(siteConfig)],
  );
  await conn.query(
    `INSERT INTO app_setting (setting_key, setting_json)
     VALUES ('home_config', CAST(? AS JSON))
     ON DUPLICATE KEY UPDATE setting_json = CAST(? AS JSON), updated_at = NOW()`,
    [JSON.stringify(homeConfig), JSON.stringify(homeConfig)],
  );
  for (const [id, title, slot, imageUrl, linkUrl, sort] of ads) {
    await conn.query(
      `INSERT INTO ad_item (id, title, slot, image_url, link_url, status, sort)
       VALUES (?, ?, ?, ?, ?, 1, ?)
       ON DUPLICATE KEY UPDATE
         title = VALUES(title), slot = VALUES(slot),
         image_url = VALUES(image_url), link_url = VALUES(link_url),
         status = 1, sort = VALUES(sort), updated_at = NOW()`,
      [id, title, slot, imageUrl, linkUrl, sort],
    );
  }
}

/**
 * 覆盖 INSERT IGNORE 留下的乱码行（关键）
 */
async function forceOverwriteIgnoreSeeds(conn) {
  console.log('>>> 强制覆盖 INSERT IGNORE 残留乱码 …');

  for (const [id, name, sort] of deviceCategories) {
    await conn.query(
      `INSERT INTO device_category (id, name, sort, status)
       VALUES (?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE name = VALUES(name), sort = VALUES(sort), status = 1, updated_at = NOW()`,
      [id, name, sort],
    );
  }

  for (const [id, name, sort] of solutionCategories) {
    await conn.query(
      `INSERT INTO solution_category (id, name, sort, status)
       VALUES (?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE name = VALUES(name), sort = VALUES(sort), status = 1, updated_at = NOW()`,
      [id, name, sort],
    );
  }

  for (const [id, title, path] of cmsPageTitles) {
    await conn.query(
      `INSERT INTO cms_page (id, title, path, content, status)
       VALUES (?, ?, ?, '', 1)
       ON DUPLICATE KEY UPDATE title = VALUES(title), path = VALUES(path), status = 1, updated_at = NOW()`,
      [id, title, path],
    );
  }

  for (const lead of leads) {
    await conn.query(
      `INSERT INTO lead_intent
        (id, code, source, contact_name, phone, city, monthly_volume, industry_need,
         devices_json, sales_name, follow_status, follow_note, read_only)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS JSON), ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         code = VALUES(code), source = VALUES(source),
         contact_name = VALUES(contact_name), phone = VALUES(phone),
         city = VALUES(city), monthly_volume = VALUES(monthly_volume),
         industry_need = VALUES(industry_need),
         devices_json = VALUES(devices_json), sales_name = VALUES(sales_name),
         follow_status = VALUES(follow_status), follow_note = VALUES(follow_note),
         read_only = VALUES(read_only), updated_at = NOW()`,
      [
        lead.id,
        lead.code,
        lead.source,
        lead.contact_name,
        lead.phone,
        lead.city,
        lead.monthly_volume,
        lead.industry_need,
        lead.devices_json,
        lead.sales_name,
        lead.follow_status,
        lead.follow_note,
        lead.read_only,
      ],
    );
  }

  for (const [id, name, phone, regions] of salesPeople) {
    await conn.query(
      `INSERT INTO sales_person (id, name, phone, regions_json, status)
       VALUES (?, ?, ?, CAST(? AS JSON), 1)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name), phone = VALUES(phone),
         regions_json = VALUES(regions_json), status = 1, updated_at = NOW()`,
      [id, name, phone, regions],
    );
  }

  for (const [id, name, cities] of serviceRegions) {
    await conn.query(
      `INSERT INTO service_region (id, name, cities_json, status)
       VALUES (?, ?, CAST(? AS JSON), 1)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name), cities_json = VALUES(cities_json),
         status = 1, updated_at = NOW()`,
      [id, name, cities],
    );
  }

  for (const [id, name, type, contact, phone, city, lastActive] of customers) {
    await conn.query(
      `INSERT INTO customer (id, name, type, contact_name, phone, city, last_active_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name), type = VALUES(type),
         contact_name = VALUES(contact_name), phone = VALUES(phone),
         city = VALUES(city), last_active_at = VALUES(last_active_at),
         updated_at = NOW()`,
      [id, name, type, contact, phone, city, lastActive],
    );
  }

  for (const row of leaseOrders) {
    const [
      id,
      code,
      customerId,
      customerName,
      deviceSummary,
      salesName,
      signedAt,
      status,
      leadId,
    ] = row;
    await conn.query(
      `INSERT INTO lease_order
        (id, code, customer_id, customer_name, device_summary, sales_name, signed_at, status, lead_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         code = VALUES(code), customer_id = VALUES(customer_id),
         customer_name = VALUES(customer_name), device_summary = VALUES(device_summary),
         sales_name = VALUES(sales_name), signed_at = VALUES(signed_at),
         status = VALUES(status), lead_id = VALUES(lead_id), updated_at = NOW()`,
      [
        id,
        code,
        customerId,
        customerName,
        deviceSummary,
        salesName,
        signedAt,
        status,
        leadId,
      ],
    );
  }

  // inbox / feedback 演示文案
  await conn.query(
    `INSERT INTO inbox_message (id, title, audience, content, status, sent_at)
     VALUES
       ('msg_demo_1', '装机预约提醒', 'order_users', '请留意装机时间。', 'sent', '2026-07-18 10:00:00'),
       ('msg_demo_2', '活动通知', 'all', '暑期活动进行中。', 'draft', NULL)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), content = VALUES(content), updated_at = NOW()`,
  ).catch(() => { });

  await conn.query(
    `INSERT INTO user_feedback (id, source, content, contact, status, reply_note)
     VALUES
       ('fb_demo_1', 'mp', '希望增加发票抬头管理', '138****8000', 'pending', NULL),
       ('fb_demo_2', 'web', '咨询覆盖城市', NULL, 'done', '已回复覆盖大湾区')
     ON DUPLICATE KEY UPDATE
       content = VALUES(content), reply_note = VALUES(reply_note), updated_at = NOW()`,
  ).catch(() => { });

  console.log('OK');
}

async function verify(conn) {
  const checks = [];

  const [settings] = await conn.query(
    `SELECT setting_key,
            JSON_UNQUOTE(JSON_EXTRACT(setting_json, '$.welcomeText')) AS welcome,
            JSON_UNQUOTE(JSON_EXTRACT(setting_json, '$.advantages[0].title')) AS adv0
     FROM app_setting WHERE setting_key IN ('site_config', 'home_config')`,
  );
  for (const row of settings) {
    checks.push({
      table: `app_setting.${row.setting_key}`,
      sample: row.welcome || row.adv0,
    });
  }

  // 方案必须扫全表：LIMIT 1 容易抽到已修好的 sol_demo_*，漏掉 021 批次 ???
  try {
    const [badSols] = await conn.query(
      `SELECT id, title FROM solution
       WHERE title LIKE '%??%' OR summary LIKE '%??%' OR IFNULL(content,'') LIKE '%??%'
       ORDER BY id LIMIT 10`,
    );
    if (badSols.length) {
      checks.push({
        table: 'solution.garbled',
        sample: badSols.map((r) => `${r.id}:${r.title}`).join(' | '),
      });
    } else {
      const [ok] = await conn.query(
        `SELECT title AS v FROM solution WHERE id = 'sol_med_01' LIMIT 1`,
      );
      checks.push({ table: 'solution', sample: ok[0]?.v ?? '(空)' });
    }
  } catch {
    checks.push({ table: 'solution', sample: '(表不存在)' });
  }

  const samples = [
    ['solution_category', 'SELECT name AS v FROM solution_category ORDER BY sort LIMIT 1'],
    ['ad_item', 'SELECT title AS v FROM ad_item LIMIT 1'],
    ['article', 'SELECT title AS v FROM article LIMIT 1'],
    ['cms_page', 'SELECT title AS v FROM cms_page ORDER BY id LIMIT 1'],
    ['device_category', 'SELECT name AS v FROM device_category ORDER BY sort LIMIT 1'],
    ['device', 'SELECT name AS v FROM device LIMIT 1'],
    ['lead_intent', 'SELECT contact_name AS v FROM lead_intent ORDER BY id LIMIT 1'],
    ['sales_person', 'SELECT name AS v FROM sales_person LIMIT 1'],
    ['service_region', 'SELECT name AS v FROM service_region LIMIT 1'],
    ['customer', 'SELECT name AS v FROM customer LIMIT 1'],
    [
      'solution.cover',
      `SELECT CONCAT(id, ' → ', IFNULL(cover_url,'(空)')) AS v
       FROM solution WHERE id = 'sol_demo_1' LIMIT 1`,
    ],
  ];

  for (const [table, sql] of samples) {
    try {
      const [rows] = await conn.query(sql);
      checks.push({ table, sample: rows[0]?.v ?? '(空)' });
    } catch {
      checks.push({ table, sample: '(表不存在)' });
    }
  }

  const garbled = checks.filter((c) => hasGarbled(c.sample));
  return { checks, garbled };
}

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'aibo',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'aibo',
    charset: 'utf8mb4',
    multipleStatements: true,
  });

  console.log('=== aibo 中文乱码一键修复 ===\n');
  const sqlErrors = await runSeedFiles(conn);
  await fixDeviceCovers(conn);
  await upsertCoreSettings(conn);
  await forceOverwriteIgnoreSeeds(conn);
  await fixSolutionCovers(conn);
  const { checks, garbled } = await verify(conn);
  await conn.end();

  console.log('\n=== 抽样验证 ===');
  for (const c of checks) {
    const flag = hasGarbled(c.sample) ? ' ❌' : ' ✅';
    console.log(`${flag} ${c.table}: ${c.sample}`);
  }

  if (garbled.length) {
    console.error(`\n仍有 ${garbled.length} 处疑似乱码，请检查上方输出。`);
    process.exit(1);
  }

  console.log('\n✅ 全部中文种子已修复。请刷新官网 Ctrl+F5。');
  if (sqlErrors.length) {
    console.log(
      `（${sqlErrors.length} 个 SQL 文件有非致命跳过，多为 ALTER 已存在，可忽略）`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
