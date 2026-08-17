/**
 * 仅修复 solution / solution_category 中文 ??? 乱码
 *
 * 用法（服务器 D:\aibo\server）：
 *   node scripts/fix-solutions-utf8.mjs
 *
 * 原理：以 utf8mb4 重跑 021（现为 ON DUPLICATE KEY UPDATE，可覆盖旧乱码行）
 */
import fs from 'node:fs';
import mysql from 'mysql2/promise';
import { config } from 'dotenv';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: join(__dirname, '../.env') });

function hasGarbled(text) {
  return text != null && /\?{2,}/.test(String(text));
}

async function main() {
  const sqlPath = join(__dirname, '../sql/021_batch_solutions.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  const conn = await mysql.createConnection({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'aibo',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'aibo',
    charset: 'utf8mb4',
    multipleStatements: true,
  });

  console.log('=== 修复方案中文乱码 ===');
  await conn.query(sql);

  const [rows] = await conn.query(
    `SELECT id, title, summary FROM solution
     WHERE id LIKE 'sol_%' AND id NOT LIKE 'sol_demo_%'
     ORDER BY id`,
  );
  const bad = rows.filter((r) => hasGarbled(r.title) || hasGarbled(r.summary));
  const sample = rows.find((r) => r.id === 'sol_med_01') || rows[0];

  console.log(`共 ${rows.length} 条批次方案，乱码 ${bad.length} 条`);
  console.log('抽样:', sample?.id, sample?.title);

  if (bad.length) {
    console.error('仍有乱码:', bad.slice(0, 5).map((r) => r.id + ':' + r.title));
    await conn.end();
    process.exit(1);
  }

  await conn.end();
  console.log('✅ 方案中文已修复。请 Ctrl+F5 刷新官网。');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
