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
