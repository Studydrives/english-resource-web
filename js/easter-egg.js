import { createThreeExperience } from './easter-eggs/three-runtime.js';
import { createElement, createExperienceShell } from './easter-eggs/experience-ui.js';

/**
 * HUFLIT English Hub
 * Immersive 3D Cosmic Easter Eggs
 *
 * Experiences:
 * - Solar System
 * - Spiral Galaxy
 * - Black Hole
 *
 * Three.js: 0.180.0
 */

const CONFIG = {
        threeUrl: 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js',
        threeLoadTimeout: 12000,
        triggerSelector: '[data-easter-egg-trigger]',
        activationClicks: 5,
        activationWindow: 2500,
        maxPixelRatio: 1.8,
        maxDelta: 0.05,
        galaxyParticles: 200000,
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

    /* =========================================================
       RESOURCE MANAGEMENT
    ========================================================= */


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
            title: 'The Milky Way Galaxy',
            description: 'A barred spiral galaxy shaped by layered star fields, interstellar dust lanes and luminous star-forming regions.',
            label: '02 / MILKY WAY GALAXY',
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
            'is-visible',
            'is-fullscreen'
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

        document.body.classList.add(
            'cosmic-experience-open'
        );

        let experience = null;
        let closed = false;
        let fallbackFullscreen = false;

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

        function syncFullscreenState() {
            const isFullscreen =
                document.fullscreenElement === shell.overlay ||
                fallbackFullscreen;

            shell.overlay.classList.toggle('is-fullscreen', isFullscreen);
            shell.fullscreenButton.textContent = isFullscreen
                ? 'Exit fullscreen'
                : 'Fullscreen';
            shell.fullscreenButton.setAttribute(
                'aria-pressed',
                String(isFullscreen)
            );
            shell.fullscreenButton.setAttribute(
                'aria-label',
                isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
            );

            if (experience && !experience.disposed) {
                requestAnimationFrame(() => experience?.resize());
            }
        }

        addModalListener(document, 'fullscreenchange', () => {
            if (document.fullscreenElement) {
                fallbackFullscreen = false;
            }
            syncFullscreenState();
        });

        addModalListener(document, 'fullscreenerror', () => {
            fallbackFullscreen = false;
            syncFullscreenState();
        });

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
                    if (document.fullscreenElement === shell.overlay) {
                        await document.exitFullscreen();
                        return;
                    }

                    if (fallbackFullscreen) {
                        fallbackFullscreen = false;
                        syncFullscreenState();
                        return;
                    }

                    if (typeof shell.overlay.requestFullscreen === 'function') {
                        await shell.overlay.requestFullscreen({
                            navigationUI: 'hide'
                        });
                    } else {
                        fallbackFullscreen = true;
                        syncFullscreenState();
                    }
                } catch (error) {
                    console.warn(
                        '[Cosmic] Fullscreen unavailable:',
                        error
                    );
                    shell.fullscreenButton.textContent = 'Fullscreen unavailable';
                    shell.fullscreenButton.setAttribute('aria-pressed', 'false');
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
                experienceId,
                CONFIG
            );

            if (
                closed ||
                state.active?.id !== experienceId
            ) {
                experience.dispose();
                experience = null;
                return;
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
