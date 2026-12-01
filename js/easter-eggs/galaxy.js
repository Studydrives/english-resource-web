import { random, randomColor, createGeometry, createMaterial } from './three-utils.js';
import { createGlow, createNebulaTexture, createDustTexture } from './three-textures.js';

const ARMS = 5;
const RADIUS = 40;
const TAU = Math.PI * 2;
const gaussian = () => {
    const u = Math.max(Math.random(), 1e-7);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * Math.random());
};

function createStarField(THREE, manager, world, positions, colors, sizes, opacity) {
    const geometry = createGeometry(manager, new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    const material = createMaterial(manager, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexColors: true, uniforms: { uOpacity: { value: opacity } },
        vertexShader: `
            attribute float aSize;
            varying vec3 vColor;
            varying float vDepth;
            void main() {
                vColor = color;
                vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
                vDepth = clamp(1.0 - length(viewPosition.xyz) / 125.0, 0.16, 1.0);
                gl_PointSize = clamp(aSize * (260.0 / max(1.0, -viewPosition.z)), 1.0, 7.0);
                gl_Position = projectionMatrix * viewPosition;
            }
        `,
        fragmentShader: `
            uniform float uOpacity;
            varying vec3 vColor;
            varying float vDepth;
            void main() {
                float r = length(gl_PointCoord - 0.5);
                if (r > 0.5) discard;
                float core = exp(-r * 23.0);
                float halo = smoothstep(0.5, 0.04, r);
                gl_FragColor = vec4(vColor, (core * 0.72 + halo * 0.28) * uOpacity * vDepth);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }
        `
    }));
    const points = new THREE.Points(geometry, material);
    world.add(points);
    return points;
}

