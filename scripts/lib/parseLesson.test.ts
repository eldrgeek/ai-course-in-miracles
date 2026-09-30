import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lintLessons } from '../lint-lessons.ts';
import { lessonToJson, parseLessonMarkdown } from './parseLesson.ts';

const fixtureDir = join(import.meta.dirname, 'fixtures');

describe('parseLessonMarkdown', () => {
  it('parses lesson 1 from the repo', () => {
    const source = readFileSync(
      join(import.meta.dirname, '../../content/lessons/lesson-01.md'),
      'utf8',
    );
    const parsed = parseLessonMarkdown(source);
    expect(parsed.meta.lesson).toBe(1);
    expect(parsed.sections['Classic voice']).toMatch(/ego/);
    const json = lessonToJson(parsed);
    expect(json.voices.secular).toMatch(/wood and cloth/);
  });

  it('tolerates null optional front matter fields', () => {
    const source = readFileSync(join(fixtureDir, 'minimal-lesson.md'), 'utf8');
    const parsed = parseLessonMarkdown(source);
    expect(parsed.meta.short_practice_per_day).toBeNull();
  });
});

describe('lintLessons', () => {
  it('fails when a voice section is missing', () => {
    const result = lintLessons(
      join(fixtureDir, 'broken'),
      join(fixtureDir, 'empty-denylist.txt'),
      false,
    );
    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.includes('Classic voice'))).toBe(true);
  });
});
