import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  compileRules,
  lintFile,
  loadCopyRules,
  type CopyLintFinding,
} from './lib/copyLintCore.ts';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rulesPath = path.join(root, 'scripts', 'copy-rules.json');
const rules = loadCopyRules(rulesPath);
const compiled = compileRules(rules);

function walkTs(dir: string, acc: string[]): void {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walkTs(full, acc);
    else if (/\.(ts|tsx)$/.test(name)) acc.push(full);
  }
}

function collectFiles(): string[] {
  const out: string[] = [];
  const lessonDir = path.join(root, 'content', 'lessons');
  const practiceDir = path.join(root, 'content', 'practices');
  for (const name of readdirSync(lessonDir)) {
    if (name.endsWith('.md')) out.push(path.join(lessonDir, name));
  }
  for (const name of readdirSync(practiceDir)) {
    if (name.endsWith('.md')) out.push(path.join(practiceDir, name));
  }
  walkTs(path.join(root, 'src', 'content'), out);
  walkTs(path.join(root, 'src', 'pages'), out);
  walkTs(path.join(root, 'src', 'components'), out);
  return [...new Set(out)].sort();
}

async function main(): Promise<void> {
  const files = collectFiles();
  const allFindings: CopyLintFinding[] = [];
  const allAllowed: { file: string; line: number; reason: string }[] = [];

  for (const file of files) {
    const { findings, allowed } = await lintFile(file, root, compiled);
    allFindings.push(...findings);
    allAllowed.push(...allowed);
  }

  for (const a of allAllowed) {
    console.log(`copy-lint-allow honoured: ${a.file}:${a.line} — ${a.reason}`);
  }

  const appFindings = allFindings.filter((f) => !f.file.startsWith('content/lessons/'));
  const lessonFindings = allFindings.filter((f) => f.file.startsWith('content/lessons/'));

  if (lessonFindings.length > 0) {
    for (const f of lessonFindings) {
      console.warn(
        `${f.file}:${f.line}:${f.column} [${f.ruleId}] "${f.match}" (lesson content; see docs/copy-lint-findings.md)`,
      );
    }
    console.warn(`${lessonFindings.length} lesson-file finding(s) listed in docs/copy-lint-findings.md`);
  }

  if (appFindings.length > 0) {
    for (const f of appFindings) {
      console.error(
        `${f.file}:${f.line}:${f.column} [${f.ruleId}] "${f.match}" in: ${f.lineText.trim()}`,
      );
    }
    console.error(`\ncopy:lint failed with ${appFindings.length} app finding(s).`);
    process.exit(1);
  }

  console.log(`copy:lint OK (${files.length} files)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
