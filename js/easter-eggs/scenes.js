import { random, randomColor, clamp, createGeometry, createMaterial, createPlanetTexture, createGlow, createStarfield, createOrbit, createSun, createRing, createAsteroidBelt } from './three-utils.js';

    export function createSolarSystem(
        THREE,
        manager,
        world
    ) {
        const solar = {
            planets: [],
            orbits: [],
            asteroidBelt: null,
            sun: null
        };

        solar.sun = createSun(
            THREE,
            manager,
            world
        );

        const planetData = [
            {
                name: 'Mercury',
                type: 'mercury',
                radius: 0.42,
                orbit: 7,
                speed: 0.75,
                rotation: 0.35
            },
            {
                name: 'Venus',
                type: 'venus',
                radius: 0.72,
                orbit: 10,
                speed: 0.48,
                rotation: 0.16
            },
            {
                name: 'Earth',
                type: 'earth',
                radius: 0.82,
                orbit: 14,
                speed: 0.34,
                rotation: 0.75,
                atmosphere: true
            },
            {
                name: 'Mars',
                type: 'mars',
                radius: 0.62,
                orbit: 18,
                speed: 0.26,
                rotation: 0.65
            },
            {
                name: 'Jupiter',
                type: 'jupiter',
                radius: 2.2,
                orbit: 29,
                speed: 0.13,
                rotation: 0.9
            },
            {
                name: 'Saturn',
                type: 'saturn',
                radius: 1.85,
                orbit: 39,
                speed: 0.095,
                rotation: 0.7,
                ring: true
            },
            {
                name: 'Uranus',
                type: 'uranus',
                radius: 1.15,
                orbit: 48,
                speed: 0.065,
                rotation: 0.5,
                ring: true
            },
            {
                name: 'Neptune',
                type: 'neptune',
                radius: 1.1,
                orbit: 56,
                speed: 0.05,
                rotation: 0.6
            }
        ];

        planetData.forEach((data, index) => {
            const orbitGroup = new THREE.Group();

            world.add(orbitGroup);

            const geometry = createGeometry(
                manager,
                new THREE.SphereGeometry(
                    data.radius,
                    64,
                    64
                )
            );

            const texture = createPlanetTexture(
                THREE,
                manager,
                data.type
            );

            const material = createMaterial(
                manager,
                new THREE.MeshStandardMaterial({
                    map: texture,
                    roughness: 0.92,
                    metalness: 0.02
                })
            );

            const planet = new THREE.Mesh(
                geometry,
                material
            );

            planet.position.x = data.orbit;

            orbitGroup.add(planet);

            if (data.atmosphere) {
                const atmosphereGeometry = createGeometry(
                    manager,
                    new THREE.SphereGeometry(
                        data.radius * 1.09,
                        48,
                        48
                    )
                );

                const atmosphereMaterial = createMaterial(
                    manager,
                    new THREE.MeshBasicMaterial({
                        color: 0x5bbdff,
                        transparent: true,
                        opacity: 0.12,
                        side: THREE.BackSide,
                        blending: THREE.AdditiveBlending,
                        depthWrite: false
                    })
                );

                planet.add(
                    new THREE.Mesh(
                        atmosphereGeometry,
                        atmosphereMaterial
                    )
                );

                const cloudMaterial = createMaterial(
                    manager,
                    new THREE.MeshBasicMaterial({
                        color: 0xeaf8ff,
                        transparent: true,
                        opacity: 0.16,
                        blending: THREE.AdditiveBlending,
                        depthWrite: false
                    })
                );

                const cloudGeometry = createGeometry(
                    manager,
                    new THREE.SphereGeometry(
                        data.radius * 1.025,
                        48,
                        48
                    )
                );

                const clouds = new THREE.Mesh(
                    cloudGeometry,
                    cloudMaterial
                );

                planet.add(clouds);

                planet.userData.clouds = clouds;
            }

            if (data.ring) {
                planet.add(
                    createRing(
                        THREE,
                        manager,
                        data.radius * 1.35,
                        data.radius * 2.15,
                        index === 5
                            ? 0xcbb58a
                            : 0x8fc4cc,
                        index === 5 ? 0.72 : 0.32
                    )
                );

                if (index === 5) {
                    planet.add(
                        createRing(
                            THREE,
                            manager,
                            data.radius * 1.55,
                            data.radius * 1.8,
                            0xf1dfbd,
                            0.5
                        )
                    );
                }
            }

            const orbit = createOrbit(
                THREE,
                manager,
                data.orbit,
                index % 2 === 0
                    ? 0x637ca4
                    : 0x425c85
            );

            world.add(orbit);

            solar.orbits.push(orbit);

            solar.planets.push({
                mesh: planet,
                orbitGroup,
                data,
                angle: random(0, Math.PI * 2)
            });
        });

        solar.asteroidBelt = createAsteroidBelt(
            THREE,
            manager,
            world
        );

        world.add(
            new THREE.AmbientLight(
                0x7186b5,
                1.3
            )
        );

        return solar;
    }

    /* =========================================================
       SPIRAL GALAXY
    ========================================================= */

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

    export function createSceneExperience(
        THREE,
        type,
        manager,
        CONFIG
    ) {
        const scene = new THREE.Scene();

        scene.background = new THREE.Color(
            0x030611
        );

        const world = new THREE.Group();

        scene.add(world);

        const camera = new THREE.PerspectiveCamera(
            55,
            1,
            0.1,
            500
        );

        camera.position.set(0, 18, 72);
        camera.lookAt(0, 0, 0);

        const starfield = createStarfield(
            THREE,
            manager,
            scene,
            type === 'galaxy' ? 6500 : 9000,
            190
        );

        let solar = null;
        let galaxy = null;
        let blackHole = null;

        if (type === 'solar-system') {
            world.rotation.x = -0.18;

            solar = createSolarSystem(
                THREE,
                manager,
                world
            );
        }

        if (type === 'galaxy') {
            world.rotation.x = -0.32;

            galaxy = createGalaxy(
                THREE,
                manager,
                world,
                CONFIG
            );
        }

        if (type === 'black-hole') {
            world.rotation.x = -0.12;
            blackHole = createBlackHole(THREE, manager, scene);
        }

        return {
            scene,
            world,
            camera,
            starfield,
            solar,
            galaxy,
            blackHole,
            type
        };
    }

    export function createBlackHole(THREE, manager, scene) {
        const group = new THREE.Group();
        const blackMaterial = createMaterial(
            manager,
            new THREE.MeshBasicMaterial({ color: 0x000000 })
        );
    
        const core = new THREE.Mesh(
            createGeometry(manager, new THREE.SphereGeometry(5, 96, 96)),
            blackMaterial
        );
        group.add(core);
    
        const photonRing = new THREE.Mesh(
            createGeometry(manager, new THREE.TorusGeometry(5.35, 0.13, 24, 180)),
            createMaterial(manager, new THREE.MeshBasicMaterial({
                color: 0xffe7c2,
                blending: THREE.AdditiveBlending
            }))
        );
        group.add(photonRing);
    
        const diskMaterials = [
            [0xffd18a, 0.95],
            [0xff792e, 0.72],
            [0x7dbdff, 0.32]
        ];
    
        const disks = diskMaterials.map(([color, opacity], index) => {
            const disk = new THREE.Mesh(
                createGeometry(manager, new THREE.TorusGeometry(
                    7.2 + index * 1.35,
                    0.42 + index * 0.12,
                    12,
                    180
                )),
                createMaterial(manager, new THREE.MeshBasicMaterial({
                    color,
                    transparent: true,
                    opacity,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                }))
            );
    
            disk.rotation.x = Math.PI / 2 + (index - 1) * 0.045;
            disk.rotation.y = (index - 1) * 0.035;
            group.add(disk);
            return disk;
        });
    
        const glow = createGlow(THREE, manager, '#ff8b45', 28, 0.55);
        group.add(glow);
    
        const particleCount = 14000;
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const palette = [
            new THREE.Color('#fff1d2'),
            new THREE.Color('#ff9a52'),
            new THREE.Color('#6faeff')
        ];
    
        for (let i = 0; i < particleCount; i += 1) {
            const angle = Math.random() * Math.PI * 2;
            const radius = random(6.2, 15.5);
            const index = i * 3;
            const color = randomColor(palette);
    
            positions[index] = Math.cos(angle) * radius;
            positions[index + 1] = random(-0.22, 0.22);
            positions[index + 2] = Math.sin(angle) * radius;
    
            colors[index] = color.r;
            colors[index + 1] = color.g;
            colors[index + 2] = color.b;
        }
    
        const particleGeometry = createGeometry(
            manager,
            new THREE.BufferGeometry()
        );
        particleGeometry.setAttribute(
            'position',
            new THREE.BufferAttribute(positions, 3)
        );
        particleGeometry.setAttribute(
            'color',
            new THREE.BufferAttribute(colors, 3)
        );
    
        const particles = new THREE.Points(
            particleGeometry,
            createMaterial(manager, new THREE.PointsMaterial({
                size: 0.12,
                vertexColors: true,
                transparent: true,
                opacity: 0.85,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            }))
        );
    
        group.add(particles);
    
        const jetMaterial = createMaterial(
            manager,
            new THREE.MeshBasicMaterial({
                color: 0x75baff,
                transparent: true,
                opacity: 0.22,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            })
        );
    
        const jets = [-1, 1].map((direction) => {
            const jet = new THREE.Mesh(
                createGeometry(manager, new THREE.ConeGeometry(0.8, 15, 32, 1, true)),
                jetMaterial
            );
            jet.position.y = direction * 10;
            jet.rotation.x = direction < 0 ? Math.PI : 0;
            group.add(jet);
            return jet;
        });
    
        scene.add(group);
    
        return { group, core, photonRing, disks, particles, glow, jets };
    }
    
    export function updateBlackHole(blackHole, delta, elapsed) {
        blackHole.disks.forEach((disk, index) => {
            disk.rotation.z += delta * (0.22 - index * 0.045);
        });
    
        blackHole.particles.rotation.y += delta * 0.16;
        blackHole.photonRing.rotation.z += delta * 0.025;
        blackHole.glow.material.opacity =
            0.42 + Math.sin(elapsed * 1.4) * 0.08;
    }
