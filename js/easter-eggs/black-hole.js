import { random, randomColor, clamp, createGeometry, createMaterial, createPlanetTexture, createGlow, createStarfield, createOrbit, createSun, createRing, createAsteroidBelt } from './three-utils.js';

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
