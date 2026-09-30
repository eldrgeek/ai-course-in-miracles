import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lessonToJson, parseLessonMarkdown } from './lib/parseLesson.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lessonsDir = join(root, 'content', 'lessons');
const outPath = join(root, 'src', 'generated', 'lessons.json');

const files = readdirSync(lessonsDir)
  .filter((f) => /^lesson-\d+\.md$/.test(f))
  .sort((a, b) => {
    const na = Number(a.match(/lesson-(\d+)/)?.[1] ?? 0);
    const nb = Number(b.match(/lesson-(\d+)/)?.[1] ?? 0);
    return na - nb;
  });

const lessons = files.map((file) => {
  const source = readFileSync(join(lessonsDir, file), 'utf8');
  const parsed = parseLessonMarkdown(source);
  if (parsed.meta.lesson !== Number(file.match(/lesson-(\d+)/)?.[1])) {
    throw new Error(`${file}: front matter lesson does not match filename`);
  }
  return lessonToJson(parsed);
});

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, `${JSON.stringify({ lessons }, null, 2)}\n`, 'utf8');
console.log(`Wrote ${lessons.length} lessons to ${outPath}`);
