import { useState } from 'react';
import type { PracticeNoticeTag } from '@/data/types';

const NOTICE_TAGS: { id: PracticeNoticeTag; label: string }[] = [
  { id: 'calmer', label: 'Calmer' },
  { id: 'more-stirred', label: 'More stirred up' },
  { id: 'no-change', label: 'No change I could see' },
  { id: 'something-else', label: 'Something else' },
  { id: 'cant-tell', label: "Can't tell yet" },
];

export type PracticeEntryDraft = {
  whatHappened: string;
  situationTag: string;
  noticedText: string;
  noticeTags: PracticeNoticeTag[];
};

type Props = {
  lessonNumber: number;
  onSave: (draft: PracticeEntryDraft) => void;
  savedMessage?: string;
};

export default function PracticeEntryForm({ lessonNumber, onSave, savedMessage }: Props) {
  const [whatHappened, setWhatHappened] = useState('');
  const [situationTag, setSituationTag] = useState('');
  const [noticedText, setNoticedText] = useState('');
  const [tags, setTags] = useState<PracticeNoticeTag[]>([]);

  const toggleTag = (id: PracticeNoticeTag) => {
    setTags((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  };

  return (
    <form
      className="lesson-run__practice-form"
      data-testid="practice-entry-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ whatHappened, situationTag, noticedText, noticeTags: tags });
      }}
    >
      <p className="lesson-run__hint">Lesson {lessonNumber}. What happened?</p>
      <label className="lesson-run__field">
        <span className="lesson-run__field-label">What happened?</span>
        <textarea
          value={whatHappened}
          onChange={(e) => setWhatHappened(e.target.value)}
          rows={3}
          data-testid="practice-entry-what"
        />
      </label>
      <label className="lesson-run__field">
        <span className="lesson-run__field-label">Situation tag (optional)</span>
        <input
          type="text"
          value={situationTag}
          onChange={(e) => setSituationTag(e.target.value)}
          data-testid="practice-entry-situation"
        />
      </label>
      <label className="lesson-run__field">
        <span className="lesson-run__field-label">What I noticed</span>
        <textarea
          value={noticedText}
          onChange={(e) => setNoticedText(e.target.value)}
          rows={2}
          data-testid="practice-entry-noticed"
        />
      </label>
      <div className="lesson-run__tag-row" role="group" aria-label="What I noticed tags">
        {NOTICE_TAGS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`lesson-run__tag${tags.includes(t.id) ? ' lesson-run__tag--on' : ''}`}
            aria-pressed={tags.includes(t.id)}
            onClick={() => toggleTag(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <button type="submit" className="lesson-run__btn lesson-run__btn--primary" data-testid="practice-entry-save">
        Save entry
      </button>
      {savedMessage ? (
        <p className="lesson-run__saved" data-testid="practice-entry-saved">{savedMessage}</p>
      ) : null}
    </form>
  );
}
