'use strict';

/**
 * HUFLIT English Hub
 * Immersive 3D Cosmic Easter Eggs
 *
 * Experiences:
 * - Solar System
 * - Spiral Galaxy
 * - Meteor Shower
 *
 * Three.js: 0.180.0
 */

(() => {
    const CONFIG = {
        threeUrl: 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js',
        threeLoadTimeout: 12000,
        triggerSelector: '[data-easter-egg-trigger]',
        activationClicks: 5,
        activationWindow: 2500,
        maxPixelRatio: 1.8,
        maxDelta: 0.05,
        maxBursts: 12,
        maxMeteors: 24,
        galaxyParticles: 200000,
        burstReferenceFps: 60
    };

    const COLORS = {
        white: 0xffffff,
        cyan: 0x75dfff,
        blue: 0x428bff,
        violet: 0x9b72ff,
        gold: 0xffd27a,
        orange: 0xff8c42
    };

    const state = {
        clicks: [],
        active: null,
        threePromise: null,
        experienceId: 0
    };

    const clamp = (value, min, max) =>
        Math.max(min, Math.min(max, value));

    const random = (min, max) =>
        min + Math.random() * (max - min);

    const randomColor = (colors) =>
        colors[Math.floor(Math.random() * colors.length)];

    /* =========================================================
       THREE.JS LOADER
    ========================================================= */

    function loadThree() {
        if (!state.threePromise) {
            let cachedPromise;
    
            cachedPromise = import(CONFIG.threeUrl).catch((error) => {
                if (state.threePromise === cachedPromise) {
                    state.threePromise = null;
                }
    
                throw error;
            });
    
            state.threePromise = cachedPromise;
        }
    
        const loadingPromise = state.threePromise;
    
        let timeoutId = null;
    
        const timeoutPromise = new Promise((resolve, reject) => {
            timeoutId = window.setTimeout(() => {
                if (state.threePromise === loadingPromise) {
                    state.threePromise = null;
                }
    
                reject(
                    new Error(
                        `Three.js loading timed out after ${CONFIG.threeLoadTimeout}ms.`
                    )
                );
            }, CONFIG.threeLoadTimeout);
        });
    
        return Promise.race([
            loadingPromise,
            timeoutPromise
        ]).finally(() => {
            if (timeoutId !== null) {
                clearTimeout(timeoutId);
            }
        });
    }

    /* =========================================================
       DOM HELPERS
    ========================================================= */

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;
    }

    function createExperienceShell() {
        const overlay = createElement('section', 'cosmic-experience');

        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute(
            'aria-label',
            'Immersive cosmic experience'
        );

        overlay.tabIndex = -1;

        const canvasHost = createElement('div', 'cosmic-scene');

        const heading = createElement('header', 'cosmic-heading');

        const eyebrow = createElement(
            'p',
            'cosmic-eyebrow',
            'HUFLIT ENGLISH HUB · SPECIAL EXPERIENCE'
        );

        const title = createElement('h2', 'cosmic-title');
        const description = createElement('p', 'cosmic-description');

        heading.append(eyebrow, title, description);

        const hud = createElement('div', 'cosmic-hud');

        const sceneLabel = createElement('span', 'cosmic-scene-label');
        const sceneHint = createElement('span', 'cosmic-scene-hint');

        hud.append(sceneLabel, sceneHint);

        const controls = createElement('div', 'cosmic-controls');

        const speedWrapper = createElement(
            'label',
            'cosmic-speed-control'
        );

        const speedLabel = createElement('span', '', 'SPEED');

        const speedSlider = createElement(
            'input',
            'cosmic-speed-slider'
        );

        speedSlider.type = 'range';
        speedSlider.min = '0';
        speedSlider.max = '2';
        speedSlider.step = '0.05';
        speedSlider.value = '1';

        speedSlider.setAttribute(
            'aria-label',
            'Animation speed'
        );

        speedWrapper.append(speedLabel, speedSlider);

        const orbitButton = createElement(
            'button',
            'cosmic-control-button',
            'Hide orbits'
        );

        orbitButton.type = 'button';
        orbitButton.setAttribute('aria-pressed', 'true');

        const stormButton = createElement(
            'button',
            'cosmic-control-button cosmic-storm-button',
            'Meteor storm'
        );

        stormButton.type = 'button';
        stormButton.hidden = true;

        const fullscreenButton = createElement(
            'button',
            'cosmic-control-button',
            'Fullscreen'
        );

        fullscreenButton.type = 'button';

        const exitButton = createElement(
            'button',
            'cosmic-exit',
            '×'
        );

        exitButton.type = 'button';

        exitButton.setAttribute(
            'aria-label',
            'Close experience'
        );

        controls.append(speedWrapper, orbitButton);
        
        overlay.append(
            canvasHost,
            heading,
            hud,
            controls,
            exitButton
        );

        return {
            overlay,
            canvasHost,
            title,
            description,
            sceneLabel,
            sceneHint,
            speedSlider,
            orbitButton,
            stormButton,
            fullscreenButton,
            exitButton
        };
    }

    /* =========================================================
       RESOURCE MANAGEMENT
    ========================================================= */

    function createResourceManager() {
        const resources = new Set();
        let disposed = false;

        function disposeResource(resource) {
            if (!resource || !resources.has(resource)) {
                return;
            }

            resources.delete(resource);

            try {
                resource.dispose?.();
            } catch (error) {
                console.warn(
                    '[Cosmic] Resource disposal failed:',
                    error
                );
            }
        }

        return {
            track(resource) {
                if (!resource) {
                    return resource;
                }

                if (disposed) {
                    try {
                        resource.dispose?.();
                    } catch (error) {
                        console.warn(
                            '[Cosmic] Late resource disposal failed:',
                            error
                        );
                    }

                    return resource;
                }

                resources.add(resource);

                return resource;
            },

            dispose: disposeResource,

            disposeAll() {
                if (disposed) {
                    return;
                }

                disposed = true;

                for (const resource of resources) {
                    try {
                        resource.dispose?.();
                    } catch (error) {
                        console.warn(
                            '[Cosmic] Resource disposal failed:',
                            error
                        );
                    }
                }

                resources.clear();
            }
        };
    }

    function createGeometry(manager, geometry) {
        return manager.track(geometry);
    }

    function createMaterial(manager, material) {
        return manager.track(material);
    }

    function createTexture(manager, texture) {
        return manager.track(texture);
    }

    /* =========================================================
       PROCEDURAL TEXTURES
    ========================================================= */

    function createCanvasTexture(
        THREE,
        manager,
        painter,
        width = 1024,
        height = 512
    ) {
        const canvas = document.createElement('canvas');

        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext('2d');

        if (!context) {
            throw new Error(
                'Canvas 2D context is unavailable.'
            );
        }

        painter(context, width, height);

        const texture = new THREE.CanvasTexture(canvas);

        texture.colorSpace = THREE.SRGBColorSpace;

        return createTexture(manager, texture);
    }

    function createNoiseTexture(
        THREE,
        manager,
        options = {}
    ) {
        const {
            base = '#182c55',
            colors = [
                '#4b8cbd',
                '#73b9d8',
                '#d0e8e8'
            ],
            width = 1024,
            height = 512,
            density = 1500
        } = options;

        return createCanvasTexture(
            THREE,
            manager,
            (context, canvasWidth, canvasHeight) => {
                context.fillStyle = base;

                context.fillRect(
                    0,
                    0,
                    canvasWidth,
                    canvasHeight
                );

                for (let i = 0; i < density; i += 1) {
                    const x = Math.random() * canvasWidth;
                    const y = Math.random() * canvasHeight;
                    const radius = random(2, 22);

                    context.globalAlpha = random(0.025, 0.2);
                    context.fillStyle = randomColor(colors);

                    context.beginPath();

                    context.ellipse(
                        x,
                        y,
                        radius * random(0.8, 2.4),
                        radius,
                        random(0, Math.PI),
                        0,
                        Math.PI * 2
                    );

                    context.fill();
                }

                context.globalAlpha = 1;

                for (
                    let i = 0;
                    i < density / 3;
                    i += 1
                ) {
                    const x = Math.random() * canvasWidth;
                    const y = Math.random() * canvasHeight;

                    context.fillStyle =
                        `rgba(255,255,255,${random(0.02, 0.13)})`;

                    context.fillRect(
                        x,
                        y,
                        random(1, 3),
                        random(1, 3)
                    );
                }
            },
            width,
            height
        );
    }

    function createPlanetTexture(
        THREE,
        manager,
        type
    ) {
        const palettes = {
            mercury: {
                base: '#514d49',
                colors: [
                    '#827b70',
                    '#aaa092',
                    '#292a2b'
                ]
            },
            venus: {
                base: '#a66c36',
                colors: [
                    '#e9bd79',
                    '#f2d39a',
                    '#9d522c'
                ]
            },
            earth: {
                base: '#174a83',
                colors: [
                    '#2c8c56',
                    '#8cbf70',
                    '#d4e6d1'
                ]
            },
            mars: {
                base: '#a7472d',
                colors: [
                    '#d77a4a',
                    '#6d2c21',
                    '#e9a06c'
                ]
            },
            jupiter: {
                base: '#b58a65',
                colors: [
                    '#e5c6a1',
                    '#8b5139',
                    '#f0d8b8'
                ]
            },
            saturn: {
                base: '#b49a69',
                colors: [
                    '#ead6a4',
                    '#917a51',
                    '#d7bd87'
                ]
            },
            uranus: {
                base: '#5b9ca8',
                colors: [
                    '#8bd0d6',
                    '#b0e2dc',
                    '#477b96'
                ]
            },
            neptune: {
                base: '#174b9b',
                colors: [
                    '#3677d1',
                    '#75a6e5',
                    '#102d75'
                ]
            }
        };

        const palette = palettes[type] || palettes.earth;

        return createNoiseTexture(
            THREE,
            manager,
            {
                ...palette,
                density: type === 'earth' ? 2800 : 1800
            }
        );
    }

    function createGlowTexture(
        THREE,
        manager,
        color = '#ffffff'
    ) {
        return createCanvasTexture(
            THREE,
            manager,
            (context, width, height) => {
                const gradient = context.createRadialGradient(
                    width / 2,
                    height / 2,
                    0,
                    width / 2,
                    height / 2,
                    width / 2
                );

                gradient.addColorStop(0, color);
                gradient.addColorStop(0.12, color);
                gradient.addColorStop(
                    0.35,
                    'rgba(255,255,255,0.25)'
                );
                gradient.addColorStop(
                    1,
                    'rgba(255,255,255,0)'
                );

                context.fillStyle = gradient;

                context.fillRect(
                    0,
                    0,
                    width,
                    height
                );
            },
            256,
            256
        );
    }

    function createGlow(
        THREE,
        manager,
        color,
        size,
        opacity = 0.5
    ) {
        const material = createMaterial(
            manager,
            new THREE.SpriteMaterial({
                map: createGlowTexture(
                    THREE,
                    manager,
                    color
                ),
                color: COLORS.white,
                transparent: true,
                opacity,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            })
        );

        const sprite = new THREE.Sprite(material);

        sprite.scale.set(size, size, 1);

        return sprite;
    }

    /* =========================================================
       STARFIELD
    ========================================================= */

    function createStarfield(
        THREE,
        manager,
        scene,
        count = 9000,
        radius = 180
    ) {
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);

        const colorPalette = [
            new THREE.Color('#ffffff'),
            new THREE.Color('#b9d9ff'),
            new THREE.Color('#ffe2c0'),
            new THREE.Color('#a7baff')
        ];

        for (let i = 0; i < count; i += 1) {
            const index = i * 3;

            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(random(-1, 1));

            positions[index] =
                radius * Math.sin(phi) * Math.cos(theta);

            positions[index + 1] =
                radius * Math.cos(phi);

            positions[index + 2] =
                radius * Math.sin(phi) * Math.sin(theta);

            const color = randomColor(colorPalette);

            colors[index] = color.r;
            colors[index + 1] = color.g;
            colors[index + 2] = color.b;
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

        const material = createMaterial(
            manager,
            new THREE.PointsMaterial({
                size: 0.42,
                vertexColors: true,
                transparent: true,
                opacity: 0.9,
                sizeAttenuation: true,
                depthWrite: false
            })
        );

        const stars = new THREE.Points(
            geometry,
            material
        );

        scene.add(stars);

        return stars;
    }

    /* =========================================================
       SOLAR SYSTEM
    ========================================================= */

    function createOrbit(
        THREE,
        manager,
        radius,
        color = 0x526b91
    ) {
        const points = Array.from(
            { length: 181 },
            (_, index) => {
                const angle =
                    (index / 180) * Math.PI * 2;

                return new THREE.Vector3(
                    Math.cos(angle) * radius,
                    0,
                    Math.sin(angle) * radius
                );
            }
        );

        const geometry = createGeometry(
            manager,
            new THREE.BufferGeometry().setFromPoints(points)
        );

        const material = createMaterial(
            manager,
            new THREE.LineBasicMaterial({
                color,
                transparent: true,
                opacity: 0.28
            })
        );

        return new THREE.LineLoop(
            geometry,
            material
        );
    }

    function createSun(
        THREE,
        manager,
        scene
    ) {
        const group = new THREE.Group();

        const geometry = createGeometry(
            manager,
            new THREE.SphereGeometry(3.8, 96, 96)
        );

        const material = createMaterial(
            manager,
            new THREE.MeshBasicMaterial({
                color: 0xffb347
            })
        );

        const sun = new THREE.Mesh(
            geometry,
            material
        );

        group.add(sun);

        const corona = createGlow(
            THREE,
            manager,
            '#ff9a37',
            18,
            0.75
        );

        group.add(corona);

        const innerGlow = createGlow(
            THREE,
            manager,
            '#ffe2a0',
            10,
            0.7
        );

        group.add(innerGlow);

        const pointLight = new THREE.PointLight(
            0xffd39b,
            170,
            180,
            1.4
        );

        group.add(pointLight);
        scene.add(group);

        return {
            group,
            sun,
            corona,
            innerGlow,
            pointLight
        };
    }

    function createRing(
        THREE,
        manager,
        innerRadius,
        outerRadius,
        color,
        opacity
    ) {
        const geometry = createGeometry(
            manager,
            new THREE.RingGeometry(
                innerRadius,
                outerRadius,
                160
            )
        );

        const material = createMaterial(
            manager,
            new THREE.MeshBasicMaterial({
                color,
                side: THREE.DoubleSide,
                transparent: true,
                opacity,
                depthWrite: false
            })
        );

        const ring = new THREE.Mesh(
            geometry,
            material
        );

        ring.rotation.x = Math.PI / 2.2;

        return ring;
    }

    function createAsteroidBelt(
        THREE,
        manager,
        scene
    ) {
        const count = 3200;

        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);

        const palette = [
            new THREE.Color('#a99a85'),
            new THREE.Color('#d0b99b'),
            new THREE.Color('#777b87')
        ];

        for (let i = 0; i < count; i += 1) {
            const angle = Math.random() * Math.PI * 2;
            const radius = random(19, 25);
            const index = i * 3;

            positions[index] =
                Math.cos(angle) * radius;

            positions[index + 1] =
                random(-0.5, 0.5);

            positions[index + 2] =
                Math.sin(angle) * radius;

            const color = randomColor(palette);

            colors[index] = color.r;
            colors[index + 1] = color.g;
            colors[index + 2] = color.b;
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

        const material = createMaterial(
            manager,
            new THREE.PointsMaterial({
                size: 0.11,
                vertexColors: true,
                transparent: true,
                opacity: 0.78,
                sizeAttenuation: true
            })
        );

        const belt = new THREE.Points(
            geometry,
            material
        );

        scene.add(belt);

        return belt;
    }

    function createSolarSystem(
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

    function createGalaxy(
        THREE,
        manager,
        world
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
       METEOR SHOWER
    ========================================================= */

    function createMeteorTrail(THREE, manager) {
        const segmentCount = 40;
        const positions = new Float32Array(
            (segmentCount + 1) * 3
        );
    
        const geometry = createGeometry(
            manager,
            new THREE.BufferGeometry()
        );
    
        const positionAttribute = new THREE.BufferAttribute(
            positions,
            3
        );
    
        positionAttribute.setUsage(THREE.DynamicDrawUsage);
        geometry.setAttribute('position', positionAttribute);
    
        const outerMaterial = createMaterial(
            manager,
            new THREE.LineBasicMaterial({
                color: 0x398cff,
                transparent: true,
                opacity: 0.22,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            })
        );
    
        const coreMaterial = createMaterial(
            manager,
            new THREE.LineBasicMaterial({
                color: 0xeafaff,
                transparent: true,
                opacity: 0.95,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            })
        );
    
        const particleMaterial = createMaterial(
            manager,
            new THREE.PointsMaterial({
                color: 0x8bdcff,
                size: 0.22,
                transparent: true,
                opacity: 0.55,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                sizeAttenuation: true
            })
        );
    
        const outerLine = new THREE.Line(
            geometry,
            outerMaterial
        );
    
        const line = new THREE.Line(
            geometry,
            coreMaterial
        );
    
        const particles = new THREE.Points(
            geometry,
            particleMaterial
        );
    
        return {
            line,
            outerLine,
            particles,
            geometry,
            positions,
            positionAttribute,
            outerMaterial,
            coreMaterial,
            particleMaterial,
            segmentCount
        };
    }

    function createMeteor(
        THREE,
        manager,
        scene,
        options = {}
    ) {
        const group = new THREE.Group();

        const length =
            options.length || random(5, 10);

        const speed =
            options.speed || random(0.16, 0.34);

        const headGeometry = createGeometry(
            manager,
            new THREE.SphereGeometry(
                options.size || random(0.09, 0.17),
                16,
                16
            )
        );

        const headMaterial = createMaterial(
            manager,
            new THREE.MeshBasicMaterial({
                color: options.color || 0xd8f2ff
            })
        );

        const head = new THREE.Mesh(
            headGeometry,
            headMaterial
        );

        group.add(head);

        const glow = createGlow(
            THREE,
            manager,
            '#8bd8ff',
            length * 1.8,
            0.65
        );

        group.add(glow);

        const trail = createMeteorTrail(
            THREE,
            manager
        );

        group.add(trail.outerLine);
        group.add(trail.particles);
        group.add(trail.line);

        const start = new THREE.Vector3(
            random(24, 52),
            random(8, 28),
            random(-24, 24)
        );

        const direction = new THREE.Vector3(
            -random(0.7, 1.2),
            -random(0.4, 0.9),
            random(-0.25, 0.25)
        ).normalize();

        const referenceAxis = new THREE.Vector3(
            0,
            0,
            1
        );
        
        if (Math.abs(direction.dot(referenceAxis)) > 0.92) {
            referenceAxis.set(0, 1, 0);
        }
        
        const trailSide = new THREE.Vector3()
            .crossVectors(direction, referenceAxis)
            .normalize();
        
        const trailDepth = new THREE.Vector3()
            .crossVectors(direction, trailSide)
            .normalize();
        
        const trailWobble = random(0.08, 0.28);
        const trailPhase = random(0, Math.PI * 2);

        const end = start.clone().addScaledVector(
            direction,
            length * 2
        );

        group.position.copy(start);

        scene.add(group);

        return {
            group,
            head,
            glow,
            trail,
            trailSide,
            trailDepth,
            trailWobble,
            trailPhase,
            start,
            end,
            direction,
            speed,
            progress: 0,
            length,
            active: true
        };
    }

    function updateMeteorTrail(meteor) {
        const {
            positions,
            positionAttribute,
            segmentCount
        } = meteor.trail;
    
        const headPosition = meteor.head.position;
    
        for (let i = 0; i <= segmentCount; i += 1) {
            const t = i / segmentCount;
            const index = i * 3;
    
            const distance = meteor.length * t;
    
            const curve = Math.sin(t * Math.PI);
    
            const wave = Math.sin(
                t * Math.PI * 2.4 +
                meteor.trailPhase
            );
    
            const sideOffset =
                curve * wave * meteor.trailWobble;
    
            const depthOffset =
                curve *
                Math.sin(
                    t * Math.PI * 3 +
                    meteor.trailPhase
                ) *
                meteor.trailWobble *
                0.35;
    
            positions[index] =
                headPosition.x -
                meteor.direction.x * distance +
                meteor.trailSide.x * sideOffset +
                meteor.trailDepth.x * depthOffset;
    
            positions[index + 1] =
                headPosition.y -
                meteor.direction.y * distance +
                meteor.trailSide.y * sideOffset +
                meteor.trailDepth.y * depthOffset;
    
            positions[index + 2] =
                headPosition.z -
                meteor.direction.z * distance +
                meteor.trailSide.z * sideOffset +
                meteor.trailDepth.z * depthOffset;
        }
    
        positionAttribute.needsUpdate = true;
    }

    function createMeteorShower(
        THREE,
        manager,
        scene
    ) {
        const meteors = [];
        const bursts = [];

        scene.add(
            new THREE.AmbientLight(
                0x8099c7,
                1.1
            )
        );

        for (let i = 0; i < 14; i += 1) {
            meteors.push(
                createMeteor(
                    THREE,
                    manager,
                    scene
                )
            );
        }

        function spawnMeteor(options = {}) {
            if (
                meteors.length >= CONFIG.maxMeteors
            ) {
                return;
            }

            meteors.push(
                createMeteor(
                    THREE,
                    manager,
                    scene,
                    options
                )
            );
        }

        function createBurst(position) {
            if (bursts.length >= CONFIG.maxBursts) {
                const oldest = bursts.shift();

                if (oldest) {
                    scene.remove(oldest.points);

                    manager.dispose(
                        oldest.points.geometry
                    );

                    manager.dispose(
                        oldest.points.material
                    );
                }
            }

            const count = 28;

            const positions = new Float32Array(
                count * 3
            );

            const velocities = [];

            for (let i = 0; i < count; i += 1) {
                const index = i * 3;

                positions[index] = position.x;
                positions[index + 1] = position.y;
                positions[index + 2] = position.z;

                velocities.push(
                    new THREE.Vector3(
                        random(-1, 1),
                        random(-1, 1),
                        random(-1, 1)
                    )
                        .normalize()
                        .multiplyScalar(
                            random(0.04, 0.16)
                        )
                );
            }

            const geometry = createGeometry(
                manager,
                new THREE.BufferGeometry()
            );

            geometry.setAttribute(
                'position',
                new THREE.BufferAttribute(
                    positions,
                    3
                )
            );

            const material = createMaterial(
                manager,
                new THREE.PointsMaterial({
                    color: randomColor([
                        0xffd5a1,
                        0xa7dfff,
                        0xffffff
                    ]),
                    size: 0.16,
                    transparent: true,
                    opacity: 1,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                })
            );

            const points = new THREE.Points(
                geometry,
                material
            );

            scene.add(points);

            bursts.push({
                points,
                velocities,
                age: 0,
                lifetime: 1.2
            });
        }

        function removeMeteor(index) {
            const meteor = meteors[index];

            if (!meteor) {
                return;
            }

            scene.remove(meteor.group);

            manager.dispose(
                meteor.head.geometry
            );

            manager.dispose(
                meteor.head.material
            );

            manager.dispose(
                meteor.glow.material.map
            );

            manager.dispose(
                meteor.glow.material
            );

            manager.dispose(
                meteor.trail.geometry
            );
            
            manager.dispose(
                meteor.trail.coreMaterial
            );
            
            manager.dispose(
                meteor.trail.outerMaterial
            );

            manager.dispose(
                meteor.trail.particleMaterial
            );

            meteors.splice(index, 1);
        }

        function update(delta) {
            const referenceDelta =
                delta * CONFIG.burstReferenceFps;

            for (
                let i = meteors.length - 1;
                i >= 0;
                i -= 1
            ) {
                const meteor = meteors[i];

                meteor.progress +=
                    meteor.speed * delta;

                const progress = clamp(
                    meteor.progress,
                    0,
                    1
                );

                meteor.group.position.lerpVectors(
                    meteor.start,
                    meteor.end,
                    progress
                );

                meteor.head.position.set(0, 0, 0);

                updateMeteorTrail(meteor);

                const fadeIn = clamp(
                    progress * 8,
                    0,
                    1
                );

                const fadeOut = clamp(
                    (1 - progress) * 7,
                    0,
                    1
                );

                const trailVisibility = Math.min(
                    fadeIn,
                    fadeOut
                );
                
                meteor.trail.coreMaterial.opacity =
                    trailVisibility * 0.95;

                meteor.trail.particleMaterial.opacity =
                    trailVisibility * 0.62;
                
                meteor.trail.particleMaterial.size =
                    0.12 + trailVisibility * 0.16;
                
                meteor.trail.outerMaterial.opacity =
                    trailVisibility * 0.28;
                
                meteor.glow.material.opacity =
                    trailVisibility * 0.72;

                if (progress >= 1) {
                    createBurst(
                        meteor.group.position
                    );

                    removeMeteor(i);
                }
            }

            if (
                meteors.length < 18 &&
                Math.random() < delta * 2.2
            ) {
                spawnMeteor();
            }

            for (
                let i = bursts.length - 1;
                i >= 0;
                i -= 1
            ) {
                const burst = bursts[i];

                burst.age += delta;

                const positionAttribute =
                    burst.points.geometry.getAttribute(
                        'position'
                    );

                const positions =
                    positionAttribute.array;

                for (
                    let particle = 0;
                    particle < burst.velocities.length;
                    particle += 1
                ) {
                    const index = particle * 3;

                    const velocity =
                        burst.velocities[particle];

                    /*
                     * Convert legacy 60 FPS velocity
                     * into frame-rate-independent movement.
                     */
                    positions[index] +=
                        velocity.x * referenceDelta;

                    positions[index + 1] +=
                        velocity.y * referenceDelta;

                    positions[index + 2] +=
                        velocity.z * referenceDelta;

                    /*
                     * Exponential damping preserves the
                     * same decay across different FPS.
                     */
                    velocity.multiplyScalar(
                        Math.pow(
                            0.985,
                            referenceDelta
                        )
                    );
                }

                positionAttribute.needsUpdate = true;

                burst.points.material.opacity = clamp(
                    1 - burst.age / burst.lifetime,
                    0,
                    1
                );

                if (burst.age >= burst.lifetime) {
                    scene.remove(burst.points);

                    manager.dispose(
                        burst.points.geometry
                    );

                    manager.dispose(
                        burst.points.material
                    );

                    bursts.splice(i, 1);
                }
            }
        }

        function dispose() {
            for (
                let i = meteors.length - 1;
                i >= 0;
                i -= 1
            ) {
                scene.remove(meteors[i].group);
            }

            meteors.length = 0;

            for (
                let i = bursts.length - 1;
                i >= 0;
                i -= 1
            ) {
                scene.remove(bursts[i].points);
            }

            bursts.length = 0;
        }

        return {
            meteors,
            bursts,
            spawnMeteor,
            update,
            dispose
        };
    }

    /* =========================================================
       SCENE FACTORY
    ========================================================= */

    function createSceneExperience(
        THREE,
        type,
        manager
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
                world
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

    function createBlackHole(THREE, manager, scene) {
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
    
    function updateBlackHole(blackHole, delta, elapsed) {
        blackHole.disks.forEach((disk, index) => {
            disk.rotation.z += delta * (0.22 - index * 0.045);
        });
    
        blackHole.particles.rotation.y += delta * 0.16;
        blackHole.photonRing.rotation.z += delta * 0.025;
        blackHole.glow.material.opacity =
            0.42 + Math.sin(elapsed * 1.4) * 0.08;
    }

    /* =========================================================
       WEBGL RENDERER
    ========================================================= */

    function createRenderer(
        THREE,
        canvasHost
    ) {
        const renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            stencil: false,
            depth: true
        });

        try {
            renderer.setPixelRatio(
                Math.min(
                    window.devicePixelRatio || 1,
                    CONFIG.maxPixelRatio
                )
            );

            renderer.setSize(
                canvasHost.clientWidth || window.innerWidth,
                canvasHost.clientHeight || window.innerHeight
            );

            renderer.outputColorSpace =
                THREE.SRGBColorSpace;

            renderer.toneMapping =
                THREE.ACESFilmicToneMapping;

            renderer.toneMappingExposure = 1.25;

            canvasHost.appendChild(
                renderer.domElement
            );

            return renderer;
        } catch (error) {
            renderer.dispose();
            throw error;
        }
    }

    /* =========================================================
       THREE EXPERIENCE LIFECYCLE
    ========================================================= */

    function createThreeExperience(
        THREE,
        shell,
        type,
        experienceId
    ) {
        const manager = createResourceManager();

        let experience;

        try {
            experience = createSceneExperience(
                THREE,
                type,
                manager
            );
        } catch (error) {
            manager.disposeAll();
            throw error;
        }

        let renderer = null;
        let frameId = 0;
        let disposed = false;
        let paused = false;
        let speed = 1;
        let showOrbits = true;

        let documentVisible = !document.hidden;
        let contextLost = false;
        let reducedMotion = false;

        const listeners = [];

        const pointer = {
            active: false,
            previousX: 0,
            previousY: 0,
            rotationX: Math.asin(18 / Math.sqrt(18 * 18 + 72 * 72)),
            rotationY: 0,
            sensitivity: 0.005
        };

        const clock = new THREE.Clock(false);

        const motionQuery = window.matchMedia?.(
            '(prefers-reduced-motion: reduce)'
        );

        reducedMotion = Boolean(
            motionQuery?.matches
        );

        /* -----------------------------------------------------
           EVENT LISTENER MANAGEMENT
        ----------------------------------------------------- */

        function addListener(
            target,
            event,
            callback,
            options
        ) {
            target.addEventListener(
                event,
                callback,
                options
            );

            listeners.push(() => {
                target.removeEventListener(
                    event,
                    callback,
                    options
                );
            });
        }

        /* -----------------------------------------------------
           RENDER STATE
        ----------------------------------------------------- */

        function canRender() {
            return (
                !disposed &&
                !paused &&
                documentVisible &&
                !contextLost &&
                Boolean(renderer)
            );
        }

        function cancelFrame() {
            if (!frameId) {
                return;
            }

            cancelAnimationFrame(frameId);
            frameId = 0;
        }

        function renderScene() {
            if (!canRender()) {
                return;
            }

            renderer.render(
                experience.scene,
                experience.camera
            );
        }

        function requestRender() {
            if (!canRender() || frameId) {
                return;
            }

            if (reducedMotion) {
                frameId = requestAnimationFrame(() => {
                    frameId = 0;
                    renderScene();
                });

                return;
            }

            frameId = requestAnimationFrame(animate);
        }

        /* -----------------------------------------------------
           RESIZE
        ----------------------------------------------------- */

        function resize() {
            if (
                disposed ||
                !renderer ||
                contextLost
            ) {
                return;
            }

            const width = Math.max(
                1,
                shell.canvasHost.clientWidth ||
                    window.innerWidth
            );

            const height = Math.max(
                1,
                shell.canvasHost.clientHeight ||
                    window.innerHeight
            );

            experience.camera.aspect =
                width / height;

            experience.camera.updateProjectionMatrix();

            renderer.setSize(
                width,
                height,
                false
            );

            renderer.setPixelRatio(
                Math.min(
                    window.devicePixelRatio || 1,
                    CONFIG.maxPixelRatio
                )
            );

            requestRender();
        }

        /* -----------------------------------------------------
           SOLAR SYSTEM UPDATE
        ----------------------------------------------------- */

        function updateSolar(delta) {
            if (!experience.solar) {
                return;
            }

            const solar = experience.solar;

            solar.sun.sun.rotation.y +=
                delta * 0.12;

            solar.sun.corona.material.rotation +=
                delta * 0.025;

            solar.sun.innerGlow.material.rotation -=
                delta * 0.018;

            solar.asteroidBelt.rotation.y +=
                delta * 0.025;

            solar.planets.forEach((planet) => {
                planet.angle +=
                    planet.data.speed *
                    delta *
                    0.18 *
                    speed;

                planet.orbitGroup.rotation.y =
                    planet.angle;

                planet.mesh.rotation.y +=
                    planet.data.rotation *
                    delta *
                    0.18 *
                    speed;

                if (planet.mesh.userData.clouds) {
                    planet.mesh.userData.clouds.rotation.y +=
                        delta * 0.08 * speed;
                }
            });

            solar.orbits.forEach((orbit) => {
                orbit.visible = showOrbits;
            });
        }

        /* -----------------------------------------------------
           GALAXY UPDATE
        ----------------------------------------------------- */

        function updateGalaxy(delta, elapsed) {
            if (!experience.galaxy) {
                return;
            }

            const galaxy = experience.galaxy;

            galaxy.particles.rotation.y +=
                delta * 0.018 * speed;

            galaxy.core.rotation.y +=
                delta * 0.09 * speed;

            galaxy.coreGlow.material.rotation +=
                delta * 0.025;

            galaxy.innerGlow.material.rotation -=
                delta * 0.02;

            galaxy.dust.rotation.y -=
                delta * 0.012 * speed;

            galaxy.nebulae.forEach((nebula, index) => {
                nebula.material.opacity =
                    0.12 +
                    Math.sin(elapsed * 0.6 + index) *
                    0.07;
            });
        }

        /* -----------------------------------------------------
           METEOR UPDATE
        ----------------------------------------------------- */

        function updateMeteorShower(delta) {
            experience.meteorShower?.update(delta);
        }

        /* -----------------------------------------------------
           CAMERA UPDATE
        ----------------------------------------------------- */

        function updateCamera(delta) {
            const camera = experience.camera;
        
            const radius = camera.position.length();
        
            const targetX =
                radius *
                Math.sin(pointer.rotationY) *
                Math.cos(pointer.rotationX);
        
            const targetY =
                radius *
                Math.sin(pointer.rotationX);
        
            const targetZ =
                radius *
                Math.cos(pointer.rotationY) *
                Math.cos(pointer.rotationX);
        
            const interpolation = Math.min(
                1,
                delta * 8
            );
        
            camera.position.x +=
                (targetX - camera.position.x) * interpolation;
        
            camera.position.y +=
                (targetY - camera.position.y) * interpolation;
        
            camera.position.z +=
                (targetZ - camera.position.z) * interpolation;
        
            camera.lookAt(0, 0, 0);
        }

        /* -----------------------------------------------------
           ANIMATION LOOP
        ----------------------------------------------------- */

        function animate() {
            frameId = 0;

            if (!canRender()) {
                return;
            }

            /*
             * THREE.Clock updates elapsedTime only when getDelta()
             * or getElapsedTime() is called.
             */
            const measuredDelta = clock.getDelta();
            
            const delta = Math.min(
                Math.max(measuredDelta, 0),
                CONFIG.maxDelta
            );
            
            const elapsed = clock.elapsedTime;

            if (!reducedMotion) {
                experience.world.rotation.y +=
                    delta * 0.012 * speed;

                experience.starfield.rotation.y +=
                    delta * 0.002;

                if (experience.type === 'solar-system') {
                    updateSolar(delta);
                }

                if (experience.type === 'galaxy') {
                    updateGalaxy(delta, elapsed);
                }

                if (experience.type === 'meteor-shower') {
                    updateMeteorShower(delta);
                }

                updateCamera(delta);
            }

            renderScene();

            if (!reducedMotion && canRender()) {
                frameId = requestAnimationFrame(animate);
            }
        }

        /* -----------------------------------------------------
           START / PAUSE / RESUME
        ----------------------------------------------------- */

        function start() {
            if (!canRender()) {
                return;
            }

            cancelFrame();

            clock.start();

            requestRender();
        }

        function pause() {
            if (disposed || paused) {
                return;
            }

            paused = true;

            cancelFrame();
        }

        function resume() {
            if (disposed || !paused) {
                return;
            }

            paused = false;

            if (!canRender()) {
                return;
            }

            clock.start();

            requestRender();
        }

        /* -----------------------------------------------------
           POINTER INTERACTION
        ----------------------------------------------------- */

        function handlePointerDown(event) {
            if (
                event.button !== 0 ||
                disposed
            ) {
                return;
            }

            pointer.active = true;

            pointer.previousX = event.clientX;
            pointer.previousY = event.clientY;

            shell.canvasHost.setPointerCapture?.(
                event.pointerId
            );
        }

        function handlePointerMove(event) {
            if (!pointer.active || disposed) {
                return;
            }

            const deltaX =
                event.clientX - pointer.previousX;

            const deltaY =
                event.clientY - pointer.previousY;

            pointer.previousX = event.clientX;
            pointer.previousY = event.clientY;

            pointer.rotationY +=
            deltaX * pointer.sensitivity;
            
            pointer.rotationX = clamp(
                pointer.rotationX + deltaY * pointer.sensitivity,
                -1.52,
                1.52
            );
            
            pointer.rotationY = (
                pointer.rotationY + Math.PI * 2
            ) % (Math.PI * 2);

            if (reducedMotion) {
                updateCamera(1);
            }

            requestRender();
        }

        function handlePointerUp() {
            pointer.active = false;
        }

        function handleWheel(event) {
            if (
                disposed ||
                contextLost
            ) {
                return;
            }
            event.preventDefault()

            const current =
                experience.camera.position.length();

            const zoomFactor = Math.exp(
                event.deltaY * 0.0012
            );
            
            const next = clamp(
                current * zoomFactor,
                12,
                160
            );

            experience.camera.position.setLength(next);

            requestRender();
        }

        /* -----------------------------------------------------
           VISIBILITY STATE
        ----------------------------------------------------- */

        function handleVisibilityChange() {
            documentVisible = !document.hidden;

            if (!documentVisible) {
                cancelFrame();
                return;
            }

            if (!paused && !contextLost) {
                clock.start();

                requestRender();
            }
        }

        /* -----------------------------------------------------
           WEBGL CONTEXT STATE
        ----------------------------------------------------- */

        function handleContextLost(event) {
            event.preventDefault();

            if (disposed) {
                return;
            }

            contextLost = true;

            cancelFrame();

            console.warn(
                '[Cosmic] WebGL context lost.'
            );
        }

        function handleContextRestored() {
            if (disposed) {
                return;
            }

            contextLost = false;

            console.info(
                '[Cosmic] WebGL context restored.'
            );

            resize();

            if (
                !paused &&
                documentVisible
            ) {
                clock.start();

                requestRender();
            }
        }

        /* -----------------------------------------------------
           REDUCED MOTION STATE
        ----------------------------------------------------- */

        function handleMotionPreferenceChange(event) {
            reducedMotion = event.matches;

            cancelFrame();

            if (!canRender()) {
                return;
            }

            clock.start();

            /*
             * Reduced Motion:
             * render one static frame and do not keep
             * an animation loop running.
             */
            requestRender();
        }

        /* -----------------------------------------------------
           REGISTER EVENT LISTENERS
        ----------------------------------------------------- */

        addListener(
            shell.canvasHost,
            'pointerdown',
            handlePointerDown
        );

        addListener(
            shell.canvasHost,
            'pointermove',
            handlePointerMove
        );

        addListener(
            shell.canvasHost,
            'pointerup',
            handlePointerUp
        );

        addListener(
            shell.canvasHost,
            'pointercancel',
            handlePointerUp
        );

        addListener(
            shell.canvasHost,
            'lostpointercapture',
            handlePointerUp
        );

        addListener(
            shell.canvasHost,
            'wheel',
            handleWheel,
            { passive: false }
        );

        addListener(
            document,
            'visibilitychange',
            handleVisibilityChange
        );

        if (motionQuery) {
            addListener(
                motionQuery,
                'change',
                handleMotionPreferenceChange
            );
        }

        if (window.ResizeObserver) {
            const observer = new ResizeObserver(resize);

            observer.observe(shell.canvasHost);

            listeners.push(() => {
                observer.disconnect();
            });
        } else {
            addListener(
                window,
                'resize',
                resize
            );
        }

        /* -----------------------------------------------------
           DISPOSE
        ----------------------------------------------------- */

        function dispose() {
            if (disposed) {
                return;
            }

            disposed = true;

            cancelFrame();

            pointer.active = false;

            if (stormTimeout) {
                clearTimeout(stormTimeout);
                stormTimeout = null;
            }

            listeners.forEach((removeListener) => {
                try {
                    removeListener();
                } catch (error) {
                    console.warn(
                        '[Cosmic] Listener cleanup failed:',
                        error
                    );
                }
            });

            listeners.length = 0;
            
            experience.meteorShower?.dispose();

            /*
             * Release scene-owned GPU resources before disposing
             * the renderer or forcing the WebGL context to be lost.
             */
            manager.disposeAll();
            
            if (renderer) {
                const activeRenderer = renderer;
                renderer = null;
            
                try {
                    activeRenderer.renderLists?.dispose();
                    activeRenderer.dispose();
            
                    if (!contextLost) {
                        activeRenderer.forceContextLoss();
                    }
                } catch (error) {
                    console.warn(
                        '[Cosmic] Renderer cleanup failed:',
                        error
                    );
                }
            
                activeRenderer.domElement.remove();
            }
            
            shell.canvasHost.replaceChildren();
            
        }

        /* -----------------------------------------------------
           INITIALIZE RENDERER
        ----------------------------------------------------- */

        try {
            renderer = createRenderer(
                THREE,
                shell.canvasHost
            );

            addListener(
                renderer.domElement,
                'webglcontextlost',
                handleContextLost
            );

            addListener(
                renderer.domElement,
                'webglcontextrestored',
                handleContextRestored
            );

            addListener(
                shell.speedSlider,
                'input',
                () => {
                    speed = Number(
                        shell.speedSlider.value
                    );
                }
            );

            addListener(
                shell.orbitButton,
                'click',
                () => {
                    showOrbits = !showOrbits;

                    shell.orbitButton.textContent =
                        showOrbits
                            ? 'Hide orbits'
                            : 'Show orbits';

                    shell.orbitButton.setAttribute(
                        'aria-pressed',
                        String(showOrbits)
                    );

                    requestRender();
                }
            );

            addListener(
                shell.stormButton,
                'click',
                () => {
                    if (
                        !experience.meteorShower ||
                        disposed
                    ) {
                        return;
                    }

                    for (let i = 0; i < 10; i += 1) {
                        experience.meteorShower.spawnMeteor({
                            speed: random(0.22, 0.48),
                            length: random(7, 13),
                            size: random(0.1, 0.2)
                        });
                    }

                    shell.stormButton.classList.add(
                        'is-active'
                    );

                    if (stormTimeout) {
                        clearTimeout(stormTimeout);
                    }

                    stormTimeout = window.setTimeout(
                        () => {
                            stormTimeout = null;

                            if (!disposed) {
                                shell.stormButton.classList.remove(
                                    'is-active'
                                );
                            }
                        },
                        700
                    );

                    requestRender();
                }
            );

            resize();

            start();
        } catch (error) {
            dispose();
            throw error;
        }

        return {
            dispose,
            pause,
            resume,
            resize,

            get disposed() {
                return disposed;
            },

            get id() {
                return experienceId;
            },

            get contextLost() {
                return contextLost;
            },

            get reducedMotion() {
                return reducedMotion;
            }
        };
    }

    /* =========================================================
       EXPERIENCE DATA
    ========================================================= */

    const EXPERIENCE_DATA = {
        'solar-system': {
            title: 'The Solar System',
            description: 'A journey through eight planets and the light of our star.',
            label: '01 / SOLAR SYSTEM',
            hint: 'Drag to explore · Scroll to zoom'
        },
        galaxy: {
            title: 'The Spiral Galaxy',
            description: '55,000 stars forming a luminous spiral across deep space.',
            label: '02 / SPIRAL GALAXY',
            hint: 'Drag to rotate · Scroll to zoom'
        },
        'black-hole': {
            title: 'Into the Black Hole',
            description: 'Witness the gravitational abyss, glowing accretion disk and relativistic jets.',
            label: '03 / BLACK HOLE',
            hint: 'Drag to explore · Scroll to zoom'
        }
    };
    
    function chooseExperience() {
        const types = ['solar-system', 'galaxy', 'black-hole'];
        return types[Math.floor(Math.random() * types.length)];
    }

    /* =========================================================
       CLOSE EXPERIENCE
    ========================================================= */

    function closeExperience(experienceId) {
        const active = state.active;

        if (!active) {
            return;
        }

        if (
            experienceId !== undefined &&
            active.id !== experienceId
        ) {
            return;
        }

        state.active = null;

        active.dispose?.();

        if (
            document.fullscreenElement ===
            active.shell.overlay
        ) {
            document.exitFullscreen?.().catch?.(
                () => {}
            );
        }

        active.shell.overlay.classList.remove(
            'is-visible'
        );

        document.body.classList.remove(
            'cosmic-experience-open'
        );

        window.setTimeout(() => {
            active.shell.overlay.remove();

            if (
                !state.active &&
                active.previouslyFocused?.isConnected
            ) {
                active.previouslyFocused.focus();
            }
        }, 250);
    }

    /* =========================================================
       OPEN EXPERIENCE
    ========================================================= */

    async function openExperience(type) {
        const data = EXPERIENCE_DATA[type];

        if (!data) {
            return;
        }

        const previouslyFocused =
            document.activeElement;

        if (state.active) {
            closeExperience(state.active.id);
        }

        const experienceId = ++state.experienceId;

        const shell = createExperienceShell();

        shell.title.textContent = data.title;

        shell.description.textContent =
            data.description;

        shell.sceneLabel.textContent =
            data.label;

        shell.sceneHint.textContent =
            data.hint;

        shell.overlay.classList.add(
            `cosmic-${type}`
        );

        shell.overlay.dataset.scene = type;

        document.body.appendChild(
            shell.overlay
        );

        /*
         * Request fullscreen immediately while the activation
         * click still provides a valid user-activation context.
         */
        if (typeof shell.overlay.requestFullscreen === 'function') {
            shell.overlay.requestFullscreen().catch((error) => {
                console.warn(
                    '[Cosmic] Automatic fullscreen unavailable:',
                    error
                );
            });
        }

        document.body.classList.add(
            'cosmic-experience-open'
        );

        let experience = null;
        let closed = false;

        const modalListeners = [];

        function addModalListener(
            target,
            event,
            callback,
            options
        ) {
            target.addEventListener(
                event,
                callback,
                options
            );
        
            modalListeners.push(() => {
                target.removeEventListener(
                    event,
                    callback,
                    options
                );
            });
        }

        const startupFrame = requestAnimationFrame(
            () => {
                if (closed) {
                    return;
                }

                shell.overlay.classList.add(
                    'is-visible'
                );

                shell.exitButton.focus();
            }
        );

        function dispose() {
            if (closed) {
                return;
            }

            closed = true;

            cancelAnimationFrame(startupFrame);
            
            modalListeners.forEach((removeListener) => {
                try {
                    removeListener();
                } catch (error) {
                    console.warn(
                        '[Cosmic] Modal listener cleanup failed:',
                        error
                    );
                }
            });
            
            modalListeners.length = 0;
            
            experience?.dispose();

            experience = null;
        }

        state.active = {
            id: experienceId,
            shell,
            dispose,
            previouslyFocused
        };

        /* -----------------------------------------------------
           CLOSE BUTTON
        ----------------------------------------------------- */

        addModalListener(
            shell.exitButton,
            'click',
            () => {
                closeExperience(experienceId);
            }
        );

        /* -----------------------------------------------------
           FULLSCREEN
        ----------------------------------------------------- */

        addModalListener(
            shell.fullscreenButton,
            'click',
            async () => {
                if (closed) {
                    return;
                }
        
                try {
                    if (
                        document.fullscreenElement ===
                        shell.overlay
                    ) {
                        await document.exitFullscreen();
                    } else {
                        await shell.overlay.requestFullscreen?.();
                    }
                } catch (error) {
                    console.warn(
                        '[Cosmic] Fullscreen unavailable:',
                        error
                    );
                }
            }
        );

        /* -----------------------------------------------------
           BACKDROP
        ----------------------------------------------------- */

        addModalListener(
            shell.overlay,
            'click',
            (event) => {
                if (
                    event.target === shell.overlay
                ) {
                    closeExperience(experienceId);
                }
            }
        );

        /* -----------------------------------------------------
           KEYBOARD ACCESSIBILITY
        ----------------------------------------------------- */

        const handleKeydown = (event) => {
            if (closed) {
                return;
            }

            if (event.key === 'Escape') {
                closeExperience(experienceId);
                return;
            }

            if (event.key !== 'Tab') {
                return;
            }

            const focusableElements = [
                ...shell.overlay.querySelectorAll(
                    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                )
            ].filter((element) => (
                !element.hidden &&
                element.getAttribute('aria-hidden') !== 'true' &&
                element.getClientRects().length > 0
            ));

            if (!focusableElements.length) {
                event.preventDefault();
                shell.overlay.focus();
                return;
            }

            const first = focusableElements[0];
            const last = focusableElements[
                focusableElements.length - 1
            ];

            if (
                event.shiftKey &&
                (
                    document.activeElement === first ||
                    !shell.overlay.contains(
                        document.activeElement
                    )
                )
            ) {
                event.preventDefault();
                last.focus();
            } else if (
                !event.shiftKey &&
                (
                    document.activeElement === last ||
                    !shell.overlay.contains(
                        document.activeElement
                    )
                )
            ) {
                event.preventDefault();
                first.focus();
            }
        };

        addModalListener(
            document,
            'keydown',
            handleKeydown
        );

        /* -----------------------------------------------------
           LOAD THREE.JS
        ----------------------------------------------------- */

        try {
            const THREE = await loadThree();

            if (
                closed ||
                state.active?.id !== experienceId
            ) {
                return;
            }

            experience = createThreeExperience(
                THREE,
                shell,
                type,
                experienceId
            );

            if (
                closed ||
                state.active?.id !== experienceId
            ) {
                experience.dispose();
                experience = null;
                return;
            }

            if (type === 'meteor-shower') {
                shell.stormButton.hidden = false;
            }

        } catch (error) {
            console.error(
                '[Cosmic] Unable to start experience:',
                error
            );

            if (
                closed ||
                state.active?.id !== experienceId
            ) {
                return;
            }

            shell.title.textContent =
                'Unable to load the experience';

            shell.description.textContent =
                'Your browser may not support WebGL, or the 3D library could not be loaded. Please try again.';

            shell.sceneHint.textContent =
                'Close this window to continue';

            shell.canvasHost.replaceChildren();

            const fallback = createElement(
                'div',
                'cosmic-loading-error',
                '3D experience unavailable'
            );

            shell.canvasHost.appendChild(
                fallback
            );
        }
    }

    /* =========================================================
       EASTER EGG ACTIVATION
    ========================================================= */

    function handleTriggerClick() {
        if (state.active) return;
    
        const now = Date.now();
    
        state.clicks = state.clicks.filter(
            (time) => now - time <= CONFIG.activationWindow
        );
    
        state.clicks.push(now);
    
        if (state.clicks.length < CONFIG.activationClicks) {
            return;
        }
    
        state.clicks.length = 0;
        openExperience(chooseExperience());
    }

    /* =========================================================
       INITIALIZATION
    ========================================================= */

    function initialize() {
        const triggers = document.querySelectorAll(
            CONFIG.triggerSelector
        );

        if (!triggers.length) {
            return;
        }

        triggers.forEach((trigger) => {
            trigger.addEventListener(
                'click',
                handleTriggerClick
            );
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener(
            'DOMContentLoaded',
            initialize,
            { once: true }
        );
    } else {
        initialize();
    }
})();
