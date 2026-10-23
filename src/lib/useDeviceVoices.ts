import { useEffect, useState } from 'react';
import { listDeviceVoices, synthesisSupported, type DeviceVoice } from './browserSpeech';

/** The device's voices; Chrome loads them after `voiceschanged`. */
export function useDeviceVoices(): DeviceVoice[] {
  const [voices, setVoices] = useState<DeviceVoice[]>(() => listDeviceVoices());
  useEffect(() => {
    if (!synthesisSupported()) return;
    const synth = window.speechSynthesis;
    const update = () => setVoices(listDeviceVoices());
    update();
    synth.addEventListener?.('voiceschanged', update);
    return () => synth.removeEventListener?.('voiceschanged', update);
  }, []);
  return voices;
}
