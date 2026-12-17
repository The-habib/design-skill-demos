import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { createHarness2D } from './harness-2d.js';

// Palette derived specifically for Sandstone Mesa Astronomical Observatory:
// Pale warm desert floor (~0.2 brighter than terracotta/cobalt cards) + warm coral shadows
const C = {
  ground: '#e2ceb3',
  washSage: '#c9bd9b',
  washWarm: '#e8c499',
  washOchre: '#d8aa7d',
  arroyo: '#b97e52',
  arroyoDeep: '#955d38',
  trail: '#f4ead7',
  domeWall: '#f0e7d6',
  domeRoof: '#2e5173',
  domeAccent: '#d96338',
  copper: '#c85b35',
  brass: '#e6b24d',
  cactus: ['#4d7a5b', '#6c9159', '#385e4b'],
  rock: ['#bf8a68', '#a36b4d', '#d3a584'],
  bloom: '#e64b2e',
  ink: '#3a1f14',
  shadow: '#7a3520',
  kraft: '#cfa97f',
};

const pathX = (z) => -4 + z * 0.28 + Math.sin(z * 0.22 + 0.8) * 2.8;
const arroyoX = (z) => 11 - z * 0.42 + Math.sin(z * 0.16) * 3.4;
const BZ = 0.2;
const HERO_AT = [pathX(4.2) + 0.4, 4.2];

const H = createHarness2D({
  ground: C.ground,
  shadow: C.shadow,
  kraft: C.kraft,
  grade: 'saturate(1.25) contrast(1.06)',
  view: { pitch: 42, dist: 72, across: 52, focus: 0.54, band: 0.30, ramp: 0.32, maxBlur: 9 },
  light: [-0.72, 1.08, 0.42],
  play: true,
  subject: HERO_AT,
});
const { g, proj, L } = H;
const D = P2.draw2;

// 1. Continuous printed ground sheet running past every frame edge
H.printGround(({ x, W, GQ, X, Z, GX0, GX1, GZ0, GZ1, rnd, washes, ribbon, drifts }) => {
  washes([C.washSage, C.washWarm, C.washWarm, C.washOchre]);

  // Dry terracotta arroyo wash channel (no fake water)
  ribbon(arroyoX, 5.4, P2.rgba('#e9d4b5', 0.9), 0.25);
  ribbon(arroyoX, 3.8, P2.rgba(C.arroyo, 0.72), 0.3);
  ribbon(arroyoX, 1.6, P2.rgba(C.arroyoDeep, 0.48), 0.35);

  // Flagstone path curving to the observatory ridge & bridge
  for (let k = 0; k < 3; k++) {
    ribbon(pathX, 2.6 - k * 0.35, P2.rgba(C.trail, 0.62 + k * 0.12), 0.22);
  }
  for (let k = 0; k < 2; k++) {
    x.strokeStyle = P2.rgba(C.trail, 0.72);
    x.lineWidth = (2.1 - k * 0.4) * GQ;
    x.lineCap = x.lineJoin = 'round';
    x.beginPath();
    for (let wx = pathX(BZ); wx <= GX1; wx += 0.5) {
      const wz = BZ + Math.sin(wx * 0.25) * 0.45;
      (wx === pathX(BZ) ? x.moveTo : x.lineTo).call(x, X(wx), Z(wz));
    }
    x.stroke();
  }

  // Flagstone blocks along path + desert scrub drifts
  for (let z = GZ0; z < GZ1; z += 1.45) {
    const px = pathX(z) + (rnd() - 0.5) * 0.8;
    x.fillStyle = P2.rgba('#e9dcc4', 0.85);
    x.strokeStyle = P2.rgba(C.shadow, 0.25);
    x.lineWidth = 0.06 * GQ;
    x.beginPath();
    x.roundRect(X(px) - 0.55 * GQ, Z(z) - 0.35 * GQ, 1.1 * GQ, 0.7 * GQ, 0.18 * GQ);
    x.fill();
    x.stroke();
  }

  drifts((px, py) => {
    if (rnd() < 0.78) {
      x.strokeStyle = P2.rgba(rnd() < 0.5 ? '#8a915e' : '#b28557', 0.72);
      x.lineWidth = 0.08 * GQ;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + (rnd() - 0.5) * 0.2 * GQ, py - (0.28 + rnd() * 0.26) * GQ);
      x.stroke();
    } else {
      x.fillStyle = C.bloom;
      for (let q = 0; q < 4; q++) {
        const a = (q / 4) * Math.PI * 2;
        x.beginPath();
        x.arc(px + Math.cos(a) * 0.11 * GQ, py + Math.sin(a) * 0.11 * GQ, 0.08 * GQ, 0, 7);
        x.fill();
      }
    }
  });
});

