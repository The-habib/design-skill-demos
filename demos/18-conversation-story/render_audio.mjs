// 18-conversation-story / render_audio.mjs
// Deterministic 48 kHz stereo audio stem renderer in Node using papercraft DSP engines
// (synthFeltPiano, midiToHz, synthFlap, synthStep, flapParams, FLAP_PRESETS, encodeWav16).
// Outputs music_dry.wav, hall_ir.wav, paper_dry.wav, table_ir.wav for ffmpeg afir convolution + -16 LUFS mastering.

import fs from 'node:fs';
import path from 'node:path';
import { synthFeltPiano, midiToHz } from './lib/paper-music.js';
import { synthFlap, synthStep, flapParams, hashSeed, FLAP_PRESETS, encodeWav16 } from './lib/paper-sound.js';
import { SCORE, DURATION } from './score.js';

const SR = 48000;
const DIR = path.dirname(new URL(import.meta.url).pathname);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addStereo(L, R, mono, whenSec, gain, pan = 0) {
  const i0 = Math.round(whenSec * SR);
  if (i0 >= L.length) return;
  const x = (clamp(pan, -1, 1) + 1) * 0.5;
  const gL = gain * Math.cos(x * Math.PI * 0.5);
  const gR = gain * Math.sin(x * Math.PI * 0.5);
  const end = Math.min(L.length, i0 + mono.length);
  for (let i = Math.max(0, i0); i < end; i++) {
    const s = mono[i - i0];
    L[i] += s * gL;
    R[i] += s * gR;
  }
}

function synthHarpNote(midi, dur = 1.6) {
  const f0 = midiToHz(midi), n = Math.ceil((dur + 0.05) * SR);
  const out = new Float32Array(n);
  const dec1 = Math.exp(-7.5 / (dur * SR)), dec2 = Math.exp(-15.0 / (dur * SR));
  const attN = Math.round(0.009 * SR);
  let e1 = 1, e2 = 0.28, lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const p1 = ((f0 * t) % 1) * 2 - 1;
    const tri = (1 - Math.abs(p1) * 2); // [-1..1]
    const s2 = Math.sin(2 * Math.PI * f0 * 2 * t);
    const x = tri * e1 + s2 * e2;
    const cut = clamp(f0 * (4.5 - 3.0 * Math.min(1, t / dur)), 420, 3200);
    const aLp = 1 - Math.exp((-2 * Math.PI * cut) / SR);
    lp += aLp * (x - lp);
    const envAtt = i < attN ? i / attN : 1;
    out[i] = lp * envAtt;
    e1 *= dec1; e2 *= dec2;
  }
  return out;
}

function synthWarmBell(midi, dur = 2.5) {
  const f0 = midiToHz(midi), n = Math.ceil((dur + 0.05) * SR);
  const out = new Float32Array(n);
  const partials = [[1, 1.0, 1.0], [2, 0.35, 0.55], [3, 0.12, 0.28]];
  const attN = Math.round(0.012 * SR);
  for (let i = 0; i < n; i++) {
    const t = i / SR, att = i < attN ? i / attN : 1;
    let s = 0;
    for (const [m, amp, frac] of partials) {
      const dec = Math.exp((-8.0 * t) / (dur * frac));
      s += Math.sin(2 * Math.PI * f0 * m * t) * amp * dec;
    }
    out[i] = s * att;
  }
  return out;
}

function softLimit(L, R, k = 0.72, gain = 1.0) {
  for (let i = 0; i < L.length; i++) {
    for (const buf of [L, R]) {
      let x = buf[i] * gain;
      const a = Math.abs(x);
      buf[i] = a <= k ? x : Math.sign(x) * (k + (1 - k) * Math.tanh((a - k) / (1 - k)));
    }
  }
}

// 1. Render Dry Music Stem
const N = Math.ceil(DURATION * SR);
const mL = new Float32Array(N), mR = new Float32Array(N);
const pianoCache = new Map();
const getPiano = (m, dur = null) => {
  const key = `${m}|${dur ?? 'nat'}`;
  if (!pianoCache.has(key)) pianoCache.set(key, synthFeltPiano(m, SCORE.seed, SR, { duration: dur, warmth: 1.0 }));
  return pianoCache.get(key);
};

