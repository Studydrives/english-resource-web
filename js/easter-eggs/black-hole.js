import { random, createGeometry, createMaterial } from './three-utils.js';
import { createGlow, createGlowTexture } from './three-textures.js';

const LENSING_FRAGMENT_SHADER = `
    varying vec2 vUv;
    uniform float uTime;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(41.1, 289.7))) * 43758.5453); }
    float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p), angle = atan(p.y, p.x);
        const float photonRadius = 0.365;
        if (r < photonRadius * 0.96) discard;
        float photonRing = exp(-pow((r - photonRadius) * 42.0, 2.0)) * 2.2;
        float thickness = 0.14 * (1.0 - abs(p.x) * 0.45);
        float shellDistance = abs(r - (photonRadius + 0.095));
        float archMask = exp(-pow(shellDistance / max(0.02, thickness), 2.0));
        float verticalFactor = pow(abs(sin(angle)), 1.35);
        float flow = noise(vec2(angle * 4.5 + uTime * 0.85, r * 18.0 - uTime * 0.5));
        float plasmaArch = archMask * verticalFactor * (0.65 + flow * 0.75);
        float sideDoppler = 1.0 - p.x * 0.38;
        vec3 ringColor = vec3(1.0, 0.92, 0.78) * photonRing;
        vec3 archColor = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.85, 0.55), flow) * plasmaArch * 1.45;
        vec3 color = (ringColor + archColor) * sideDoppler;
        float alpha = clamp((photonRing * 0.85 + plasmaArch * 0.9) * (1.0 - smoothstep(0.55, 1.0, r)), 0.0, 1.0);
        gl_FragColor = vec4(color, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }
`;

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

export function createBlackHole(THREE, manager, scene) {
    const group = new THREE.Group();

const HORIZON_VERTEX_SHADER = `
    varying vec3 vNormalView;
    varying vec3 vViewPosition;
    varying vec3 vLocalPosition;
    void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewPosition = -mvPosition.xyz;
        vLocalPosition = position;
        gl_Position = projectionMatrix * mvPosition;
    }
`;

const HORIZON_FRAGMENT_SHADER = `
    varying vec3 vNormalView;
    varying vec3 vViewPosition;
    varying vec3 vLocalPosition;
    uniform float uTime;
    void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPosition);
        float fresnel = pow(1.0 - abs(dot(N, V)), 2.7);
        float latitude = atan(vLocalPosition.y, length(vLocalPosition.xz));
        float longitude = atan(vLocalPosition.z, vLocalPosition.x);
        float photonBand = exp(-pow((abs(latitude) - 0.13) * 17.0, 2.0));
        float lensArc = exp(-pow((sin(longitude * 2.0 + uTime * 0.08) * 0.5 + latitude * 2.0) * 5.5, 2.0));
        float caustic = photonBand * lensArc * fresnel;
        float rim = smoothstep(0.34, 0.92, fresnel);
        vec3 warm = vec3(1.0, 0.68, 0.38);
        vec3 cool = vec3(0.38, 0.62, 1.0);
        vec3 optical = mix(cool, warm, 0.5 + 0.5 * sin(longitude * 3.0 + uTime * 0.12));
        vec3 color = optical * (caustic * 0.52 + rim * 0.11);
        float alpha = clamp(caustic * 0.62 + rim * 0.12, 0.0, 0.7);
        gl_FragColor = vec4(color, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }
`;

    const eventHorizon = new THREE.Mesh(
        createGeometry(manager, new THREE.SphereGeometry(4.92, 128, 128)),
        createMaterial(manager, new THREE.MeshBasicMaterial({ color: 0x000000, depthWrite: true }))
    );
    eventHorizon.renderOrder = 2;
    group.add(eventHorizon);

    const coreMaterial = createMaterial(manager, new THREE.ShaderMaterial({
        vertexShader: HORIZON_VERTEX_SHADER,
        fragmentShader: HORIZON_FRAGMENT_SHADER,
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide
    }));
    const core = new THREE.Mesh(
        createGeometry(manager, new THREE.SphereGeometry(5, 128, 128)),
        coreMaterial
    );
    core.renderOrder = 3;
    group.add(core);

    const lensingMaterial = createMaterial(manager, new THREE.ShaderMaterial({
        vertexShader: DISK_VERTEX_SHADER,
        fragmentShader: LENSING_FRAGMENT_SHADER,
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide
    }));
    const lensingMesh = new THREE.Mesh(
        createGeometry(manager, new THREE.PlaneGeometry(31, 31)),
        lensingMaterial
    );
    lensingMesh.renderOrder = 1;
    group.add(lensingMesh);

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

    // Relativistic jets are turbulent plasma filaments, not solid geometric tubes.
    const jetCount = 5200;
    const jetPositions = new Float32Array(jetCount * 3);
    const jetData = new Float32Array(jetCount * 5);
    const jetColors = new Float32Array(jetCount * 3);
    for (let i = 0; i < jetCount; i += 1) {
        const o = i * 3, d = i * 5;
        const direction = i % 2 === 0 ? 1 : -1;
        const progress = Math.random();
        const angle = random(0, Math.PI * 2);
        jetData[d] = direction;
        jetData[d + 1] = progress;
        jetData[d + 2] = angle;
        jetData[d + 3] = random(0.65, 1.5);
        jetData[d + 4] = random(0, Math.PI * 2);
        const color = new THREE.Color(Math.random() < 0.16 ? '#d5eaff' : '#79baff');
        jetColors[o] = color.r; jetColors[o + 1] = color.g; jetColors[o + 2] = color.b;
    }
    const jetGeometry = createGeometry(manager, new THREE.BufferGeometry());
    jetGeometry.setAttribute('position', new THREE.BufferAttribute(jetPositions, 3));
    jetGeometry.setAttribute('color', new THREE.BufferAttribute(jetColors, 3));
    const jets = new THREE.Points(jetGeometry, createMaterial(manager, new THREE.PointsMaterial({
        size: 0.12, vertexColors: true, transparent: true, opacity: 0.48,
        blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    })));
    group.add(jets);

    const jetMist = [-1, 1].map(direction => {
        const mist = new THREE.Sprite(createMaterial(manager, new THREE.SpriteMaterial({
            map: createGlowTexture(THREE, manager, '#8fcaff'),
            color: 0x8fcaff, transparent: true, opacity: 0.12,
            blending: THREE.AdditiveBlending, depthWrite: false
        })));
        mist.position.y = direction * 14;
        mist.scale.set(5.2, 30, 1);
        group.add(mist);
        return mist;
    });

    scene.add(group);
    return {
        group, core, eventHorizon, lensingMesh, lensingMaterial,
        disk, outerDisk, glow, infallingMatter, infallData,
        infallPositions, jets, jetData, jetPositions, jetMist
    };
}

