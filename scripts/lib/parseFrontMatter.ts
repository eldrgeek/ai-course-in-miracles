/** Minimal YAML front matter for lesson files (no external parser). */

export type LessonFrontMatter = {
  lesson: number;
  title: string;
  theme?: string;
  canonical_url: string;
  canonical_title_check?: string;
  short_practice_per_day?: number | null;
  practice_length_minutes?: number | string | null;
  sessions_per_day?: number | null;
  practice_note?: string;
  [key: string]: unknown;
};

function parseScalar(raw: string): unknown {
  const v = raw.trim();
  if (v === '' || v === '~') return null;
  if (v === 'null') return null;
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^-?\d+$/.test(v)) return Number(v);
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    return v.slice(1, -1);
  }
  return v;
}

export function parseFrontMatterYaml(yaml: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const line of yaml.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colon = trimmed.indexOf(':');
    if (colon === -1) continue;
    const key = trimmed.slice(0, colon).trim();
    const value = trimmed.slice(colon + 1).trim();
    out[key] = parseScalar(value);
  }
  return out;
}

export function splitLessonFile(source: string): { frontMatter: string; body: string } {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    throw new Error('Missing YAML front matter delimiters (---)');
  }
  return { frontMatter: match[1], body: match[2] };
}
