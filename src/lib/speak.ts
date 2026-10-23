import { findDeviceVoice } from './browserSpeech';
import { readSpeechPrefs } from './speechPrefs';
import { voiceManager } from './voiceManager';

/** Speak with the student's chosen speaker and rate. Does nothing while muted. */
export function speakWithPrefs(id: string, sentences: string[]): Promise<void> {
  if (readSpeechPrefs().muted) return Promise.resolve();
  // Read per sentence: a speaker or speed change applies from the next sentence.
  return voiceManager.speak(id, sentences, () => {
    const prefs = readSpeechPrefs();
    return { voice: findDeviceVoice(prefs.speakerId), rate: prefs.speechRate };
  });
}
