import { random, randomColor, createGeometry, createMaterial } from './three-utils.js';
import { createGlow, createNebulaTexture, createDustTexture } from './three-textures.js';

const ARM_COUNT = 4;
const INNER_RADIUS = 4.2;
const OUTER_RADIUS = 45;
const TAU = Math.PI * 2;
const PITCH_ANGLE = 12.5 * Math.PI / 180;

const gaussian = () => {
    const u = Math.max(Math.random(), 1e-7);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * Math.random());
};

const pick = (items) => items[Math.floor(Math.random() * items.length)];

function spiralAngle(arm, radius, offset = 0) {
    return arm * TAU / ARM_COUNT
        + Math.log(Math.max(radius, INNER_RADIUS) / INNER_RADIUS) / Math.tan(PITCH_ANGLE)
        + offset;
}

function sampleArm(arm, radius, spread = 1) {
    const radialWidth = (0.38 + radius * 0.018) * spread;
    const angularWidth = (0.018 + radius * 0.0008) * spread;
    const radiusVariation = gaussian() * radialWidth;
    const angle = spiralAngle(arm, radius, gaussian() * angularWidth);
    const r = Math.max(2.8, radius + radiusVariation);
    const warp = Math.sin(angle * 2.1 + arm) * radius * 0.0025;

    return {
        x: Math.cos(angle) * r,
        y: gaussian() * (0.18 + r * 0.012) + warp,
        z: Math.sin(angle) * r
    };
}

function createStarField(THREE, manager, world, positions, colors, sizes, opacity, renderOrder = 1) {
    const geometry = createGeometry(manager, new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const material = createMaterial(manager, new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        uniforms: { uOpacity: { value: opacity } },
        vertexShader: `
            attribute float aSize;
            varying vec3 vColor;
            varying float vDepth;
            void main() {
                vColor = color;
                vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
                vDepth = clamp(1.0 - length(viewPosition.xyz) / 145.0, 0.12, 1.0);
                gl_PointSize = clamp(aSize * (310.0 / max(1.0, -viewPosition.z)), 0.7, 6.5);
                gl_Position = projectionMatrix * viewPosition;
            }
        `,
        fragmentShader: `
            uniform float uOpacity;
            varying vec3 vColor;
            varying float vDepth;
            void main() {
                float radius = length(gl_PointCoord - 0.5);
                if (radius > 0.5) discard;
                float core = exp(-radius * 27.0);
                float halo = pow(max(0.0, 1.0 - radius * 2.0), 2.2);
                gl_FragColor = vec4(vColor, (core * 0.78 + halo * 0.22) * uOpacity * vDepth);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }
        `
    }));

    const points = new THREE.Points(geometry, material);
    points.renderOrder = renderOrder;
    world.add(points);
    return points;
}

function writeColor(target, offset, color, brightness = 1) {
    target[offset] = color.r * brightness;
    target[offset + 1] = color.g * brightness;
    target[offset + 2] = color.b * brightness;
}

