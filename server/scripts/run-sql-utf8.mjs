/**
 * @deprecated 请使用 fix-all-utf8.mjs
 * 用法: node scripts/run-sql-utf8.mjs sql/011_web_home_mock_assets.sql
 */
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const r = spawnSync(process.execPath, [join(__dirname, 'fix-all-utf8.mjs')], {
  stdio: 'inherit',
});
process.exit(r.status ?? 1);
