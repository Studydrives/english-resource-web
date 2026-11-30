import { random, randomColor, createMaterial, createTexture } from './three-utils.js';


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
                color: 0xffffff,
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

