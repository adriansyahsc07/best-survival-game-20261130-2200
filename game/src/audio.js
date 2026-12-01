// Ember Isle — sound, synthesized in code.
// One clear job: every sound effect from WebAudio oscillators and noise,
// no audio files, so the game stays fully offline and tiny.

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    fireGain: null,
    enabled: false,
  };
  return audio;
}

export function ensureAudio(audio) {
  if (audio.ctx || audio.enabled === false) {
    if (!audio.ctx) return;
  }
  try {
    if (!audio.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audio.ctx = new Ctx();
      audio.enabled = true;
    }
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
  } catch {
    audio.enabled = false;
  }
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (!audio.ctx || audio.muted) return;
  const t0 = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  const gain = audio.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(audio.ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
}

function noiseBurst(audio, dur, vol, lowFreq) {
  if (!audio.ctx || audio.muted) return;
  const t0 = audio.ctx.currentTime;
  const len = Math.floor(audio.ctx.sampleRate * dur);
  const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.ctx.createBufferSource();
  src.buffer = buffer;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq;
  const gain = audio.ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(audio.ctx.destination);
  src.start(t0);
}

export const sfx = {
  chop(audio) {
    noiseBurst(audio, 0.09, 0.25, 900);
    tone(audio, 180, 0.08, 'triangle', 0.18, 90);
  },
  pickup(audio) {
    tone(audio, 660, 0.1, 'sine', 0.16, 990);
  },
  craft(audio) {
    tone(audio, 330, 0.12, 'triangle', 0.18, 440);
    setTimeout(() => tone(audio, 495, 0.14, 'triangle', 0.18, 660), 90);
  },
  eat(audio) {
    noiseBurst(audio, 0.12, 0.2, 600);
  },
  hurt(audio) {
    tone(audio, 140, 0.25, 'sawtooth', 0.22, 60);
    noiseBurst(audio, 0.15, 0.18, 400);
  },
  wolfDie(audio) {
    tone(audio, 320, 0.4, 'sawtooth', 0.16, 70);
  },
  howl(audio) {
    tone(audio, 420, 0.9, 'sine', 0.1, 780);
    setTimeout(() => tone(audio, 780, 0.7, 'sine', 0.07, 520), 350);
  },
  fire(audio) {
    noiseBurst(audio, 0.2, 0.1, 1400);
  },
  dawn(audio) {
    tone(audio, 523, 0.3, 'sine', 0.14);
    setTimeout(() => tone(audio, 659, 0.3, 'sine', 0.14), 160);
    setTimeout(() => tone(audio, 784, 0.5, 'sine', 0.14), 320);
  },
  gameOver(audio) {
    tone(audio, 392, 0.4, 'triangle', 0.18, 370);
    setTimeout(() => tone(audio, 311, 0.5, 'triangle', 0.18, 294), 350);
    setTimeout(() => tone(audio, 233, 0.9, 'triangle', 0.16, 220), 750);
  },
  click(audio) {
    tone(audio, 880, 0.06, 'sine', 0.12);
  },
};

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
