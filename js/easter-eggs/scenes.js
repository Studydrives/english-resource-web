import { createDeepSpaceBackground } from './three-utils.js';
import { createSolarSystem } from './solar-system.js';
import { createGalaxy } from './galaxy.js';
import { createBlackHole } from './black-hole.js';

export function createSceneExperience(THREE, type, manager, CONFIG) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#020308');
    scene.fog = new THREE.FogExp2(0x020308, 0.0019);

    const world = new THREE.Group();
    scene.add(world);

    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500);
    camera.position.set(0, 18, 72);
    camera.lookAt(0, 0, 0);

    if (type === 'galaxy') { camera.position.set(0, 29, 86); camera.lookAt(0, 0, 0); }
    const starfield = createDeepSpaceBackground(THREE, manager, scene);
    let solar = null;
    let galaxy = null;
    let blackHole = null;

    if (type === 'solar-system') {
        world.rotation.x = -0.18;
        solar = createSolarSystem(THREE, manager, world);
    }
    if (type === 'galaxy') {
        world.rotation.x = -0.18;
        galaxy = createGalaxy(THREE, manager, world, CONFIG);
    }
    if (type === 'black-hole') {
        world.rotation.x = -0.12;
        blackHole = createBlackHole(THREE, manager, scene);
    }

    return { scene, world, camera, starfield, solar, galaxy, blackHole, type };
}
