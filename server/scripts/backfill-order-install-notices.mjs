/**
 * 为已装机但缺少「已装机」站内信的订单补发通知
 * node server/scripts/backfill-order-install-notices.mjs
 */
import mysql from 'mysql2/promise';
import { randomBytes } from 'crypto';
import { config } from 'dotenv';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: join(__dirname, '../.env') });

function newId(prefix) {
  return `${prefix}_${randomBytes(8).toString('hex')}`;
}

const conn = await mysql.createConnection({
  host: process.env.MYSQL_HOST || '127.0.0.1',
  user: process.env.MYSQL_USER || 'aibo',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'aibo',
});

const [rows] = await conn.query(
  `SELECT o.id, o.code, o.install_qty, l.mp_user_id
   FROM lease_order o
   INNER JOIN lead_intent l ON l.id = o.lead_id
   WHERE o.status IN ('fulfilling', 'done')
     AND l.mp_user_id IS NOT NULL AND l.mp_user_id != ''
     AND NOT EXISTS (
       SELECT 1 FROM inbox_message m
       WHERE m.ref_type = 'order' AND m.ref_id = o.id
         AND m.title LIKE '%已装机%' AND m.status = 'sent'
     )`
);

let created = 0;
for (const row of rows) {
  const qty = Number(row.install_qty) || 0;
  const qtyText = qty > 0 ? `（共 ${qty} 台）` : '';
  const title = `订单 ${row.code} 已装机`;
  const content = `装机完成${qtyText}，可在「我的订单」查看装机凭证与商务联系电话。`;
  const id = newId('msg');
  await conn.execute(
    `INSERT INTO inbox_message
       (id, title, audience, category, content, status, sent_at,
        target_user_id, ref_type, ref_id)
     VALUES (?, ?, 'user', 'order', ?, 'sent', NOW(), ?, 'order', ?)`,
    [id, title, content, row.mp_user_id, row.id]
  );
  created += 1;
  console.log(`+ ${title} -> ${row.mp_user_id}`);
}

console.log(`done, created ${created} notice(s)`);
await conn.end();
