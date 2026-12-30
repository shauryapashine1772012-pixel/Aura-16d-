import type { CoverMotif } from '../types/audio';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Deterministic PRNG for consistent musical textures (rain, air, soft percussion).
 */
function makeRng(seedInput: number): () => number {
  let seed = seedInput >>> 0;
  return () => {
    seed += 0x6d2b79f5;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addPadChord(
  left: Float32Array,
  right: Float32Array,
  sr: number,
  startSec: number,
  durSec: number,
  notes: number[],
  gain: number,
  detuneCents = 7,
) {
  const start = Math.floor(startSec * sr);
  const len = Math.floor(durSec * sr);
  const end = Math.min(left.length, start + len);
  const attack = Math.max(1, Math.floor(sr * Math.min(0.9, durSec * 0.25)));
  const release = Math.max(1, Math.floor(sr * Math.min(1.4, durSec * 0.35)));
  const detuneRatio = Math.pow(2, detuneCents / 1200);

  for (let nIdx = 0; nIdx < notes.length; nIdx++) {
    const freq = midiToFreq(notes[nIdx]);
    const wL = (2 * Math.PI * freq) / sr;
    const wR = (2 * Math.PI * freq * detuneRatio) / sr;
    const wSub = (2 * Math.PI * freq * 0.5) / sr;
    const noteGain = gain / notes.length;
    const phaseOff = nIdx * 1.13;

    for (let i = start; i < end; i++) {
      const local = i - start;
      let env = 1;
      if (local < attack) env = local / attack;
      else if (local > len - release) env = Math.max(0, (len - local) / release);
      const smooth = env * env * (3 - 2 * env);

      const sL =
        Math.sin(wL * local + phaseOff) * 0.65 +
        Math.sin(wL * 2 * local + phaseOff) * 0.16 +
        Math.sin(wSub * local) * 0.19;
      const sR =
        Math.sin(wR * local + phaseOff + 0.4) * 0.65 +
        Math.sin(wR * 2 * local + phaseOff + 0.2) * 0.16 +
        Math.sin(wSub * local + 0.1) * 0.19;

      left[i] += sL * smooth * noteGain;
      right[i] += sR * smooth * noteGain;
    }
  }
}

function addPluck(
  left: Float32Array,
  right: Float32Array,
  sr: number,
  startSec: number,
  midi: number,
  gain: number,
  decaySec: number,
  pan: number,
) {
  const start = Math.floor(startSec * sr);
  const len = Math.floor(decaySec * sr);
  const end = Math.min(left.length, start + len);
  const freq = midiToFreq(midi);
  const w = (2 * Math.PI * freq) / sr;
  const gL = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const gR = gain * Math.sin(((pan + 1) * Math.PI) / 4);

  for (let i = start; i < end; i++) {
    const local = i - start;
    const t = local / sr;
    const attack = Math.min(1, local / Math.max(1, sr * 0.008));
    const env = attack * Math.exp((-t * 4.2) / Math.max(0.15, decaySec));
    const bright = Math.exp(-t * 8.0);
    const sig =
      Math.sin(w * local) * 0.72 +
      Math.sin(w * 2 * local) * 0.24 * bright +
      Math.sin(w * 3 * local) * 0.1 * bright * bright;
    left[i] += sig * env * gL;
    right[i] += sig * env * gR;
  }
}

function addBassNote(
  left: Float32Array,
  right: Float32Array,
  sr: number,
  startSec: number,
  durSec: number,
  midi: number,
  gain: number,
) {
  const start = Math.floor(startSec * sr);
  const len = Math.floor(durSec * sr);
  const end = Math.min(left.length, start + len);
  const w = (2 * Math.PI * midiToFreq(midi)) / sr;
  const atk = Math.max(1, Math.floor(sr * 0.025));
  const rel = Math.max(1, Math.floor(sr * 0.18));

  for (let i = start; i < end; i++) {
    const local = i - start;
    let env = 1;
    if (local < atk) env = local / atk;
    else if (local > len - rel) env = Math.max(0, (len - local) / rel);
    const sig = (Math.sin(w * local) * 0.8 + Math.sin(w * 2 * local) * 0.2) * env * gain;
    left[i] += sig;
    right[i] += sig;
  }
}

function addKick(
  left: Float32Array,
  right: Float32Array,
  sr: number,
  startSec: number,
  gain: number,
  baseFreq = 52,
) {
  const start = Math.floor(startSec * sr);
  const len = Math.floor(0.28 * sr);
  const end = Math.min(left.length, start + len);
  let phase = 0;

  for (let i = start; i < end; i++) {
    const t = (i - start) / sr;
    const freq = baseFreq + 95 * Math.exp(-t * 28);
    phase += (2 * Math.PI * freq) / sr;
    const env = Math.exp(-t * 11.5);
    const sig = Math.sin(phase) * env * gain;
    left[i] += sig;
    right[i] += sig;
  }
}

function addSoftHat(
  left: Float32Array,
  right: Float32Array,
  sr: number,
  startSec: number,
  gain: number,
  rng: () => number,
  pan = 0.2,
) {
  const start = Math.floor(startSec * sr);
  const len = Math.floor(0.06 * sr);
  const end = Math.min(left.length, start + len);
  let prev = 0;
  const gL = gain * (1 - Math.max(0, pan) * 0.5);
  const gR = gain * (1 + Math.min(0, pan) * 0.5);

  for (let i = start; i < end; i++) {
    const t = (i - start) / sr;
    const env = Math.exp(-t * 68);
    const noise = rng() * 2 - 1;
    const hp = noise - prev * 0.92;
    prev = noise;
    left[i] += hp * env * gL;
    right[i] += hp * env * gR;
  }
}

function addRainAmbience(
  left: Float32Array,
  right: Float32Array,
  sr: number,
  gain: number,
  rng: () => number,
) {
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < left.length; i++) {
    const nL = rng() * 2 - 1;
    const nR = rng() * 2 - 1;
    lpL = lpL + 0.14 * (nL - lpL);
    lpR = lpR + 0.14 * (nR - lpR);
    const swell = 0.8 + 0.2 * Math.sin((2 * Math.PI * i) / (sr * 12));
    left[i] += lpL * gain * swell;
    right[i] += lpR * gain * swell;
  }
}

function normalizeStereo(left: Float32Array, right: Float32Array, targetPeak = 0.82) {
  let peak = 0;
  for (let i = 0; i < left.length; i++) {
    const a = Math.abs(left[i]);
    const b = Math.abs(right[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  if (peak < 0.001) return;
  const scale = targetPeak / peak;
  const fadeSamples = Math.min(Math.floor(left.length * 0.02), 2048);
  for (let i = 0; i < left.length; i++) {
    let fade = 1;
    if (i < fadeSamples) fade = i / fadeSamples;
    else if (i > left.length - fadeSamples) fade = (left.length - i) / fadeSamples;
    left[i] *= scale * fade;
    right[i] *= scale * fade;
  }
}

/**
 * Generates a rich, melodic 48-second stereo AudioBuffer for built-in tracks.
 * Memoized on the provided sample rate to stay fast on repeat plays.
 */
const bufferCache = new Map<string, AudioBuffer>();

export function synthesizeTrackBuffer(
  ctx: BaseAudioContext,
  motif: CoverMotif,
  durationSec = 48,
): AudioBuffer {
  const key = `${motif}_${ctx.sampleRate}_${durationSec}`;
  const cached = bufferCache.get(key);
  if (cached) return cached;

  const sr = ctx.sampleRate;
  const length = Math.floor(sr * durationSec);
  const buffer = ctx.createBuffer(2, length, sr);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  if (motif === 'monsoon') {
    const rng = makeRng(101);
    addRainAmbience(left, right, sr, 0.14, rng);
    const chords = [
      [50, 57, 60, 64, 67], // Dm9
      [48, 55, 59, 62, 64], // Cmaj9
      [46, 53, 57, 60, 64], // Bbmaj9
      [45, 52, 55, 60, 64], // Am7
    ];
    const beat = 60 / 78;
    const melody = [74, 72, 69, 67, 69, 72, 76, 74];
    for (let t = 0; t < durationSec; t += 6) {
      const idx = Math.floor(t / 6) % chords.length;
      const chord = chords[idx];
      addPadChord(left, right, sr, t, 6.2, chord, 0.34, 8);
      addBassNote(left, right, sr, t, 5.6, chord[0] - 12, 0.28);
    }
    for (let b = 0; b < Math.floor(durationSec / beat); b++) {
      const t = b * beat;
      if (b % 4 === 0 || b % 4 === 2.5) addKick(left, right, sr, t, 0.26, 48);
      if (b % 2 === 1) addSoftHat(left, right, sr, t, 0.12, rng, (b % 4 === 1 ? -0.35 : 0.35));
      if (b % 2 === 0 && b >= 4) {
        const note = melody[(b / 2) % melody.length];
        addPluck(left, right, sr, t, note, 0.16, 1.9, Math.sin(b * 0.7) * 0.5);
      }
    }
  } else if (motif === 'raga') {
    const rng = makeRng(202);
    // Warm Tanpura drone (C2, G2, C3, C3)
    const droneNotes = [48, 55, 60];
    for (let t = 0; t < durationSec; t += 4) {
      addPadChord(left, right, sr, t, 4.6, droneNotes, 0.22, 4);
      addPluck(left, right, sr, t + 0.0, 55, 0.14, 2.8, -0.25);
      addPluck(left, right, sr, t + 1.0, 60, 0.12, 2.8, 0.1);
      addPluck(left, right, sr, t + 2.0, 60, 0.11, 2.8, 0.25);
      addPluck(left, right, sr, t + 3.0, 48, 0.16, 3.0, 0);
    }
    // Raag Yaman scale (C, D, E, F#, G, A, B)
    const yaman = [64, 66, 67, 69, 71, 72, 74, 76, 78, 79];
    const phrase = [0, 1, 2, 4, 3, 2, 1, 4, 5, 4, 2, 0, 2, 4, 6, 7, 5, 4, 2, 1];
    const beat = 60 / 72;
    for (let i = 0; i < Math.floor(durationSec / (beat * 0.75)); i++) {
      const t = i * beat * 0.75 + 0.5;
      if (t >= durationSec - 1) break;
      const deg = phrase[i % phrase.length];
      const swingPan = Math.sin(i * 0.55) * 0.55;
      const note = yaman[deg % yaman.length] + (i % 16 >= 12 ? 12 : 0);
      if (i % 5 !== 4) {
        addPluck(left, right, sr, t, note, 0.2, 1.85, swingPan);
      }
      if (i % 4 === 0) addKick(left, right, sr, t, 0.22, 62);
      if (i % 4 === 2) addSoftHat(left, right, sr, t, 0.08, rng, -0.3);
    }
  } else if (motif === 'orbital') {
    const rng = makeRng(303);
    const beat = 60 / 108;
    const prog = [
      [45, 52, 57, 60], // Am
      [41, 48, 53, 57], // F
      [48, 55, 60, 64], // C
      [43, 50, 55, 59], // G
    ];
    for (let bar = 0; bar < durationSec / (beat * 8); bar++) {
      const barStart = bar * beat * 8;
      const chord = prog[bar % prog.length];
      addPadChord(left, right, sr, barStart, beat * 8.2, chord, 0.28, 9);
      for (let step = 0; step < 16; step++) {
        const t = barStart + step * (beat * 0.5);
        if (t >= durationSec) break;
        const arpNote = chord[step % chord.length] + 12;
        addPluck(left, right, sr, t, arpNote, 0.14, 0.55, Math.sin(step * 0.8) * 0.65);
        if (step % 4 === 0) {
          addKick(left, right, sr, t, 0.34, 48);
          addBassNote(left, right, sr, t, beat * 0.9, chord[0] - 12, 0.25);
        }
        if (step % 2 === 1) addSoftHat(left, right, sr, t, 0.11, rng, step % 4 === 1 ? -0.4 : 0.4);
      }
    }
  } else if (motif === 'horizon') {
    const rng = makeRng(404);
    addRainAmbience(left, right, sr, 0.06, rng);
    const chords = [
      [53, 57, 60, 64, 67], // Fmaj9
      [50, 57, 60, 64, 69], // Dm9
      [46, 53, 57, 62, 65], // Bbmaj9
      [48, 55, 60, 62, 67], // C9sus4
    ];
    for (let i = 0; i < durationSec / 8; i++) {
      const start = i * 8;
      const chord = chords[i % chords.length];
      addPadChord(left, right, sr, start, 8.8, chord, 0.36, 11);
      addBassNote(left, right, sr, start, 7.6, chord[0] - 12, 0.22);
      addPluck(left, right, sr, start + 1.5, chord[3] + 12, 0.13, 3.4, -0.45);
      addPluck(left, right, sr, start + 4.2, chord[4] + 12, 0.12, 3.2, 0.45);
      addPluck(left, right, sr, start + 6.3, chord[2] + 12, 0.1, 2.8, 0.1);
    }
  } else {
    // Analog Pulse
    const rng = makeRng(505);
    const beat = 60 / 118;
    const prog = [
      [40, 47, 52, 55, 59], // Em9
      [48, 52, 55, 59, 62], // Cmaj9
      [45, 52, 55, 57, 60], // Am9
      [43, 50, 55, 59, 62], // Gmaj7
    ];
    for (let bar = 0; bar < durationSec / (beat * 8); bar++) {
      const barStart = bar * beat * 8;
      const chord = prog[bar % prog.length];
      addPadChord(left, right, sr, barStart, beat * 7.8, chord, 0.26, 6);
      for (let step = 0; step < 16; step++) {
        const t = barStart + step * (beat * 0.5);
        if (t >= durationSec) break;
        if (step % 4 === 0) addKick(left, right, sr, t, 0.38, 46);
        if (step % 2 === 1) addSoftHat(left, right, sr, t, 0.13, rng, step % 4 === 1 ? -0.5 : 0.5);
        if (step % 2 === 0) {
          addBassNote(left, right, sr, t, beat * 0.42, chord[0] - 12 + (step === 14 ? 3 : 0), 0.26);
        }
        if (step === 0 || step === 6 || step === 12) {
          const note = chord[2 + (step % 3)] + 12;
          addPluck(left, right, sr, t, note, 0.16, 0.85, step === 6 ? 0.5 : -0.4);
        }
      }
    }
  }

  normalizeStereo(left, right, 0.8);
  bufferCache.set(key, buffer);
  return buffer;
}
