/**
 * 灌入业务演示数据（设备 SKU + 确认线索/客户/订单种子存在）
 * 用法：node scripts/seed-business.mjs
 * 依赖：已执行 sql/001–008，且可用 MYSQL_* 环境变量
 */
import mysql from 'mysql2/promise';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: join(__dirname, '../.env') });

const devices = [
  {
    id: 'dev_hp_m404dn',
    name: 'HP LaserJet Pro M404dn',
    category_id: 'dcat_laser_mono',
    monthly_rent: 299,
    regions: ['深圳', '广州', '东莞'],
  },
  {
    id: 'dev_canon_2625i',
    name: 'Canon imageRUNNER 2625i',
    category_id: 'dcat_mfp_a3',
    monthly_rent: 580,
    regions: ['深圳', '广州', '佛山'],
  },
  {
    id: 'dev_epson_l15158',
    name: 'Epson L15158 喷墨多功能',
    category_id: 'dcat_inkjet_mfp',
    monthly_rent: 199,
    regions: ['深圳', '东莞', '惠州'],
  },
  {
    id: 'dev_ricoh_c3004',
    name: '理光 IMC3004 彩色复合机',
    category_id: 'dcat_laser_color',
    monthly_rent: 880,
    regions: ['广州', '深圳'],
  },
  {
    id: 'dev_kyocera_2554',
    name: '京瓷 TASKalfa 2554ci',
    category_id: 'dcat_high_speed',
    monthly_rent: 1280,
    regions: ['深圳', '上海', '杭州'],
  },
];

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'aibo',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'aibo',
  });

  const summary = { devices: 0, skipped: 0, tables: {} };

  // 设备 SKU（分类须已存在）
  for (const d of devices) {
    const [cats] = await conn.query(
      'SELECT id FROM device_category WHERE id = ? LIMIT 1',
      [d.category_id]
    );
    if (!cats.length) {
      console.warn(`跳过设备 ${d.name}：分类 ${d.category_id} 不存在，请先执行 002_device_tables.sql`);
      summary.skipped += 1;
      continue;
    }
    const [result] = await conn.query(
      `INSERT IGNORE INTO device
        (id, name, category_id, monthly_rent, status, regions_json)
       VALUES (?, ?, ?, ?, 1, CAST(? AS JSON))`,
      [d.id, d.name, d.category_id, d.monthly_rent, JSON.stringify(d.regions)]
    );
    if (result.affectedRows) summary.devices += 1;
    else summary.skipped += 1;
  }

  // 统计各业务表行数，便于确认 SQL 种子是否已导入
  for (const table of [
    'device_category',
    'device',
    'lead_intent',
    'sales_person',
    'service_region',
    'customer',
    'lease_order',
  ]) {
    try {
      const [rows] = await conn.query(
        `SELECT COUNT(1) AS total FROM \`${table}\``
      );
      summary.tables[table] = Number(rows[0]?.total || 0);
    } catch {
      summary.tables[table] = -1;
    }
  }

  await conn.end();

  const emptyCore = ['lead_intent', 'customer', 'lease_order'].filter(
    (t) => summary.tables[t] === 0
  );

  console.log(
    JSON.stringify(
      {
        ok: true,
        devicesInserted: summary.devices,
        devicesSkipped: summary.skipped,
        tableCounts: summary.tables,
        hint:
          emptyCore.length > 0
            ? `以下表为空，请执行对应 SQL 种子：${emptyCore.join(', ')}（003/004）`
            : '业务演示数据就绪；看板仍可用前端 mock，列表应已有样例行',
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
