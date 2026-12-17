// @ts-check
// 10-pixelcore: Tidal Lantern Pier — Original Pixelcore WebGL2 Demo
// Twilight stone seawall jetty under indigo moonlight, cut by warm amber pier beacons
// and a rain-rippled tidal basin reflection. Built strictly on engine primitives.

import {
  createApp, STEP, withUrlEnv, mergeEnv, setFrame,
  bakeScene, parseGrid, layerStack, Z, OCC_CAST,
  rampFrom, buildPalette, registerPalette, hexToLinear, mixRamps,
  valueNoise, hash1, clamp, dampTo, createSprite,
  shapeRect, shapePoly, shapeEllipse, shapeOp, shapeEdge, shapeFill, shapeFn, shapeMask,
  formFlat, formPlane, formRound, formBevel, formRidged, formRelief,
  patternOf, paintSurface, bakeOcclusion, keyLight,
  createParticles, createTilemap, createCamera, createHero, createWind, createLife, bridgeLife, createCollider,
  defineEmitters, createBlades, createHanger, createLamp, createAmbience, createWeather, createCloudDrift,
  createField, createPart, createWarp, createReflection,
  createUiTheme, panel, uiText, FACE_MIN_H,
} from './engine/pixelcore.js';

const FRAME = { width: 640, height: 360 };
const S = setFrame(FRAME.width, FRAME.height), px = S.px;

// ---- 1. Custom Twilight Pier Palette ('lantern-pier') ----
const SLATE = rampFrom([0x070b12, 0x1a2638, 0x3e526b, 0x7c93ae, 0xc9d7e6], 20);
const RUST  = rampFrom([0x120a08, 0x3a2016, 0x6c3d28, 0xa16243], 10);
const AMBER = rampFrom([0x7a3d14, 0xd88332, 0xffc66e, 0xfff3d1], 5);

const LAMP_COLOR = hexToLinear(0xffaa52), LAMP_POWER = 1.75, LAMP_EMIS = 115;
const SLATE_LIT = mixRamps(
  [SLATE.slice(4, 16), RUST.slice(2, 9)],
  [0.3, 0.65, 1].map((u) => LAMP_COLOR.map((c) => c * u * LAMP_POWER * 1.5)),
  { fill: [0.13, 0.16, 0.21], steps: 8 }
);
registerPalette('lantern-pier', buildPalette({ ramps: [SLATE, RUST, AMBER, ...SLATE_LIT] }));

// ---- 2. Harbor Jetty Layout + Layer Stack ----
function makeLayout(W, H) {
  const cols = Math.ceil((W * 1.5) / 8), rows = Math.ceil(H / 8);
  const ground = rows - Math.max(4, Math.round(rows * 0.16));
  const stepX = Math.round(cols * 0.68), stepW = Math.min(px(16), cols - stepX), stepH = px(4);
  const ledgeX = Math.round(cols * 0.21), ledgeN = px(10), ledgeY = ground - ledgeN;
  const grid = [];
  for (let y = 0; y < rows; y++) {
    let s = '';
    for (let x = 0; x < cols; x++) {
      if (y >= ground) s += '#';
      else if (x >= stepX && x < stepX + stepW && y >= ground - stepH) s += '#';
      else if (y === ledgeY && x >= ledgeX && x < ledgeX + ledgeN) s += '-';
      else s += '.';
    }
    grid.push(s);
  }
  const mid = Math.round(cols * 0.43) * 8, floorY = ground * 8;
  return {
    grid: parseGrid(grid), worldW: cols * 8, worldH: rows * 8, floorY,
    walkMin: Math.max(px(42), Math.round(W * 0.28)), walkMax: stepX * 8 - px(16),
    lamp: { x: mid + px(8), y: floorY },
    ledge: { x: ledgeX * 8, y: ledgeY * 8, w: ledgeN * 8 },
    inlay: { x: mid - px(30), w: px(136), depth: px(10) },
    wellX: Math.round((W + (cols * 8 - W) * 0.25) * 0.66),
    wall: { x: mid - px(118), y: floorY - px(88), w: px(188), h: px(88) },
    sluice: { x: mid - px(80), y: floorY - px(44), w: px(24) },
    crateA: { x: mid - px(48), w: px(22), h: px(22) },
    crateB: { x: mid - px(32), w: px(14), h: px(14) },
    craneBase: { x: Math.round(W * 0.72), y: H - Math.round(H * 0.27) },
  };
}

