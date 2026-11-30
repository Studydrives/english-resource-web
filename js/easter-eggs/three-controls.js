import { clamp } from './three-utils.js';

export function createPointerControls({ canvasHost, camera, requestRender, updateCamera, isDisposed, isContextLost, isReducedMotion }) {
    const pointer = { active: false, previousX: 0, previousY: 0, rotationX: Math.asin(18 / Math.sqrt(18 * 18 + 72 * 72)), rotationY: 0, sensitivity: 0.005 };


        function handlePointerDown(event) {
            if (
                event.button !== 0 ||
                isDisposed()
            ) {
                return;
            }

            pointer.active = true;

            pointer.previousX = event.clientX;
            pointer.previousY = event.clientY;

            canvasHost.setPointerCapture?.(
                event.pointerId
            );
        }

        function handlePointerMove(event) {
            if (!pointer.active || isDisposed()) {
                return;
            }

            const deltaX =
                event.clientX - pointer.previousX;

            const deltaY =
                event.clientY - pointer.previousY;

            pointer.previousX = event.clientX;
            pointer.previousY = event.clientY;

            pointer.rotationY +=
            deltaX * pointer.sensitivity;
            
            pointer.rotationX = clamp(
                pointer.rotationX + deltaY * pointer.sensitivity,
                -1.52,
                1.52
            );
            
            pointer.rotationY = (
                pointer.rotationY + Math.PI * 2
            ) % (Math.PI * 2);

            if (isReducedMotion()) {
                updateCamera(1);
            }

            requestRender();
        }

        function handlePointerUp() {
            pointer.active = false;
        }

        function handleWheel(event) {
            if (
                isDisposed() ||
                isContextLost()
            ) {
                return;
            }
            event.preventDefault()

            const current =
                camera.position.length();

            const zoomFactor = Math.exp(
                event.deltaY * 0.0012
            );
            
            const next = clamp(
                current * zoomFactor,
                12,
                160
            );

            camera.position.setLength(next);

            requestRender();
        }



    return {
        handlePointerDown,
        handlePointerMove,
        handlePointerUp,
        handleWheel,
        getRotation() {
            return { rotationX: pointer.rotationX, rotationY: pointer.rotationY };
        },
        reset() {
            pointer.active = false;
        }
    };
}
