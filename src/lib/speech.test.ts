import { describe, expect, it } from 'vitest';
import { buildScript, splitSentences } from './speechText';
import { clampRate, DEFAULT_SPEECH_PREFS, parseSpeechPrefs } from './speechPrefs';

describe('splitSentences', () => {
  it('splits on sentence ends and keeps closing quotes with their sentence', () => {
    expect(splitSentences('Look around. What do you see? "Nothing," you say. Fine!')).toEqual([
      'Look around.',
      'What do you see?',
      '"Nothing," you say.',
      'Fine!',
    ]);
  });

  it('does not split after common abbreviations', () => {
    expect(splitSentences('Use any object, e.g. a cup. Then stop.')).toEqual([
      'Use any object, e.g. a cup.',
      'Then stop.',
    ]);
  });

  it('keeps text with no end mark and ignores empty input', () => {
    expect(splitSentences('  Nothing I see means anything ')).toEqual(['Nothing I see means anything']);
    expect(splitSentences('   ')).toEqual([]);
  });
});

describe('buildScript', () => {
  it('numbers sentences across blocks so captions can find their place', () => {
    const s = buildScript([
      { key: 'a', text: 'One. Two.' },
      { key: 'b', text: 'Three.' },
    ]);
    expect(s.sentences).toEqual(['One.', 'Two.', 'Three.']);
    expect(s.blocks.map((b) => [b.key, b.offset])).toEqual([
      ['a', 0],
      ['b', 2],
    ]);
  });
});

describe('speech prefs', () => {
  it('defaults to read-aloud off, device voice, mic off, not muted', () => {
    expect(parseSpeechPrefs(null)).toEqual(DEFAULT_SPEECH_PREFS);
    expect(DEFAULT_SPEECH_PREFS.readAloud).toBe(false);
    expect(DEFAULT_SPEECH_PREFS.micEnabled).toBe(false);
  });

  it('survives bad storage and clamps the rate to 0.8–1.3', () => {
    expect(parseSpeechPrefs('{not json')).toEqual(DEFAULT_SPEECH_PREFS);
    expect(parseSpeechPrefs(JSON.stringify({ speechRate: 4, speakerId: 'x', readAloud: 'yes' }))).toEqual({
      ...DEFAULT_SPEECH_PREFS,
      speechRate: 1.3,
      speakerId: 'x',
    });
    expect(clampRate(0.2)).toBe(0.8);
    expect(clampRate(Number.NaN)).toBe(1);
  });
});