const STACK = layerStack({
  planes: [{ name: 'mid', z: 0.78 }, { name: 'far', z: 0.92 }],
  near: 1,
  haze: { color: [0.10, 0.14, 0.22], near: [0.05, 0.075, 0.12], to: 0.64 },
});

const stone = (b, pat, cell, seed, extra = {}) => ({
  ramp: SLATE, body: b, pattern: patternOf(pat, { cell, seed }), wear: 0.38, seed, ...extra,
});
const timber = (b, pat, cell, seed, extra = {}) => ({
  ramp: RUST, body: b, pattern: patternOf(pat, { cell, seed }), wear: 0.42, seed, ...extra,
});

function paintCrate(pb, x, y, w, h, z, seed, occ = OCC_CAST) {
  const ex = Math.round(w * 0.32), ey = Math.round(w * 0.22), front = shapeRect(x, y, w, h);
  paintSurface(pb, front, formBevel(front, { width: 1 }), timber(4, 'boards', [px(28), px(4)], seed, { occ }), { z });
  paintSurface(pb, shapePoly([x, y, x + w, y, x + w + ex, y - ey, x + ex, y - ey]),
    formPlane({ origin: [x, y], axes: [1, 0, -ex / w, ey / w], normal: [0, -0.82] }),
    timber(6, 'boards', [px(20), px(4)], seed + 1, { occ }), { z });
  paintSurface(pb, shapePoly([x + w, y, x + w + ex, y - ey, x + w + ex, y + h - ey, x + w, y + h]),
    formPlane({ origin: [x + w, y], axes: [ex / w, -ey / w, 0, 1], normal: [0.74, 0] }),
    timber(3, 'boards', [px(14), px(4)], seed + 2, { occ }), { z });
}