const beatSec = 60 / SCORE.bpm;
const rng = mulberry32(SCORE.seed ^ 0x9e3779b9);
let barT = SCORE.startOffset ?? 0.08;
for (let b = 0; b < SCORE.bars.length && barT < DURATION - 0.5; b++) {
  const bar = SCORE.bars[b];
  (bar.chord || []).forEach((m, idx) => {
    const wt = barT + idx * 0.028 + (rng() - 0.5) * 0.008;
    const vel = (bar.chordVel ?? SCORE.chordVel) * (0.9 + rng() * 0.18);
    if (wt < DURATION - 0.2) addStereo(mL, mR, getPiano(m), wt, vel, -0.25 + idx * 0.14);
  });
  for (const [beat, m, v = SCORE.bassVel] of bar.bass || []) {
    const wt = barT + beat * beatSec + (rng() - 0.5) * 0.008;
    if (wt < DURATION - 0.2) addStereo(mL, mR, getPiano(m), wt, v, -0.2);
  }
  for (const [beat, m, v = SCORE.melodyVel] of bar.melody || []) {
    const wt = barT + beat * beatSec + (rng() - 0.5) * 0.01;
    const vel = v * (0.92 + rng() * 0.15);
    if (wt < DURATION - 0.2) addStereo(mL, mR, getPiano(m), wt, vel, 0.15);
  }
  barT += (bar.beats || 4) * beatSec;
}

for (const ev of SCORE.notes || []) {
  addStereo(mL, mR, getPiano(ev.midi, ev.dur ?? null), ev.t, ev.vel ?? 0.24, ev.pan ?? 0);
}
for (const fl of SCORE.flourishes || []) {
  (fl.notes || []).forEach((m, idx) => {
    const wt = fl.t + idx * (fl.step ?? 0.075);
    addStereo(mL, mR, synthHarpNote(m, 1.7), wt, (fl.vel ?? 0.13) * (0.9 + idx * 0.04), clamp((fl.pan ?? 0) + (idx - 1.5) * 0.08, -0.8, 0.8));
  });
}
for (const bl of SCORE.bells || []) {
  addStereo(mL, mR, synthWarmBell(bl.midi, bl.dur ?? 2.6), bl.t, bl.vel ?? 0.10, bl.pan ?? 0);
}

// Apply music fadeIn / fadeOut & bus headroom
const fadeInN = Math.round((SCORE.fadeIn ?? 0.3) * SR);
const fadeOutN = Math.round((SCORE.fadeOut ?? 1.8) * SR);
for (let i = 0; i < N; i++) {
  let env = SCORE.gain ?? 0.62;
  if (i < fadeInN) env *= i / fadeInN;
  if (i > N - fadeOutN) env *= Math.max(0, (N - i) / fadeOutN);
  mL[i] *= env; mR[i] *= env;
}
softLimit(mL, mR, 0.72, 0.9);
fs.writeFileSync(path.join(DIR, 'music_dry.wav'), encodeWav16({ numberOfChannels: 2, length: N, sampleRate: SR, channels: [mL, mR] }));

// 2. Render Wooden Hall Stereo IR (paper-music.js makeHallIR)
const hallLen = Math.ceil((SCORE.reverbDuration ?? 2.6) * SR);
const hL = new Float32Array(hallLen), hR = new Float32Array(hallLen);
const preN = Math.round(0.018 * SR), aHall = 1 - Math.exp((-2 * Math.PI * 2200) / SR);
const hallTaps = [[0.014, 0.24, -0.45], [0.023, 0.20, 0.50], [0.037, 0.16, -0.65], [0.053, 0.13, 0.60], [0.071, 0.10, -0.35], [0.094, 0.08, 0.40]];
[hL, hR].forEach((d, ch) => {
  const r = mulberry32((SCORE.seed * 1013 + ch * 4999) >>> 0);
  let lp = 0;
  for (let i = preN; i < hallLen; i++) {
    const t = (i - preN) / SR, env = Math.exp(-t / ((SCORE.reverbDuration ?? 2.6) * 0.28)) * Math.min(1, t / 0.04);
    lp += aHall * ((r() * 2 - 1) - lp);
    d[i] += lp * env * 0.24;
  }
  for (const [t, g, pan] of hallTaps) {
    const idx = Math.round(t * SR), gg = g * Math.min(1, ch ? 1 + pan : 1 - pan);
    if (idx > 1 && idx + 1 < hallLen) { d[idx - 1] += gg * 0.25; d[idx] += gg * 0.5; d[idx + 1] += gg * 0.25; }
  }
  const fade = Math.round(0.08 * SR);
  for (let i = Math.max(0, hallLen - fade); i < hallLen; i++) d[i] *= (hallLen - i) / fade;
  let e = 0; for (let i = 0; i < hallLen; i++) e += d[i] * d[i];
  const k = e > 0 ? 1 / Math.sqrt(e) : 1;
  for (let i = 0; i < hallLen; i++) d[i] *= k;
});
fs.writeFileSync(path.join(DIR, 'hall_ir.wav'), encodeWav16({ numberOfChannels: 2, length: hallLen, sampleRate: SR, channels: [hL, hR] }));

