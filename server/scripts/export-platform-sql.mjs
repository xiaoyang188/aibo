/**
 * 导出「脆弱 SQL 导入器」兼容的 dump：
 * - mysqldump --skip-comments / --compact / --set-gtid-purged=OFF
 * - 将字符串字面量内的 `--` / `/*` 改写为 CHAR(...)，避免对方注释正则误删引号
 *
 * 用法（在 server 目录）：
 *   node scripts/export-platform-sql.mjs
 *   node scripts/export-platform-sql.mjs ../aibo-platform.sql
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: join(__dirname, '../.env') });

const host = process.env.MYSQL_HOST || '127.0.0.1';
const port = process.env.MYSQL_PORT || '3306';
const user = process.env.MYSQL_USER || 'aibo';
const password = process.env.MYSQL_PASSWORD || '';
const database = process.env.MYSQL_DATABASE || 'aibo';

const stamp = new Date()
  .toISOString()
  .replace(/[-:TZ.]/g, '')
  .slice(0, 14);
const outArg = process.argv[2];
const outPath = path.resolve(
  outArg || join(__dirname, `../../aibo-platform-${stamp}.sql`),
);

const dumpCandidates = [
  process.env.MYSQLDUMP_PATH,
  'C:\\Program Files\\MySQL\\MySQL Server 26.7\\bin\\mysqldump.exe',
  'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysqldump.exe',
  'mysqldump',
].filter(Boolean);

function findMysqldump() {
  for (const c of dumpCandidates) {
    if (c === 'mysqldump') return c;
    if (fs.existsSync(c)) return c;
  }
  return 'mysqldump';
}

/**
 * 仅改写 SQL 单引号字符串内的危险序列；注释/标识符不动。
 * 'a--b'  -> CONCAT('a', CHAR(45,45), 'b')
 * 'a/*b'  -> CONCAT('a', CHAR(47,42), 'b')
 */
function neutralizeStringLiterals(sql) {
  let out = '';
  let i = 0;
  let replacedDash = 0;
  let replacedSlash = 0;

  while (i < sql.length) {
    const c = sql[i];
    if (c !== "'") {
      out += c;
      i++;
      continue;
    }

    // 解析一个完整字符串字面量（含转义 '' 与 \\）
    let j = i + 1;
    let raw = '';
    while (j < sql.length) {
      const ch = sql[j];
      if (ch === '\\' && j + 1 < sql.length) {
        raw += ch + sql[j + 1];
        j += 2;
        continue;
      }
      if (ch === "'" && sql[j + 1] === "'") {
        raw += "''";
        j += 2;
        continue;
      }
      if (ch === "'") break;
      raw += ch;
      j++;
    }
    if (j >= sql.length) {
      out += sql.slice(i);
      break;
    }

    if (!raw.includes('--') && !raw.includes('/*')) {
      out += "'" + raw + "'";
      i = j + 1;
      continue;
    }

    // 按 -- 与 /* 切开，用 CHAR 拼接，保证 dump 文本中不再出现这两段
    const parts = [];
    let buf = '';
    for (let k = 0; k < raw.length; k++) {
      if (raw[k] === '-' && raw[k + 1] === '-') {
        if (buf) parts.push({ t: 's', v: buf });
        parts.push({ t: 'dash' });
        buf = '';
        replacedDash++;
        k++;
        continue;
      }
      if (raw[k] === '/' && raw[k + 1] === '*') {
        if (buf) parts.push({ t: 's', v: buf });
        parts.push({ t: 'slash' });
        buf = '';
        replacedSlash++;
        k++;
        continue;
      }
      buf += raw[k];
    }
    if (buf) parts.push({ t: 's', v: buf });

    if (parts.length === 1 && parts[0].t === 's') {
      out += "'" + parts[0].v + "'";
    } else {
      const args = parts
        .map((p) => {
          if (p.t === 'dash') return 'CHAR(45,45)';
          if (p.t === 'slash') return 'CHAR(47,42)';
          return "'" + p.v + "'";
        })
        .join(', ');
      out += `CONCAT(${args})`;
    }
    i = j + 1;
  }

  return { sql: out, replacedDash, replacedSlash };
}

/** 去掉 mysqldump 条件注释（含后面的 ;），避免残留空语句 */
function stripMysqlConditionalComments(sql) {
  // /*!40101 ... */; 或 /* ... */
  return sql.replace(/\/\*[\s\S]*?\*\/\s*;?/g, '');
}

const mysqldump = findMysqldump();
const args = [
  `-h${host}`,
  `-P${port}`,
  `-u${user}`,
  `-p${password}`,
  '--default-character-set=utf8mb4',
  '--single-transaction',
  '--skip-comments',
  '--compact',
  '--set-gtid-purged=OFF',
  '--skip-add-locks',
  '--skip-disable-keys',
  '--skip-set-charset',
  database,
];

console.log(`mysqldump -> raw buffer (${database})`);
const raw = spawnSync(mysqldump, args, {
  encoding: 'buffer',
  maxBuffer: 256 * 1024 * 1024,
});
if (raw.status !== 0) {
  console.error(raw.stderr?.toString('utf8') || 'mysqldump failed');
  process.exit(1);
}

let text = raw.stdout.toString('utf8');
if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);

const beforeCreate = (text.match(/CREATE TABLE/gi) || []).length;
const { sql: neutralized, replacedDash, replacedSlash } =
  neutralizeStringLiterals(text);
// 字符串内危险序列已改写，再剥 mysqldump 条件注释（含尾部 ;）
let finalSql = stripMysqlConditionalComments(neutralized);

// 统一换行，便于对方切分
finalSql = finalSql.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
if (!finalSql.endsWith('\n')) finalSql += '\n';

// 故意不用 -- / /* 注释：对方导入器会用脆弱正则剥注释，可能误伤后续语句
const header = ['SET NAMES utf8mb4;', 'SET FOREIGN_KEY_CHECKS=0;', ''].join(
  '\n',
);
const footer = ['', 'SET FOREIGN_KEY_CHECKS=1;', ''].join('\n');
let body = header + finalSql + footer;

body = body
  .split('\n')
  .map((line) => line.replace(/\r/g, ''))
  .filter((line) => !/^\s*--/.test(line))
  .filter((line) => !/^\s*;?\s*$/.test(line)) // 空行、裸分号
  .join('\n')
  .replace(/;\s*;+/g, ';')
  .replace(/\n{3,}/g, '\n\n');

if (!body.endsWith('\n')) body += '\n';

fs.writeFileSync(outPath, body, { encoding: 'utf8' });

const afterCreate = (body.match(/CREATE TABLE/gi) || []).length;
const stillDashInStrings = (() => {
  // 粗检：INSERT 行里是否还残留未处理的 --（不含行首我们自己写的 header 注释）
  const lines = body.split('\n').filter((l) => !l.startsWith('--'));
  return lines.filter((l) => /'[^']*--[^']*'/.test(l)).length;
})();

console.log(`OK: ${outPath}`);
console.log(`size: ${Buffer.byteLength(body, 'utf8')} bytes`);
console.log(`CREATE TABLE: ${beforeCreate} -> ${afterCreate}`);
console.log(`neutralized -- : ${replacedDash}, /* : ${replacedSlash}`);
console.log(`suspicious quoted -- lines left: ${stillDashInStrings}`);