// ---- 3. Multi-Plane Procedural Bake ----
function bake(L, seed, view) {
  const baked = bakeScene({
    seed, view, grid: L.grid, layers: STACK.layers,
    stages: [
      {
        name: 'far',
        paint(ctx) {
          const F = ctx.layers.far, detail = STACK.planes[1].detail, top = new Int16Array(F.w);
          for (let x = 0; x < F.w; x++) {
            const h = 0.36 + 0.24 * valueNoise((x * 0.01) / S.k, 0, seed) + 0.07 * valueNoise((x * 0.045) / S.k, 5, seed);
            top[x] = Math.round(F.h * (1 - h));
          }
          const stacks = shapeFn(0, 0, F.w, F.h, (x, y) => (y >= top[x] ? 1 : 0));
          paintSurface(F, stacks,
            formRelief({ shape: stacks, round: px(32), bumps: [[0.014 / S.k, S.len(22)], [0.05 / S.k, S.len(8)]], seed }),
            stone(8, 'grain', [px(52), px(5)], seed + 4, { detail }));
          // Distant breakwater lighthouse spire on right sea stack
          const lx = Math.round(F.w * 0.78), lw = px(14), lh = px(68), ly = top[lx] - lh + px(8);
          paintSurface(F, shapePoly([lx, ly + lh, lx + lw, ly + lh, lx + lw - 2, ly, lx + 2, ly]),
            formRound({ of: 'cylinder', box: [lx, ly, lw, lh] }),
            stone(7, 'courses', [px(12), px(6)], seed + 12, { detail }));
          F.brush({ emis: 95 });
          F.rect(lx + 4, ly - 5, lw - 8, 5, AMBER[3]);
          F.brush({ emis: 0 });
        },
      },
      {
        name: 'mid',
        paint(ctx) {
          const M = ctx.layers.mid, detail = STACK.planes[0].detail;
          for (let i = 0, x = px(16); x < M.w; i++) {
            const w = Math.round(M.w * (0.016 + 0.016 * hash1(i, seed)));
            const h = Math.round(M.h * (0.34 + 0.28 * hash1(i + 41, seed)));
            if (x < L.walkMin + px(22) && x + w > L.walkMin - px(22)) x = L.walkMin + px(22);
            const top = M.h - h, roundCap = hash1(i + 77, seed) < 0.6;
            const sh = roundCap
              ? shapeOp(shapeRect(x, top + w / 2, w, h), shapeEllipse(x + w / 2, top + w / 2, w / 2, w / 2), 'or')
              : shapeRect(x, top, w, h);
            paintSurface(M, sh, formRound({ of: 'cylinder', box: [x, top, w, h], tilt: [0.85, -0.75] }),
              timber(4, 'boards', [px(10), px(6)], seed + i, { detail }));
            x += w + Math.round(M.w * (0.02 + 0.03 * hash1(i + 9, seed)));
          }
          const { x: cx, y: cy } = L.craneBase;
          paintCrate(M, cx - px(8), cy, px(92), M.h - cy, undefined, seed + 44, 255);
          const mast = [cx + px(62), cy - px(74), px(4), px(70)];
          paintSurface(M, shapeRect(mast[0], mast[1], mast[2], mast[3]),
            formRound({ of: 'cylinder', box: mast }), timber(5, 'none', [8, 8], seed + 2));
        },
      },
      {
        name: 'surface',
        paint(ctx) {
          const P = ctx.layers.surface, s = /** @type {NonNullable<typeof ctx.surface>} */ (ctx.surface);
          const body = shapeMask(s.solid, s.w, s.h);
          const crust = shapeFn(0, 0, s.w, s.h, (x, y) => (s.solid[y * s.w + x] && s.up[y * s.w + x] <= 2 ? 1 : 0));
          paintSurface(P, body, formRelief({ surface: s, round: px(8), bumps: [[0.02 / S.k, S.len(9)], [0.06 / S.k, S.len(4)]], seed }),
            stone(6, 'courses', [px(44), px(7)], seed + 1, { occ: 255 }), { z: Z.SURFACE });
          paintSurface(P, crust, formPlane({ pitch: 60 }),
            { ramp: SLATE, body: 9, occ: 255 }, { z: Z.SURFACE, ztest: false });

          // Wet tidal reflection basin along the wharf under the beacon post
          const I = L.inlay;
          paintSurface(P, shapeRect(I.x, L.floorY, I.w, I.depth), formFlat(),
            { ramp: SLATE, body: 3, occ: 255, light: { reflect: 0.78, receive: 0.45, gloss: 0.52 } },
            { z: Z.SURFACE, ztest: false });

          // Harbor mooring bollards at wall depth (occ 0 so lamplight wraps cleanly)
          for (let x = px(68); x < s.w - px(44); x += px(142) + Math.round(ctx.rng() * px(72))) {
            const box = [x, L.floorY - px(116), px(14), px(116)];
            paintSurface(P, shapeRect(box[0], box[1], box[2], box[3]),
              formRound({ of: 'cylinder', box }), stone(6, 'courses', [px(12), px(8)], seed + x, { occ: 0 }), { z: Z.WALL });
          }

          // Chipped seawall bulkhead behind the wharf with arched sluice drain
          const { x: wx, y: wy, w: ww, h: wh } = L.wall, D = L.sluice;
          const arch = shapeOp(shapeRect(D.x, D.y + D.w / 2, D.w, wy + wh - D.y),
            shapeEllipse(D.x + D.w / 2, D.y + D.w / 2, D.w / 2, D.w / 2), 'or');
          const wall = shapeOp(shapeEdge(shapeRect(wx, wy, ww, wh), { kind: 'chip', sides: 'top', seed }), arch, 'sub');
          paintSurface(P, wall, formFlat({ origin: [wx, wy] }),
            stone(6, 'courses', [px(18), px(7)], seed + 23, { occ: 0 }), { z: Z.WALL });
          P.brush({ z: Z.WALL + 0.02, occ: 0 });
          shapeFill(P, arch, SLATE[1]);

          // Stacked timber cargo crates against the wall (OCC_CAST casts real key+lamp shadows!)
          paintCrate(P, L.crateA.x, L.floorY - L.crateA.h, L.crateA.w, L.crateA.h, Z.PROP, seed + 61, OCC_CAST);
          paintCrate(P, L.crateB.x, L.floorY - L.crateA.h - L.crateB.h + px(2), L.crateB.w, L.crateB.h, Z.PROP, seed + 72, OCC_CAST);
          P.brush({ z: Z.SURFACE, occ: 255 });
        },
      },
      {
        name: 'lamp',
        paint(ctx) {
          const P = ctx.layers.surface, { x, y } = L.lamp;
          P.brush({ z: Z.PROP, occ: 0 });
          P.rect(x - 1, y - px(46), 2, px(46), SLATE[5]);
          P.rect(x - 4, y - px(52), 8, 2, SLATE[6]);
          P.rect(L.ledge.x, L.ledge.y, L.ledge.w, 3, RUST[5]);
          P.brush({ z: Z.WALL, occ: 0 });
          for (const q of [L.ledge.x + 3, L.ledge.x + L.ledge.w - 5]) {
            P.rect(q, L.ledge.y + 3, 2, y - L.ledge.y - 3, RUST[4]);
          }
          P.brush({ z: Z.PROP, occ: 0, emis: LAMP_EMIS });
          P.rect(x - 2, y - px(50), 4, 5, AMBER[3]);
          P.brush({ z: Z.SURFACE, occ: 255, emis: 0 });
          bakeOcclusion(P);
          bakeOcclusion(ctx.layers.mid);
        },
      },
      {
        name: 'fore',
        paint(ctx) {
          const N = ctx.layers.fore, end = N.w * 0.18;
          const rise = (/** @type {number} */ x) => N.h * (0.12 + 0.19 * Math.max(0, 1 - Math.min(x, N.w - x) / end));
          N.brush({ mat: { unlit: true } });
          for (const [k, tone, sd] of [[1, SLATE[4], 0], [0.7, SLATE[2], 5], [0.4, SLATE[1], 9]]) {
            shapeFill(N, shapeEdge(shapeFn(0, 0, N.w, N.h, (x, y) => (y >= N.h - rise(x) * k ? 1 : 0)),
              { kind: 'step', sides: 'top', amp: px(5), cell: px(11), seed: seed + sd }), tone);
          }
        },
      },
    ],
  });

  const zM = STACK.planes[0].z;
  const arm = createSprite(px(44), px(5), { z: zM });
  paintSurface(arm, shapeRect(0, 0, arm.w, arm.h), formRound({ of: 'cylinderX', box: [0, 0, arm.w, arm.h] }), timber(5, 'boards', [px(14), px(3)], seed));
  const pennant = createSprite(px(10), px(15), { z: zM });
  paintSurface(pennant, shapeRect(0, 0, pennant.w, pennant.h), formBevel(shapeRect(0, 0, pennant.w, pennant.h), { width: 1 }),
    { ramp: AMBER, body: 2, seed });

  const banner = createSprite(px(36), px(44), { z: Z.WALL - 0.02 });
  const cloth = shapeEdge(shapeRect(0, 0, banner.w, banner.h), { kind: 'scallop', sides: 'bottom', amp: px(5), cell: px(9), seed });
  paintSurface(banner, cloth, formRidged(formFlat(), { along: 'v', period: px(8), profile: 'round' }),
    timber(5, 'streaks', [px(3), px(18)], seed + 88));
  return { baked, art: { arm, pennant, banner } };
}

