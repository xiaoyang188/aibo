/**
 * 注册/更新后台账号（手机号 + 密码）
 * 用法：node scripts/seed-admin.mjs
 */
import { createHash, createCipheriv, randomBytes, scryptSync, randomUUID } from 'crypto';
import mysql from 'mysql2/promise';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: join(__dirname, '../.env') });

const PHONE = process.env.SEED_ADMIN_PHONE || '13631288921';
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'admin123';
const ROLE = process.env.SEED_ADMIN_ROLE || 'admin';

function aesKey() {
  const raw = process.env.AES_KEY || '';
  const buf = Buffer.from(raw, 'utf8');
  if (buf.length === 32) return buf;
  return createHash('sha256').update(raw || 'aibo-dev-aes').digest();
}

function encryptPhone(phone) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', aesKey(), iv);
  const enc = Buffer.concat([cipher.update(phone, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString('base64');
}

function hashPhone(phone) {
  const salt = process.env.AES_KEY || 'aibo';
  return createHash('sha256').update(`${salt}:${phone}`).digest('hex');
}

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function newId(prefix = 'adm') {
  return `${prefix}_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'aibo',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'aibo',
  });

  // 确保 password_hash 列存在
  const [cols] = await conn.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'admin_user' AND COLUMN_NAME = 'password_hash'`,
    [process.env.MYSQL_DATABASE || 'aibo']
  );
  if (!cols.length) {
    await conn.query(
      `ALTER TABLE admin_user
       ADD COLUMN password_hash VARCHAR(255) NULL COMMENT '密码哈希 salt:hash' AFTER phone_hash`
    );
    console.log('已添加列 password_hash');
  }

  const phoneHash = hashPhone(PHONE);
  const passwordHash = hashPassword(PASSWORD);
  const phoneCipher = encryptPhone(PHONE);

  const [rows] = await conn.query(
    'SELECT id FROM admin_user WHERE phone_hash = ? LIMIT 1',
    [phoneHash]
  );

  let userId;
  let action;
  if (rows.length) {
    userId = rows[0].id;
    await conn.query(
      `UPDATE admin_user
       SET password_hash = ?, role = ?, status = 1, phone_cipher = ?, updated_at = NOW()
       WHERE id = ?`,
      [passwordHash, ROLE, phoneCipher, userId]
    );
    action = 'updated';
  } else {
    userId = newId('adm');
    await conn.query(
      `INSERT INTO admin_user (id, phone_cipher, phone_hash, password_hash, role, status)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [userId, phoneCipher, phoneHash, passwordHash, ROLE]
    );
    action = 'created';
  }

  await conn.end();
  console.log(
    JSON.stringify(
      {
        ok: true,
        action,
        userId,
        phone: PHONE,
        role: ROLE,
        password: PASSWORD,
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