export function createGalaxy(THREE, manager, world, CONFIG) {
    const count = Math.min(200000, Math.max(32000, Number(CONFIG.galaxyParticles) || 200000));
    const bulgeCount = Math.floor(count * 0.28);
    const haloCount = Math.floor(count * 0.12);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const palette = ['#fff4dc', '#ffe5c1', '#c8dcff', '#8bbcff', '#e6c7ff', '#ffb8d2'].map(c => new THREE.Color(c));

    for (let i = 0; i < count; i += 1) {
        const o = i * 3;
        let x, y, z, color, size;
        if (i < bulgeCount) {
            const r = Math.pow(Math.random(), 1.65) * 10.5;
            const a = random(0, TAU);
            x = Math.cos(a) * r; z = Math.sin(a) * r;
            y = gaussian() * (2.35 * (1 - r / 13));
            color = new THREE.Color('#fff0d2').lerp(randomColor(palette), random(0.02, 0.2));
            size = random(0.65, 2.0) * (1 - r / 14);
        } else if (i < bulgeCount + haloCount) {
            const r = random(25, 58), cy = random(-1, 1), ring = Math.sqrt(1 - cy * cy), a = random(0, TAU);
            x = Math.cos(a) * ring * r; y = cy * r * 0.38; z = Math.sin(a) * ring * r;
            color = randomColor([palette[0], palette[1], palette[2], palette[4]]);
            size = random(0.22, 0.7);
        } else {
            const arm = Math.floor(Math.random() * ARMS);
            const r = 3.8 + Math.pow(Math.random(), 0.72) * (RADIUS - 3.8);
            const armAngle = arm * TAU / ARMS + Math.log(r / 3.8) * 2.15;
            const scatter = gaussian() * (0.78 + r * 0.045);
            const angle = armAngle + scatter / Math.max(r, 4);
            const finalRadius = Math.max(3.2, r + gaussian() * (0.8 + r * 0.026));
            x = Math.cos(angle) * finalRadius; z = Math.sin(angle) * finalRadius;
            y = gaussian() * (0.52 + r * 0.025);
            color = Math.random() < 0.19
                ? new THREE.Color('#8fcaff').lerp(randomColor(palette), random(0.05, 0.3))
                : randomColor(palette);
            size = random(0.26, 1.05) * (0.72 + (1 - r / 48) * 0.42);
        }
        positions[o] = x; positions[o + 1] = y; positions[o + 2] = z;
        const fade = i >= bulgeCount + haloCount ? 1 - Math.pow(Math.max(0, Math.hypot(x, z) / 45), 1.7) * 0.72 : 1;
        colors[o] = color.r * fade; colors[o + 1] = color.g * fade; colors[o + 2] = color.b * fade;
        sizes[i] = size;
    }

    const particles = createStarField(THREE, manager, world, positions, colors, sizes, 0.94);
    const core = new THREE.Mesh(
        createGeometry(manager, new THREE.SphereGeometry(1, 64, 64)),
        createMaterial(manager, new THREE.MeshBasicMaterial({ color: 0xffe8c9 }))
    );
    core.scale.setScalar(3.4);
    world.add(core);
    const outerGlow = createGlow(THREE, manager, '#ff9f62', 34, 0.32);
    const coreGlow = createGlow(THREE, manager, '#ffc98c', 22, 0.62);
    const innerGlow = createGlow(THREE, manager, '#fff4df', 9.5, 0.82);
    world.add(outerGlow, coreGlow, innerGlow);

    // Dense, dark interstellar dust follows the leading edges of the spiral arms.
    const dustCount = 14500, dustPositions = new Float32Array(dustCount * 3);
    const dustColors = new Float32Array(dustCount * 3);
    const darkPalette = ['#111827', '#1c2639', '#34283b'].map(c => new THREE.Color(c));
    for (let i = 0; i < dustCount; i += 1) {
        const o = i * 3, arm = Math.floor(Math.random() * ARMS), r = random(6.5, 38);
        const angle = arm * TAU / ARMS + Math.log(r / 4.5) * 2.35 + random(-0.075, 0.025);
        const shade = randomColor(darkPalette);
        dustPositions[o] = Math.cos(angle) * r; dustPositions[o + 1] = random(-0.11, 0.11); dustPositions[o + 2] = Math.sin(angle) * r;
        dustColors[o] = shade.r; dustColors[o + 1] = shade.g; dustColors[o + 2] = shade.b;
    }
    const dustGeometry = createGeometry(manager, new THREE.BufferGeometry());
    dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    dustGeometry.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
    const armDust = new THREE.Points(dustGeometry, createMaterial(manager, new THREE.PointsMaterial({
        size: 0.22, vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, sizeAttenuation: true
    })));
    world.add(armDust);

    const dustTexture = createDustTexture(THREE, manager), dustClouds = [];
    for (let arm = 0; arm < ARMS; arm += 1) {
        for (let segment = 0; segment < 4; segment += 1) {
            const r = 11 + segment * 7.1, a = arm * TAU / ARMS + Math.log(r / 4.5) * 2.35;
            const sprite = new THREE.Sprite(createMaterial(manager, new THREE.SpriteMaterial({
                map: dustTexture, color: 0x53617a, transparent: true, opacity: 0.2, depthWrite: false
            })));
            sprite.position.set(Math.cos(a) * r, random(-0.1, 0.1), Math.sin(a) * r);
            sprite.scale.set(random(8, 13), random(1.8, 3.2), 1);
            sprite.material.rotation = a + 0.45;
            world.add(sprite); dustClouds.push(sprite);
        }
    }

    // Young, hot stars and compact H-II-like knots are embedded in the spiral arms.
    const nebulaTexture = createNebulaTexture(THREE, manager, '#f18ab7', '#8c9cff');
    const starFormingRegions = [];
    for (let i = 0; i < 48; i += 1) {
        const arm = i % ARMS, r = random(8, 37);
        const a = arm * TAU / ARMS + Math.log(r / 4.5) * 2.35 + random(-0.2, 0.2);
        const sprite = new THREE.Sprite(createMaterial(manager, new THREE.SpriteMaterial({
            map: nebulaTexture, color: i % 3 === 0 ? 0xffa5ca : 0x91baff,
            transparent: true, opacity: random(0.2, 0.38), blending: THREE.AdditiveBlending, depthWrite: false
        })));
        sprite.position.set(Math.cos(a) * r, random(-0.8, 0.8), Math.sin(a) * r);
        const size = random(3.2, 7.8); sprite.scale.set(size * random(1.2, 1.8), size, 1);
        world.add(sprite); starFormingRegions.push(sprite);
    }

    const haloPositions = new Float32Array(4200 * 3), haloColors = new Float32Array(4200 * 3);
    for (let i = 0; i < 4200; i += 1) {
        const o = i * 3, r = random(38, 76), a = random(0, TAU), c = new THREE.Color('#8299c2'), v = random(0.12, 0.42);
        haloPositions[o] = Math.cos(a) * r; haloPositions[o + 1] = random(-20, 20); haloPositions[o + 2] = Math.sin(a) * r;
        haloColors[o] = c.r * v; haloColors[o + 1] = c.g * v; haloColors[o + 2] = c.b * v;
    }
    const haloGeometry = createGeometry(manager, new THREE.BufferGeometry());
    haloGeometry.setAttribute('position', new THREE.BufferAttribute(haloPositions, 3));
    haloGeometry.setAttribute('color', new THREE.BufferAttribute(haloColors, 3));
    const halo = new THREE.Points(haloGeometry, createMaterial(manager, new THREE.PointsMaterial({
        size: 0.15, vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, sizeAttenuation: true
    })));
    world.add(halo);
    return { particles, core, outerGlow, coreGlow, innerGlow, armDust, dustClouds, starFormingRegions, halo };
}