// ---- 4. Twilight Lighting Environment ----
const KEY = keyLight({ azimuth: 106, elevation: 58 });
const ENV = withUrlEnv(STACK.apply(mergeEnv({
  palette: 'lantern-pier',
  sky: { top: [0.018, 0.026, 0.048], bottom: [0.075, 0.098, 0.145] },
  ambient: { near: [0.13, 0.16, 0.21], far: [0.24, 0.30, 0.39] },
  sun: {
    color: [0.70, 0.82, 1.0], intensity: 0.96, cast: { floor: 0.22, floorFar: 0.5 },
    cookie: { kind: 'cloud', contrast: 0.28, scale: 230, speed: 7 },
  },
  gi: { sky: [0.08, 0.11, 0.17], skyBelow: 0.16, emissiveGain: 2.1 },
  rim: { plane: true, width: 2, color: [0.58, 0.72, 0.94], gain: 1.15 },
  areas: [],
  shafts: {
    mode: 'parallel', dir: [0.14, 1], color: [0.68, 0.82, 1.0], intensity: 0.32, levels: 3, streak: { contrast: 0.22 },
    source: { x: 0.66, y: 0, radius: 0.14, radiusY: 0.8, power: 2 },
  },
  bloom: { threshold: 0.88, intensity: 1.45, radius: S.len(8), halo: 0, quant: 0.05, glow: { gain: 1.25, radius: S.len(7), window: S.len(9) } },
  lights: { wobble: 0.22, dither: 0.02 },
  grade: { dither: 0.04, ditherFar: 0 },
  toe: [0.018, 0.024, 0.036, 5], actorLight: [0.13, 0.15, 0.19],
  litClamp: 0.66, emissiveGain: 0.55,
}, KEY)));
Object.assign(ENV.sun.cookie, { scale: S.len(ENV.sun.cookie.scale), speed: S.len(ENV.sun.cookie.speed) });
const makeEnv = (wellX) => Object.assign(ENV, { well: { x: wellX, parallax: STACK.depth.PARALLAX.FAR } });

