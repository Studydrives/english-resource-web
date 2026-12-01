export function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

export function createExperienceShell() {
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

        const fullscreenButton = createElement(
            'button',
            'cosmic-control-button',
            'Fullscreen'
        );

        fullscreenButton.type = 'button';
        fullscreenButton.setAttribute('aria-pressed', 'false');
        fullscreenButton.setAttribute('aria-label', 'Enter fullscreen');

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

        controls.append(
            speedWrapper,
            orbitButton,
            fullscreenButton
        );
        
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
            fullscreenButton,
            exitButton
        };
    }
