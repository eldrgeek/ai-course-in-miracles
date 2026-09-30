import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type CopyRule = { id: string; regex: string; example: string };

export type CopyLintFinding = {
  file: string;
  line: number;
  column: number;
  ruleId: string;
  match: string;
  lineText: string;
};

export type CopyLintResult = {
  findings: CopyLintFinding[];
  allowed: { file: string; line: number; reason: string }[];
};

const ALLOW_RE = /copy-lint-allow:\s*(.+)/;

export function loadCopyRules(rulesPath: string): CopyRule[] {
  const raw = readFileSync(rulesPath, 'utf8');
  const parsed = JSON.parse(raw) as { patterns: CopyRule[] };
  return parsed.patterns;
}

export function compileRules(rules: CopyRule[]): { id: string; re: RegExp }[] {
  return rules.map((r) => ({ id: r.id, re: new RegExp(r.regex, 'i') }));
}

const NEGATION_RE = /\b(?:not|never|no|without|neither|nor|cannot)\b|n['\u2019]t\b/i;

/**
 * A match is an accepted use, not a promise, when the sentence around it says what the lesson does NOT
 * claim ("it does not say you will feel"), when it is the student's own words in quotes, or when it is a
 * question put to the student. Those are the ways the lessons honestly name an expectation in order to
 * set it down. A negation only counts if it sits within 45 characters before the match in the same
 * sentence with no "but" or "and then" between them.
 */
export function isAcceptedUse(lineText: string, index: number, matchLength: number): boolean {
  const before = lineText.slice(0, index);
  const sentenceStart = Math.max(before.lastIndexOf('. '), before.lastIndexOf('! '), before.lastIndexOf('? '), before.lastIndexOf(': '));
  const inSentence = before.slice(sentenceStart + 1);
  const window = inSentence.slice(-45);
  const neg = NEGATION_RE.exec(window);
  if (neg) {
    const between = window.slice(neg.index + neg[0].length);
    if (!/\b(?:but|and then)\b/i.test(between)) return true;
  }
  const quotes = (before.match(/["\u201c\u201d]/g) || []).length;
  if (quotes % 2 === 1) return true;
  const after = lineText.slice(index + matchLength);
  if (/^[^.!]*\?\s*$/.test(after) && !/[.!]/.test(inSentence.trim())) return true;
  return false;
}

export function lintLine(
  lineText: string,
  compiled: { id: string; re: RegExp }[],
): { ruleId: string; match: string; column: number }[] {
  const allow = ALLOW_RE.exec(lineText);
  if (allow) return [];

  const hits: { ruleId: string; match: string; column: number }[] = [];
  for (const { id, re } of compiled) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
    let m: RegExpExecArray | null;
    while ((m = g.exec(lineText)) !== null) {
      if (m[0].length === 0) { g.lastIndex++; continue; }
      if (!isAcceptedUse(lineText, m.index, m[0].length)) {
        hits.push({ ruleId: id, match: m[0], column: m.index + 1 });
        break;
      }
    }
  }
  return hits;
}

export function lintText(
  text: string,
  fileLabel: string,
  compiled: { id: string; re: RegExp }[],
): CopyLintResult {
  const findings: CopyLintFinding[] = [];
  const allowed: { file: string; line: number; reason: string }[] = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((lineText, i) => {
    const allow = ALLOW_RE.exec(lineText);
    if (allow) {
      allowed.push({ file: fileLabel, line: i + 1, reason: allow[1].trim() });
      return;
    }
    for (const hit of lintLine(lineText, compiled)) {
      findings.push({
        file: fileLabel,
        line: i + 1,
        column: hit.column,
        ruleId: hit.ruleId,
        match: hit.match,
        lineText,
      });
    }
  });
  return { findings, allowed };
}

export async function lintFile(
  absPath: string,
  root: string,
  compiled: { id: string; re: RegExp }[],
): Promise<CopyLintResult> {
  const text = await readFile(absPath, 'utf8');
  const rel = path.relative(root, absPath);
  return lintText(text, rel, compiled);
}

export function rulesPathFromModule(metaUrl: string): string {
  const dir = path.dirname(fileURLToPath(metaUrl));
  return path.join(dir, '..', 'copy-rules.json');
}
