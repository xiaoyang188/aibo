import fs from 'node:fs';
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

const sql = fs.readFileSync(join(__dirname, '../sql/030_mp_user_lead.sql'), 'utf8');
try {
  await conn.query(sql);
  console.log('030_mp_user_lead.sql applied');
} catch (e) {
  console.log('ALTER result:', e.message);
}

const [cols] = await conn.query(
  "SHOW COLUMNS FROM lead_intent LIKE 'mp_user_id'"
);
console.log('mp_user_id:', cols.length ? 'exists' : 'missing');

await conn.end();
