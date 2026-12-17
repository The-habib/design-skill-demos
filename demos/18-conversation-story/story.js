// 18-conversation-story / story.js
// "From Experiment to Automation" — 48-second Pop-Up World Motion Design Story.
// Built on story-harness.js + paperkit-2d.js (P2.drawnPiece layered collage cutouts, open built decks/stairs,
// smooth camera glideSchedule, non-skating distance-phased hero puppet, and frame-exact foley events).

import { createStoryHarness } from './story-harness.js';
import { glideSchedule, smootherstep, checkContinuity } from './lib/paper-motion.js';
import { ACT_CHORDS } from './score.js';

const P = {
  ground: '#efe6d2',
  cream: '#fbf5e6',
  kraft: '#c8a274',
  ink: '#241914',
  shadow: '#593322',
  cobalt: '#2a4f88',
  navy: '#1e355c',
  cyan: '#4389b8',
  blueprint: '#b5c8d8',
  riverDeep: '#2c4762',
  riverMid: '#466a88',
  riverFoam: '#d9e5ea',
  terracotta: '#c45938',
  amber: '#e3a63b',
  glow: '#ffd26e',
  sage: '#4d7359',
  moss: '#365845',
  olive: '#738554',
  plum: '#42365c',
  slate: '#333b4a',
  ochre: '#d49a5c',
  timber: '#a66d42',
  timberDark: '#734525',
  chartreuse: '#a8b848',
};

