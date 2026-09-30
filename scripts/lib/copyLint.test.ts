import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import lessonsJson from '../../src/generated/lessons.json' with { type: 'json' };
import { PRE_PRACTICE_BY_VOICE } from '../../src/content/prePractice.ts';
import { RUN_LINE_STRINGS, tandemArriveLine } from '../../src/content/runLines.ts';
import {
  compileRules,
  lintText,
  loadCopyRules,
  rulesPathFromModule,
} from './copyLintCore.ts';

const rules = loadCopyRules(rulesPathFromModule(import.meta.url));
const compiled = compileRules(rules);

describe('copyLintCore', () => {
  it('flags a banned phrase in a fixture line', () => {
    const bad = 'This will help you feel calm today.';
    const { findings } = lintText(bad, 'fixture', compiled);
    expect(findings.length).toBeGreaterThan(0);
    expect(findings[0].ruleId).toBe('will-outcome');
  });

  it('passes when the banned phrase is removed', () => {
    const good = 'This is today\'s practice.';
    const { findings } = lintText(good, 'fixture', compiled);
    expect(findings).toHaveLength(0);
  });

  it('accepts a sentence that says what the lesson does not claim', () => {
    const line = 'The lesson does not say you will feel peace, and it does not ask you to stop caring.';
    expect(lintText(line, 'fixture', compiled).findings).toHaveLength(0);
  });

  it('accepts a student objection in quotes and a question put to the student', () => {
    expect(lintText('- "This will make me anxious." Kind reply: notice, do not police.', 'fixture', compiled).findings).toHaveLength(0);
    expect(lintText('- What did you expect to see before you looked?', 'fixture', compiled).findings).toHaveLength(0);
  });

  it('still flags a promise that follows a negation and a but', () => {
    const line = 'It is not a test, but you will feel calmer after a minute.';
    expect(lintText(line, 'fixture', compiled).findings.length).toBeGreaterThan(0);
  });

  it('still flags a plain promise', () => {
    expect(lintText('Do this and you will feel calm.', 'fixture', compiled).findings.length).toBeGreaterThan(0);
  });

  it('honours copy-lint-allow on the same line', () => {
    const line = 'Did it work? copy-lint-allow: quoted example in test';
    const { findings, allowed } = lintText(line, 'fixture', compiled);
    expect(findings).toHaveLength(0);
    expect(allowed).toHaveLength(1);
  });
});

describe('run and prePractice content', () => {
  it('every prePractice voice line passes copy lint', () => {
    for (const [voice, line] of Object.entries(PRE_PRACTICE_BY_VOICE)) {
      const { findings } = lintText(line, `prePractice:${voice}`, compiled);
      expect(findings, voice).toHaveLength(0);
    }
  });

  it('every runLines string passes copy lint', () => {
    for (const line of RUN_LINE_STRINGS) {
      const { findings } = lintText(line, 'runLines', compiled);
      expect(findings, line).toHaveLength(0);
    }
    const lesson10 = lessonsJson.lessons.find((l) => l.lesson === 10)!;
    const arrive = tandemArriveLine(lesson10);
    const { findings } = lintText(arrive, 'runLines:arrive', compiled);
    expect(findings).toHaveLength(0);
  });
});

describe('copy lint fixture file', () => {
  it('reads the checked fixture', () => {
    const fixture = path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      'fixtures',
      'copy-lint-bad.txt',
    );
    const text = readFileSync(fixture, 'utf8');
    const { findings } = lintText(text, 'fixtures/copy-lint-bad.txt', compiled);
    expect(findings.length).toBeGreaterThan(0);
  });
});
