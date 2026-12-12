import { watch } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const targets = [
  join(root, 'packages/catalog/src'),
  join(root, 'apps/api/src'),
  join(root, 'apps/web/src/app'),
];

let timer: ReturnType<typeof setTimeout> | null = null;

function run() {
  const proc = Bun.spawn(['bun', 'scripts/report.ts'], {
    cwd: root,
    stdout: 'inherit',
    stderr: 'inherit',
  });
  return proc.exited;
}

await run();
console.log('report-watch: memantau perubahan sumber, laporan akan dibuat ulang otomatis.');

for (const target of targets) {
  try {
    watch(target, { recursive: true }, () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        run().catch((error) => console.error('report-watch gagal:', error));
      }, 1200);
    });
  } catch {
    console.warn('report-watch: folder belum ada:', target);
  }
}

setInterval(() => {}, 1 << 30);