// ---- 5. Courier Hero + Coastal Motion ----
const AH = px(26), ACTOR_H = AH >= 20 && AH < FACE_MIN_H ? FACE_MIN_H : AH;
const ACTOR = createHero({
  H: ACTOR_H,
  skin: SLATE.slice(13, 19), top: SLATE.slice(9, 15), legs: SLATE.slice(1, 5),
  hair: RUST.slice(1, 5), brow: SLATE[1], outline: SLATE[0],
  head: 0.32, z: Z.ACTOR, name: 'actor',
  face: true, states: { runSpeed: S.len(60) },
  cloth: { joint: 'neck', ramp: AMBER, n: 7 },
  ground: () => FLOOR_Y,
});
let FLOOR_Y = 0;
const HEAD = new Float64Array(2);

const BRIDGE = {
  turn: { puff: [px(26), S.len(60), 0.3], burst: ['spray', 6, -90] },
  step: { disturb: [px(8), S.len(60)] },
  'lamp:lit': { burst: ['sparks', 6, -90] },
  'lamp:out': { puff: [px(28), S.len(38), 0.5] },
};

function createWorld(L, B, seed, W, H, events, weather) {
  const wind = createWind({ x: S.len(12), gust: S.len(18), seed });
  const ps = createParticles({ capacity: 384, seed });
  const emit = defineEmitters(ps, {
    spray: { colors: [SLATE[12], SLATE[9]] },
    sparks: { colors: [AMBER[3], AMBER[2], AMBER[1]] },
  });
  const col = createCollider({ tilemap: createTilemap(L.grid, { walls: false }), rects: [[L.wall.x, L.wall.y, L.wall.w, 3]] });
  const life = createLife({ wind, particles: ps, events, collider: col, emit, view: [W, H], seed });
  const mid = B.baked.buffers.mid, play = B.baked.buffers.surface, under = L.ledge.y + 3;

  const air = life.add(createField('wind', { amp: px(3) }));
  const pond = life.add(createField('ripple', { x: L.inlay.x, w: L.inlay.w, y: L.floorY, swell: 1 }));

  const CB = L.craneBase;
  const arm = life.add(createPart({
    layer: mid, name: 'mid', art: B.art.arm, x: CB.x + px(63), y: CB.y - px(72),
    pivot: [px(5), B.art.arm.h >> 1], angles: 24, plane: STACK.planes[0],
  }));
  arm.follow((/** @type {number} */ t) => 14 * Math.sin(t * 0.65) - 5, { f: 0.8, z: 0.5 });

  const pennant = life.add(createPart({
    layer: mid, name: 'mid', art: B.art.pennant, parent: arm,
    at: [px(36), 1], pivot: [B.art.pennant.w >> 1, 0], angles: 16, inherit: false,
  }));
  pennant.follow(air, { f: 0.9, z: 0.16, gain: 5, drag: 0.3 });

  const banner = life.add(createWarp({
    layer: play, name: 'surface', art: B.art.banner, x: L.ledge.x + px(5), y: under,
    field: air, pin: 'top', amp: px(4), gain: 1.4, react: { reach: px(16) },
  }));

  const mirror = life.add(createReflection({
    line: L.floorY, x: L.inlay.x, y: L.floorY, w: L.inlay.w, h: L.inlay.depth,
    onMat: true, field: pond, alpha: 0.82, fade: 0.4, seed,
  }));
  life.add(createBlades({ x: L.wall.x + px(6), y: L.floorY, w: px(78), colors: SLATE.slice(6, 11), preset: 'grass', seed }));

  const lantern = life.add(createHanger({
    x: L.ledge.x + L.ledge.w - px(10), y: under, len: px(14), preset: 'lantern',
    colors: [RUST[2], RUST[4], RUST[6], AMBER[2]],
    light: {
      color: LAMP_COLOR, radius: px(80), model: 'flame', lit: false,
      proximity: { radius: px(54), hold: 2.5 },
      spill: { w: px(132), h: px(92), gain: 0.58, falloff: 0.7, onMaterial: 0.62 },
    },
  }));

  const post = life.add(createLamp({
    x: L.lamp.x, y: L.lamp.y - px(48), color: LAMP_COLOR, intensity: LAMP_POWER,
    radius: px(136), model: 'steady', important: true, name: 'lamp',
  }));

  const amb = life.add(createAmbience(ps, [
    { source: 'shaft', x: L.wellX, w: px(100), y0: px(20), y1: L.floorY, parallax: STACK.depth.PARALLAX.FAR, emit: 'motes', colors: [SLATE[15]], rate: 7 },
    { source: 'light', lamp: post, emit: 'motes', colors: [AMBER[3], AMBER[2]], rate: 3 },
    { source: 'light', lamp: lantern.lamp, emit: 'motes', colors: [AMBER[3], AMBER[2]], rate: 3 },
  ], { seed }));

  if (weather) life.add(createWeather(ps, { kind: weather, view: [W, H], colors: [SLATE[17], SLATE[13]], seed }));
  life.add(createCloudDrift({
    x: 0, y: Math.round(H * 0.06), w: W * 2, h: Math.round(H * 0.22), count: 14,
    speed: S.len(8), kind: 'mix', size: [px(22), px(58)], colors: [SLATE[5], SLATE[6], SLATE[7]],
    plane: STACK.planes[1], seed,
  }));

  const bridge = bridgeLife(events, life, BRIDGE);
  const dispose = () => { bridge.dispose(); pennant.remove(); arm.remove(); banner.remove(); };
  return { wind, ps, col, life, amb, pond, mirror, post, dispose };
}

