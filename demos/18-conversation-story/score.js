// 18-conversation-story / score.js
// Original 16-bar storybook score @ 80 BPM (3.0 s/bar -> 48.0 s exact 4-Act arc):
//   Bars 0-3  (00-12s): Act I   - The Spark & Terminal Experiments (curious Fmaj7 -> Dm7 -> Bbmaj7 -> C7sus4)
//   Bars 4-7  (12-24s): Act II  - The Multi-Channel Pipeline       (rising momentum Am7 -> Fmaj7 -> C/G -> G7sus4)
//   Bars 8-11 (24-36s): Act III - The 17-Skill Print Atelier       (craftsman warmth Fmaj7 -> Em7 -> Dm9 -> Cmaj7)
//   Bars 12-15(36-48s): Act IV  - Automated Launch Observatory     (arrival & resolve Bbmaj7 -> Am7 -> Dm7 -> G11 -> Cmaj9)

export const DURATION = 48.0;
export const BPM = 80; // 4/4 -> 0.75 s/beat, 3.0 s/bar

// Milestone chime chords matching each bar so live player.chime() & offline bells stay in tune
export const ACT_CHORDS = [
  { t: 0.0,  act: 1, title: 'I · Early Experiments',       sub: 'Test bench, cookies & first sparks',      notes: [65, 69, 72, 76] },
  { t: 12.0, act: 2, title: 'II · Multi-Channel Pipeline',  sub: 'Viaduct crossing to TG, X, Dev & Medium', notes: [69, 72, 76, 79] },
  { t: 24.0, act: 3, title: 'III · The 17-Skill Atelier',   sub: 'Risograph drums, fan arches & lock gears', notes: [65, 69, 72, 79] },
  { t: 36.0, act: 4, title: 'IV · Automated Launch Summit', sub: 'Pages showcase & Gemini Canvas beacon',   notes: [67, 72, 76, 79] },
];

