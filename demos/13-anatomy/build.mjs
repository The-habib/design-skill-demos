import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../_repos/anatomy/kit/iso-kit.mjs";
import { kitScript } from "../_repos/anatomy/scripts/inline-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
mkdirSync(HERE, { recursive: true });
const theme = process.argv.includes("--light") ? "light" : "dark";

const WIDTH = 620;
const HEIGHT = 390;

const PLATE = { x: -124, y: -62, w: 252, d: 124, r: 8 };
const PLATE_H = 12;
const FOOT_H = 5;

const RAILS_Y = [-14, 9];
const RAIL_X0 = -104;
const RAIL_X1 = 112;

const SHELL = { x: -16, y: -22, w: 122, d: 44, r: 4 };
const SHELL_H = 72;
const CUT_TOP_Z = 24;
const SHEAR_Z = 29;

const PIN_XS = [2, 22, 42, 62, 82];
const PIN_CUTS = [11, 17, 9, 19, 13];
const KEY_TRAVEL = 78; // key slides from left staging rest into shear alignment

const KNOB_CENTER = [112, 0];
const KNOB_Z = 18;
const KNOB_R = 14;

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
    [SHELL.x, SHELL.y, SHELL_H + 10],
    [KNOB_CENTER[0] + KNOB_R + 8, 0, KNOB_Z + KNOB_R],
  ],
  WIDTH,
  HEIGHT,
  { pad: 30, azimuth: 42 },
);

const at = (pt) => k.iso(pt, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

function basePlate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 22))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));

  // Engraved calibration ruler strip along lower edge of surface plate
  const strip = { x: -104, y: PLATE.y + PLATE.d - 16, w: 214, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }));

  // Spec label plate on left front corner
  const badge = { x: -104, y: 26, w: 54, d: 18, r: 1.5 };
  out.push(S(k.slabOf(badge, 0, 1.0, P, 3), { tone: "lo" }));
  out.push(L(k.planOutline(k.insetPlan(badge, 2.2), 1.0, P), { tone: "faint" }));
  out.push(k.faceTextSvg(k.topMatrix([badge.x + 27, badge.y + 11.5], 1.05, P, "x"), "KEY · CACHE", { size: 4.1, tone: "hi", anchor: "middle" }));
  return out.join("");
}

function guideRails() {
  const out = [];
  for (const y of RAILS_Y) {
    out.push(S(k.slabOf({ x: RAIL_X0, y, w: RAIL_X1 - RAIL_X0, d: 4.2, r: 1 }, 0, 2.6, P, 3, 0.4), { tone: "mid" }));
    out.push(D([RAIL_X0 + 5, -24].map((x) => at([x, y + 2.1, 2.6])), { size: 0.4 }));
  }
  out.push(S(k.slabOf({ x: RAIL_X0 - 4, y: -17, w: 4.5, d: 34, r: 1.2 }, 0, 7.5, P, 3, 0.5), { tone: "mid" }));
  out.push(D([at([RAIL_X0 - 1.75, -12, 7.5]), at([RAIL_X0 - 1.75, 12, 7.5])], { size: 0.45 }));
  return out.join("");
}

function lockCoreBack() {
  const out = [];
  // Stator pedestal base raising the lock housing
  out.push(S(k.slabOf({ x: SHELL.x - 4, y: SHELL.y - 3, w: SHELL.w + 8, d: SHELL.d + 6, r: 4 }, 0, 8, P, 5, 0.8), { tone: "lo" }));
  // Rear upper housing wall (leaves front sliced away at y = 0..22 so pins sit cleanly in front!)
  out.push(S(k.slabOf({ x: SHELL.x, y: SHELL.y, w: SHELL.w, d: 18, r: 3 }, 8, SHELL_H - 8, P, 5, 0.9), { tone: "mid" }));
  // Bottom cylinder housing below keyway
  out.push(S(k.slabOf({ x: SHELL.x, y: -4, w: SHELL.w, d: 26, r: 3 }, 8, 9, P, 4, 0.7), { tone: "mid" }));
  // Top bible cap bar seating springs
  out.push(S(k.slabOf({ x: SHELL.x + 8, y: -4, w: SHELL.w - 16, d: 20, r: 2 }, SHELL_H - 9, 9, P, 4, 0.7), { tone: "mid", crease: "lo" }));
  out.push(D(PIN_XS.map((px) => at([px, 6, SHELL_H])), { size: 0.5, tone: "lo" }));
  // Shear-line reference hairline across the housing backplate
  out.push(L(k.lineOnTop([SHELL.x + 4, -4.5], [SHELL.x + SHELL.w - 4, -4.5], SHEAR_Z, P), { tone: "lit" }));
  return out.join("");
}

