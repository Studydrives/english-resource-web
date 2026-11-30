export const clamp = (value, min, max) =>
    Math.max(min, Math.min(max, value));

export const random = (min, max) =>
    min + Math.random() * (max - min);

export const randomColor = (colors) =>
    colors[Math.floor(Math.random() * colors.length)];

    export function createResourceManager() {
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

    export function createGeometry(manager, geometry) {
        return manager.track(geometry);
    }

    export function createMaterial(manager, material) {
        return manager.track(material);
    }

    export function createTexture(manager, texture) {
        return manager.track(texture);
    }

    /* =========================================================
       PROCEDURAL TEXTURES
    ========================================================= */

    export function createCanvasTexture(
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

    export function createNoiseTexture(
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

    export function createPlanetTexture(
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

    export function createGlowTexture(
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

    export function createGlow(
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

    export function createStarfield(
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

    export function createOrbit(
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

    export function createSun(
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

    export function createRing(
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

    export function createAsteroidBelt(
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
