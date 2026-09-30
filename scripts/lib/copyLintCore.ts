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

export function lintLine(
  lineText: string,
  compiled: { id: string; re: RegExp }[],
): { ruleId: string; match: string; column: number }[] {
  const allow = ALLOW_RE.exec(lineText);
  if (allow) return [];

  const hits: { ruleId: string; match: string; column: number }[] = [];
  for (const { id, re } of compiled) {
    re.lastIndex = 0;
    const m = re.exec(lineText);
    if (m && m.index !== undefined) {
      hits.push({ ruleId: id, match: m[0], column: m.index + 1 });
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
