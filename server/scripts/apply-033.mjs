/**
 * 意见反馈关联用户：033_feedback_user_id.sql
 * 用法：node scripts/apply-033.mjs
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
  'ALTER user_id',
  `ALTER TABLE user_feedback
     ADD COLUMN user_id VARCHAR(32) NULL
     COMMENT '小程序用户 id，未登录提交为空'
     AFTER source`
);

await run(
  'KEY idx_fb_user',
  `ALTER TABLE user_feedback ADD KEY idx_fb_user (user_id)`
);

const [cols] = await conn.query("SHOW COLUMNS FROM user_feedback LIKE 'user_id'");
console.log('user_id:', cols.length ? 'exists' : 'missing');

await conn.end();