export function updateBlackHole(blackHole, delta, elapsed, camera) {
    const { core, lensingMesh, lensingMaterial, disk, outerDisk, infallData, infallPositions, infallingMatter, jetData, jetPositions, jets, jetMist, glow } = blackHole;
    for (const material of [disk.material, outerDisk.material]) {
        material.uniforms.uTime.value = elapsed;
        material.uniforms.uCameraDirection.value.copy(camera.position).normalize();
    }
    core.material.uniforms.uTime.value = elapsed;
    lensingMaterial.uniforms.uTime.value = elapsed;
    lensingMesh.quaternion.copy(camera.quaternion);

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

    for (let i = 0; i < jetData.length / 5; i += 1) {
        const d = i * 5, o = i * 3;
        const direction = jetData[d];
        let progress = jetData[d + 1] + delta * (0.12 + jetData[d + 3] * 0.08);
        if (progress > 1) progress -= 1;
        jetData[d + 1] = progress;
        const height = 5.1 + progress * 23;
        const envelope = Math.pow(progress, 0.72);
        const turbulentAngle = jetData[d + 2] + elapsed * 0.2 + Math.sin(elapsed * 1.7 + jetData[d + 4]) * 0.38;
        const radius = (0.035 + envelope * 1.35) * jetData[d + 3] * (0.55 + 0.45 * Math.sin(progress * 17 + jetData[d + 4]));
        jetPositions[o] = Math.cos(turbulentAngle) * radius;
        jetPositions[o + 1] = direction * height;
        jetPositions[o + 2] = Math.sin(turbulentAngle) * radius;
    }
    jets.geometry.attributes.position.needsUpdate = true;
    jetMist.forEach((mist, index) => {
        mist.material.opacity = 0.075 + Math.sin(elapsed * 0.8 + index) * 0.018;
        mist.position.x = Math.sin(elapsed * 0.35 + index) * 0.12;
    });
    glow.material.opacity = 0.25 + Math.sin(elapsed * 1.35) * 0.055;
}
