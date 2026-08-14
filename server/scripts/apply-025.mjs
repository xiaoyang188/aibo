/**
 * 设备参数字段：025_device_specs.sql
 * 用法：node scripts/apply-025.mjs
 */
import mysql from 'mysql2/promise';
import { config } from 'dotenv';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: join(__dirname, '../.env') });

const conn = await mysql.createConnection({
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
});

async function run(label, sql) {
  try {
    await conn.query(sql);
    console.log('OK', label);
  } catch (e) {
    console.log(label + ':', e.message);
  }
}

await run(
  'ALTER specs_json',
  `ALTER TABLE device
     ADD COLUMN specs_json JSON NULL
     COMMENT '参数 [{label,value}]'
     AFTER detail_html`
);

const [cols] = await conn.query("SHOW COLUMNS FROM device LIKE 'specs_json'");
console.log('specs_json:', cols.length ? 'exists' : 'missing');

await conn.end();
