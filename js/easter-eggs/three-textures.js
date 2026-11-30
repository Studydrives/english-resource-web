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


    export function createNebulaTexture(
        THREE,
        manager,
        primary = '#d78cff',
        secondary = '#5c8fff'
    ) {
        return createCanvasTexture(THREE, manager, (context, width, height) => {
            const cx = width / 2;
            const cy = height / 2;
            const gradient = context.createRadialGradient(cx, cy, 2, cx, cy, width * 0.48);
            gradient.addColorStop(0, primary);
            gradient.addColorStop(0.22, secondary);
            gradient.addColorStop(0.58, 'rgba(90,110,210,0.22)');
            gradient.addColorStop(1, 'rgba(0,0,0,0)');
            context.fillStyle = gradient;
            context.fillRect(0, 0, width, height);
            context.globalCompositeOperation = 'screen';
            for (let i = 0; i < 95; i += 1) {
                const x = random(width * 0.12, width * 0.88);
                const y = random(height * 0.12, height * 0.88);
                const radius = random(8, 52);
                const cloud = context.createRadialGradient(x, y, 0, x, y, radius);
                cloud.addColorStop(0, i % 2 ? 'rgba(255,190,220,0.16)' : 'rgba(150,190,255,0.18)');
                cloud.addColorStop(1, 'rgba(20,30,70,0)');
                context.fillStyle = cloud;
                context.beginPath();
                context.ellipse(x, y, radius * random(0.8, 1.8), radius * random(0.45, 0.9), random(0, Math.PI), 0, Math.PI * 2);
                context.fill();
            }
            context.globalCompositeOperation = 'source-over';
        }, 512, 512);
    }

    export function createDustTexture(THREE, manager) {
        return createCanvasTexture(THREE, manager, (context, width, height) => {
            context.clearRect(0, 0, width, height);
            for (let i = 0; i < 42; i += 1) {
                const x = random(width * 0.08, width * 0.92);
                const y = random(height * 0.25, height * 0.75);
                const radius = random(18, 74);
                const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
                gradient.addColorStop(0, 'rgba(5,9,18,0.55)');
                gradient.addColorStop(0.55, 'rgba(10,15,28,0.26)');
                gradient.addColorStop(1, 'rgba(8,12,22,0)');
                context.fillStyle = gradient;
                context.beginPath();
                context.ellipse(x, y, radius * random(1.3, 2.8), radius * random(0.22, 0.48), random(-0.2, 0.2), 0, Math.PI * 2);
                context.fill();
            }
        }, 512, 256);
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