function pinAssembly(px, cut, liftZ) {
  const out = [];
  const pinZ = 18 + liftZ;
  const keyPinH = cut;
  const driverZ = pinZ + keyPinH + 0.8;
  const driverH = 14;
  // Key pin (lit subject material!)
  out.push(S(k.cylinder(px, 6, 3.6, pinZ, keyPinH, P, 22, 0.4), { tone: "hi", lit: true }));
  // Upper driver pin
  out.push(S(k.cylinder(px, 6, 3.6, driverZ, driverH, P, 22, 0.4), { tone: "mid", crease: "lo" }));
  // Helical compression spring connecting driver pin to top bible cap
  const spTop = SHELL_H - 9;
  const spBot = driverZ + driverH;
  if (spTop > spBot + 2) {
    out.push(L(k.coil(px, 6, 2.7, spBot, spTop, 5, P), { tone: "lo" }));
  }
  return out.join("");
}

function keyCarriageSvg() {
  const out = [];
  // Sliding carriage sled on the rails
  const sled = { x: -92, y: -15, w: 38, d: 30, r: 3 };
  out.push(S(k.slabOf(sled, 2.6, 8, P, 4, 0.6), { tone: "mid" }));
  out.push(D([at([sled.x + 5, sled.y + 5, 10.6]), at([sled.x + 5, sled.y + 25, 10.6])], { size: 0.45, tone: "lo" }));
  // Knurled actuator grip on sled
  out.push(S(k.cylinder(sled.x + 12, 0, 5.5, 10.6, 6, P, 26), { tone: "mid" }));
  out.push(L(k.knurl(sled.x + 12, 0, 5.5, 10.6, 16.6, 26, P), { tone: "lo" }));

  // Key bow & notched blade extending right into the keyway
  out.push(S(k.slabOf({ x: -82, y: -2.2, w: 26, d: 4.4, r: 1.5 }, 11, 14, P, 3, 0.5), { tone: "hi" }));
  out.push(S(k.slabOf({ x: -56, y: -1.8, w: 68, d: 3.6, r: 0.6 }, 17, 4.5, P, 3), { tone: "hi", lit: true }));
  // Precision bitting steps along top edge of key blade matching PIN_CUTS
  PIN_XS.forEach((px, idx) => {
    const bx = px - KEY_TRAVEL - 4.5;
    const bh = 20 - PIN_CUTS[idx];
    if (bh > 1) {
      out.push(S(k.slabOf({ x: bx, y: -1.6, w: 9, d: 3.2, r: 0.5 }, 21.5, bh * 0.45, P, 2), { tone: "hi", lit: true }));
    }
  });
  return out.join("");
}

function rotaryCamDial() {
  const out = [];
  const [kx, ky] = KNOB_CENTER;
  out.push(S(k.slabOf({ x: SHELL.x + SHELL.w - 4, y: -10, w: 12, d: 20, r: 3 }, 12, 16, P, 4, 0.5), { tone: "mid" }));
  out.push(S(k.cylinder(kx, ky, KNOB_R, 14, 14, P, 48, 0.7), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(kx, ky, KNOB_R, 23, 28, 60, P, 0.3), { tone: "lo" }));
  const ticks = k.radialTicks(kx, ky, KNOB_R - 2.2, 36, 4, 28, [1.2, 2.4], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(L(k.ring(kx, ky, 2.0, 28, P, 16), { tone: "mid" }));
  return out.join("");
}

const needlePath = (deg) => {
  const rad = (deg * Math.PI) / 180;
  const [x, y] = KNOB_CENTER;
  return k.lineOnTop([x - Math.sin(rad) * 2.5, y + Math.cos(rad) * 2.5], [x + Math.sin(rad) * (KNOB_R - 3.5), y - Math.cos(rad) * (KNOB_R - 3.5)], 28.2, P);
};

// Assemble 5 live pins at full resting offset
const pinGroups = PIN_XS.map((px, i) => `<g data-pin="${i}">${pinAssembly(px, PIN_CUTS[i], 0)}</g>`).join("");

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: "Pin-tumbler cache lock: five stepped pins sit over springs inside a cutaway stator housing. Sliding the notched cache key brings every cut edge cleanly onto the shear line so the rotary plug can turn without recalculating the mechanism.",
  body: [
    basePlate(),
    guideRails(),
    lockCoreBack(),
    `<g data-part="key-carriage" transform="${k.translateAlong(P, [0, 0, 0])}">${keyCarriageSvg()}</g>`,
    pinGroups,
    rotaryCamDial(),
    `<path data-part="cam-needle" class="iso-line" data-tone="lit" data-free="start" d="${needlePath(0)}" style="stroke-width:1.4"/>`,
  ],
});

