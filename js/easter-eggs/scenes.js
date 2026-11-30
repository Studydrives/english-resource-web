import { createStarfield } from './three-utils.js';
import { createSolarSystem } from './solar-system.js';
import { createGalaxy } from './galaxy.js';
import { createBlackHole } from './black-hole.js';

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