function createSim(L, B, app) {
  const W = app.width, H = app.height, seed = app.seed, weather = String(app.param('weather', 'rain'));
  FLOOR_Y = L.floorY;
  const EV = { x: 0, y: 0, dir: 1 };
  const sim = {
    x: 0, y: 0, vx: 0, vy: 0, dir: 1, phase: 0, foot: 0,
    anim: { x: 0, y: 0, vx: 0, vy: 0, facing: 1, grounded: true },
    world: /** @type {ReturnType<typeof createWorld>} */ (/** @type {any} */ (null)),
    cam: createCamera({ viewW: W, viewH: H, seed }),
    focus: { x: 0, y: 0, w: px(8), h: ACTOR_H + 2, vx: 0, onGround: true },
    aim() { sim.focus.x = sim.x - sim.focus.w / 2; sim.focus.y = L.floorY - sim.focus.h; sim.focus.vx = sim.vx; return sim.focus; },
    reset() {
      sim.x = L.walkMin; sim.y = sim.vx = sim.vy = 0; sim.dir = 1; sim.phase = 0; sim.foot = 0;
      ACTOR.reset(sim.x, L.floorY, 1); sim.pose(0);
      if (sim.world) sim.world.dispose();
      ENV.areas.length = 0;
      sim.world = createWorld(L, B, seed, W, H, app.events, weather);
      sim.cam.setScene({ pxW: L.worldW, pxH: L.worldH });
      sim.cam.snap(sim.aim());
    },
    fact(type) { EV.x = sim.x; EV.y = L.floorY - 1; EV.dir = sim.dir; app.events.emit(type, EV); },
    step(dt, input, audio) {
      const { life, ps, col, wind, pond } = sim.world;
      const steer = input ? input.axisX() : 0;
      let want = steer !== 0 ? steer : sim.dir;
      if (!steer && (sim.x <= L.walkMin || sim.x >= L.walkMax)) want = sim.x <= L.walkMin ? 1 : -1;
      if (want !== sim.dir) {
        sim.dir = want; if (sim.y === 0) sim.vy = S.len(-150);
        sim.fact('turn');
        if (audio) audio.play('step', { x: sim.x, y: L.floorY, gain: 0.4 });
      }
      sim.vx = dampTo(sim.vx, sim.dir * S.len(46), 8, dt);
      sim.x = clamp(sim.x + sim.vx * dt, L.walkMin, L.walkMax);
      if (sim.vy !== 0 || sim.y < 0) {
        sim.vy += S.len(720) * dt; sim.y = Math.min(0, sim.y + sim.vy * dt); if (sim.y === 0) sim.vy = 0;
      }
      sim.phase += (Math.abs(sim.vx) * dt * 0.22) / S.k;
      const foot = Math.floor(sim.phase * 0.5 / Math.PI);
      if (foot !== sim.foot) { sim.foot = foot; sim.fact('step'); pond.splash(sim.x, S.len(90)); }
      sim.pose(dt, wind.sample);
      life.actor(sim.aim(), sim.vx, 0);
      life.update(dt, sim.cam);
      ps.update(dt, col, wind.sample);
      sim.cam.update(dt, sim.aim());
    },
    pose(dt, windFn) {
      const A = sim.anim, R = ACTOR.R;
      A.x = sim.x; A.y = L.floorY + sim.y; A.vx = sim.vx; A.vy = sim.vy; A.facing = sim.dir; A.grounded = sim.y === 0 && sim.vy === 0;
      if (dt > 0) ACTOR.update(dt, A, windFn);
      R.at(R.J.headU, R.J.headV + R.J.headR, HEAD);
    },
    headY() { return L.floorY + sim.y + HEAD[1]; },
    draw(r) {
      const { life, ps, amb, mirror, post } = sim.world;
      life.draw(r.batch, 0, r.camera);
      ACTOR.draw(r);
      life.draw(r.batch, 1);
      ps.drawInto(r.batch, r.fx, amb.styles);
      mirror.light(post.x, post.y, 0xffaa52, px(136));
      life.drawFx(r.fx);
      life.lights(r);
      life.areas(ENV);
    },
  };
  sim.reset();
  return sim;
}

