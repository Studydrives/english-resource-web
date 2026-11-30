import { random, createGeometry, createMaterial } from './three-utils.js';
import { createGlow } from './three-textures.js';

const DISK_VERTEX_SHADER = `
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const DISK_FRAGMENT_SHADER = `
    varying vec2 vUv;
    uniform float uTime;
    uniform vec3 uCameraDirection;
    uniform float uExposure;

    float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float fbm(vec2 p) {
        float value = 0.0;
        float amplitude = 0.5;
        for (int i = 0; i < 5; i++) {
            value += noise(p) * amplitude;
            p *= 2.03;
            amplitude *= 0.5;
        }
        return value;
    }
    void main() {
        vec2 p = (vUv - 0.5) * 32.0;
        float radius = length(p);
        if (radius < 5.7 || radius > 15.8) discard;
        float angle = atan(p.y, p.x);
        float normalizedRadius = clamp((radius - 5.7) / 10.1, 0.0, 1.0);
        float kepler = 1.9 / pow(max(radius, 5.8), 1.5);
        float swirl = angle - uTime * kepler * 3.2;
        vec2 flow = vec2(cos(swirl), sin(swirl)) * radius;
        float filaments = fbm(vec2(swirl * 5.0, radius * 1.55 - uTime * 0.8) + flow * 0.13);
        float turbulence = fbm(p * 0.82 + vec2(uTime * 0.13, -uTime * 0.21));
        float bands = 0.55 + 0.45 * sin(swirl * 13.0 + filaments * 8.0);
        float plasma = smoothstep(0.16, 0.9, filaments * 0.68 + turbulence * 0.48) * bands;
        float innerHeat = 1.0 - smoothstep(0.0, 0.58, normalizedRadius);
        vec3 cold = vec3(0.48, 0.72, 1.0);
        vec3 whiteHot = vec3(0.88, 0.96, 1.0);
        vec3 gold = vec3(1.0, 0.53, 0.19);
        vec3 ember = vec3(0.42, 0.055, 0.018);
        vec3 heat = mix(whiteHot, gold, smoothstep(0.08, 0.42, normalizedRadius));
        heat = mix(heat, ember, smoothstep(0.55, 1.0, normalizedRadius));
        vec3 tangent = normalize(vec3(-p.y, 0.0, p.x));
        float doppler = dot(tangent, normalize(uCameraDirection));
        float beaming = pow(max(0.12, 1.0 + doppler * 0.72), 2.1);
        vec3 shifted = mix(heat, cold, smoothstep(0.08, 0.92, doppler) * 0.62);
        float radialFade = smoothstep(5.7, 6.35, radius) * (1.0 - smoothstep(14.1, 15.8, radius));
        float alpha = radialFade * (0.14 + plasma * 0.82) * beaming;
        gl_FragColor = vec4(shifted * (0.32 + plasma * 2.4) * beaming * uExposure, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }
`;

const LENS_VERTEX_SHADER = `
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const LENS_FRAGMENT_SHADER = `
    varying vec2 vUv;
    uniform float uTime;
    void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float photon = exp(-pow((r - 0.835) * 145.0, 2.0));
        float shimmer = 0.82 + 0.18 * sin(uTime * 1.7 + atan(p.y, p.x) * 8.0);
        float x = p.x;
        float archCurve = 0.47 + 0.15 * x * x;
        float upperArch = exp(-pow((p.y - archCurve) * 44.0, 2.0)) * (1.0 - smoothstep(0.55, 0.98, abs(x)));
        float lowerArch = exp(-pow((p.y + archCurve) * 44.0, 2.0)) * (1.0 - smoothstep(0.55, 0.98, abs(x)));
        float arch = (upperArch + lowerArch) * smoothstep(0.48, 0.78, abs(x) + abs(p.y) * 0.25);
        float ring = photon * shimmer;
        vec3 color = vec3(0.55, 0.78, 1.0) * arch + vec3(1.0, 0.83, 0.58) * ring;
        float alpha = clamp(arch * 0.72 + ring * 0.98, 0.0, 1.0);
        if (alpha < 0.012) discard;
        gl_FragColor = vec4(color * (1.25 + ring * 1.8), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }
`;

export function createBlackHole(THREE, manager, scene) {
    const group = new THREE.Group();
    const core = new THREE.Mesh(
        createGeometry(manager, new THREE.SphereGeometry(5, 96, 96)),
        createMaterial(manager, new THREE.MeshBasicMaterial({ color: 0x000000 }))
    );
    group.add(core);

    const diskMaterial = createMaterial(manager, new THREE.ShaderMaterial({
        vertexShader: DISK_VERTEX_SHADER,
        fragmentShader: DISK_FRAGMENT_SHADER,
        uniforms: {
            uTime: { value: 0 },
            uCameraDirection: { value: new THREE.Vector3(0, 0, 1) },
            uExposure: { value: 1.0 }
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
    }));
    const disk = new THREE.Mesh(
        createGeometry(manager, new THREE.PlaneGeometry(32, 32, 1, 1)),
        diskMaterial
    );
    disk.rotation.x = -Math.PI / 2;
    disk.renderOrder = 2;
    group.add(disk);

    const lensMaterial = createMaterial(manager, new THREE.ShaderMaterial({
        vertexShader: LENS_VERTEX_SHADER,
        fragmentShader: LENS_FRAGMENT_SHADER,
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    }));
    const lens = new THREE.Mesh(
        createGeometry(manager, new THREE.PlaneGeometry(12.8, 12.8)),
        lensMaterial
    );
    lens.renderOrder = 10;
    group.add(lens);

    const glow = createGlow(THREE, manager, '#ff9c55', 25, 0.34);
    group.add(glow);

    const infallCount = 5200;
    const infallPositions = new Float32Array(infallCount * 3);
    const infallData = new Float32Array(infallCount * 3);
    const infallColors = new Float32Array(infallCount * 3);
    const infallPalette = ['#fff0d4', '#ff9a55', '#9dcaff', '#ffc27d'];
    for (let i = 0; i < infallCount; i += 1) {
        const angle = random(0, Math.PI * 2);
        const radius = random(6.2, 15.5);
        const height = random(-0.32, 0.32);
        const offset = i * 3;
        infallData[offset] = angle;
        infallData[offset + 1] = radius;
        infallData[offset + 2] = height;
        infallPositions[offset] = Math.cos(angle) * radius;
        infallPositions[offset + 1] = height;
        infallPositions[offset + 2] = Math.sin(angle) * radius;
        const color = new THREE.Color(infallPalette[Math.floor(Math.random() * infallPalette.length)]);
        infallColors[offset] = color.r;
        infallColors[offset + 1] = color.g;
        infallColors[offset + 2] = color.b;
    }
    const infallGeometry = createGeometry(manager, new THREE.BufferGeometry());
    infallGeometry.setAttribute('position', new THREE.BufferAttribute(infallPositions, 3));
    infallGeometry.setAttribute('color', new THREE.BufferAttribute(infallColors, 3));
    const infallingMatter = new THREE.Points(infallGeometry, createMaterial(manager, new THREE.PointsMaterial({
        size: 0.105, vertexColors: true, transparent: true, opacity: 0.86,
        blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    })));
    group.add(infallingMatter);

    const jetCount = 2200;
    const jetPositions = new Float32Array(jetCount * 3);
    const jetData = new Float32Array(jetCount * 3);
    for (let i = 0; i < jetCount; i += 1) {
        const direction = i % 2 === 0 ? 1 : -1;
        const height = random(5.5, 24);
        const spread = 0.08 + (height - 5.5) * 0.035;
        const offset = i * 3;
        jetData[offset] = direction;
        jetData[offset + 1] = random(0, Math.PI * 2);
        jetData[offset + 2] = random(0, 1);
        jetPositions[offset] = Math.cos(jetData[offset + 1]) * spread;
        jetPositions[offset + 1] = direction * height;
        jetPositions[offset + 2] = Math.sin(jetData[offset + 1]) * spread;
    }
    const jetGeometry = createGeometry(manager, new THREE.BufferGeometry());
    jetGeometry.setAttribute('position', new THREE.BufferAttribute(jetPositions, 3));
    const jets = new THREE.Points(jetGeometry, createMaterial(manager, new THREE.PointsMaterial({
        color: 0x9bcfff, size: 0.14, transparent: true, opacity: 0.76,
        blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    })));
    group.add(jets);

    const jetCores = [-1, 1].map(direction => {
        const coreJet = new THREE.Mesh(
            createGeometry(manager, new THREE.CylinderGeometry(0.12, 0.72, 19, 24, 1, true)),
            createMaterial(manager, new THREE.MeshBasicMaterial({
                color: 0x8fcaff, transparent: true, opacity: 0.16,
                blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
            }))
        );
        coreJet.position.y = direction * 14.4;
        if (direction < 0) coreJet.rotation.x = Math.PI;
        group.add(coreJet);
        return coreJet;
    });

    scene.add(group);
    return {
        group, core, disk, lens, glow, infallingMatter, infallData,
        infallPositions, jets, jetData, jetPositions, jetCores
    };
}

export function updateBlackHole(blackHole, delta, elapsed, camera) {
    const { disk, lens, infallData, infallPositions, infallingMatter, jetData, jetPositions, jets, glow } = blackHole;
    disk.material.uniforms.uTime.value = elapsed;
    disk.material.uniforms.uCameraDirection.value.copy(camera.position).normalize();
    lens.material.uniforms.uTime.value = elapsed;
    lens.quaternion.copy(camera.quaternion);
    const direction = camera.position.clone().normalize();
    lens.position.copy(direction).multiplyScalar(5.12);

    for (let i = 0; i < infallData.length / 3; i += 1) {
        const offset = i * 3;
        let angle = infallData[offset];
        let radius = infallData[offset + 1];
        radius -= delta * (0.18 + (16 - radius) * 0.075);
        angle += delta * (1.8 / Math.pow(Math.max(radius, 5.8), 1.5)) * 4.0;
        if (radius < 5.85) {
            radius = random(12.5, 15.5);
            angle = random(0, Math.PI * 2);
        }
        infallData[offset] = angle;
        infallData[offset + 1] = radius;
        infallPositions[offset] = Math.cos(angle) * radius;
        infallPositions[offset + 1] = infallData[offset + 2] + Math.sin(elapsed * 2 + i) * 0.025;
        infallPositions[offset + 2] = Math.sin(angle) * radius;
    }
    infallingMatter.geometry.attributes.position.needsUpdate = true;

    for (let i = 0; i < jetData.length / 3; i += 1) {
        const offset = i * 3;
        const directionSign = jetData[offset];
        let progress = jetData[offset + 2] + delta * 0.42;
        if (progress > 1) progress -= 1;
        jetData[offset + 2] = progress;
        const height = 5.5 + progress * 19;
        const spread = 0.08 + progress * 0.72;
        const angle = jetData[offset + 1] + elapsed * 0.55;
        jetPositions[offset] = Math.cos(angle) * spread;
        jetPositions[offset + 1] = directionSign * height;
        jetPositions[offset + 2] = Math.sin(angle) * spread;
    }
    jets.geometry.attributes.position.needsUpdate = true;
    glow.material.opacity = 0.25 + Math.sin(elapsed * 1.35) * 0.055;
}
