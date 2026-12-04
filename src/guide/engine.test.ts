import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { INITIAL_STATE, LESSONS, isCommand, respond, type GuideState } from './engine';
import { compileRules, loadCopyRules } from '../../scripts/lib/copyLintCore';

const words = (s: string) => s.trim().split(/\s+/).length;
const questions = (s: string) => (s.match(/\?/g) ?? []).length;

function walk(inputs: string[], start: GuideState = INITIAL_STATE) {
  let state = start;
  const replies = [];
  for (const i of inputs) {
    const r = respond(state, i);
    replies.push(r);
    state = r.state;
  }
  return { state, replies };
}

describe('simplified lessons', () => {
  it('covers lessons 1 to 50 with three short steps and one question each', () => {
    expect(LESSONS.map((l) => l.n)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    for (const l of LESSONS) {
      expect(l.steps).toHaveLength(3);
      expect(words(l.line)).toBeLessThanOrEqual(24);
      for (const s of l.steps) expect(words(s)).toBeLessThanOrEqual(16);
      expect(questions(l.ask)).toBe(1);
    }
  });

  it('the function ships the same lesson file as the page', () => {
    const a = readFileSync('src/guide/simpleLessons.json', 'utf8');
    const b = readFileSync('supabase/functions/acim-guide/simpleLessons.json', 'utf8');
    expect(b).toBe(a);
  });

  it('makes no outcome promises (copy rules)', () => {
    const rules = compileRules(loadCopyRules('scripts/copy-rules.json'));
    const all = JSON.stringify(LESSONS);
    for (const r of rules) expect(all, r.id).not.toMatch(r.re);
  });
});

describe('guide replies', () => {
  it('keeps every reply short, with at most one question', () => {
    const { replies } = walk([
      'hello',
      'what is a course in miracles?',
      'is it religious?',
      'who are you?',
      'start at lesson 1',
      'done',
      'this feels hard',
      'done',
      'done',
      'a mug, I guess',
      'I am so angry at my brother',
      'tell me more',
      'yes',
      'done',
      'done',
      'done',
      'nothing much happened',
      'blorp',
    ]);
    for (const r of replies) {
      expect(words(r.text), r.text).toBeLessThanOrEqual(60);
      expect(questions(r.text), r.text).toBeLessThanOrEqual(1);
    }
  });

  it('runs a lesson one step at a time and remembers it', () => {
    const { state, replies } = walk(['lesson 5', 'done', 'done', 'done', 'my boss, maybe tiredness too']);
    expect(replies[0].text).toContain('Step 1');
    expect(replies[0].lesson).toMatchObject({ n: 5, step: 1, of: 3 });
    expect(replies[2].text).toContain('Step 3');
    expect(replies[3].state.mode.kind).toBe('reflect');
    expect(replies[4].link?.href).toBe('https://lessons.acim.org/en/chapters/lesson-5');
    expect(state.done).toEqual([5]);
    expect(state.mode.kind).toBe('chat');
  });

  it('offers a lesson that fits a feeling', () => {
    const r = respond(INITIAL_STATE, 'I feel so alone lately');
    expect(r.state.mode).toEqual({ kind: 'offer', lesson: 41 });
    expect(r.chips[0].send).toBe('yes');
  });

  it('suggests from what was said earlier', () => {
    const r = respond(INITIAL_STATE, 'suggest a practice', 'I keep worrying about money');
    expect(r.state.mode).toEqual({ kind: 'offer', lesson: 47 });
  });

  it('continues after the last lesson done', () => {
    const r = respond({ ...INITIAL_STATE, done: [1, 2, 3], current: 3 }, 'continue');
    expect(r.lesson?.n).toBe(4);
  });

  it('does not explain the course twice', () => {
    const { replies } = walk(['what is a course in miracles?', 'what is ACIM?']);
    expect(replies[1].text).not.toBe(replies[0].text);
    expect(replies[1].text.length).toBeLessThan(replies[0].text.length);
  });

  it('answers a crisis with a helpline, not a lesson', () => {
    const r = respond(INITIAL_STATE, 'I want to kill myself');
    expect(r.text).toContain('988');
    expect(r.lesson).toBeUndefined();
  });

  it('refuses lessons past 50 kindly', () => {
    expect(respond(INITIAL_STATE, 'lesson 120').text).toContain('1 to 50');
  });

  it('routes free talk to the model and commands to the engine', () => {
    expect(isCommand(INITIAL_STATE, 'my sister never calls me back')).toBe(false);
    expect(isCommand(INITIAL_STATE, 'lesson 4')).toBe(true);
    expect(isCommand({ ...INITIAL_STATE, mode: { kind: 'step', lesson: 1, step: 0 } }, 'anything')).toBe(true);
  });
});

describe('host questions', () => {
  it('answers every suggested question and answer briefly', async () => {
    const { ASK_ME, HOST_ANSWERS } = await import('./host');
    for (const c of [...ASK_ME, ...HOST_ANSWERS]) {
      const r = respond(INITIAL_STATE, c.send);
      expect(r.text, c.send).not.toMatch(/^Thank you for telling me/);
      expect(words(r.text), c.send).toBeLessThanOrEqual(60);
      expect(questions(r.text), c.send).toBeLessThanOrEqual(1);
    }
  });
});
