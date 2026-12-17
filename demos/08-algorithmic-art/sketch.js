/**
 * Magnetic Resonance Harmonics — Seeded p5.js Generative Algorithm
 * Strictly follows algorithmic-art SKILL.md (seed determinism + parametric control)
 */
const DEFAULT_PARAMS = {
    seed: 42107,
    particleCount: 3600,
    flowSpeed: 1.05,
    noiseScale: 0.0042,
    resonanceRatio: 2.5,
    trailSteps: 16,
    colorPalette: ['#d97757', '#6a9bcc', '#788c5d']
};

let params = { ...DEFAULT_PARAMS, colorPalette: [...DEFAULT_PARAMS.colorPalette] };
let particles = [];
let iterationsLeft = 180;
let colorLUT = [];

function hexToRgbObj(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

class ResonanceParticle {
    constructor(idx) {
        const pole = idx % 2 === 0 ? -1 : 1;
        const cx = width * (0.5 + pole * 0.16);
        const cy = height * 0.5;
        const ring = sqrt(random()) * (width * 0.43);
        const theta = random(TWO_PI);
        this.x = cx + cos(theta) * ring;
        this.y = cy + sin(theta) * ring;
        this.px = this.x;
        this.py = this.y;
        this.age = 0;
        this.maxAge = floor(random(65, 175));
        this.speedMult = random(0.7, 1.4);
    }

    step() {
        this.px = this.x;
        this.py = this.y;

        const dx1 = (this.x - width * 0.34) / width;
        const dy1 = (this.y - height * 0.50) / height;
        const dx2 = (this.x - width * 0.66) / width;
        const dy2 = (this.y - height * 0.50) / height;

        const r1 = sqrt(dx1 * dx1 + dy1 * dy1) + 0.035;
        const r2 = sqrt(dx2 * dx2 + dy2 * dy2) + 0.035;

        const wave1 = sin(r1 * PI * params.resonanceRatio * 3.0);
        const wave2 = cos(r2 * PI * params.resonanceRatio * 3.0);
        const n1 = noise(this.x * params.noiseScale, this.y * params.noiseScale, 0.35);
        const n2 = noise(this.x * params.noiseScale * 2.1 + 11.3, this.y * params.noiseScale * 2.1 + 5.7, 1.15);

        const curlAngle = (n1 * 2.4 + n2 * 1.1) * TWO_PI + (wave1 - wave2) * 1.25;
        const swirl = atan2(dy1, dx1) - atan2(dy2, dx2) * 0.52;
        const angle = lerp(curlAngle, swirl, 0.28);

        const v = params.flowSpeed * this.speedMult * (1.2 + abs(wave1 * wave2) * 1.8);
        this.x += cos(angle) * v;
        this.y += sin(angle) * v;
        this.age++;

        const energy = constrain(abs(wave1 - wave2) * 0.5 + abs(n2 - 0.5), 0, 1);
        return energy;
    }

    alive() {
        return (
            this.age < this.maxAge &&
            this.x >= 44 && this.x <= width - 44 &&
            this.y >= 44 && this.y <= height - 44
        );
    }
}

function setup() {
    let canvas = createCanvas(1200, 1200);
    canvas.parent('canvas-container');
    pixelDensity(1);
    const loader = document.querySelector('.loading');
    if (loader) loader.style.display = 'none';
    initializeSystem();
}

function stepSimulationPass() {
    const [cA, cB, cC] = colorLUT;
    noFill();
    for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!p.alive()) {
            particles[i] = new ResonanceParticle(i);
            continue;
        }
        const energy = p.step();
        let r, g, b;
        if (energy < 0.5) {
            const k = energy * 2.0;
            r = lerp(cC.r, cB.r, k);
            g = lerp(cC.g, cB.g, k);
            b = lerp(cC.b, cB.b, k);
        } else {
            const k = (energy - 0.5) * 2.0;
            r = lerp(cB.r, cA.r, k);
            g = lerp(cB.g, cA.g, k);
            b = lerp(cB.b, cA.b, k);
        }
        const lifeAlpha = sin((p.age / p.maxAge) * PI) * 44 + 10;
        stroke(r, g, b, lifeAlpha);
        strokeWeight(0.95 + energy * 0.9);
        line(p.px, p.py, p.x, p.y);
    }
}

function initializeSystem() {
    randomSeed(params.seed);
    noiseSeed(params.seed);

    colorLUT = params.colorPalette.map(hexToRgbObj);
    particles = [];
    for (let i = 0; i < params.particleCount; i++) {
        particles.push(new ResonanceParticle(i));
    }

    background(250, 249, 245); // Anthropic --anthropic-light (#faf9f5)

    // Subtle harmonic dipole reference rings & frame
    stroke(20, 20, 19, 26);
    strokeWeight(1);
    noFill();
    rect(36, 36, width - 72, height - 72);
    ellipse(width * 0.34, height * 0.5, 10, 10);
    ellipse(width * 0.66, height * 0.5, 10, 10);

    // Pre-accumulate immediate equilibrium core so frame 1 is museum-dense, then refine live
    const preWarmPasses = Math.max(12, Math.floor(params.trailSteps * 2.2));
    for (let k = 0; k < preWarmPasses; k++) {
        stepSimulationPass();
    }

    iterationsLeft = Math.max(10, params.trailSteps * 4);
    loop();
}

function draw() {
    if (iterationsLeft <= 0) {
        noLoop();
        return;
    }
    stepSimulationPass();
    iterationsLeft--;
}
