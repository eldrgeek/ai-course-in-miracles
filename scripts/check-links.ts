import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lessonsPath = join(root, 'src', 'generated', 'lessons.json');

const args = process.argv.slice(2);
const all = args.includes('--all');
const delayMs = 400;

type LessonsFile = { lessons: { lesson: number; canonical_url: string }[] };

async function headOrGet(url: string): Promise<number> {
  try {
    const head = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    if (head.ok) return head.status;
    const get = await fetch(url, { method: 'GET', redirect: 'follow' });
    return get.status;
  } catch {
    return 0;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

const data = JSON.parse(readFileSync(lessonsPath, 'utf8')) as LessonsFile;
const pool = all ? data.lessons : data.lessons.slice(0, 3);

let reachable = 0;
for (const lesson of pool) {
  const status = await headOrGet(lesson.canonical_url);
  const ok = status >= 200 && status < 400;
  if (ok) reachable += 1;
  console.log(`Lesson ${lesson.lesson}: ${status} ${lesson.canonical_url}`);
  await sleep(delayMs);
}

console.log(`${reachable} of ${pool.length} reachable`);
if (reachable !== pool.length) {
  process.exit(1);
}
