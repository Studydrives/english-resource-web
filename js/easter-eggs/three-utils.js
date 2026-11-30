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
        scene,
        createGlow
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


/* =========================================================
   MULTI-LAYER DEEP SPACE BACKGROUND
========================================================= */
export function createDeepSpaceBackground(THREE, manager, scene) {
    const background = new THREE.Group();
    const layerConfigs = [
        { count: 2600, radius: 115, size: 0.34, opacity: 0.52, speed: 0.00055 },
        { count: 1900, radius: 165, size: 0.52, opacity: 0.76, speed: 0.00125 },
        { count: 1200, radius: 215, size: 0.78, opacity: 0.94, speed: 0.0021 }
    ];
    const palette = ['#ffffff', '#b8d8ff', '#d6c8ff', '#ffe1d0', '#8caeff'];

    layerConfigs.forEach((config, layerIndex) => {
        const positions = new Float32Array(config.count * 3);
        const colors = new Float32Array(config.count * 3);
        for (let i = 0; i < config.count; i += 1) {
            const theta = Math.random() * Math.PI * 2;
            const y = random(-1, 1);
            const ring = Math.sqrt(1 - y * y);
            const radius = random(config.radius * 0.72, config.radius);
            const offset = i * 3;
            positions[offset] = Math.cos(theta) * ring * radius;
            positions[offset + 1] = y * radius;
            positions[offset + 2] = Math.sin(theta) * ring * radius;
            const color = new THREE.Color(randomColor(palette));
            colors[offset] = color.r;
            colors[offset + 1] = color.g;
            colors[offset + 2] = color.b;
        }
        const geometry = createGeometry(manager, new THREE.BufferGeometry());
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        const material = createMaterial(manager, new THREE.PointsMaterial({
            size: config.size,
            vertexColors: true,
            transparent: true,
            opacity: config.opacity,
            sizeAttenuation: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        }));
        const layer = new THREE.Points(geometry, material);
        layer.userData.rotationSpeed = config.speed;
        layer.userData.layerIndex = layerIndex;
        background.add(layer);
    });

    const makeRadialTexture = (inner, outer, dark = false) => {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const context = canvas.getContext('2d');
        const gradient = context.createRadialGradient(128, 128, 4, 128, 128, 126);
        gradient.addColorStop(0, inner);
        gradient.addColorStop(0.42, outer);
        gradient.addColorStop(1, dark ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0)');
        context.fillStyle = gradient;
        context.fillRect(0, 0, 256, 256);
        return createTexture(manager, new THREE.CanvasTexture(canvas));
    };

    const nebulaTextures = [
        makeRadialTexture('rgba(83,153,255,0.28)', 'rgba(45,93,190,0.13)'),
        makeRadialTexture('rgba(177,105,255,0.25)', 'rgba(110,65,185,0.12)'),
        makeRadialTexture('rgba(255,133,190,0.19)', 'rgba(174,75,140,0.09)')
    ];
    const nebulaColors = [0x8dbdff, 0xc6a0ff, 0xffb6d8];
    for (let i = 0; i < 12; i += 1) {
        const textureIndex = i % nebulaTextures.length;
        const sprite = new THREE.Sprite(createMaterial(manager, new THREE.SpriteMaterial({
            map: nebulaTextures[textureIndex],
            color: nebulaColors[textureIndex],
            transparent: true,
            opacity: random(0.22, 0.43),
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })));
        const angle = random(0, Math.PI * 2);
        const elevation = random(-0.72, 0.72);
        const radius = random(90, 175);
        sprite.position.set(Math.cos(angle) * radius, elevation * radius, Math.sin(angle) * radius);
        const size = random(24, 58);
        sprite.scale.set(size * random(1.2, 2.0), size, 1);
        background.add(sprite);
    }

    const dustTexture = makeRadialTexture('rgba(4,8,19,0.48)', 'rgba(7,12,26,0.23)', true);
    for (let i = 0; i < 7; i += 1) {
        const dust = new THREE.Sprite(createMaterial(manager, new THREE.SpriteMaterial({
            map: dustTexture,
            color: 0x26344f,
            transparent: true,
            opacity: 0.32,
            depthWrite: false
        })));
        const angle = (i / 7) * Math.PI * 2 + 0.4;
        dust.position.set(Math.cos(angle) * 120, random(-35, 35), Math.sin(angle) * 120);
        dust.scale.set(random(70, 115), random(15, 30), 1);
        dust.material.rotation = random(-0.8, 0.8);
        background.add(dust);
    }

    scene.add(background);
    return background;
}
