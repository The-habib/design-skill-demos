// 18-conversation-story / story-harness.js
// Multi-act Pop-Up World Cinema Harness (Canvas 2D + Tilt-Shift + Deterministic Audio Event Log).
// Preserves all papercraft laws: matte cardstock, soft coloured cast shadows, contact pools,
// rotated hinge springs (no scaling), open built decks/stairs, and sparse nearest-largest paper foley.

import * as P2 from './lib/paperkit-2d.js';
import { FlapSpring, windSway, WalkField } from './lib/paper-motion.js';
import { PaperSound, createFlapCollector, hashSeed, FLAP_PRESETS } from './lib/paper-sound.js';

export function createStoryHarness({
  width = 1280,
  height = 720,
  view = {},
  light = [-0.70, 1.08, 0.44],
  grade = 'saturate(1.16) contrast(1.05)',
  ground = '#efe6d2',
  shadow = '#5c3422',
  kraft = '#c9a374',
  walk: walkOpts = { step: 0.72, radius: 0.4 },
  gx0 = -36,
  gx1 = 132,
  gz0 = -34,
  gz1 = 24,
  flapPreset = FLAP_PRESETS.warm,
} = {}) {
  const VIEW = { pitch: 42, dist: 68, across: 48, focus: 0.56, band: 0.34, ramp: 0.32, maxBlur: 9, ...view };
  const sinP = Math.sin((VIEW.pitch * Math.PI) / 180);
  const cosP = Math.cos((VIEW.pitch * Math.PI) / 180);
  const L = (() => { const n = Math.hypot(...light); return light.map((v) => v / n); })();

  const cv = document.getElementById('c') || (() => { const c = document.createElement('canvas'); c.id = 'c'; document.body.prepend(c); return c; })();
  const g = cv.getContext('2d');
  cv.width = width;
  cv.height = height;

  const A = width / height;
  const REF_H = (9 / 16) * VIEW.across;
  const FW = REF_H * A;
  const FH = REF_H;
  const vF = (VIEW.focus - 0.5) * REF_H;
  const BAND = VIEW.band;
  const RAMP = VIEW.ramp;
  const S = width / FW;
  const CX0 = width / 2;
  const CY0 = VIEW.focus * height - vF * S;
  const SHORT = Math.min(width, height);
  const BLUR = VIEW.maxBlur * (SHORT / 1080);
  const Q = Math.min(44, Math.max(22, S * 1.15));

  const mk = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  };
  const blurAt = (fy) => {
    const d = Math.max(0, Math.abs(fy - VIEW.focus) - BAND / 2);
    return BLUR * Math.min(1, d / RAMP);
  };

  const CAM = { x: 0, z: 0, zoom: 1 };
  const depthK = (z) => VIEW.dist / (VIEW.dist - (z - CAM.z) * cosP);
  const proj = (x, y, z) => {
    const k = depthK(z) * CAM.zoom;
    return [CX0 + (x - CAM.x) * S * k, CY0 + ((z - CAM.z) * sinP - y * cosP) * S * k, k];
  };

  const sheet = P2.paperSheet({ size: 512, color: '#fbf4e8', seed: 19 });

  // ---- Continuous Printed Ground Scroll (sharp + pre-blurred tilt-shift layer) ----
  const GQ = 16;
  let groundSharp = null;
  let groundSoft = null;

  function printGround(draw, { seed = 41 } = {}) {
    const r = P2.rng(seed);
    const W = Math.ceil((gx1 - gx0) * GQ);
    const H = Math.ceil((gz1 - gz0) * GQ);
    const c = mk(W, H), x = c.getContext('2d');
    const X = (wx) => (wx - gx0) * GQ;
    const Z = (wz) => (wz - gz0) * GQ;
    x.fillStyle = ground;
    x.fillRect(0, 0, W, H);

    const washes = (cols, count = 48, xMin = gx0, xMax = gx1) => {
      for (const [nMult, r0, r1, a] of [[1, 6, 16, 0.28], [2.4, 2, 5.5, 0.18], [5.5, 0.6, 1.5, 0.11]]) {
        const n = Math.round(count * nMult);
        for (let i = 0; i < n; i++) {
          const px = X(xMin + r() * (xMax - xMin));
          const py = r() * H;
          const rad = (r0 + r() * (r1 - r0)) * GQ;
          const col = cols[Math.floor(r() * cols.length)];
          const gr = x.createRadialGradient(px, py, 0, px, py, rad);
          gr.addColorStop(0, P2.rgba(col, a * 0.55));
          gr.addColorStop(0.75, P2.rgba(col, a));
          gr.addColorStop(0.9, P2.rgba(P2.shade(col, -0.14), a * 1.15));
          gr.addColorStop(1, P2.rgba(col, 0));
          x.fillStyle = gr;
          x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
        }
      }
    };
    const ribbon = (pts, w, col) => {
      x.strokeStyle = col;
      x.lineWidth = w * GQ;
      x.lineCap = x.lineJoin = 'round';
      x.beginPath();
      pts.forEach(([wx, wz], i) => (i ? x.lineTo(X(wx), Z(wz)) : x.moveTo(X(wx), Z(wz))));
      x.stroke();
    };
    const zone = (wx0, wx1, col, alpha = 0.22) => {
      const gx = X(wx0), gw = (wx1 - wx0) * GQ;
      const gr = x.createLinearGradient(gx - 30, 0, gx + gw + 30, 0);
      gr.addColorStop(0, P2.rgba(col, 0));
      gr.addColorStop(0.14, P2.rgba(col, alpha));
      gr.addColorStop(0.86, P2.rgba(col, alpha));
      gr.addColorStop(1, P2.rgba(col, 0));
      x.fillStyle = gr;
      x.fillRect(gx - 30, 0, gw + 60, H);
    };

    draw({ x, W, H, GQ, X, Z, gx0, gx1, gz0, gz1, r, washes, ribbon, zone });
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = x.createPattern(sheet, 'repeat');
    x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'source-over';

    const sh = mk(W, H), sx = sh.getContext('2d');
    sx.filter = grade;
    sx.drawImage(c, 0, 0);
    groundSharp = sh;

    const sf = mk(W, H), sfx = sf.getContext('2d');
    sfx.filter = `blur(${Math.max(2, BLUR * 0.65)}px)`;
    sfx.drawImage(sh, 0, 0);
    groundSoft = sf;
  }

  function renderGround() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = ground;
    g.fillRect(0, 0, width, height);
    if (!groundSharp) return;

    const N = 80;
    const dz = (gz1 - gz0) / N;
    g.imageSmoothingQuality = 'medium';
    for (let i = 0; i < N; i++) {
      const z0 = gz0 + i * dz;
      const z1 = z0 + dz;
      const zM = (z0 + z1) * 0.5;
      const [, y0] = proj(CAM.x, 0, z0);
      const [, y1] = proj(CAM.x, 0, z1);
      if (y1 < -4 || y0 > height + 4) continue;
      const k = depthK(zM) * CAM.zoom;
      const inv = 1 / (S * k);
      const wx0 = Math.max(gx0, CAM.x - CX0 * inv - 2);
      const wx1 = Math.min(gx1, CAM.x + (width - CX0) * inv + 2);
      if (wx1 <= wx0) continue;
      const fy = (y0 + y1) * 0.5 / height;
      const bAmt = Math.min(1, blurAt(fy) / Math.max(1e-3, BLUR));
      const srcX = (wx0 - gx0) * GQ;
      const srcW = (wx1 - wx0) * GQ;
      const sx = (wx0 - CAM.x) * S * k + CX0;
      const sw = (wx1 - wx0) * S * k;
      const sh = y1 - y0 + 0.9;
      if (bAmt < 0.92) {
        g.globalAlpha = 1;
        g.drawImage(groundSharp, srcX, (z0 - gz0) * GQ, srcW, dz * GQ, sx, y0, sw, sh);
      }
      if (bAmt > 0.05 && groundSoft) {
        g.globalAlpha = bAmt;
        g.drawImage(groundSoft, srcX, (z0 - gz0) * GQ, srcW, dz * GQ, sx, y0, sw, sh);
      }
    }
    g.globalAlpha = 1;
  }

  // ---- Printed Card Pieces, Decks, Hero & Life ----
  let rnd = P2.rng(77);
  const pieces = [];
  const decks = [];
  const cues = [];
  let firedCues = new Set();

  function piece(pts, paint, {
    x = 0, z = 0, y = 0, seed = pieces.length * 13 + 5,
    sway = 0, yaw = 0, slotted = false, sharp = false, holes = null,
    float = false, bob = 0, spin = 0, initialOpen = false, size = null, title = ''
  } = {}) {
    const pr = P2.printCard(pts, {
      pxPerUnit: Q, sheet, seed, holes,
      paint: (P) => {
        paint(P);
        P.draw((gg) => {
          const gr = gg.createLinearGradient(0, P.box.y0, 0, P.box.y0 + 0.38);
          gr.addColorStop(0, 'rgba(54,28,12,0.16)');
          gr.addColorStop(1, 'rgba(54,28,12,0)');
          gg.fillStyle = gr;
          gg.fillRect(P.box.x0 - 1, P.box.y0 - 0.5, P.box.w + 2, 1.2);
        });
        P.rim({
          width: 0.08,
          skip: (x0, y0, x1, y1) => Math.abs(y0 - P.box.y0) < 1e-6 && Math.abs(y1 - P.box.y0) < 1e-6,
        });
      },
    });
    const q = pr.pxPerUnit;
    const box = pr.box;
    const [, by0, k0] = proj(x, 0, z);
    const fy = (by0 - box.h * 0.5 * cosP * S * k0) / height;
    const blur = sharp ? 0 : blurAt(fy) * q / (S * k0);
    const pad = Math.ceil(blur * 2 + 4);
    const img = mk(pr.canvas.width + 2 * pad, pr.canvas.height + 2 * pad);
    {
      const c = img.getContext('2d');
      c.filter = (blur > 0.4 ? `blur(${blur}px) ` : '') + grade;
      c.drawImage(pr.canvas, pad, pad);
    }
    const tint = (src, col) => {
      const c = mk(src.width, src.height), xx = c.getContext('2d');
      xx.drawImage(src, 0, 0);
      xx.globalCompositeOperation = 'source-in';
      xx.fillStyle = col;
      xx.fillRect(0, 0, c.width, c.height);
      return c;
    };
    const dark = tint(img, '#2a1608');
    const back = tint(img, P2.mix(pr.mean || kraft, kraft, 0.62));
    {
      const xx = back.getContext('2d');
      xx.globalCompositeOperation = 'multiply';
      xx.fillStyle = xx.createPattern(sheet, 'repeat');
      xx.fillRect(0, 0, back.width, back.height);
      xx.globalCompositeOperation = 'destination-in';
      xx.drawImage(img, 0, 0);
    }
    const sb = Math.max(1.5, 0.05 * box.h * q / 2) + blur / 2;
    const sp = Math.ceil(sb * 2 + 3);
    const shadowImg = mk(pr.canvas.width / 2 + 2 * sp, pr.canvas.height / 2 + 2 * sp);
    {
      const xx = shadowImg.getContext('2d');
      xx.filter = `blur(${sb}px)`;
      xx.drawImage(pr.canvas, sp, sp, pr.canvas.width / 2, pr.canvas.height / 2);
      xx.filter = 'none';
      xx.globalCompositeOperation = 'source-in';
      xx.fillStyle = shadow;
      xx.fillRect(0, 0, shadowImg.width, shadowImg.height);
    }
    const relSize = size ?? Math.max(0.18, Math.min(1, (box.h * box.w) / 34));
    const p = {
      id: pieces.length, key: title || `piece_${pieces.length}`, x, z, y, box, q, pad,
      img, dark, back, shadow: shadowImg, sp, sway, slotted, yaw, float, bob, spin,
      cy: Math.cos(yaw), jit: rnd() * 0.02, relSize, initialOpen,
      spring: new FlapSpring({ p: initialOpen ? 1 : 0, size: Math.min(1, box.h / 12) }),
      wait: 0, pending: false, targetOpen: initialOpen,
    };
    pieces.push(p);
    return p;
  }

  // ---- Audio Setup (Live PaperSound + Deterministic Offline Event Logger) ----
  const audioLog = [];
  const sfx = new PaperSound({ falloff: 16, spacing: 0.55, spacingJitter: 0.18, flap: flapPreset });
  const liveCol = createFlapCollector(sfx, { falloff: 16, groupWindow: 0.5 });
  const recCol = createFlapCollector((ev) => audioLog.push(ev), { falloff: 16, groupWindow: 0.5 });
  let liveAudioEnabled = false;

  function emitFlap(p, open) {
    if (p.rider) return;
    const dist = Math.hypot(p.x - CAM.x, (p.z - CAM.z) * 0.6);
    const pan = Math.max(-0.9, Math.min(0.9, (p.x - CAM.x) / 22));
    const ev = { size: p.relSize, up: open, pan, distance: dist, seed: hashSeed('story', p.id), key: p.key };
    recCol.add(ev);
    if (liveAudioEnabled) liveCol.add(ev);
  }

  function fold(p, open = true, delay = 0) {
    if (!p || p.rider) return;
    p.targetOpen = open;
    if (delay <= 0.001) {
      p.pending = false;
      p.spring.set(open ? 1 : 0);
      emitFlap(p, open);
    } else {
      p.wait = delay;
      p.pending = true;
    }
  }

  // ---- Courier Hero Puppet & Scripted Path ----
  const walk = new WalkField(walkOpts);
  let hero = null;
  let HERO0 = [0, 0];
  let heroTarget = null;
  let stepDistAcc = 0;
  let footToggle = 0;

  function setHero(h, { parts = [], step = 0.85 } = {}) {
    hero = h;
    hero.parts = parts;
    hero.step = step;
    hero.flip = 1;
    hero.face = 1;
    hero.walked = 0;
    hero.gait = 0;
    hero.y = hero.y || 0;
    for (const d of parts) d.p.rider = hero;
    HERO0 = [hero.x, hero.z];
  }

  function setHeroTarget(targetFn) { heroTarget = targetFn; }

  // ---- Living Paper Elements (planes launching, birds flocking, blossoms drifting) ----
  const lifePlanes = [];
  const lifeBirds = [];
  const sparks = [];

  function spawnPaperPlane({ x0, y0, z0, x1, y1, z1, startT, dur = 3.4, color = '#f6f2e8', accent = '#2c528c' }) {
    lifePlanes.push({ x0, y0, z0, x1, y1, z1, startT, dur, color, accent });
  }
  function spawnBird({ x0, y0, z0, vx, vy, vz, startT, dur = 10, phase = 0, color = '#faf3e4' }) {
    lifeBirds.push({ x0, y0, z0, vx, vy, vz, startT, dur, phase, color });
  }
  function spawnSparkStream(x, y, z, startT, endT, color = '#e0a63b') {
    sparks.push({ x, y, z, startT, endT, color });
  }

  // ---- Camera Controller & Timeline Cues ----
  let camFn = null;
  let t = 0;

  function cue(atTime, fn) { cues.push({ at: atTime, fn, idx: cues.length }); }
  function setCamera(fn) { camFn = fn; }

  function update(dt) {
    const prevT = t;
    t += dt;

    for (const c of cues) {
      if (!firedCues.has(c.idx) && t >= c.at && prevT <= c.at + 0.05) {
        firedCues.add(c.idx);
        c.fn(t);
      }
    }

    if (camFn) {
      const c = camFn(t);
      if (c) {
        if (c.x != null) CAM.x = c.x;
        if (c.z != null) CAM.z = c.z;
        if (c.zoom != null) CAM.zoom = c.zoom;
      }
    }

    if (hero) {
      if (heroTarget) {
        const want = heroTarget(t);
        if (want) {
          const dx = want.x - hero.x;
          const dz = want.z - hero.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.04) {
            const spd = want.speed ?? 3.6;
            const move = Math.min(dist, spd * dt);
            const mx = (dx / dist) * move;
            const mz = (dz / dist) * move;
            const x0 = hero.x, z0 = hero.z;
            hero.x += mx;
            hero.z += mz;
            const sf = walk.surface(hero.x, hero.z);
            hero.y = sf ? sf.y : 0;
            const stepD = Math.hypot(hero.x - x0, hero.z - z0);
            hero.walked += stepD;
            stepDistAcc += stepD;
            hero.gait += (1 - hero.gait) * (1 - Math.exp(-dt * 12));
            if (Math.abs(mx) > 0.002) hero.face = Math.sign(mx);
            if (stepDistAcc >= hero.step * 0.55) {
              stepDistAcc = 0;
              footToggle = 1 - footToggle;
              const surf = sf && sf.on ? 'wood' : 'path';
              const pan = Math.max(-0.85, Math.min(0.85, (hero.x - CAM.x) / 22));
              const stepEv = { t, kind: 'step', surface: surf, foot: footToggle, pan, seed: hashSeed('hstep', Math.round(t * 20), footToggle) };
              audioLog.push(stepEv);
              if (liveAudioEnabled) sfx.step(stepEv);
            }
          } else {
            hero.gait += (0 - hero.gait) * (1 - Math.exp(-dt * 10));
            if (want.face) hero.face = want.face;
          }
        }
      }
      hero.flip += (hero.face - hero.flip) * (1 - Math.exp(-dt * 14));
      if (Math.abs(hero.flip) < 0.3 && Math.sign(hero.flip) !== hero.face) hero.flip = 0.3 * hero.face;

      const ph = hero.walked / hero.step;
      const phase = (u) => (u >= 1 ? 3 - 2 * u : 2 * (u * u * (3 - 2 * u)) - 1);
      const legX = [0, 1].map((i) => (phase((ph + i) % 2) * hero.step) / 2 * hero.gait);
      for (const d of hero.parts) {
        d.p.x = hero.x + (d.dx + (d.leg !== undefined ? legX[d.leg] : 0)) * hero.flip;
        d.p.z = hero.z + d.dz;
        d.p.y = hero.y + d.dy + (d.headBob ? Math.abs(Math.sin(ph * Math.PI)) * 0.05 * hero.gait : 0);
        d.p.flip = hero.flip;
      }
    }

    for (const p of pieces) {
      if (p.rider) { p.spring.p = p.rider.spring.p; continue; }
      if (p.pending) {
        p.wait -= dt;
        if (p.wait <= 0) {
          p.pending = false;
          p.spring.set(p.targetOpen ? 1 : 0);
          emitFlap(p, p.targetOpen);
        }
      }
      p.spring.step(dt);
    }

    recCol.flush(t);
    if (liveAudioEnabled) liveCol.flush(t);
  }

  function render() {
    renderGround();

    const pool = mk(64, 64);
    if (!render._pool) {
      const x = pool.getContext('2d');
      const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, P2.rgba(shadow, 0.88));
      gr.addColorStop(0.55, P2.rgba(shadow, 0.42));
      gr.addColorStop(1, P2.rgba(shadow, 0));
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 64);
      render._pool = pool;
    }
    const poolImg = render._pool;

    const st = pieces.map((p) => {
      const sway = p.sway ? windSway(t, p.x, p.z, { amp: 1.4 * p.sway, heroHeight: 3.2 }) : 0;
      const phi = (1 - p.spring.p) * (Math.PI / 2) + sway * Math.min(1, p.spring.p);
      const y = (p.y || 0) + (p.bob ? Math.sin(t * 1.3 + p.jit * 120) * p.bob : 0);
      const [bx, by, k] = proj(p.x, y, p.z);
      return { p, phi, k: Math.cos(phi + (VIEW.pitch * Math.PI) / 180), bx, by, s: S * k };
    }).filter((s) => s.bx > -360 && s.bx < width + 360);

    const drawShadow = (s) => {
      const { p, phi, bx, by } = s;
      const open01 = Math.min(1, Math.max(0, p.spring.p));
      if (open01 < 0.03) return;
      const a = (-Math.cos(phi) * L[0]) / L[1];
      const bz = Math.sin(phi) - (Math.cos(phi) * L[2]) / L[1];
      const qs = p.q / 2, sp = p.sp, { box } = p, Sk = s.s, f = p.flip ?? 1;
      const A = (Sk * p.cy * f) / qs, Cc = (-Sk * a) / qs, Dd = (-Sk * sinP * bz) / qs;
      g.globalAlpha = 0.48 * open01;
      g.setTransform(A, 0, Cc, Dd, bx + Sk * p.cy * f * box.x0 + Sk * a * box.y1 - sp * A - sp * Cc, by + Sk * sinP * bz * box.y1 - sp * Dd);
      g.drawImage(p.shadow, 0, 0);
    };

    const drawContact = (s) => {
      const o = Math.min(1, Math.max(0, s.p.spring.p));
      if (o < 0.05) return;
      const w = s.p.box.w * s.s * s.p.cy * 0.52;
      const h = Math.max(2, 0.4 * s.s * sinP);
      const cx = s.bx + (s.s * s.p.cy * (s.p.box.x0 + s.p.box.x1)) / 2 + w * 0.08;
      g.setTransform(w, 0, 0, h, cx, s.by);
      g.globalAlpha = 0.65 * o;
      g.drawImage(poolImg, -1, -1, 2, 2);
    };

    for (const s of st) if (!(s.p.y > 0.01) && !s.p.float) drawShadow(s);
    for (const s of st) if (!(s.p.y > 0.01) && !s.p.float) drawContact(s);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    for (const d of decks) if (d.shadow) { g.save(); d.shadow(t); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; }

    const flat = st.filter((s) => s.k <= 0).sort((a, b) => b.p.z - a.p.z);
    const up = st.filter((s) => s.k > 0).sort((a, b) => a.p.z - b.p.z);
    const order = [...flat, ...up];
    for (const d of decks) {
      const at = order.findIndex((s) => !s.deck && s.k > 0 && s.p.z > d.z + 1e-3);
      order.splice(at < 0 ? order.length : at, 0, { deck: d });
    }

    const wrap = (d) => Math.max(0, (d + 0.3) / 1.3);
    for (const s of order) {
      if (s.deck) { g.save(); s.deck.draw(t); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; continue; }
      if (s.p.y > 0.01 && !s.p.float) { drawShadow(s); drawContact(s); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; }
      const { p, phi, k, bx, by } = s, { box, q, pad } = p, Sk = s.s, sx = Sk * p.cy * (p.flip ?? 1);
      if (Math.abs(k) < 0.004) continue;
      const front = k > 0;
      const nL = front ? -Math.sin(phi) * L[1] + Math.cos(phi) * L[2] * p.cy - Math.sin(p.yaw) * L[0] : Math.sin(phi) * L[1] - Math.cos(phi) * L[2];
      const lit = Math.min(1, 0.64 + 0.28 * wrap(nL) + 0.12 * Math.max(0, k));
      const drawCard = (scaleX, darkK) => {
        if (p.spin && p.spring.p > 0.6) {
          const cx = bx + sx * scaleX * ((box.x0 + box.x1) * 0.5);
          const cy = by - k * Sk * ((box.y0 + box.y1) * 0.5);
          g.setTransform(sx * scaleX / q, 0, 0, k * Sk / q, cx, cy);
          g.rotate(t * p.spin);
          g.drawImage(front ? p.img : p.back, -(box.w * q) * 0.5 - pad, -(box.h * q) * 0.5 - pad);
        } else {
          g.setTransform((sx * scaleX) / q, 0, 0, (k * Sk) / q, bx + sx * scaleX * box.x0 - (pad * sx * scaleX) / q, by - k * Sk * box.y1 - (k * pad * Sk) / q);
          g.drawImage(front ? p.img : p.back, 0, 0);
        }
        const a = Math.min(0.88, (1 - lit) * 0.85 + darkK);
        if (a > 0.005 && !p.spin) { g.globalAlpha = a; g.drawImage(p.dark, 0, 0); g.globalAlpha = 1; }
      };
      drawCard(1, 0);
      if (p.slotted && front && k > 0.22) drawCard(0.16, 0.20);
    }

    // ---- 2D Creased Paper Planes, Birds & Rising Sparks ----
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const sp of sparks) {
      if (t < sp.startT || t > sp.endT) continue;
      for (let i = 0; i < 6; i++) {
        const age = ((t - sp.startT + i * 0.65) % 3.6) / 3.6;
        const px = sp.x + Math.sin(age * 6 + i) * 0.65;
        const py = sp.y + age * 3.4;
        const sz = (1 - Math.abs(age * 2 - 1)) * 0.26;
        if (sz < 0.03) continue;
        const [sx, sy, ks] = proj(px, py, sp.z);
        g.fillStyle = sp.color;
        g.strokeStyle = '#3a2216';
        g.lineWidth = 1;
        g.beginPath();
        g.arc(sx, sy, sz * S * ks * 0.5, 0, 7);
        g.fill();
        g.stroke();
      }
    }

    for (const pl of lifePlanes) {
      if (t < pl.startT || t > pl.startT + pl.dur) continue;
      const u = (t - pl.startT) / pl.dur;
      const e = u * u * (3 - 2 * u);
      const px = pl.x0 + (pl.x1 - pl.x0) * e;
      const pz = pl.z0 + (pl.z1 - pl.z0) * e + Math.sin(u * Math.PI * 2) * 1.4;
      const py = pl.y0 + (pl.y1 - pl.y0) * e + Math.sin(u * Math.PI) * 3.8;
      const [sx, sy, ks] = proj(px, py, pz);
      const [gsx, gsy] = proj(px + 0.6, 0, pz + 0.4);
      const wS = S * ks * 0.9;
      g.fillStyle = P2.rgba(shadow, 0.35);
      g.beginPath(); g.ellipse(gsx, gsy, wS * 0.8, wS * 0.3, 0, 0, 7); g.fill();
      g.save();
      g.translate(sx, sy);
      g.rotate(-0.18 + Math.cos(u * Math.PI) * 0.22);
      g.fillStyle = pl.color;
      g.strokeStyle = '#3a2216';
      g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(wS * 1.2, 0); g.lineTo(-wS * 0.9, -wS * 0.55); g.lineTo(-wS * 0.4, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = P2.shade(pl.color, -0.14);
      g.beginPath(); g.moveTo(wS * 1.2, 0); g.lineTo(-wS * 0.4, 0); g.lineTo(-wS * 0.85, wS * 0.42); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = pl.accent;
      g.beginPath(); g.moveTo(wS * 0.8, 0); g.lineTo(-wS * 0.55, -wS * 0.24); g.lineTo(-wS * 0.35, 0); g.closePath(); g.fill();
      g.restore();
    }

    for (const bd of lifeBirds) {
      if (t < bd.startT || t > bd.startT + bd.dur) continue;
      const age = t - bd.startT;
      const px = bd.x0 + bd.vx * age;
      const py = bd.y0 + bd.vy * age + Math.sin(age * 1.4 + bd.phase) * 0.5;
      const pz = bd.z0 + bd.vz * age;
      const [sx, sy, ks] = proj(px, py, pz);
      const wing = Math.sin(age * 7.5 + bd.phase) * 0.45;
      const bW = S * ks * 0.65;
      g.save();
      g.translate(sx, sy);
      g.fillStyle = bd.color;
      g.strokeStyle = '#3a2216';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(-bW, -wing * bW);
      g.lineTo(0, bW * 0.15);
      g.lineTo(bW, -wing * bW);
      g.lineTo(0, -bW * 0.12);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    }

    // Soft warm perimeter vignette
    const vg = g.createRadialGradient(width / 2, height / 2, height * 0.44, width / 2, height / 2, height * 0.95);
    vg.addColorStop(0, 'rgba(42,23,11,0)');
    vg.addColorStop(1, 'rgba(42,23,11,0.10)');
    g.fillStyle = vg;
    g.fillRect(0, 0, width, height);
  }

  function resetTimeline() {
    t = 0;
    firedCues.clear();
    audioLog.length = 0;
    stepDistAcc = 0;
    footToggle = 0;
    recCol.reset();
    liveCol.reset();
    for (const p of pieces) {
      p.spring.reset(p.initialOpen ? 1 : 0);
      p.pending = false;
      p.wait = 0;
      p.targetOpen = p.initialOpen;
    }
    if (hero) {
      [hero.x, hero.z] = HERO0;
      hero.y = 0;
      hero.face = hero.flip = 1;
      hero.walked = 0;
      hero.gait = 0;
    }
    if (camFn) {
      const c = camFn(0);
      if (c) { CAM.x = c.x ?? 0; CAM.z = c.z ?? 0; CAM.zoom = c.zoom ?? 1; }
    }
  }

  function seekTo(targetSec, stepDt = 1 / 60) {
    resetTimeline();
    const steps = Math.max(0, Math.round(targetSec / stepDt));
    for (let i = 0; i < steps; i++) update(stepDt);
    render();
    return t;
  }

  function recordAllEvents(totalDur = 48.0, stepDt = 1 / 60) {
    const prevLive = liveAudioEnabled;
    liveAudioEnabled = false;
    seekTo(totalDur, stepDt);
    const evs = [...audioLog];
    resetTimeline();
    liveAudioEnabled = prevLive;
    return evs;
  }

  return {
    P2, g, cv, proj, VIEW, L, Q, sheet, CAM, decks, walk, pieces,
    get time() { return t; },
    get rnd() { return rnd; },
    setLiveAudio(enabled) { liveAudioEnabled = !!enabled; if (enabled) sfx.unlock(); },
    setMuted(m) { sfx.setMuted(m); },
    sfx,
    printGround, piece, fold, cue, setCamera, setHero, setHeroTarget,
    spawnPaperPlane, spawnBird, spawnSparkStream,
    update, render, resetTimeline, seekTo, recordAllEvents,
    getAudioEvents: () => [...audioLog],
  };
}