// 2. Layered cardstock shapes & collage painters
let rnd = P2.rng(209);
const between = (a, b) => a + rnd() * (b - a);
const pick = (a) => a[Math.floor(rnd() * a.length)];

const observatoryDome = (w = 7.4) => {
  const h = w * 0.86;
  const pts = P2.fromDrawing((gg) => {
    D.rect(gg, -w * 0.44, 0, w * 0.88, h * 0.52, 0.08);
    D.ell(gg, 0, h * 0.52, w * 0.42, h * 0.42);
    // Telescope slit & barrel poking cleanly within outer silhouette
    D.rect(gg, 0.25, h * 0.62, w * 0.36, h * 0.14, 0.05);
  }, { w: w * 1.1, h: h * 1.05, name: 'observatory' });
  const paint = (P) => {
    const { box, g: gg } = P;
    P.gradient(C.domeWall, P2.shade(C.domeWall, -0.14), 0.3);
    P.marks('brick', { color: P2.shade(C.domeWall, -0.25), alpha: 0.38, size: 0.12 });
    // Rotating cobalt observatory dome top layer
    P.draw(() => {
      gg.fillStyle = C.domeRoof;
      gg.beginPath();
      gg.arc(0, box.y0 + box.h * 0.5, box.w * 0.41, 0, Math.PI);
      gg.fill();
      // Cream architectural ribs across dome
      gg.strokeStyle = P2.rgba(C.domeWall, 0.8);
      gg.lineWidth = 0.14;
      for (const ox of [-0.22, 0, 0.22]) {
        gg.beginPath();
        gg.moveTo(box.w * ox * 0.6, box.y0 + box.h * 0.5);
        gg.quadraticCurveTo(box.w * ox, box.y0 + box.h * 0.72, 0, box.y0 + box.h * 0.91);
        gg.stroke();
      }
      // Copper arched doorway & brass shutter
      gg.fillStyle = C.copper;
      gg.fillRect(-box.w * 0.11, box.y0, box.w * 0.22, box.h * 0.32);
      gg.fillStyle = C.brass;
      gg.beginPath();
      gg.arc(0, box.y0 + box.h * 0.32, box.w * 0.11, 0, Math.PI);
      gg.fill();
      // Telescope lens aperture accent
      gg.fillStyle = C.domeAccent;
      gg.fillRect(box.w * 0.12, box.y0 + box.h * 0.62, box.w * 0.35, box.h * 0.12);
    });
    P.innerShade(C.ink, { alpha: 0.32, blurPx: 7 });
  };
  return [pts, paint];
};

const mesaOutcrop = (w, h, col) => {
  const pts = [[-w / 2, 0]];
  for (let i = 1; i <= 14; i++) {
    const t = i / 14;
    const x = -w / 2 + t * w;
    const edge = 1 - Math.pow(Math.abs(t * 2 - 1), 2.4);
    const step = h * (0.68 + 0.32 * edge + 0.06 * Math.sin(i * 2.7));
    pts.push([x, step]);
  }
  pts.push([w / 2, 0]);
  const paint = (P) => {
    P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.2), 0.35);
    P.marks('stripe', { color: P2.shade(col, -0.35), alpha: 0.38, size: 0.14 });
    P.marks('dot', { color: C.trail, alpha: 0.28, size: 0.06, density: 0.35 });
    P.innerShade(C.ink, { alpha: 0.36, blurPx: 7 });
  };
  return [P2.roughen(pts, rnd, { amp: 0.12 }), paint];
};

const saguaro = (h = 6.2) => {
  const w = h * 0.54;
  const col = pick(C.cactus);
  const pts = P2.fromDrawing((gg) => {
    D.rect(gg, -w * 0.14, 0, w * 0.28, h, w * 0.13);
    D.rect(gg, -w * 0.5, h * 0.38, w * 0.44, w * 0.2, w * 0.09);
    D.rect(gg, -w * 0.5, h * 0.42, w * 0.2, h * 0.34, w * 0.09);
    D.rect(gg, w * 0.06, h * 0.5, w * 0.42, w * 0.2, w * 0.09);
    D.rect(gg, w * 0.28, h * 0.54, w * 0.2, h * 0.3, w * 0.09);
  }, { w: w * 1.15, h: h * 1.05, name: 'saguaro' });
  const paint = (P) => {
    P.gradient(P2.shade(col, 0.16), P2.shade(col, -0.18), 0.3);
    P.marks('stripe', { color: P2.shade(col, 0.38), alpha: 0.42, size: 0.07 });
    // Tiny terracotta desert blooms at tips
    P.draw((gg) => {
      gg.fillStyle = C.bloom;
      gg.beginPath(); gg.arc(0, P.box.y1 - 0.18, 0.22, 0, 7); gg.fill();
      gg.beginPath(); gg.arc(-w * 0.4, P.box.y0 + h * 0.74, 0.18, 0, 7); gg.fill();
    });
    P.innerShade(C.ink, { alpha: 0.32, blurPx: 6 });
  };
  return [pts, paint];
};

