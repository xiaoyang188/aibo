#!/usr/bin/env node
/**
 * 上线前验库：检查关键表/列是否存在。不执行 DDL。
 *
 * 用法（仓库根目录）：
 *   node scripts/check-sql-tables.mjs
 *
 * 环境变量：MYSQL_HOST MYSQL_PORT MYSQL_USER MYSQL_PASSWORD MYSQL_DATABASE
 * 也可从 server/.env 自动加载（若存在）。
 */
import { createRequire } from 'module';
import { existsSync, readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  const text = readFileSync(path, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    const key = m[1];
    let val = m[2].trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

loadEnvFile(resolve(root, 'server/.env'));

const require = createRequire(resolve(root, 'server/package.json'));
const mysql = require('mysql2/promise');

const REQUIRED_TABLES = [
  'admin_user',
  'mp_user',
  'device',
  'device_category',
  'lead',
  'lease_order',
  'customer',
  'ad_item',
  'solution',
  'article',
  'app_setting',
  'inbox_message',
  'inbox_message_user',
  'admin_notice',
  'mp_cart_item',
];

const REQUIRED_COLUMNS = [
  { table: 'device', column: 'specs_json' },
  { table: 'device', column: 'cover_url' },
  { table: 'ad_item', column: 'video_url' },
  { table: 'ad_item', column: 'video_key' },
  { table: 'solution', column: 'cover_url' },
];

async function main() {
  const host = process.env.MYSQL_HOST || '127.0.0.1';
  const port = Number(process.env.MYSQL_PORT || 3306);
  const user = process.env.MYSQL_USER || 'aibo';
  const password = process.env.MYSQL_PASSWORD || '';
  const database = process.env.MYSQL_DATABASE || 'aibo';

  let conn;
  try {
    conn = await mysql.createConnection({ host, port, user, password, database });
  } catch (e) {
    console.error('无法连接 MySQL:', e.message);
    console.error('请检查 MYSQL_* 或 server/.env');
    process.exit(1);
  }

  const [tables] = await conn.query(
    `SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?`,
    [database]
  );
  const tableSet = new Set(tables.map((r) => r.name));

  const missingTables = REQUIRED_TABLES.filter((t) => !tableSet.has(t));
  const missingCols = [];

  for (const { table, column } of REQUIRED_COLUMNS) {
    if (!tableSet.has(table)) {
      missingCols.push(`${table}.${column} (表不存在)`);
      continue;
    }
    const [cols] = await conn.query(
      `SELECT COLUMN_NAME AS name FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [database, table, column]
    );
    if (!cols.length) missingCols.push(`${table}.${column}`);
  }

  await conn.end();

  console.log(`数据库 ${database}@${host}:${port}`);
  console.log(`已有表 ${tableSet.size} 张`);

  if (!missingTables.length && !missingCols.length) {
    console.log('OK：关键表与列均已存在。');
    process.exit(0);
  }

  if (missingTables.length) {
    console.error('\n缺少表:');
    for (const t of missingTables) console.error(`  - ${t}`);
  }
  if (missingCols.length) {
    console.error('\n缺少列:');
    for (const c of missingCols) console.error(`  - ${c}`);
  }
  console.error('\n请按 server/sql/README.md 顺序执行缺失的 SQL。');
  process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
