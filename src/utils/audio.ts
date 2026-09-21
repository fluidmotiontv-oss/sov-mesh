// Web Audio API Synthesizer for PC Workstation Feedback
let audioCtx: AudioContext | null = null;
let isAudioEnabled = false;

export function setAudioEnabled(enabled: boolean) {
  isAudioEnabled = enabled;
  if (enabled && !audioCtx) {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
      }
    } catch {
      // Audio not supported or blocked
    }
  }
}

export function getAudioEnabled(): boolean {
  return isAudioEnabled;
}

export function playRadioChirp(freq = 880, duration = 0.06, type: OscillatorType = 'sine') {
  if (!isAudioEnabled || !audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, audioCtx.currentTime + duration);

    gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Ignore audio error
  }
}

export function playPacketBurstSound() {
  if (!isAudioEnabled || !audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const baseFreqs = [520, 650, 780, 1040];
    baseFreqs.forEach((freq, idx) => {
      setTimeout(() => {
        playRadioChirp(freq, 0.04, 'triangle');
      }, idx * 35);
    });
  } catch {
    // Ignore audio error
  }
}
