import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { canonicalUrlForLesson, VOICE_SECTION_HEADINGS } from './lib/lessonSections.ts';
import { parseLessonMarkdown } from './lib/parseLesson.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lessonsDir = join(root, 'content', 'lessons');
const denylistPath = join(root, 'content', '.denylist.txt');

export type LintResult = { ok: boolean; errors: string[] };

export function lintLessons(
  lessonsRoot = lessonsDir,
  denylistFile = denylistPath,
  requireFifty = true,
): LintResult {
  const errors: string[] = [];
  const files = readdirSync(lessonsRoot)
    .filter((f) => /^lesson-\d+\.md$/.test(f))
    .sort();

  const seen = new Set<number>();

  let denyLines: string[] = [];
  if (existsSync(denylistFile)) {
    denyLines = readFileSync(denylistFile, 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'));
  }

  for (const file of files) {
    const path = join(lessonsRoot, file);
    const source = readFileSync(path, 'utf8');
    let parsed;
    try {
      parsed = parseLessonMarkdown(source);
    } catch (e) {
      errors.push(`${file}: ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }

    const n = parsed.meta.lesson;
    if (n < 1 || n > 50) {
      errors.push(`${file}: lesson number ${n} out of range 1–50`);
    }
    if (seen.has(n)) {
      errors.push(`${file}: duplicate lesson number ${n}`);
    }
    seen.add(n);

    for (const voice of VOICE_SECTION_HEADINGS) {
      if (!parsed.sections[voice]?.trim()) {
        errors.push(`${file}: missing voice section "${voice}"`);
      }
    }

    const expected = canonicalUrlForLesson(n);
    if (parsed.meta.canonical_url !== expected) {
      errors.push(`${file}: canonical_url must be ${expected}, got ${parsed.meta.canonical_url}`);
    }

    for (const line of denyLines) {
      if (source.includes(line)) {
        errors.push(`${file}: contains denied sentence from .denylist.txt`);
      }
    }
  }

  if (requireFifty) {
    for (let i = 1; i <= 50; i++) {
      if (!seen.has(i)) {
        errors.push(`Missing lesson file for lesson ${i}`);
      }
    }
  }

  return { ok: errors.length === 0, errors };
}

const isCli = Boolean(
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url),
);

if (isCli) {
  const result = lintLessons();
  if (!result.ok) {
    for (const err of result.errors) {
      console.error(err);
    }
    process.exit(1);
  }
  console.log('Lint OK: 50 lessons');
}
