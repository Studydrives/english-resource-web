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