// 3. Render Paper Foley Stem from recorded timeline events.json
const events = JSON.parse(fs.readFileSync(path.join(DIR, 'events.json'), 'utf8'));
const pL = new Float32Array(N), pR = new Float32Array(N);
const keys = new Map(), falloff = 16, groupWindow = 0.5, spacing = 0.55, spacingJitter = 0.18;
let next = 0, lastSt = null, evCount = 0, spokenFlaps = 0, spokenSteps = 0;
for (const e of [...events].sort((a, b) => a.t - b.t)) {
  if (e.t < 0 || e.t >= DURATION - 0.1) continue;
  if (e.kind === 'step') {
    const { buf, level } = synthStep({ surface: e.surface, foot: e.foot, seed: e.seed ?? hashSeed('step', evCount++), sr: SR });
    addStereo(pL, pR, buf, e.t, level, clamp((e.pan ?? 0) + (e.foot ? 0.07 : -0.07), -1, 1) * 0.5);
    spokenSteps++;
  } else {
    const up = e.up !== false;
    if (e.key != null) {
      const k = `${e.key}|${up}`, last = keys.get(k);
      if (last !== undefined && e.t - last < groupWindow) continue;
      keys.set(k, e.t);
    }
    if (e.t < next - 0.08) continue;
    const dist = 1 / (1 + ((e.distance ?? 0) / falloff) ** 4);
    if (dist < 0.03) continue;
    const P = flapParams({ size: e.size ?? 0.5, up, seed: e.seed ?? hashSeed('flap', evCount++), lastSt }, FLAP_PRESETS.warm);
    lastSt = P.st;
    const buf = synthFlap({ size: e.size ?? 0.5, up, pitch: P.pitch, dur: P.dur, seed: P.synthSeed, air: clamp((e.distance ?? 0) / (falloff * 2), 0, 1), sr: SR }, FLAP_PRESETS.warm);
    const r = mulberry32(P.synthSeed ^ 0xabc)();
    const when = Math.max(e.t, next);
    next = when + spacing + (r * 2 - 1) * spacingJitter;
    addStereo(pL, pR, buf, when, P.level * dist, clamp(e.pan ?? 0, -1, 1) * 0.5);
    spokenFlaps++;
  }
}
// Apply 50ms Book-on-Table Room IR directly (direct + 7 early taps + 3.2kHz diffuse tail -> softLimit)
const rLen = Math.ceil(0.05 * SR);
const tL = new Float32Array(rLen), tR = new Float32Array(rLen);
const tTaps = [[0.0013, 0.26, 0], [0.0049, 0.13, -0.6], [0.0071, 0.12, 0.6], [0.0117, 0.08, -0.8], [0.0143, 0.075, 0.8], [0.0196, 0.05, -0.4], [0.0233, 0.045, 0.5]];
[tL, tR].forEach((d, ch) => {
  const r = mulberry32(7 + ch * 17); d[0] = 1;
  let lp = 0; const a = 1 - Math.exp((-2 * Math.PI * 3200) / SR);
  for (let i = Math.round(0.003 * SR); i < rLen; i++) { lp += a * (r() * 2 - 1 - lp); const tt = i / SR - 0.003; d[i] += lp * 0.03 * Math.exp(-tt / 0.009) * Math.min(1, tt / 0.002); }
  for (const [tt, g, pan] of tTaps) { const i = Math.round(tt * SR), gg = g * Math.min(1, ch ? 1 + pan : 1 - pan); if (i > 0 && i + 1 < rLen) { d[i - 1] += gg * 0.25; d[i] += gg * 0.5; d[i + 1] += gg * 0.25; } }
  for (let i = rLen - Math.round(0.004 * SR); i < rLen; i++) d[i] *= (rLen - i) / (0.004 * SR);
});
const pRoomL = new Float32Array(N), pRoomR = new Float32Array(N);
for (let i = 0; i < N; i++) {
  const xL = pL[i], xR = pR[i];
  if (Math.abs(xL) < 1e-6 && Math.abs(xR) < 1e-6) continue;
  const end = Math.min(N, i + rLen);
  for (let j = i; j < end; j++) {
    const k = j - i;
    pRoomL[j] += xL * tL[k];
    pRoomR[j] += xR * tR[k];
  }
}
softLimit(pRoomL, pRoomR, 0.6, 0.855);
fs.writeFileSync(path.join(DIR, 'paper.wav'), encodeWav16({ numberOfChannels: 2, length: N, sampleRate: SR, channels: [pRoomL, pRoomR] }));

console.log(JSON.stringify({ ok: true, duration: DURATION, sampleRate: SR, spokenFlaps, spokenSteps }));
