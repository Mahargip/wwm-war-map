export type AudioPromptId =
  | 'alarm'
  | 'ready'
  | 'position'
  | 'time'
  | 'zh_ready';

export const AUDIO_PROMPTS: { id: AudioPromptId; label: string; phrase?: string; lang?: string }[] = [
  { id: 'alarm', label: 'Three-second alarm' },
  { id: 'ready', label: 'Get ready to jungle', phrase: 'Get ready to jungle', lang: 'en-US' },
  { id: 'position', label: 'Get in position to jungle', phrase: 'Get in position to jungle', lang: 'en-US' },
  { id: 'time', label: "It's jungle time", phrase: "It's jungle time", lang: 'en-US' },
  { id: 'zh_ready', label: '準備打野 (Chinese)', phrase: '準備打野', lang: 'zh-TW' },
];

export function playAlarmTone(volume: number): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const gainLevel = Math.max(0.02, Math.min(1, volume / 100)) * 0.25;
    const notes = [880, 1046, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.28;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainLevel, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  } catch {
    // ignore audio block
  }
}

export function playJungleCue(promptId: AudioPromptId, volume: number): void {
  const meta = AUDIO_PROMPTS.find((p) => p.id === promptId);
  if (!meta || promptId === 'alarm' || !('speechSynthesis' in window) || !meta.phrase) {
    playAlarmTone(volume);
    return;
  }
  try {
    playAlarmTone(volume * 0.5);
    const utter = new SpeechSynthesisUtterance(meta.phrase);
    utter.lang = meta.lang ?? 'en-US';
    utter.volume = Math.max(0, Math.min(1, volume / 100));
    utter.rate = 1.0;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  } catch {
    playAlarmTone(volume);
  }
}