function createStellarDisk(THREE, manager, world, count) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    const warmStars = ['#fff2d7', '#f5d6a6', '#e9b985', '#fff9ed'].map(value => new THREE.Color(value));
    const youngStars = ['#b8d9ff', '#8ec8ff', '#d8ecff', '#a9b9ff'].map(value => new THREE.Color(value));
    const coolStars = ['#f3d8c5', '#d8c8ff', '#ffd6c4', '#fff0dc'].map(value => new THREE.Color(value));
    const bulgeCount = Math.floor(count * 0.14);
    const barCount = Math.floor(count * 0.07);
    const armCount = Math.floor(count * 0.57);
    const interarmCount = Math.floor(count * 0.17);

    for (let i = 0; i < count; i += 1) {
        const offset = i * 3;
        let point;
        let color;
        let size;
        let brightness;

        if (i < bulgeCount) {
            const radius = Math.pow(Math.random(), 1.72) * 8.8;
            const angle = random(0, TAU);
            point = {
                x: Math.cos(angle) * radius,
                y: gaussian() * (1.9 * (1 - radius / 10)),
                z: Math.sin(angle) * radius
            };
            color = randomColor(warmStars);
            size = random(0.48, 1.65) * (1 - radius / 12);
            brightness = random(0.72, 1.12);
        } else if (i < bulgeCount + barCount) {
            const majorAxis = gaussian() * 4.8;
            const minorAxis = gaussian() * 1.15;
            const barAngle = 0.38;
            point = {
                x: Math.cos(barAngle) * majorAxis - Math.sin(barAngle) * minorAxis,
                y: gaussian() * 0.48,
                z: Math.sin(barAngle) * majorAxis + Math.cos(barAngle) * minorAxis
            };
            color = randomColor(warmStars);
            size = random(0.42, 1.22);
            brightness = random(0.68, 1.08);
        } else if (i < bulgeCount + barCount + armCount) {
            const arm = Math.floor(Math.random() * ARM_COUNT);
            const radius = INNER_RADIUS + Math.pow(Math.random(), 0.78) * (OUTER_RADIUS - INNER_RADIUS);
            point = sampleArm(arm, radius, random(0.65, 1.7));
            const youngPopulation = Math.random() < 0.24;
            color = youngPopulation ? randomColor(youngStars) : randomColor(coolStars);
            size = youngPopulation ? random(0.38, 1.35) : random(0.22, 0.86);
            brightness = random(0.55, 1.05);
        } else if (i < bulgeCount + barCount + armCount + interarmCount) {
            const radius = INNER_RADIUS + Math.sqrt(Math.random()) * (OUTER_RADIUS - INNER_RADIUS);
            const angle = random(0, TAU);
            let armDistance = Infinity;
            for (let arm = 0; arm < ARM_COUNT; arm += 1) {
                const delta = Math.atan2(
                    Math.sin(angle - spiralAngle(arm, radius)),
                    Math.cos(angle - spiralAngle(arm, radius))
                );
                armDistance = Math.min(armDistance, Math.abs(delta) * radius);
            }
            const pointSpread = random(0.7, 1.25);
            point = {
                x: Math.cos(angle) * radius,
                y: gaussian() * (0.24 + radius * 0.014) * pointSpread,
                z: Math.sin(angle) * radius
            };
            color = armDistance < 3.2 || Math.random() < 0.28 ? randomColor(coolStars) : randomColor(warmStars);
            size = random(0.22, 0.82);
            brightness = random(0.48, 0.92);
        } else {
            const radius = INNER_RADIUS + Math.sqrt(Math.random()) * (OUTER_RADIUS - INNER_RADIUS);
            const angle = random(0, TAU);
            point = {
                x: Math.cos(angle) * radius,
                y: gaussian() * (0.32 + radius * 0.018),
                z: Math.sin(angle) * radius
            };
            color = randomColor(coolStars);
            size = random(0.16, 0.52);
            brightness = random(0.28, 0.68);
        }

        const radialFade = 1 - Math.pow(Math.max(0, Math.hypot(point.x, point.z) / 52), 1.65) * 0.62;
        positions[offset] = point.x;
        positions[offset + 1] = point.y;
        positions[offset + 2] = point.z;
        writeColor(colors, offset, color, brightness * radialFade);
        sizes[i] = size;
    }

    return createStarField(THREE, manager, world, positions, colors, sizes, 0.92, 2);
}

