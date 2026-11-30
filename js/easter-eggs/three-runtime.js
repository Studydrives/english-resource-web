import { createResourceManager } from './three-utils.js';
import { createSceneExperience } from './scenes.js';
import { updateBlackHole } from './black-hole.js';
import { createPointerControls } from './three-controls.js';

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

    export function createThreeExperience(
        THREE,
        shell,
        type,
        experienceId,
        CONFIG
    ) {
        const manager = createResourceManager();

        let experience;

        try {
            experience = createSceneExperience(
                THREE,
                type,
                manager,
                CONFIG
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
           CAMERA UPDATE
        ----------------------------------------------------- */

        function updateCamera(delta) {
            const camera = experience.camera;
            const { rotationX, rotationY } = pointerControls.getRotation();
        
            const radius = camera.position.length();
        
            const targetX =
                radius *
                Math.sin(rotationY) *
                Math.cos(rotationX);
        
            const targetY =
                radius *
                Math.sin(rotationX);
        
            const targetZ =
                radius *
                Math.cos(rotationY) *
                Math.cos(rotationX);
        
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

        const pointerControls = createPointerControls({ canvasHost: shell.canvasHost, camera: experience.camera, requestRender, updateCamera, isDisposed: () => disposed, isContextLost: () => contextLost, isReducedMotion: () => reducedMotion });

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

                if (experience.type === 'black-hole') {
                    updateBlackHole(
                        experience.blackHole,
                        delta,
                        elapsed
                    );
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
            pointerControls.handlePointerDown
        );

        addListener(
            shell.canvasHost,
            'pointermove',
            pointerControls.handlePointerMove
        );

        addListener(
            shell.canvasHost,
            'pointerup',
            pointerControls.handlePointerUp
        );

        addListener(
            shell.canvasHost,
            'pointercancel',
            pointerControls.handlePointerUp
        );

        addListener(
            shell.canvasHost,
            'lostpointercapture',
            pointerControls.handlePointerUp
        );

        addListener(
            shell.canvasHost,
            'wheel',
            pointerControls.handleWheel,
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

            pointerControls.reset();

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
