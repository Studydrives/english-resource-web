import { random, randomColor, clamp, createGeometry, createMaterial, createPlanetTexture, createGlow, createStarfield, createOrbit, createSun, createRing, createAsteroidBelt } from './three-utils.js';

export function createGalaxy(
        THREE,
        manager,
        world,
        CONFIG
    ) {
        const count = CONFIG.galaxyParticles;

        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);

        const palette = [
            new THREE.Color('#83b9ff'),
            new THREE.Color('#a68aff'),
            new THREE.Color('#e5b9ff'),
            new THREE.Color('#ffffff'),
            new THREE.Color('#ffb7d8')
        ];

        const arms = 4;

        for (let i = 0; i < count; i += 1) {
            const arm = i % arms;

            const distance =
                Math.pow(Math.random(), 0.65) * 34;

            const angle =
                (arm / arms) * Math.PI * 2 +
                distance * 0.21 +
                random(-0.32, 0.32);

            const spread = Math.pow(
                distance / 34,
                0.8
            );

            const index = i * 3;

            positions[index] =
                Math.cos(angle) * distance +
                random(-1.8, 1.8) * spread;

            positions[index + 1] =
                random(-1.2, 1.2) * spread;

            positions[index + 2] =
                Math.sin(angle) * distance +
                random(-1.8, 1.8) * spread;

            const color = randomColor(palette);

            const distanceFactor = 1 - distance / 50;

            colors[index] =
                color.r * distanceFactor;

            colors[index + 1] =
                color.g * distanceFactor;

            colors[index + 2] =
                color.b * distanceFactor;

            sizes[i] = random(0.35, 1.8);
        }

        const geometry = createGeometry(
            manager,
            new THREE.BufferGeometry()
        );

        geometry.setAttribute(
            'position',
            new THREE.BufferAttribute(positions, 3)
        );

        geometry.setAttribute(
            'color',
            new THREE.BufferAttribute(colors, 3)
        );

        geometry.setAttribute(
            'aSize',
            new THREE.BufferAttribute(sizes, 1)
        );

        const material = createMaterial(
            manager,
            new THREE.ShaderMaterial({
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending,

                vertexShader: `
                    attribute float aSize;
                    varying vec3 vColor;

                    void main() {
                        vColor = color;

                        vec4 mvPosition =
                            modelViewMatrix *
                            vec4(position, 1.0);

                        gl_PointSize = clamp(
                            aSize * (240.0 / -mvPosition.z),
                            1.0,
                            8.0
                        );

                        gl_Position =
                            projectionMatrix * mvPosition;
                    }
                `,

                fragmentShader: `
                    varying vec3 vColor;

                    void main() {
                        vec2 centered =
                            gl_PointCoord - vec2(0.5);

                        float distanceFromCenter =
                            length(centered);

                        if (distanceFromCenter > 0.5) {
                            discard;
                        }

                        float glow = smoothstep(
                            0.5,
                            0.05,
                            distanceFromCenter
                        );

                        gl_FragColor = vec4(
                            vColor,
                            glow * 0.95
                        );
                    }
                `,

                vertexColors: true
            })
        );

        const particles = new THREE.Points(
            geometry,
            material
        );

        world.add(particles);

        const coreGeometry = createGeometry(
            manager,
            new THREE.SphereGeometry(
                2.2,
                64,
                64
            )
        );

        const coreMaterial = createMaterial(
            manager,
            new THREE.MeshBasicMaterial({
                color: 0xffd7f2
            })
        );

        const core = new THREE.Mesh(
            coreGeometry,
            coreMaterial
        );

        world.add(core);

        const coreGlow = createGlow(
            THREE,
            manager,
            '#b98cff',
            22,
            0.95
        );

        world.add(coreGlow);

        const innerGlow = createGlow(
            THREE,
            manager,
            '#fff0ff',
            9,
            0.85
        );

        world.add(innerGlow);

        const nebulaColors = [
            '#563caa',
            '#7b3b9f',
            '#315fba',
            '#c05caa'
        ];

        const nebulae = [];

        for (let i = 0; i < 14; i += 1) {
            const glow = createGlow(
                THREE,
                manager,
                randomColor(nebulaColors),
                random(9, 19),
                random(0.08, 0.22)
            );

            const angle = random(
                0,
                Math.PI * 2
            );

            const distance = random(10, 32);

            glow.position.set(
                Math.cos(angle) * distance,
                random(-2, 2),
                Math.sin(angle) * distance
            );

            world.add(glow);

            nebulae.push(glow);
        }

        const dustCount = 12000;

        const dustPositions = new Float32Array(
            dustCount * 3
        );

        for (let i = 0; i < dustCount; i += 1) {
            const index = i * 3;

            dustPositions[index] = random(-48, 48);
            dustPositions[index + 1] = random(-10, 10);
            dustPositions[index + 2] = random(-48, 48);
        }

        const dustGeometry = createGeometry(
            manager,
            new THREE.BufferGeometry()
        );

        dustGeometry.setAttribute(
            'position',
            new THREE.BufferAttribute(
                dustPositions,
                3
            )
        );

        const dustMaterial = createMaterial(
            manager,
            new THREE.PointsMaterial({
                color: 0x9c9acb,
                size: 0.08,
                transparent: true,
                opacity: 0.38,
                depthWrite: false
            })
        );

        const dust = new THREE.Points(
            dustGeometry,
            dustMaterial
        );

        world.add(dust);

        return {
            particles,
            core,
            coreGlow,
            innerGlow,
            nebulae,
            dust
        };
    }

    /* =========================================================
       SCENE FACTORY
    ========================================================= */
