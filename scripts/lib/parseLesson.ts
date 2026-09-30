import {
  LESSON_SECTION_HEADINGS,
  type LessonSectionHeading,
} from './lessonSections.ts';
import {
  parseFrontMatterYaml,
  splitLessonFile,
  type LessonFrontMatter,
} from './parseFrontMatter.ts';

export type LessonSections = Record<LessonSectionHeading, string>;

export type ParsedLesson = {
  meta: LessonFrontMatter;
  sections: LessonSections;
};

function parseSections(body: string): LessonSections {
  const parts = body.split(/^## /m).filter((p) => p.trim().length > 0);
  const sections: Partial<LessonSections> = {};

  for (const part of parts) {
    const nl = part.indexOf('\n');
    if (nl === -1) {
      const heading = part.trim() as LessonSectionHeading;
      sections[heading] = '';
      continue;
    }
    const heading = part.slice(0, nl).trim() as LessonSectionHeading;
    const content = part.slice(nl + 1).trim();
    sections[heading] = content;
  }

  return sections as LessonSections;
}

export function parseLessonMarkdown(source: string): ParsedLesson {
  const { frontMatter, body } = splitLessonFile(source);
  const raw = parseFrontMatterYaml(frontMatter);

  const lesson = raw.lesson;
  const title = raw.title;
  const canonical_url = raw.canonical_url;

  if (typeof lesson !== 'number' || !Number.isInteger(lesson)) {
    throw new Error(`Invalid lesson number: ${String(lesson)}`);
  }
  if (typeof title !== 'string' || !title.trim()) {
    throw new Error('Missing or empty title in front matter');
  }
  if (typeof canonical_url !== 'string' || !canonical_url.trim()) {
    throw new Error('Missing canonical_url in front matter');
  }

  const meta: LessonFrontMatter = {
    ...raw,
    lesson,
    title,
    canonical_url,
  };

  const sections = parseSections(body);

  for (const heading of LESSON_SECTION_HEADINGS) {
    if (!(heading in sections) || sections[heading].trim() === '') {
      throw new Error(`Missing or empty section: ## ${heading}`);
    }
  }

  return { meta, sections };
}

export type LessonJson = {
  lesson: number;
  title: string;
  theme: string | null;
  canonical_url: string;
  canonical_title_check: string | null;
  short_practice_per_day: number | null;
  practice_length_minutes: number | string | null;
  sessions_per_day: number | null;
  practice_note: string | null;
  idea: string;
  voices: {
    classic: string;
    secular: string;
    buddhist: string;
  };
  practiceSteps: string;
  guideQuestions: string;
  studentResistance: string;
  readOriginal: string;
};

export function lessonToJson(parsed: ParsedLesson): LessonJson {
  const { meta, sections } = parsed;
  return {
    lesson: meta.lesson,
    title: meta.title,
    theme: typeof meta.theme === 'string' ? meta.theme : null,
    canonical_url: meta.canonical_url,
    canonical_title_check:
      typeof meta.canonical_title_check === 'string' ? meta.canonical_title_check : null,
    short_practice_per_day:
      typeof meta.short_practice_per_day === 'number' ? meta.short_practice_per_day : null,
    practice_length_minutes:
      meta.practice_length_minutes === null ||
      typeof meta.practice_length_minutes === 'number' ||
      typeof meta.practice_length_minutes === 'string'
        ? (meta.practice_length_minutes as number | string | null)
        : null,
    sessions_per_day: typeof meta.sessions_per_day === 'number' ? meta.sessions_per_day : null,
    practice_note: typeof meta.practice_note === 'string' ? meta.practice_note : null,
    idea: sections['The idea, in our words'],
    voices: {
      classic: sections['Classic voice'],
      secular: sections['Secular voice'],
      buddhist: sections['Buddhist voice'],
    },
    practiceSteps: sections['Practice, step by step'],
    guideQuestions: sections['Questions the guide can ask'],
    studentResistance: sections['Where students resist'],
    readOriginal: sections['Read the original'],
  };
}