const agave = (w = 3.8) => {
  const h = w * 0.55;
  const pts = P2.roughen(P2.shape.mound(rnd, { w, h, lobes: 7, depth: 0.38 }), rnd);
  const col = pick(C.cactus);
  const paint = (P) => {
    P.gradient(P2.shade(col, 0.18), P2.shade(col, -0.2), 0.4);
    P.marks('dot', { color: '#efe2c6', alpha: 0.45, size: 0.05 });
    P.innerShade(C.ink, { alpha: 0.28, blurPx: 5 });
  };
  return [pts, paint];
};

const solarRelay = () => {
  const pts = P2.fromDrawing((gg) => {
    D.rect(gg, -0.22, 0, 0.44, 3.6, 0.06);
    D.poly(gg, [[-1.3, 3.2], [1.3, 3.8], [1.1, 4.5], [-1.5, 3.9]]);
  }, { w: 3.1, h: 4.8, name: 'relay' });
  const paint = (P) => {
    const { box, g: gg } = P;
    P.fill('#b0997e');
    P.draw(() => {
      gg.fillStyle = C.domeRoof;
      gg.fillRect(box.x0 + 0.1, box.y0 + box.h * 0.68, box.w - 0.2, box.h * 0.28);
      gg.strokeStyle = C.brass;
      gg.lineWidth = 0.09;
      gg.strokeRect(box.x0 + 0.2, box.y0 + box.h * 0.71, box.w - 0.4, box.h * 0.22);
    });
    P.innerShade(C.ink, { alpha: 0.26, blurPx: 5 });
  };
  return [pts, paint];
};

// 3. Place landmarks, raised wooden timber boardwalk bridge over arroyo, stacked mesas, & vegetation
const place = ([pts, paint], x, z, opts = {}) => H.piece(pts, paint, { x, z, ...opts });
const BX = arroyoX(BZ), BHS = 4.4, BW = 1.6;
const deckH = (u) => { const d = Math.abs(u); return d >= BHS ? 0 : (1 - d / BHS) * 1.15; };
const sideRail = (rh) => {
  const pts = [[-BHS, 0], [BHS, 0]];
  for (let i = 10; i >= 0; i--) { const u = -BHS + (2 * BHS * i) / 10; pts.push([u, deckH(u) + rh]); }
  return [pts, (P) => { P.gradient('#b67847', '#7b4927', 0.4); P.marks('brick', { color: C.ink, alpha: 0.35, size: 0.1 }); P.innerShade(C.ink, { alpha: 0.3, blurPx: 5 }); }];
};
const bridgeBack = place(sideRail(0.36), BX, BZ - BW);
place(sideRail(0.18), BX, BZ + BW);
const deckPrint = (() => {
  const pr = P2.printCard(P2.shape.rect(2 * BHS, 2 * BW), {
    pxPerUnit: H.Q, sheet: H.sheet, seed: 55,
    paint: (P) => { P.gradient('#c78d57', '#9f693c', 0.35); P.marks('stripe', { color: C.ink, alpha: 0.38, size: 0.08 }); }
  });
  const c = H.mk(pr.canvas.width, pr.canvas.height);
  const cx = c.getContext('2d'); cx.filter = H.grade; cx.drawImage(pr.canvas, 0, 0);
  return c;
})();
const deckSpec = (rise) => ({ print: deckPrint, x0: BX - BHS, x1: BX + BHS, z0: BZ - BW, z1: BZ + BW, heightAt: (x) => deckH(x - BX), rise, light: [L[0], L[1]], edge: 0 });
H.decks.push({
  z: BZ - BW,
  draw: () => P2.drawDeck2D(g, proj, deckSpec(Math.max(0, Math.min(1, bridgeBack.spring.p)))),
  shadow: () => P2.deckShadow2D(g, proj, { ...deckSpec(Math.max(0, Math.min(1, bridgeBack.spring.p))), light3: L, color: C.shadow, alpha: 0.36 }),
});

