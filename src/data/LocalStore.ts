/**
 * LocalStorage-backed LearnerStore (keyed per user id or `anon`).
 * A future SupabaseLearnerStore will replace this module's persistence.
 */
import { readStoredVoice, writeStoredVoice } from '@/lib/lessonVoice';
import type { LearnerStore } from './LearnerStore';
import type {
  LearnerProfile,
  LessonRunState,
  LessonScoreRecord,
  PracticeEntryRecord,
} from './types';

type Persisted = {
  runs: Record<string, LessonRunState>;
  notices: Record<string, string>;
  scores: Record<string, LessonScoreRecord>;
  practiceEntries: PracticeEntryRecord[];
};

const STORAGE_PREFIX = 'acim-learner-v1';

function storageKey(userId: string): string {
  return `${STORAGE_PREFIX}:${userId || 'anon'}`;
}

function readAll(userId: string): Persisted {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return { runs: {}, notices: {}, scores: {}, practiceEntries: [] };
    const parsed = JSON.parse(raw) as Persisted;
    return {
      runs: parsed.runs ?? {},
      notices: parsed.notices ?? {},
      scores: parsed.scores ?? {},
      practiceEntries: parsed.practiceEntries ?? [],
    };
  } catch {
    return { runs: {}, notices: {}, scores: {}, practiceEntries: [] };
  }
}

function writeAll(userId: string, data: Persisted): void {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(data));
  } catch {
    /* private mode */
  }
}

export function createLocalStore(userId: string): LearnerStore {
  const uid = userId || 'anon';

  const load = () => readAll(uid);
  const save = (data: Persisted) => writeAll(uid, data);

  return {
    getProfile(): LearnerProfile {
      return { voice: readStoredVoice() };
    },
    setVoice(voice) {
      writeStoredVoice(voice);
    },

    getRun(lessonNumber) {
      return load().runs[String(lessonNumber)] ?? null;
    },
    saveRun(state) {
      const data = load();
      data.runs[String(state.lessonNumber)] = state;
      save(data);
    },
    clearRun(lessonNumber) {
      const data = load();
      delete data.runs[String(lessonNumber)];
      save(data);
    },

    saveNotice(lessonNumber, text) {
      const data = load();
      data.notices[String(lessonNumber)] = text;
      save(data);
    },
    getNotice(lessonNumber) {
      return load().notices[String(lessonNumber)] ?? null;
    },

    saveScore(record) {
      const data = load();
      data.scores[String(record.lessonNumber)] = record;
      save(data);
    },
    getScore(lessonNumber) {
      return load().scores[String(lessonNumber)] ?? null;
    },

    addPracticeEntry(entry) {
      const data = load();
      data.practiceEntries = [entry, ...data.practiceEntries];
      save(data);
    },
    listPracticeEntries() {
      return load().practiceEntries;
    },
  };
}
