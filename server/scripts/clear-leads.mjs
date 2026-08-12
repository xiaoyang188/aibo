/**
 * 清空全部留资线索及关联的转化订单、后台留资通知
 * 用法: node scripts/clear-leads.mjs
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

try {
  await conn.beginTransaction();

  const [orders] = await conn.query(
    'DELETE FROM lease_order WHERE lead_id IS NOT NULL'
  );
  console.log('已删除转化订单:', orders.affectedRows);

  const [notices] = await conn.query(
    "DELETE FROM admin_notice WHERE type = 'lead' OR ref_type = 'lead'"
  );
  console.log('已删除留资通知:', notices.affectedRows);

  const [leads] = await conn.query('DELETE FROM lead_intent');
  console.log('已删除留资线索:', leads.affectedRows);

  await conn.commit();
  console.log('留资线索已全部清空');
} catch (e) {
  await conn.rollback();
  console.error('清空失败:', e.message);
  process.exitCode = 1;
} finally {
  await conn.end();
}