const theme = createUiTheme({ palette: { dark: '#0b1019', mid: '#1a2434', light: '#3b4e68', ink: '#d6e2f0', accent: '#ffaa52' } });
let lifeStats = () => /** @type {any} */ (null);

function pierScene(app) {
  const W = app.width, H = app.height, L = makeLayout(W, H);
  const B = bake(L, app.seed, [W, H]);
  const sim = createSim(L, B, app);
  lifeStats = () => sim.world.life.stats;
  return {
    camera: sim.cam,
    enter() {
      app.renderer?.setEnvironment(makeEnv(L.wellX));
      app.renderer?.preloadPalette('lantern-pier');
      app.setLayers(B.baked);
    },
    update(/** @type {number} */ dt) { sim.step(dt, app.input, app.audio); },
    time(/** @type {number} */ t) {
      sim.reset();
      for (let i = 0, n = Math.round(t / STEP); i < n; i++) sim.step(STEP, null);
    },
    render(/** @type {any} */ r) { sim.draw(r); },
    drawUi(/** @type {any} */ ui) {
      panel(ui, 6, 6, 86, 15, theme.panels.tag);
      uiText(ui, 'TIDAL PIER', 12, 9, theme);
    },
    inspect() { return { x: sim.x, y: sim.y, vx: sim.vx, dir: sim.dir, pose: ACTOR.states.state, particles: sim.world.ps.count, life: { ...sim.world.life.stats } }; },
    boxes() { const f = sim.aim(); return [{ name: 'actor', role: 'hero', state: ACTOR.states.state, x: f.x - 2, y: sim.headY() - 4, w: f.w + 4, h: L.floorY - sim.headY() + 4 }]; },
  };
}

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('view'));
const app = await createApp({
  canvas, ...FRAME, seed: 7,
  scenes: { pier: pierScene },
  initial: 'pier',
  input: { preset: 'platformer' },
  rendererOptions: { depth: STACK.depth },
  audio: { manifest: {}, storageKey: 'lantern-pier.audio' },
});
{
  const dbg = /** @type {any} */ (globalThis).__px, fl = dbg && dbg.lights;
  if (dbg) Object.assign(dbg, { life: () => lifeStats(), lights: () => fl().map((/** @type {any} */ l) => (l.name === 'lamp' ? { ...l, emis: LAMP_EMIS } : l)) });
}
app.start();
canvas.focus();