export function buildStory({ width = 1280, height = 720, showTitles = false } = {}) {
  const H = createStoryHarness({
    width,
    height,
    ground: P.ground,
    shadow: P.shadow,
    kraft: P.kraft,
    gx0: -36,
    gx1: 132,
    gz0: -34,
    gz1: 24,
    view: { pitch: 42, dist: 68, across: 48, focus: 0.56, band: 0.34, ramp: 0.32, maxBlur: 9 },
  });
  const { P2, g, proj } = H;
  const rnd = P2.rng(2026);
  const between = (a, b) => a + rnd() * (b - a);

  // ---- 1. Continuous Printed Ground Scroll (edge-to-edge past z=-34..+24) ----
  const pathCtrl = [
    [-20, 4.5], [-4, 3.8], [5, 2.2], [14, 1.0],
    [24, 0.5], // Act II Viaduct
    [34, 1.6], [46, 2.8], [58, 1.2], [70, 0.4],
    [82, -0.4], // Act IV Summit Terrace
    [92, -0.4], [114, -1.0],
  ];
  const mainTrack = P2.pathLine(pathCtrl, { step: 0.4 });
  const riverX = (z) => 24.0 - z * 0.25 + Math.sin(z * 0.2) * 1.8;

  H.printGround(({ x, X, Z, gz0, gz1, r, washes, ribbon }) => {
    washes([P.blueprint, '#d8dfd8'], 32, -32, 16);
    washes(['#8fb0c4', '#c9d7db'], 26, 16, 44);
    washes([P.ochre, '#e3b998', '#d9cab0'], 32, 44, 72);
    washes(['#e6cf98', '#f5ebd1', '#d9c598'], 32, 72, 126);

    // Subtle Act I drafted blueprint ticks
    x.strokeStyle = P2.rgba(P.cobalt, 0.14);
    x.lineWidth = 1.4;
    for (let wx = -22; wx <= 14; wx += 4) {
      x.beginPath(); x.moveTo(X(wx), Z(-26)); x.lineTo(X(wx), Z(18)); x.stroke();
    }
    for (let wz = -24; wz <= 18; wz += 4) {
      x.beginPath(); x.moveTo(X(-22), Z(wz)); x.lineTo(X(14), Z(wz)); x.stroke();
    }

    // Printed Act II Data Canal (paper cut riverbands running full depth)
    const polyRiver = (halfW, wob) => {
      x.beginPath();
      for (let z = gz0; z <= gz1; z += 0.4) {
        const rx = riverX(z) - halfW + Math.sin(z * 0.7 + wob) * 0.45;
        if (z === gz0) x.moveTo(X(rx), Z(z)); else x.lineTo(X(rx), Z(z));
      }
      for (let z = gz1; z >= gz0; z -= 0.4) {
        const rx = riverX(z) + halfW + Math.cos(z * 0.65 + wob) * 0.45;
        x.lineTo(X(rx), Z(z));
      }
      x.closePath();
      x.fill();
    };
    x.fillStyle = P2.rgba(P.riverFoam, 0.85); polyRiver(3.55, 0.2);
    x.fillStyle = P.riverMid; polyRiver(3.05, 1.1);
    x.fillStyle = P.riverDeep; polyRiver(1.95, 2.3);
    x.strokeStyle = P2.rgba('#ffffff', 0.45);
    x.lineWidth = 2.2;
    for (let z = gz0 + 2; z < gz1 - 2; z += 2.8) {
      const rx = riverX(z) + (r() - 0.5) * 2.2;
      x.beginPath(); x.arc(X(rx), Z(z), 8 + r() * 10, 0.2, 2.6); x.stroke();
    }

    // Copper data trace linking platforms & print yard
    x.strokeStyle = P2.rgba(P.terracotta, 0.35);
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(X(31), Z(-4.5)); x.lineTo(X(35.5), Z(-5.5)); x.lineTo(X(43.5), Z(-5.0)); x.lineTo(X(56), Z(-4.5));
    x.stroke();

    // Winding cream trail with stepping stones
    ribbon(mainTrack.pts, 3.0, '#dcd0b6');
    ribbon(mainTrack.pts, 2.2, P.cream);
    for (let i = 2; i < mainTrack.pts.length - 2; i += 3) {
      const [px, pz] = mainTrack.pts[i];
      x.fillStyle = P2.rgba(P.kraft, 0.5);
      x.beginPath();
      x.ellipse(X(px + (r() - 0.5) * 0.6), Z(pz + (r() - 0.5) * 0.5), 11 + r() * 7, 6 + r() * 4, (r() - 0.5) * 0.4, 0, 7);
      x.fill();
    }

    // Summit plaza compass medallion under Act IV Beacon
    x.strokeStyle = P2.rgba(P.amber, 0.42);
    x.lineWidth = 3;
    for (const rad of [4.8, 7.6, 10.2]) {
      x.beginPath(); x.ellipse(X(91), Z(-4.5), rad * 16, rad * 14, 0, 0, 7); x.stroke();
    }
  });

  // ---- 2. Layered Paper Prop Makers (P2.drawnPiece) ----
  const discCircle = (gg, x, y, r) => { gg.beginPath(); gg.arc(x, y, r, 0, 7); gg.fill(); };
  const rrect = (gg, x, y, w, h, rad = 0.14) => { gg.beginPath(); gg.roundRect(x, y, w, h, rad); gg.fill(); };

  const makeTerminal = () => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P.kraft); rrect(gg, -1.65, 0, 3.3, 1.3, 0.15);
    gg.fillStyle = ink(P.slate); rrect(gg, -1.4, 1.15, 2.8, 2.25, 0.2);
    gg.fillStyle = ink('#172330'); rrect(gg, -1.12, 1.45, 2.24, 1.65, 0.14);
    gg.fillStyle = ink(P.cobalt, 'print');
    gg.fillRect(-0.92, 2.55, 1.25, 0.16);
    gg.fillRect(-0.92, 2.22, 1.65, 0.16);
    gg.fillStyle = ink(P.amber, 'print');
    gg.fillRect(-0.92, 1.88, 0.95, 0.18);
    gg.fillStyle = ink(P.terracotta); discCircle(gg, 1.05, 0.65, 0.22);
    gg.fillStyle = ink(P.sage); discCircle(gg, 0.45, 0.65, 0.22);
  }, { w: 4.1, h: 4.2, name: 'terminal' });

  const makeFlasks = () => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P.timber); rrect(gg, -1.35, 0, 2.7, 0.55, 0.1);
    gg.fillStyle = ink(P.timberDark); rrect(gg, -1.1, 0.45, 0.26, 2.4, 0.08);
    rrect(gg, 0.84, 0.45, 0.26, 2.4, 0.08);
    gg.fillStyle = ink(P.timber); rrect(gg, -1.25, 1.8, 2.5, 0.28, 0.08);
    for (const [fx, col, h] of [[-0.55, P.cyan, 2.5], [0, P.terracotta, 2.8], [0.55, P.amber, 2.35]]) {
      gg.fillStyle = ink('#e8f1f5'); rrect(gg, fx - 0.22, 0.48, 0.44, h, 0.2);
      gg.fillStyle = ink(col); rrect(gg, fx - 0.16, 0.56, 0.32, h * 0.56, 0.14);
    }
  }, { w: 3.4, h: 3.9, name: 'flasks' });

  const makeBookStack = () => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P.cobalt); rrect(gg, -1.2, 0, 2.4, 0.65, 0.1);
    gg.fillStyle = ink(P.terracotta); rrect(gg, -1.05, 0.6, 2.1, 0.58, 0.1);
    gg.fillStyle = ink(P.ochre); rrect(gg, -0.88, 1.12, 1.75, 0.52, 0.1);
    gg.fillStyle = ink(P.cream, 'print');
    gg.fillRect(-0.8, 0.25, 1.4, 0.14);
    gg.fillRect(-0.7, 0.82, 1.2, 0.12);
  }, { w: 3.1, h: 2.4, name: 'books' });

  const makeTelegramArch = () => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P.cobalt); rrect(gg, -2.1, 0, 0.82, 4.3, 0.14);
    rrect(gg, 1.28, 0, 0.82, 4.3, 0.14);
    gg.fillStyle = ink(P.cyan); rrect(gg, -2.35, 3.85, 4.7, 1.1, 0.22);
    gg.fillStyle = ink(P.cream);
    gg.beginPath(); gg.moveTo(0.85, 4.4); gg.lineTo(-0.85, 4.82); gg.lineTo(-0.35, 4.4); gg.lineTo(-0.75, 4.0); gg.closePath(); gg.fill();
    gg.fillStyle = ink(P.amber, 'print');
    gg.fillRect(-1.85, 1.2, 0.32, 1.8); gg.fillRect(1.53, 1.2, 0.32, 1.8);
  }, { w: 5.4, h: 5.7, name: 'tgArch' });

  const makeSign429 = () => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P.timberDark); rrect(gg, -0.22, 0, 0.44, 2.5, 0.08);
    gg.fillStyle = ink(P.terracotta); rrect(gg, -1.2, 1.75, 2.4, 1.35, 0.18);
    gg.fillStyle = ink(P.cream, 'print');
    gg.font = 'bold 0.72px monospace'; gg.textAlign = 'center'; gg.fillText('429', 0, 2.2);
  }, { w: 3.1, h: 3.8, name: 'sign429' });

  const makeTower = (mainCol, accentCol, label, h = 6.2) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P.cream); rrect(gg, -1.7, 0, 3.4, h * 0.55, 0.16);
    gg.fillStyle = ink(mainCol); rrect(gg, -1.45, h * 0.25, 2.9, h * 0.68, 0.24);
    gg.fillStyle = ink(accentCol); rrect(gg, -1.05, h * 0.52, 2.1, h * 0.28, 0.18);
    gg.fillStyle = ink(P.amber); rrect(gg, -0.55, 0, 1.1, 1.25, 0.4);
    gg.fillStyle = ink(P.cream, 'print');
    gg.font = 'bold 0.92px sans-serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
    gg.fillText(label, 0, h * 0.66);
  }, { w: 4.4, h: h + 1.0, name: `tower_${label}` });

  const makeBollard = () => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P.slate); rrect(gg, -0.35, 0, 0.7, 1.5, 0.12);
    gg.fillStyle = ink(P.amber); rrect(gg, -0.45, 1.25, 0.9, 0.42, 0.14);
  }, { w: 1.5, h: 2.3, name: 'bollard' });

  const makeRisoBody = () => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P.cobalt); rrect(gg, -2.5, 0, 5.0, 3.2, 0.24);
    gg.fillStyle = ink(P.cream); rrect(gg, -2.7, 2.2, 5.4, 0.72, 0.16);
    gg.fillStyle = ink(P.terracotta); rrect(gg, -1.9, 2.85, 3.8, 1.5, 0.22);
    gg.fillStyle = ink(P.amber); discCircle(gg, 1.35, 3.6, 0.42);
    gg.fillStyle = ink(P.ink, 'print');
    gg.fillRect(-2.0, 0.75, 1.6, 0.95);
    gg.fillStyle = ink(P.cream, 'print');
    gg.font = 'bold 0.55px monospace'; gg.textAlign = 'center'; gg.fillText('RISO · 17', 0.4, 1.15);
  }, { w: 6.2, h: 5.2, name: 'risoBody' });

  const makeInkDrum = (col, accent) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(col); discCircle(gg, 0, 1.1, 1.08);
    gg.fillStyle = ink(accent); discCircle(gg, 0, 1.1, 0.62);
    gg.fillStyle = ink(P.cream); rrect(gg, -0.14, 0.25, 0.28, 1.7, 0.08);
    gg.fillStyle = ink(P.ink); discCircle(gg, 0, 1.1, 0.2);
  }, { w: 2.9, h: 2.9, name: 'drum' });

  const makeSkillFanCard = (bg, accent, tag) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P.cream); rrect(gg, -1.15, 0, 2.3, 3.8, 0.14);
    gg.fillStyle = ink(bg); rrect(gg, -0.96, 0.35, 1.92, 3.2, 0.1);
    gg.fillStyle = ink(accent); discCircle(gg, 0, 2.25, 0.62);
    gg.fillStyle = ink(P.cream, 'print');
    gg.font = 'bold 0.42px monospace'; gg.textAlign = 'center'; gg.fillText(tag, 0, 0.85);
  }, { w: 3.0, h: 4.5, name: `fan_${tag}` });

  const makeLaunchBeacon = () => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P.cream);
    gg.beginPath(); gg.moveTo(-2.3, 0); gg.lineTo(2.3, 0); gg.lineTo(1.6, 5.2); gg.lineTo(-1.6, 5.2); gg.closePath(); gg.fill();
    gg.fillStyle = ink(P.cobalt); rrect(gg, -1.9, 1.6, 3.8, 1.0, 0.14);
    gg.fillStyle = ink(P.terracotta); rrect(gg, -1.75, 4.9, 3.5, 0.85, 0.16);
    gg.fillStyle = ink(P.glow); rrect(gg, -1.05, 5.7, 2.1, 1.25, 0.22);
    gg.fillStyle = ink(P.cobalt);
    gg.beginPath(); gg.arc(0, 6.95, 1.35, 0, Math.PI, false); gg.fill();
    gg.fillStyle = ink(P.amber); rrect(gg, -0.14, 7.8, 0.28, 1.15, 0.1);
    gg.fillStyle = ink(P.terracotta); rrect(gg, -0.65, 0, 1.3, 1.45, 0.55);
    gg.fillStyle = ink(P.cream, 'print');
    gg.font = 'bold 0.46px monospace'; gg.textAlign = 'center'; gg.fillText('PAGES · LIVE', 0, 2.02);
  }, { w: 5.5, h: 9.8, name: 'launchBeacon' });

  const makeCanvasDome = () => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P.cream); rrect(gg, -2.9, 0, 5.8, 2.4, 0.2);
    gg.fillStyle = ink(P.cobalt); gg.beginPath(); gg.arc(0, 2.35, 2.55, 0, Math.PI, false); gg.fill();
    gg.fillStyle = ink(P.cyan); gg.beginPath(); gg.arc(0, 2.45, 1.55, 0, Math.PI, false); gg.fill();
    gg.fillStyle = ink(P.glow); rrect(gg, -0.75, 0, 1.5, 1.5, 0.65);
    gg.fillStyle = ink(P.amber, 'print'); gg.fillRect(-2.4, 2.25, 4.8, 0.24);
  }, { w: 6.8, h: 5.8, name: 'canvasDome' });

  const makeFern = (col, w = 2.8, h = 2.2, lobes = 7) => [
    P2.roughen(P2.shape.mound(rnd, { w, h, lobes, depth: 0.35 }), rnd),
    (card) => {
      card.gradient(P2.shade(col, 0.16), P2.shade(col, -0.22), 0.3);
      card.marks('leaf', { color: P2.shade(col, 0.38), alpha: 0.4, size: 0.16 });
      card.innerShade(P.ink, { alpha: 0.28, blurPx: 5 });
    },
  ];
  const makeRockCluster = (col, w = 4.2, h = 2.6) => [
    P2.roughen(P2.shape.mound(rnd, { w, h, lobes: 4, depth: 0.22 }), rnd),
    (card) => {
      card.gradient(P2.shade(col, 0.15), P2.shade(col, -0.25), 0.4);
      card.marks('dot', { color: P.cream, alpha: 0.26, size: 0.05 });
      card.innerShade(P.ink, { alpha: 0.3, blurPx: 6 });
    },
  ];
  const makeCypress = (col, h = 4.4) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P.timberDark); rrect(gg, -0.22, 0, 0.44, h * 0.35, 0.08);
    gg.fillStyle = ink(col); gg.beginPath(); gg.ellipse(0, h * 0.58, h * 0.24, h * 0.4, 0, 0, 7); gg.fill();
    gg.fillStyle = ink(P2.shade(col, 0.2)); gg.beginPath(); gg.ellipse(-h * 0.05, h * 0.62, h * 0.11, h * 0.24, 0, 0, 7); gg.fill();
  }, { w: h * 0.72, h: h + 0.6, name: 'cypress' });

  const makeHill = (w, h, col) => [
    P2.roughen(P2.shape.hill(rnd, { w, h, bumps: 3 }), rnd),
    (card) => {
      card.gradient(P2.shade(col, 0.14), P2.shade(col, -0.18), 0.15);
      card.marks('dot', { color: P.cream, alpha: 0.2, size: 0.04 });
      card.innerShade(P.ink, { alpha: 0.24, blurPx: 7 });
    },
  ];

  // ---- 3. Built Open Bridges & Summit Terrace Deck ----
  const BX = 24.0, BZ = 0.5, BHS = 4.6, BW = 1.65;
  const bridgeH = (u) => { const d = Math.abs(u); return d >= BHS ? 0 : (1 - d / BHS) * 1.15; };
  const makeRail = (rh) => {
    const pts = [[-BHS, 0], [BHS, 0]];
    for (let i = 10; i >= 0; i--) { const u = -BHS + (2 * BHS * i) / 10; pts.push([u, bridgeH(u) + rh]); }
    return [pts, (card) => {
      card.gradient(P.timber, P.timberDark, 0.3);
      card.marks('brick', { color: P.ink, alpha: 0.32, size: 0.09 });
      card.innerShade(P.ink, { alpha: 0.28, blurPx: 5 });
    }];
  };
  const bridgeRailBack = H.piece(...makeRail(0.36), { x: BX, z: BZ - BW, title: 'viaduct_back' });
  const bridgeRailFront = H.piece(...makeRail(0.18), { x: BX, z: BZ + BW, title: 'viaduct_front' });

  const makeDeckCanvas = (w, d) => {
    const pr = P2.printCard(P2.shape.rect(w, d), {
      pxPerUnit: H.Q, sheet: H.sheet, seed: 88,
      paint: (card) => { card.gradient('#c78d57', '#9c663a', 0.35); card.marks('stripe', { color: P.ink, alpha: 0.36, size: 0.08 }); },
    });
    return pr.canvas;
  };
  const deckPrint = makeDeckCanvas(2 * BHS, 2 * BW);
  const deckSpec = (rise) => ({
    print: deckPrint, x0: BX - BHS, x1: BX + BHS, z0: BZ - BW, z1: BZ + BW,
    heightAt: (x) => bridgeH(x - BX), rise, light: [H.L[0], H.L[1]], edge: 0,
  });
  H.decks.push({
    z: BZ - BW,
    draw: () => P2.drawDeck2D(g, proj, deckSpec(Math.max(0, Math.min(1, bridgeRailBack.spring.p)))),
    shadow: () => P2.deckShadow2D(g, proj, { ...deckSpec(Math.max(0, Math.min(1, bridgeRailBack.spring.p))), light3: H.L, color: P.shadow, alpha: 0.36 }),
  });

  // Act IV Summit Terrace Deck (symmetric front wall aligned flush under SZ1)
  const SX0 = 78.5, SX1 = 98.5, SZ0 = -7.2, SZ1 = 2.4, SW = SX1 - SX0;
  const summitH = (x) => (x < SX0 ? 0 : x < SX0 + 5.0 ? ((x - SX0) / 5.0) * 1.35 : 1.35);
  const summitDeckImg = makeDeckCanvas(SW, SZ1 - SZ0);
  const summitFrontSkirt = H.piece(
    [[-SW / 2, 0], [SW / 2, 0], [SW / 2, 1.38], [-SW / 2 + 5.0, 1.38], [-SW / 2, 0.08]],
    (card) => {
      card.gradient(P.timber, P.timberDark, 0.35);
      card.marks('brick', { color: P.ink, alpha: 0.35, size: 0.08 });
      card.innerShade(P.ink, { alpha: 0.25, blurPx: 5 });
    },
    { x: (SX0 + SX1) * 0.5, z: SZ1, size: 0.85, title: 'summit_wall' }
  );
  const summitSpec = (rise) => ({
    print: summitDeckImg, x0: SX0, x1: SX1, z0: SZ0, z1: SZ1,
    heightAt: summitH, rise, light: [H.L[0], H.L[1]], edge: 0,
  });
  H.decks.push({
    z: SZ0,
    draw: () => P2.drawDeck2D(g, proj, summitSpec(Math.max(0, Math.min(1, summitFrontSkirt.spring.p)))),
    shadow: () => P2.deckShadow2D(g, proj, { ...summitSpec(Math.max(0, Math.min(1, summitFrontSkirt.spring.p))), light3: H.L, color: P.shadow, alpha: 0.32 }),
  });

  H.walk.add({ heightAt: (x, z) => (Math.abs(x - BX) < BHS && Math.abs(z - BZ) < BW ? bridgeH(x - BX) : null) });
  H.walk.add({ heightAt: (x, z) => (x >= SX0 && x <= SX1 && z >= SZ0 && z <= SZ1 ? summitH(x) : null) });

  // ---- 4. Place All 4 Chapters of Pop-Up Cards ----
  const place = (def, x, z, opts = {}) => H.piece(def[0], def[1], { x, z, ...opts });
  const backdrop = [];
  const act1 = [];
  const act2 = [];
  const act3 = [];
  const act4 = [];

  for (let hx = -26; hx <= 122; hx += 13) {
    backdrop.push(place(makeHill(19, between(4.8, 7.2), hx < 18 ? P.blueprint : hx < 46 ? '#9cb3bf' : hx < 74 ? '#cca886' : '#dec695'),
      hx, between(-14.5, -11.5), { yaw: between(-0.15, 0.15), initialOpen: true }));
  }

  // ACT I landmarks (x: -8 .. +16)
  act1.push(place(makeTerminal(), -0.5, -4.5, { yaw: 0.14, title: 'act1_term' }));
  act1.push(place(makeFlasks(), 4.2, -3.2, { yaw: -0.1, title: 'act1_flasks' }));
  act1.push(place(makeSign429(), 2.2, 5.2, { yaw: 0.15, sway: 0.25, title: 'act1_429' }));
  act1.push(place(makeTelegramArch(), 8.8, -5.2, { yaw: -0.08, title: 'act1_tg_arch' }));
  act1.push(place(makeBookStack(), 13.8, -3.6, { yaw: 0.12, title: 'act1_books' }));
  act1.push(place(makeCypress(P.sage, 4.2), -5.5, -5.0, { slotted: true, sway: 0.3, title: 'act1_tree1' }));
  act1.push(place(makeFern(P.sage, 3.2, 2.0, 6), 12.2, -1.8, { sway: 0.45, title: 'act1_fern' }));

  // ACT II landmarks (x: 20 .. 49) — contrast-fixed FB tower!
  act2.push(bridgeRailBack, bridgeRailFront);
  act2.push(place(makeTower(P.cobalt, P.cyan, 'TG', 5.8), 31.0, -4.8, { yaw: 0.12, title: 'act2_tg' }));
  act2.push(place(makeTower(P.slate, P.cyan, 'X', 6.4), 35.5, -6.2, { yaw: -0.08, title: 'act2_x' }));
  act2.push(place(makeTower('#3a5796', P.navy, 'FB', 5.5), 39.8, -4.5, { yaw: 0.1, title: 'act2_fb' }));
  act2.push(place(makeTower(P.plum, P.chartreuse, 'DEV', 6.0), 43.8, -5.8, { yaw: -0.12, title: 'act2_dev' }));
  act2.push(place(makeTower(P.ink, P.amber, 'M', 5.4), 47.6, -4.2, { yaw: 0.08, title: 'act2_med' }));
  act2.push(place(makeBollard(), 18.2, -1.4, { title: 'act2_bol1' }));
  act2.push(place(makeBollard(), 29.6, 2.6, { title: 'act2_bol2' }));
  for (const [rx, rz] of [[19.8, 4.2], [20.2, -4.2], [27.8, -4.0], [28.2, 4.8]]) {
    act2.push(place(makeFern(P.moss, 2.4, 2.6, 5), rx, rz, { sway: 0.65, title: `reed_${rx}` }));
  }

  // ACT III landmarks (x: 52 .. 74)
  act3.push(place(makeRisoBody(), 55.2, -4.8, { yaw: 0.12, title: 'act3_riso' }));
  act3.push(place(makeInkDrum(P.cobalt, P.amber), 53.8, -4.5, { y: 1.8, spin: 1.35, float: true, sharp: true, title: 'act3_drumA' }));
  act3.push(place(makeInkDrum(P.terracotta, P.cream), 56.8, -4.5, { y: 2.3, spin: -1.1, float: true, sharp: true, title: 'act3_drumB' }));
  const fanConfigs = [
    [60.8, -5.8, 0.25, P.cobalt, P.terracotta, '01 RISO'],
    [62.6, -6.4, 0.12, P.terracotta, P.amber, '05 LOOM'],
    [64.5, -6.8, 0.0, P.sage, P.cream, '08 P5JS'],
    [66.4, -6.4, -0.12, P.ochre, P.cobalt, '13 ANAT'],
    [68.2, -5.8, -0.24, P.slate, P.terracotta, '15 GRID'],
  ];
  for (const [fx, fz, fyaw, bg, ac, tag] of fanConfigs) {
    act3.push(place(makeSkillFanCard(bg, ac, tag), fx, fz, { yaw: fyaw, sway: 0.15, title: `act3_${tag}` }));
  }
  act3.push(place(makeTower(P.amber, P.slate, 'LOCK', 4.8), 72.2, -4.2, { yaw: -0.14, title: 'act3_lock' }));

  // ACT IV landmarks (x: 78 .. 104, sitting flush on Summit Deck y = 1.35)
  act4.push(summitFrontSkirt);
  act4.push(place(makeCanvasDome(), 87.0, -4.2, { y: 1.35, yaw: 0.1, title: 'act4_dome' }));
  act4.push(place(makeLaunchBeacon(), 93.6, -4.6, { y: 1.35, yaw: -0.12, title: 'act4_beacon' }));
  act4.push(place(makeSkillFanCard(P.cobalt, P.glow, 'CANVAS'), 83.2, -2.6, { y: 1.35, yaw: 0.18, title: 'act4_canvas' }));
  act4.push(place(makeCypress(P.olive, 4.8), 80.2, -5.0, { y: 0.4, slotted: true, sway: 0.3, title: 'act4_treeL' }));
  act4.push(place(makeCypress(P.sage, 5.0), 97.4, -3.5, { y: 1.35, slotted: true, sway: 0.3, title: 'act4_treeR' }));
  act4.push(place(makeBollard(), 102.5, 2.2, { title: 'act4_bolR' }));

  // Varied foreground blurred silhouettes along bottom frame (zero stamped repeats)
  const fgConfigs = [
    [-14, 11.4, makeFern(P.olive, 4.4, 2.8, 8)],
    [-2, 12.2, makeRockCluster('#8b9bb0', 4.2, 2.3)],
    [10, 11.0, makeFern(P.moss, 3.8, 2.6, 5)],
    [21, 11.8, makeRockCluster('#6b889c', 3.9, 2.1)],
    [33, 12.4, makeFern(P.sage, 4.6, 2.7, 7)],
    [45, 11.2, makeRockCluster(P.ochre, 4.4, 2.4)],
    [57, 12.0, makeFern(P.olive, 4.1, 2.9, 6)],
    [70, 11.5, makeRockCluster('#b38b6b', 4.5, 2.5)],
    [82, 12.2, makeFern(P.moss, 4.3, 2.8, 8)],
    [95, 11.4, makeRockCluster('#bd9f71', 4.0, 2.2)],
    [108, 11.8, makeFern(P.sage, 4.5, 2.9, 6)],
  ];
  for (const [fx, fz, fdef] of fgConfigs) {
    H.piece(...fdef, { x: fx, z: fz, yaw: between(-0.22, 0.22), sway: 0.38, initialOpen: true });
  }

  // ---- 5. Articulated Courier Builder Hero Puppet ----
  const bodyPts = P2.fromDrawing((gg) => {
    gg.fillStyle = '#000';
    gg.beginPath(); gg.roundRect(-0.56, 0.45, 1.12, 1.48, 0.15); gg.fill();
    gg.beginPath(); gg.arc(0, 2.38, 0.48, 0, 7); gg.fill();
    gg.beginPath(); gg.moveTo(-0.62, 2.56); gg.lineTo(0.68, 2.56); gg.lineTo(0, 3.05); gg.closePath(); gg.fill();
  }, { w: 1.6, h: 3.3, name: 'courier' });

  const heroBody = H.piece(bodyPts, (card) => {
    const { box, g: gg } = card;
    card.fill(P.cobalt);
    card.draw(() => {
      gg.fillStyle = P.amber; gg.fillRect(-box.w * 0.44, box.y0 + box.h * 0.43, box.w * 0.88, 0.16);
      gg.fillStyle = '#f2dec2'; gg.beginPath(); gg.arc(0, box.y0 + box.h * 0.74, 0.43, 0, 7); gg.fill();
      gg.fillStyle = P.terracotta; gg.fillRect(-box.w * 0.48, box.y0 + box.h * 0.82, box.w * 0.96, 0.22);
    });
  }, { x: -5.5, z: 3.8, sharp: true, initialOpen: true, title: 'hero_body' });

  const legShape = P2.shape.rect(0.42, 0.65);
  const legPaint = (card) => { card.fill(P.ink); };
  const legL = H.piece(legShape, legPaint, { x: -5.72, z: 3.84, sharp: true, initialOpen: true });
  const legR = H.piece(legShape, legPaint, { x: -5.28, z: 3.76, sharp: true, initialOpen: true });

  H.setHero(heroBody, {
    step: 0.92,
    parts: [
      { p: legL, dx: -0.22, dy: 0, dz: 0.04, leg: 0, headBob: true },
      { p: legR, dx: 0.22, dy: 0, dz: -0.04, leg: 1, headBob: true },
    ],
  });

  // ---- 6. Scripted Living Elements (High-flying Paper Planes, Sparks, Bird Flock) ----
  H.spawnSparkStream(4.2, 2.2, -3.2, 1.5, 13.0, P.amber);
  H.spawnPaperPlane({ x0: 8.8, y0: 5.8, z0: -4.2, x1: 31.0, y1: 6.2, z1: -4.2, startT: 3.4, dur: 4.0, color: P.cream, accent: P.cobalt });
  H.spawnPaperPlane({ x0: 8.8, y0: 6.0, z0: -3.5, x1: 36.0, y1: 6.2, z1: -5.4, startT: 7.4, dur: 4.0, color: P.cream, accent: P.terracotta });
  H.spawnPaperPlane({ x0: 31.0, y0: 6.2, z0: -4.2, x1: 55.2, y1: 5.2, z1: -4.5, startT: 15.8, dur: 4.4, color: P.cream, accent: P.cobalt });
  for (let i = 0; i < 6; i++) {
    H.spawnBird({
      x0: 72 - i * 2.2, y0: 6.6 + (i % 3) * 0.8, z0: -4.5 + (i % 2) * 1.8,
      vx: 3.6, vy: 0.12, vz: -0.15, startT: 36.8 + i * 0.45, dur: 11.5, phase: i * 0.9, color: P.cream,
    });
  }

  // ---- 7. Scripted Camera Glide + Waypoint Hero Walk + Lead-Ahead 4-Act Cues ----
  const glide = glideSchedule({
    duration: 48.0, fps: 60, holdStart: 2.2, easeIn: 2.5, easeOut: 3.0, holdEnd: 3.5,
    dips: [
      { at: 0.22, amount: 0.55, width: 0.08 },
      { at: 0.52, amount: 0.48, width: 0.08 },
      { at: 0.82, amount: 0.52, width: 0.08 },
    ],
  });

  const camEval = (sec) => {
    const u = glide(sec);
    const x = -1.0 + u * 89.0 + Math.sin(sec * 0.35) * 0.15;
    const endOut = smootherstep(41.5, 47.0, sec) * 0.08;
    const zoom = 1.04 - 0.06 * Math.sin(u * Math.PI) - endOut;
    return { x, z: 0.2, zoom };
  };
  H.setCamera(camEval);

  const waypoints = [
    { t: 0.0,  x: -5.5, z: 3.8, face: 1 },
    { t: 2.0,  x: -5.5, z: 3.8, face: 1 },
    { t: 7.5,  x: 6.5,  z: 2.1, face: 1 },
    { t: 10.5, x: 14.5, z: 1.0, face: 1 },
    { t: 15.8, x: 24.0, z: 0.5, face: 1 },
    { t: 22.0, x: 40.0, z: 2.2, face: 1 },
    { t: 28.0, x: 56.0, z: 1.5, face: 1 },
    { t: 34.0, x: 70.5, z: 0.4, face: 1 },
    { t: 40.5, x: 87.5, z: -0.4, face: 1 },
    { t: 43.0, x: 89.5, z: -0.4, face: -1 },
    { t: 48.0, x: 89.5, z: -0.4, face: -1 },
  ];

  H.setHeroTarget((sec) => {
    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i], b = waypoints[i + 1];
      if (sec >= a.t && sec <= b.t) {
        const u = smootherstep(a.t, b.t, sec);
        return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, speed: 6.5, face: b.face };
      }
    }
    const last = waypoints[waypoints.length - 1];
    return { x: last.x, z: last.z, speed: 6.5, face: last.face };
  });

  // Lead-ahead fold waves: upcoming landmarks unfold naturally as they enter focus (~2-3 s early)
  H.cue(0.4,  () => act1.forEach((p, i) => H.fold(p, true, i * 0.52)));
  H.cue(9.5,  () => { H.fold(bridgeRailBack, true, 0); H.fold(bridgeRailFront, true, 0.08); });
  H.cue(10.6, () => act2.slice(2, 7).forEach((p, i) => H.fold(p, true, i * 0.60)));
  H.cue(11.8, () => act2.slice(7).forEach((p, i) => H.fold(p, true, i * 0.48)));
  H.cue(21.2, () => act3.forEach((p, i) => H.fold(p, true, i * 0.54)));
  H.cue(31.5, () => act4.forEach((p, i) => H.fold(p, true, i * 0.58)));

  const origRender = H.render;
  H.render = () => {
    origRender();
    if (!showTitles) return;
    const t = H.time;
    const act = [...ACT_CHORDS].reverse().find((a) => t >= a.t) || ACT_CHORDS[0];
    const age = t - act.t;
    const slide = smootherstep(0, 0.55, age);
    const out = t > 46.8 ? 1 - smootherstep(46.8, 48.0, t) : 1;
    const alpha = slide * out;
    if (alpha < 0.02) return;

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.save();
    g.globalAlpha = alpha;
    const bx = 28, by = height - 86 + (1 - slide) * 18;
    const bw = 376, bh = 58;
    g.shadowColor = 'rgba(42, 22, 10, 0.35)';
    g.shadowBlur = 14;
    g.shadowOffsetY = 5;
    g.fillStyle = P.cream;
    g.strokeStyle = P.ink;
    g.lineWidth = 2;
    g.beginPath(); g.roundRect(bx, by, bw, bh, 4); g.fill(); g.stroke();
    g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.fillStyle = P.terracotta;
    g.fillRect(bx + 10, by + 10, 4, bh - 20);
    g.fillStyle = P.ink;
    g.font = '600 15px Georgia, serif';
    g.textBaseline = 'top';
    g.fillText(act.title, bx + 24, by + 11);
    g.fillStyle = '#5c4b3b';
    g.font = '12.5px Georgia, serif';
    g.fillText(act.sub, bx + 24, by + 33);
    g.restore();
  };

  const cont = checkContinuity((s) => { const c = camEval(s); return { x: c.x, z: c.z, dist: 68 / c.zoom }; }, { duration: 48, fps: 30, maxPosStep: 1.5 });
  if (!cont.ok) console.warn('Camera continuity check flagged:', cont.issues.slice(0, 3));

  H.resetTimeline();
  return H;
}
