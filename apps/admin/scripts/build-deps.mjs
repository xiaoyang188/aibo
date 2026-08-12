/**
 * 按依赖顺序构建 workspace 内部包（生产构建前必须执行）。
 * pnpm -r run build 并行时部分包 dist 可能未生成，故逐个串行构建。
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const packages = [
  'packages/@core/base/design',
  'packages/@core/base/shared',
  'packages/@core/base/icons',
  'packages/@core/base/typings',
  'packages/@core/composables',
  'packages/@core/ui-kit/form-ui',
  'packages/@core/ui-kit/menu-ui',
  'packages/@core/ui-kit/layout-ui',
  'packages/@core/ui-kit/popup-ui',
  'packages/@core/ui-kit/tabs-ui',
];

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: true });
  if (r.status !== 0) {
    process.exit(r.status ?? 1);
  }
}

for (const rel of packages) {
  const dir = join(root, rel);
  if (!existsSync(dir)) {
    console.error(`[build-deps] missing: ${rel}`);
    process.exit(1);
  }
  console.log(`\n[build-deps] >>> ${rel}`);
  if (rel.endsWith('/design')) {
    run('pnpm', ['vite', 'build'], dir);
  } else {
    run('pnpm', ['unbuild'], dir);
  }
}

console.log('\n[build-deps] done');
