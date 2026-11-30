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
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float fbm(vec2 p) {
        float value = 0.0, amplitude = 0.5;
        for (int i = 0; i < 5; i++) {
            value += noise(p) * amplitude;
            p = mat2(1.62, -1.18, 1.18, 1.62) * p + 0.17;
            amplitude *= 0.52;
        }
        return value;
    }
    vec3 thermalColor(float t) {
        vec3 red = vec3(0.34, 0.025, 0.012);
        vec3 orange = vec3(1.0, 0.24, 0.045);
        vec3 gold = vec3(1.0, 0.69, 0.28);
        vec3 white = vec3(1.0, 0.94, 0.82);
        vec3 c = mix(red, orange, smoothstep(0.0, 0.35, t));
        c = mix(c, gold, smoothstep(0.3, 0.72, t));
        return mix(c, white, smoothstep(0.72, 1.0, t));
    }
    void main() {
        vec2 p = (vUv - 0.5) * 32.0;
        float radius = length(p);
        if (radius < 5.58 || radius > 15.9) discard;
        float angle = atan(p.y, p.x);
        float radial = clamp((radius - 5.58) / 10.32, 0.0, 1.0);
        float orbitalRate = 2.1 / pow(max(radius, 5.7), 1.5);
        float flowAngle = angle - uTime * orbitalRate * 3.0;
        vec2 flow = vec2(cos(flowAngle), sin(flowAngle)) * radius;
        float turbulenceA = fbm(vec2(flowAngle * 4.1, radius * 1.7 - uTime * 0.85) + flow * 0.12);
        float turbulenceB = fbm(p * 1.7 + vec2(-uTime * 0.22, uTime * 0.13));
        float filaments = fbm(vec2(flowAngle * 8.0 + turbulenceA * 2.4, radius * 2.3 - uTime * 0.42));
        float clumps = smoothstep(0.24, 0.78, turbulenceA * 0.52 + turbulenceB * 0.48);
        float striation = 0.72 + 0.28 * sin(flowAngle * 17.0 + filaments * 10.0);
        float plasma = clamp((0.18 + clumps * 0.82) * striation, 0.0, 1.0);
        float heat = 1.0 - smoothstep(0.02, 0.88, radial);
        vec3 color = thermalColor(clamp(heat * 0.76 + plasma * 0.42, 0.0, 1.0));
        vec3 tangent = normalize(vec3(-p.y, 0.0, p.x));
        float doppler = clamp(dot(tangent, normalize(uCameraDirection)), -1.0, 1.0);
        float beaming = pow(max(0.16, 1.0 + doppler * 0.68), 2.35);
        color = mix(color, vec3(0.52, 0.72, 1.0), smoothstep(0.18, 0.88, doppler) * 0.38);
        color = mix(color, vec3(1.0, 0.45, 0.2), smoothstep(-0.9, -0.2, doppler) * 0.22);
        float edge = smoothstep(5.58, 6.05, radius) * (1.0 - smoothstep(14.5, 15.9, radius));
        float alpha = edge * (0.12 + plasma * 0.76) * beaming;
        float emission = (0.22 + heat * 0.9 + plasma * 1.35) * beaming * uExposure;
        gl_FragColor = vec4(color * emission, alpha);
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
        float archCurve = 0.88 - 0.16 * x * x;
        float upperArch = exp(-pow((p.y - archCurve) * 44.0, 2.0)) * (1.0 - smoothstep(0.55, 0.98, abs(x)));
        float lowerArch = exp(-pow((p.y + archCurve) * 44.0, 2.0)) * (1.0 - smoothstep(0.55, 0.98, abs(x)));
        float arch = upperArch + lowerArch;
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

    const outerDiskMaterial = createMaterial(manager, new THREE.ShaderMaterial({
        vertexShader: DISK_VERTEX_SHADER,
        fragmentShader: DISK_FRAGMENT_SHADER,
        uniforms: {
            uTime: { value: 0 },
            uCameraDirection: { value: new THREE.Vector3(0, 0, 1) },
            uExposure: { value: 0.3 }
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
    }));
    const outerDisk = new THREE.Mesh(
        createGeometry(manager, new THREE.PlaneGeometry(38, 38)),
        outerDiskMaterial
    );
    outerDisk.rotation.x = -Math.PI / 2;
    outerDisk.position.y = -0.035;
    outerDisk.renderOrder = 1;
    group.add(outerDisk);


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
        group, core, disk, outerDisk, lens, glow, infallingMatter, infallData,
        infallPositions, jets, jetData, jetPositions, jetCores
    };
}

export function updateBlackHole(blackHole, delta, elapsed, camera) {
    const { disk, outerDisk, lens, infallData, infallPositions, infallingMatter, jetData, jetPositions, jets, glow } = blackHole;
    for (const material of [disk.material, outerDisk.material]) {
        material.uniforms.uTime.value = elapsed;
        material.uniforms.uCameraDirection.value.copy(camera.position).normalize();
    }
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
