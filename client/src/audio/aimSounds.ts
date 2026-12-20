import { UserPreferences } from '@shared/types';

export type AimSoundName =
  | 'doorOpen'
  | 'doorSlam'
  | 'imSend'
  | 'imReceive'
  | 'firstIm'
  | 'warn'
  | 'signOn';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function playAimSound(sound: AimSoundName, prefs?: Partial<UserPreferences>): void {
  if (prefs?.soundsEnabled === false) return;
  if ((sound === 'doorOpen' || sound === 'doorSlam') && prefs?.playDoorSounds === false) return;
  if ((sound === 'imSend' || sound === 'imReceive' || sound === 'firstIm') && prefs?.playImSounds === false)
    return;

  const ctx = getCtx();
  if (!ctx) return;

  const vol = Math.max(0.05, Math.min(1, prefs?.volume ?? 0.7));
  const now = ctx.currentTime;

  const master = ctx.createGain();
  master.gain.setValueAtTime(vol * 0.45, now);
  master.connect(ctx.destination);

  switch (sound) {
    case 'doorOpen': {
      // Classic creaky wooden door opening + soft latch click
      const creak = ctx.createOscillator();
      const creakGain = ctx.createGain();
      creak.type = 'sawtooth';
      creak.frequency.setValueAtTime(210, now);
      creak.frequency.exponentialRampToValueAtTime(340, now + 0.14);
      creak.frequency.exponentialRampToValueAtTime(270, now + 0.28);
      creak.frequency.exponentialRampToValueAtTime(420, now + 0.42);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(650, now);
      filter.Q.setValueAtTime(4, now);

      creakGain.gain.setValueAtTime(0.001, now);
      creakGain.gain.linearRampToValueAtTime(0.28, now + 0.05);
      creakGain.gain.linearRampToValueAtTime(0.18, now + 0.25);
      creakGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

      creak.connect(filter);
      filter.connect(creakGain);
      creakGain.connect(master);
      creak.start(now);
      creak.stop(now + 0.47);

      // Gentle welcoming chime at the end
      const chime = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(659.25, now + 0.18);
      chime.frequency.setValueAtTime(880, now + 0.3);
      chimeGain.gain.setValueAtTime(0.001, now + 0.18);
      chimeGain.gain.linearRampToValueAtTime(0.22, now + 0.21);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      chime.connect(chimeGain);
      chimeGain.connect(master);
      chime.start(now + 0.18);
      chime.stop(now + 0.53);
      break;
    }

    case 'doorSlam': {
      // Quick descending creak followed by iconic wooden thud/slam
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 0.22);
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(420, now + 0.06);
      lowpass.frequency.exponentialRampToValueAtTime(90, now + 0.25);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.setValueAtTime(0.9, now + 0.06);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

      noise.connect(lowpass);
      lowpass.connect(noiseGain);
      noiseGain.connect(master);
      noise.start(now + 0.06);

      const thump = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(150, now + 0.06);
      thump.frequency.exponentialRampToValueAtTime(42, now + 0.24);
      thumpGain.gain.setValueAtTime(0.9, now + 0.06);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      thump.connect(thumpGain);
      thumpGain.connect(master);
      thump.start(now + 0.06);
      thump.stop(now + 0.27);
      break;
    }

    case 'imSend': {
      // Crisp, quick outgoing IM "pop-tick"
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.055);
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.08);
      break;
    }

    case 'imReceive': {
      // Classic AIM incoming IM two-tone "ding-boop"
      const notes = [
        { freq: 880, start: 0, dur: 0.09 },
        { freq: 1174.66, start: 0.08, dur: 0.14 },
      ];
      for (const n of notes) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        g.gain.setValueAtTime(0.001, now + n.start);
        g.gain.linearRampToValueAtTime(0.45, now + n.start + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
        osc.connect(g);
        g.connect(master);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.01);
      }
      break;
    }

    case 'firstIm': {
      // Brighter 3-note chime for a brand-new incoming IM conversation
      const notes = [
        { freq: 783.99, start: 0, dur: 0.08 },
        { freq: 1046.5, start: 0.075, dur: 0.09 },
        { freq: 1318.51, start: 0.15, dur: 0.2 },
      ];
      for (const n of notes) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        g.gain.setValueAtTime(0.001, now + n.start);
        g.gain.linearRampToValueAtTime(0.45, now + n.start + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
        osc.connect(g);
        g.connect(master);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.02);
      }
      break;
    }

    case 'warn': {
      // Urgent classic AIM warning double-buzz
      for (let i = 0; i < 2; i++) {
        const start = now + i * 0.2;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(440, start);
        osc.frequency.linearRampToValueAtTime(310, start + 0.14);
        g.gain.setValueAtTime(0.42, start);
        g.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
        osc.connect(g);
        g.connect(master);
        osc.start(start);
        osc.stop(start + 0.16);
      }
      break;
    }

    case 'signOn': {
      // Warm nostalgic sign-on arpeggio
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((f, idx) => {
        const start = now + idx * 0.07;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.32, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
        osc.connect(g);
        g.connect(master);
        osc.start(start);
        osc.stop(start + 0.34);
      });
      break;
    }
  }
}
