/**
 * 设备头图轮播字段：032_device_gallery.sql
 * 用法：node scripts/apply-032.mjs
 */
import fs from 'fs';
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
  'ALTER gallery_json',
  `ALTER TABLE device
     ADD COLUMN gallery_json JSON NULL
     COMMENT '头图轮播 [{type, key, url, posterKey?, posterUrl?}]'
     AFTER cover_url`
);

await run(
  'backfill from cover',
  `UPDATE device
   SET gallery_json = JSON_ARRAY(
     JSON_OBJECT(
       'type', 'image',
       'key', cover_key,
       'url', cover_url
     )
   )
   WHERE (gallery_json IS NULL OR JSON_LENGTH(gallery_json) = 0)
     AND cover_url IS NOT NULL AND cover_url != ''`
);

const [cols] = await conn.query(
  "SHOW COLUMNS FROM device LIKE 'gallery_json'"
);
console.log('gallery_json:', cols.length ? 'exists' : 'missing');

await conn.end();