export const SCORE = {
  bpm: BPM,
  seed: 2026,
  gain: 0.62,
  dry: 0.84,
  wet: 0.36,
  reverbDuration: 2.6,
  startOffset: 0.08,
  fadeIn: 0.30,
  fadeOut: 1.80,
  chordVel: 0.14,
  bassVel: 0.24,
  melodyVel: 0.25,
  bars: [
    // ---- ACT I: Experiments (Bars 0-3 · 0s-12s) ----
    {
      beats: 4,
      chord: [53, 57, 60, 64],
      bass: [[0, 41, 0.24], [1.5, 48, 0.17], [2.5, 53, 0.15]],
      melody: [[0.5, 69, 0.21], [2.0, 67, 0.19], [3.0, 64, 0.18]],
    },
    {
      beats: 4,
      chord: [50, 57, 60, 64],
      bass: [[0, 38, 0.24], [1.5, 45, 0.17], [2.5, 50, 0.15]],
      melody: [[0.5, 65, 0.22], [1.5, 64, 0.18], [3.0, 60, 0.20]],
    },
    {
      beats: 4,
      chord: [46, 53, 57, 62],
      bass: [[0, 34, 0.25], [1.5, 46, 0.18], [2.5, 50, 0.16]],
      melody: [[0.5, 62, 0.22], [2.0, 65, 0.21], [3.0, 64, 0.19]],
    },
    {
      beats: 4,
      chord: [48, 53, 55, 60],
      bass: [[0, 36, 0.25], [1.0, 43, 0.18], [2.0, 48, 0.18], [3.0, 52, 0.17]],
      melody: [[0.5, 60, 0.20], [1.5, 62, 0.21], [2.5, 64, 0.23], [3.5, 67, 0.22]],
    },

    // ---- ACT II: Multi-Channel Pipeline (Bars 4-7 · 12s-24s) ----
    {
      beats: 4,
      chord: [45, 52, 55, 60],
      bass: [[0, 33, 0.26], [1.0, 45, 0.18], [2.0, 52, 0.17], [3.0, 55, 0.16]],
      melody: [[0.0, 69, 0.24], [1.0, 67, 0.21], [2.0, 64, 0.22], [3.0, 67, 0.23]],
    },
    {
      beats: 4,
      chord: [41, 48, 53, 57],
      bass: [[0, 41, 0.26], [1.0, 48, 0.19], [2.0, 53, 0.18], [3.0, 57, 0.16]],
      melody: [[0.5, 69, 0.24], [1.5, 72, 0.25], [2.5, 69, 0.21], [3.5, 67, 0.20]],
    },
    {
      beats: 4,
      chord: [48, 55, 60, 64],
      bass: [[0, 43, 0.26], [1.0, 48, 0.19], [2.0, 55, 0.18], [3.0, 60, 0.17]],
      melody: [[0.0, 64, 0.23], [1.0, 67, 0.24], [2.0, 72, 0.25], [3.0, 71, 0.22]],
    },
    {
      beats: 4,
      chord: [43, 50, 55, 60],
      bass: [[0, 43, 0.26], [1.0, 50, 0.19], [2.0, 55, 0.19], [3.0, 59, 0.18]],
      melody: [[0.5, 69, 0.23], [1.5, 67, 0.22], [2.5, 65, 0.22], [3.5, 64, 0.21]],
    },

    // ---- ACT III: 17-Skill Print Atelier (Bars 8-11 · 24s-36s) ----
    {
      beats: 4,
      chord: [53, 57, 60, 64],
      bass: [[0, 41, 0.26], [1.0, 48, 0.19], [2.0, 53, 0.18], [3.0, 57, 0.17]],
      melody: [[0.0, 69, 0.25], [1.5, 67, 0.23], [2.5, 69, 0.24], [3.5, 72, 0.25]],
    },
    {
      beats: 4,
      chord: [52, 55, 59, 64],
      bass: [[0, 40, 0.25], [1.0, 47, 0.18], [2.0, 52, 0.17], [3.0, 55, 0.16]],
      melody: [[0.0, 71, 0.24], [1.5, 67, 0.22], [2.5, 64, 0.21], [3.5, 67, 0.22]],
    },
    {
      beats: 4,
      chord: [50, 57, 60, 64],
      bass: [[0, 38, 0.25], [1.0, 45, 0.18], [2.0, 50, 0.17], [3.0, 57, 0.16]],
      melody: [[0.5, 69, 0.24], [1.5, 67, 0.22], [2.5, 65, 0.21], [3.5, 62, 0.20]],
    },
    {
      beats: 4,
      chord: [48, 55, 59, 64],
      bass: [[0, 36, 0.26], [1.0, 43, 0.19], [2.0, 48, 0.18], [3.0, 55, 0.18]],
      melody: [[0.0, 64, 0.23], [1.0, 67, 0.23], [2.0, 71, 0.24], [3.0, 72, 0.25]],
    },

    // ---- ACT IV: Automated Launch Summit (Bars 12-15 · 36s-48s) ----
    {
      beats: 4,
      chord: [46, 53, 57, 62],
      bass: [[0, 34, 0.27], [1.0, 46, 0.20], [2.0, 53, 0.19], [3.0, 57, 0.17]],
      melody: [[0.0, 74, 0.26], [1.5, 72, 0.24], [2.5, 69, 0.23], [3.5, 65, 0.21]],
    },
    {
      beats: 4,
      chord: [45, 52, 57, 60],
      bass: [[0, 33, 0.26], [1.0, 45, 0.19], [2.0, 52, 0.18], [3.0, 55, 0.17]],
      melody: [[0.0, 72, 0.25], [1.5, 69, 0.23], [2.5, 67, 0.22], [3.5, 64, 0.20]],
    },
    {
      beats: 4,
      chord: [50, 53, 57, 60],
      bass: [[0, 38, 0.25], [1.0, 43, 0.20], [2.0, 47, 0.19], [3.0, 53, 0.18]],
      melody: [[0.5, 65, 0.23], [1.5, 67, 0.24], [2.5, 69, 0.25], [3.5, 71, 0.24]],
    },
    {
      beats: 4,
      chord: [48, 55, 60, 62, 64],
      bass: [[0, 36, 0.27], [1.5, 43, 0.20], [2.5, 48, 0.19]],
      melody: [[0.0, 72, 0.26], [1.5, 76, 0.22], [2.5, 72, 0.18]],
    },
  ],
  notes: [
    // Soft sustained final octave root bloom for warm close
    { t: 45.0, midi: 36, vel: 0.22, kind: 'piano', dur: 3.0, pan: -0.1 },
    { t: 45.1, midi: 60, vel: 0.16, kind: 'piano', dur: 2.9, pan: 0.1 },
  ],
  flourishes: [
    // Gentle rising harp runs synced to the bridge crossing & chapter reveals
    { t: 0.9,  notes: [65, 69, 72, 76], step: 0.085, vel: 0.10, pan: -0.25 },
    { t: 12.1, notes: [60, 64, 67, 72, 76], step: 0.075, vel: 0.12, pan: 0.1 },
    { t: 24.1, notes: [65, 69, 72, 76, 79], step: 0.072, vel: 0.13, pan: 0.15 },
    { t: 36.1, notes: [62, 65, 69, 72, 74, 79], step: 0.070, vel: 0.14, pan: 0.0 },
  ],
  bells: [
    // Warm arrival bells only on key milestone unlocks (never frequent!)
    { t: 3.0,  midi: 72, vel: 0.085, pan: -0.3, dur: 2.4 }, // Telegram first ping
    { t: 15.0, midi: 76, vel: 0.095, pan: 0.2,  dur: 2.5 }, // Viaduct pipelines online
    { t: 27.0, midi: 77, vel: 0.095, pan: -0.15, dur: 2.5 }, // 17-skill fan lit
    { t: 39.0, midi: 79, vel: 0.105, pan: 0.0,  dur: 2.8 }, // Launch Beacon lit
    { t: 45.0, midi: 84, vel: 0.090, pan: 0.0,  dur: 3.0 }, // Closing shimmer
  ],
};