function createInterarmStarField(THREE, manager, world) {
    const count = 42000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const palette = [
        '#d9e7ff', '#b8d7ff', '#9dc8f5',
        '#c9b8ff', '#e0c5ff', '#f0b9d5',
        '#f4c6a2', '#ffe0b5', '#a9d9d5'
    ].map(value => new THREE.Color(value));

    for (let i = 0; i < count; i += 1) {
        const offset = i * 3;
        let radius = 0;
        let angle = 0;
        let armDistance = 0;

        for (let attempt = 0; attempt < 16; attempt += 1) {
            radius = 8.5 + Math.sqrt(Math.random()) * 33.5;
            angle = random(0, TAU);
            armDistance = Infinity;

            for (let arm = 0; arm < ARM_COUNT; arm += 1) {
                const delta = Math.atan2(
                    Math.sin(angle - spiralAngle(arm, radius)),
                    Math.cos(angle - spiralAngle(arm, radius))
                );
                armDistance = Math.min(armDistance, Math.abs(delta) * radius);
            }

            if (armDistance > 2.6) break;
        }

        const color = pick(palette);
        const radialFade = 1 - Math.pow(Math.max(0, radius / 49), 1.7) * 0.48;
        positions[offset] = Math.cos(angle) * radius;
        positions[offset + 1] = gaussian() * (0.2 + radius * 0.012);
        positions[offset + 2] = Math.sin(angle) * radius;
        writeColor(colors, offset, color, random(0.42, 0.88) * radialFade);
        sizes[i] = random(0.16, 0.62);
    }

    return createStarField(THREE, manager, world, positions, colors, sizes, 0.76, 2);
}
function createDustLanes(THREE, manager, world) {
    const count = 12500;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const darkPalette = ['#111827', '#1b2435', '#30283a', '#171d2b'].map(value => new THREE.Color(value));

    for (let i = 0; i < count; i += 1) {
        const offset = i * 3;
        const arm = Math.floor(Math.random() * ARM_COUNT);
        const radius = random(7, 42);
        const lane = Math.random() < 0.68 ? -1 : 1;
        const point = sampleArm(arm, radius, random(0.3, 0.85));
        const angle = spiralAngle(arm, radius) + lane * (0.035 + radius * 0.0009);
        const drift = gaussian() * (0.08 + radius * 0.003);
        const shade = randomColor(darkPalette);

        positions[offset] = point.x + Math.cos(angle + Math.PI / 2) * drift;
        positions[offset + 1] = point.y * 0.45 + random(-0.045, 0.045);
        positions[offset + 2] = point.z + Math.sin(angle + Math.PI / 2) * drift;
        writeColor(colors, offset, shade, random(0.48, 0.86));
    }

    const geometry = createGeometry(manager, new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = createMaterial(manager, new THREE.PointsMaterial({
        size: 0.34,
        vertexColors: true,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        sizeAttenuation: true
    }));

    const lanes = new THREE.Points(geometry, material);
    lanes.renderOrder = 4;
    world.add(lanes);
    return lanes;
}

function createDustClouds(THREE, manager, world) {
    const texture = createDustTexture(THREE, manager);
    const clouds = [];

    for (let arm = 0; arm < ARM_COUNT; arm += 1) {
        for (let segment = 0; segment < 7; segment += 1) {
            const radius = 10 + segment * 4.8 + random(-1.4, 1.4);
            const angle = spiralAngle(arm, radius, random(-0.035, 0.035));
            const sprite = new THREE.Sprite(createMaterial(manager, new THREE.SpriteMaterial({
                map: texture,
                color: pick([0x536078, 0x66556c, 0x3d5269]),
                transparent: true,
                opacity: random(0.12, 0.23),
                depthWrite: false,
                blending: THREE.NormalBlending
            })));

            sprite.position.set(Math.cos(angle) * radius, random(-0.12, 0.12), Math.sin(angle) * radius);
            sprite.scale.set(random(7, 12), random(1.5, 2.8), 1);
            sprite.material.rotation = angle + random(-0.24, 0.24);
            sprite.renderOrder = 5;
            world.add(sprite);
            clouds.push(sprite);
        }
    }

    return clouds;
}

function createInterarmDustClouds(THREE, manager, world) {
    const texture = createDustTexture(THREE, manager);
    const clouds = [];
    const palette = [0x6689b8, 0x8a70aa, 0x598e9a, 0x9a6e91, 0xa68a69, 0x7188a5];

    for (let i = 0; i < 76; i += 1) {
        const radius = random(9, 41);
        let angle = random(0, TAU);
        let armDistance = 0;

        for (let attempt = 0; attempt < 18; attempt += 1) {
            angle = random(0, TAU);
            armDistance = Infinity;

            for (let arm = 0; arm < ARM_COUNT; arm += 1) {
                const delta = Math.atan2(
                    Math.sin(angle - spiralAngle(arm, radius)),
                    Math.cos(angle - spiralAngle(arm, radius))
                );
                armDistance = Math.min(armDistance, Math.abs(delta) * radius);
            }

            if (armDistance > 2.8) break;
        }

        const sprite = new THREE.Sprite(createMaterial(manager, new THREE.SpriteMaterial({
            map: texture,
            color: pick(palette),
            transparent: true,
            opacity: random(0.035, 0.085),
            depthWrite: false,
            blending: THREE.NormalBlending
        })));

        sprite.position.set(
            Math.cos(angle) * radius,
            gaussian() * (0.08 + radius * 0.004),
            Math.sin(angle) * radius
        );
        const size = random(4.8, 9.6);
        sprite.scale.set(size * random(1.35, 2.1), size * random(0.42, 0.78), 1);
        sprite.material.rotation = angle + Math.PI / 2 + random(-0.7, 0.7);
        sprite.renderOrder = 2;
        world.add(sprite);
        clouds.push(sprite);
    }

    return clouds;
}

function createStarFormingRegions(THREE, manager, world) {
    const textures = [
        createNebulaTexture(THREE, manager, '#f5a1c8', '#b6a0ff'),
        createNebulaTexture(THREE, manager, '#a5d8ff', '#7e8fff'),
        createNebulaTexture(THREE, manager, '#ffd1b1', '#d18bce')
    ];
    const regions = [];

    for (let i = 0; i < 76; i += 1) {
        const arm = Math.floor(Math.random() * ARM_COUNT);
        const radius = random(9, 40);
        const point = sampleArm(arm, radius, random(0.55, 1.45));
        const textureIndex = Math.floor(Math.random() * textures.length);
        const sprite = new THREE.Sprite(createMaterial(manager, new THREE.SpriteMaterial({
            map: textures[textureIndex],
            color: pick([0xffc5df, 0xaed6ff, 0xe4c4ff, 0xffd6c0]),
            transparent: true,
            opacity: random(0.095, 0.22),
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })));

        sprite.position.set(point.x, point.y + random(-0.22, 0.22), point.z);
        const size = random(2.2, 5.4);
        sprite.scale.set(size * random(1.25, 2.0), size * random(0.62, 1.0), 1);
        sprite.material.rotation = spiralAngle(arm, radius) + random(-0.55, 0.55);
        sprite.renderOrder = 3;
        world.add(sprite);
        regions.push(sprite);
    }

    return regions;
}

function createStellarHalo(THREE, manager, world) {
    const count = 6200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const palette = ['#d7ddf1', '#b9c8e8', '#e8d8cf'].map(value => new THREE.Color(value));

    for (let i = 0; i < count; i += 1) {
        const offset = i * 3;
        const radius = random(43, 78);
        const vertical = gaussian() * random(4.5, 11.5);
        const angle = random(0, TAU);
        const color = randomColor(palette);
        positions[offset] = Math.cos(angle) * radius;
        positions[offset + 1] = vertical;
        positions[offset + 2] = Math.sin(angle) * radius;
        writeColor(colors, offset, color, random(0.12, 0.38));
        sizes[i] = random(0.12, 0.34);
    }

    return createStarField(THREE, manager, world, positions, colors, sizes, 0.56, 1);
}

export function createGalaxy(THREE, manager, world, CONFIG) {
    const count = Math.min(200000, Math.max(32000, Number(CONFIG.galaxyParticles) || 200000));

    const particles = createStellarDisk(THREE, manager, world, count);
    const interarmStars = createInterarmStarField(THREE, manager, world);
    const armDust = createDustLanes(THREE, manager, world);
    const dustClouds = createDustClouds(THREE, manager, world);
    const interarmDustClouds = createInterarmDustClouds(THREE, manager, world);
    const starFormingRegions = createStarFormingRegions(THREE, manager, world);
    const halo = createStellarHalo(THREE, manager, world);

    const core = new THREE.Mesh(
        createGeometry(manager, new THREE.SphereGeometry(1, 64, 64)),
        createMaterial(manager, new THREE.MeshBasicMaterial({ color: 0xffe9c9 }))
    );
    core.scale.set(2.5, 1.7, 2.5);
    world.add(core);

    const outerGlow = createGlow(THREE, manager, '#d18c68', 34, 0.22);
    const coreGlow = createGlow(THREE, manager, '#ffc98b', 22, 0.5);
    const innerGlow = createGlow(THREE, manager, '#fff2d9', 9, 0.72);
    world.add(outerGlow, coreGlow, innerGlow);

    return {
        particles,
        interarmStars,
        core,
        outerGlow,
        coreGlow,
        innerGlow,
        armDust,
        dustClouds,
        interarmDustClouds,
        starFormingRegions,
        halo
    };
}