const live = `
const P = ${JSON.stringify(P)};
const KEY_TRAVEL = ${KEY_TRAVEL};
const PIN_XS = ${JSON.stringify(PIN_XS)};
const PIN_CUTS = ${JSON.stringify(PIN_CUTS)};
const KNOB_CENTER = ${JSON.stringify(KNOB_CENTER)};
const KNOB_R = ${KNOB_R};
const stage = document.querySelector('.iso-stage');
const svg = stage.querySelector('svg');
const keyGroup = svg.querySelector('[data-part="key-carriage"]');
const camNeedle = svg.querySelector('[data-part="cam-needle"]');
const readout = document.querySelector('[data-readout]');
const pinNodes = PIN_XS.map((_, i) => svg.querySelector('[data-pin="' + i + '"]'));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const needlePath = ${needlePath.toString().replace(/k\.lineOnTop/g, "lineOnTop")};

let progress = 0.0, target = 1.0, dialDeg = 0, clock = 0, touring = true, visible = false, frame = 0, last = 0, idleTimer = 0;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function updateGeometry() {
  const dx = progress * KEY_TRAVEL;
  keyGroup.setAttribute('transform', translateAlong(P, [dx, 0, 0]));
  // Lift each pin smoothly when key step sweeps underneath
  let matched = 0;
  for (let i = 0; i < PIN_XS.length; i++) {
    const align = Math.max(0, 1 - Math.abs(progress - (0.72 + i * 0.07)) * 4.2);
    const hit = progress > 0.96 ? 1 : align;
    const lift = hit * (11 - PIN_CUTS[i] * 0.45);
    pinNodes[i].setAttribute('transform', translateAlong(P, [0, 0, lift]));
    if (hit > 0.92) matched++;
  }
  const wantDeg = matched === 5 ? 90 : 0;
  dialDeg += (wantDeg - dialDeg) * 0.14;
  camNeedle.setAttribute('d', needlePath(dialDeg));
  const msg = matched === 5 ? '5/5 pins · SHEAR ALIGNED (cache hit)' : matched + '/5 pins · inserting key (' + Math.round(progress * 100) + '%)';
  if (readout.textContent !== msg) readout.textContent = msg;
}

function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  if (touring) {
    clock += dt;
    target = (Math.floor(clock / 2.8) % 2 === 0) ? 1.0 : 0.0;
  }
  const rate = still.matches ? 1 : (1 - Math.exp(-dt / 0.35));
  progress += (target - progress) * rate;
  if (Math.abs(target - progress) < 0.002) progress = target;
  updateGeometry();
  const settled = !touring && progress === target && Math.abs(dialDeg - (progress > 0.96 ? 90 : 0)) < 0.2;
  frame = visible && !settled ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (next) => {
  touring = false; target = clamp(next, 0, 1);
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 3500);
  run();
};
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }, { threshold: 0.1 }).observe(stage);
stage.addEventListener('pointermove', (e) => {
  const b = svg.getBoundingClientRect();
  steer((e.clientX - b.left) / b.width);
});
stage.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') steer(Math.min(1, target + 0.15));
  if (e.key === 'ArrowLeft') steer(Math.max(0, target - 0.15));
});
progress = 1.0; dialDeg = 90;
updateGeometry();
`;

const body = k.plateHtml({
  fig: "Fig 1",
  title: "Cache key lock",
  hint: "Move across lock to slide key",
  readout: "5/5 pins · SHEAR ALIGNED (cache hit)",
  keys: [
    { mark: "lit", label: "Key bitting steps, driver boundary, and cam plug indicator" },
    { mark: "raised", label: "Cutaway pin housing and calibration rail" },
  ],
  caption: "A cache key modelled as a pin-tumbler lock: five spring-loaded driver and key pins ride the key notch profile until all five splits meet the shear plane, freeing the plug to turn once.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Slide cache key">${svg}</div>`,
});

const outName = theme === "light" ? "lock-light.html" : "lock.html";
writeFileSync(join(HERE, outName), k.pageHtml({ title: "Cache Key Lock — Anatomy", theme, body, script: kitScript() + live }));
console.log("WROTE", join(HERE, outName));