// Main Observatory complex + stacked mesa ridges
place(mesaOutcrop(14, 7.8, C.rock[1]), -17, -14, { yaw: 0.18 });
place(mesaOutcrop(11, 5.2, C.rock[0]), -13, -11.5, { yaw: -0.14 });
place(observatoryDome(7.8), pathX(-9) + 6.4, -9, { yaw: -0.18 });
place(observatoryDome(5.0), pathX(-6) + 11.2, -6.5, { yaw: 0.28 });
place(solarRelay(), pathX(-12) - 4.2, -11.8, { yaw: 0.25 });
place(solarRelay(), pathX(-10) - 6.8, -10.2, { yaw: -0.15 });
place(mesaOutcrop(9.5, 4.8, C.rock[2]), 18, -12, { yaw: -0.22 });
place(mesaOutcrop(7.2, 3.6, C.rock[0]), 21, -9.2, { yaw: 0.15 });

H.walk.add({ surface: (x, z) => (Math.abs(x - BX) < BHS && Math.abs(z - BZ) < BW ? deckH(x - BX) : null) });
const obsX = pathX(-9) + 6.4;
H.walk.add({ blocks: (x, z, r) => Math.hypot(x - obsX, z + 9) < 4.0 + r });

// Dense cactus + agave clusters framing foreground, sharp midband, & far horizon
const clusters = [
  [-18, -3], [-14, 2], [-10, -4], [-21, 5], [16.2, 4.4], [19.5, 1], [22, -4],
  [-8, 8], [10, 9], [16, 10], [-16, 11], [4, -13], [-5, -14], [13, -14],
];
for (const [cx, cz] of clusters) {
  place(saguaro(between(4.8, 7.6)), cx, cz, { slotted: true, sway: 0.3 });
  place(agave(between(2.8, 4.6)), cx + between(1.8, 3.2), cz + between(0.4, 1.4), { yaw: between(-0.3, 0.3), sway: 0.5 });
  place(mesaOutcrop(between(2.4, 3.8), between(1.4, 2.5), pick(C.rock)), cx - between(1.5, 2.8), cz + between(-0.6, 0.8), { yaw: between(-0.3, 0.3) });
}

// Blurred miniature foreground framing cutouts at bottom edge
place(agave(5.4), -11, 13.5, { yaw: 0.2, sway: 0.4 });
place(saguaro(6.4), 16.5, 13.2, { slotted: true, sway: 0.25 });

// 4. Articulated Paper Puppet Surveyor Hero (multi-card construction: torso, legs, compass dome hat)
const bodyPts = P2.fromDrawing((gg) => {
  D.rect(gg, -0.58, 0.48, 1.16, 1.45, 0.14);
  D.ell(gg, 0, 2.38, 0.48, 0.48);
  D.poly(gg, [[-0.65, 2.55], [0.65, 2.55], [0, 3.1]]);
}, { w: 1.5, h: 3.2, name: 'surveyor' });
const heroBody = H.piece(bodyPts, (P) => {
  const { box, g: gg } = P;
  P.fill(C.domeRoof);
  P.draw(() => {
    gg.fillStyle = C.brass; gg.fillRect(-box.w * 0.42, box.y0 + box.h * 0.42, box.w * 0.84, 0.14);
    gg.fillStyle = '#f2dec2'; gg.beginPath(); gg.arc(0, box.y0 + box.h * 0.74, 0.44, 0, 7); gg.fill();
    gg.fillStyle = C.domeAccent; gg.fillRect(-box.w * 0.48, box.y0 + box.h * 0.81, box.w * 0.96, 0.22);
  });
}, { x: HERO_AT[0], z: HERO_AT[1], sharp: true });

const legPts = P2.shape.rect(0.42, 0.65, 0.08);
const legPain = (P) => { P.fill('#4d2e1f'); };
const legL = H.piece(legPts, legPain, { x: HERO_AT[0] - 0.22, z: HERO_AT[1], sharp: true });
const legR = H.piece(legPts, legPain, { x: HERO_AT[0] + 0.22, z: HERO_AT[1], sharp: true });

H.setHero(heroBody, {
  step: 0.9,
  parts: [
    { p: legL, dx: -0.22, dy: 0, dz: 0.04, leg: 0 },
    { p: legR, dx: 0.22, dy: 0, dz: -0.04, leg: 1 },
  ],
});

H.start();

// If captured cleanly via ?stillframe=1, advance spring openings directly to steady upright pose
if (new URLSearchParams(location.search).has('stillframe')) {
  window.__papercraft.step(2.6, 60);
  requestAnimationFrame(() => window.__papercraft.step(0.01, 60));
}
