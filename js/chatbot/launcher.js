import { CHATBOT_CONFIG } from './content.js';

let chatbotDragState = null;
let chatbotSuppressClickUntil = 0;

function getLauncherElements() {
    return { robot: document.getElementById('draggableRobot'), button: document.getElementById('chatBubbleBtn') };
}

export function clampRobotPosition(positionChatBox) {
    const { robot } = getLauncherElements();

    if (!robot) return;

    const gap = CHATBOT_CONFIG.edgeGap;
    const rect = robot.getBoundingClientRect();

    const maxLeft = Math.max(
        gap,
        window.innerWidth - rect.width - gap
    );

    const maxTop = Math.max(
        gap,
        window.innerHeight - rect.height - gap
    );

    const left = Math.min(Math.max(rect.left, gap), maxLeft);
    const top = Math.min(Math.max(rect.top, gap), maxTop);

    robot.style.position = 'fixed';
    robot.style.left = `${left}px`;
    robot.style.top = `${top}px`;
    robot.style.right = 'auto';
    robot.style.bottom = 'auto';

    positionChatBox();
}

function saveRobotPosition() {
    const { robot } = getLauncherElements();

    if (!robot) return;

    try {
        const rect = robot.getBoundingClientRect();

        localStorage.setItem(
            CHATBOT_CONFIG.storageKey,
            JSON.stringify({
                left: rect.left,
                top: rect.top
            })
        );
    } catch (error) {
        console.warn('[Chatbot] Cannot save position:', error);
    }
}

function restoreRobotPosition(positionChatBox) {
    const { robot } = getLauncherElements();

    if (!robot) return;

    try {
        const saved = JSON.parse(
            localStorage.getItem(CHATBOT_CONFIG.storageKey) || 'null'
        );

        if (
            !saved ||
            !Number.isFinite(saved.left) ||
            !Number.isFinite(saved.top)
        ) {
            return;
        }

        robot.style.position = 'fixed';
        robot.style.left = `${saved.left}px`;
        robot.style.top = `${saved.top}px`;
        robot.style.right = 'auto';
        robot.style.bottom = 'auto';

        clampRobotPosition(positionChatBox);
    } catch (error) {
        console.warn('[Chatbot] Cannot restore position:', error);
    }
}

export function initializeDraggableRobot(positionChatBox) {
    const { robot, button } = getLauncherElements();

    if (!robot || !button) return;

    button.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) {
            return;
        }

        const rect = robot.getBoundingClientRect();

        chatbotDragState = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            startLeft: rect.left,
            startTop: rect.top,
            moved: false
        };

        robot.classList.add('is-dragging');

        button.setPointerCapture?.(event.pointerId);
    });

    button.addEventListener('pointermove', (event) => {
        if (
            !chatbotDragState ||
            chatbotDragState.pointerId !== event.pointerId
        ) {
            return;
        }

        const deltaX = event.clientX - chatbotDragState.startX;
        const deltaY = event.clientY - chatbotDragState.startY;

        if (
            !chatbotDragState.moved &&
            Math.abs(deltaX) < CHATBOT_CONFIG.dragThreshold &&
            Math.abs(deltaY) < CHATBOT_CONFIG.dragThreshold
        ) {
            return;
        }

        chatbotDragState.moved = true;

        const rect = robot.getBoundingClientRect();
        const gap = CHATBOT_CONFIG.edgeGap;

        const left = Math.min(
            Math.max(chatbotDragState.startLeft + deltaX, gap),
            Math.max(gap, window.innerWidth - rect.width - gap)
        );

        const top = Math.min(
            Math.max(chatbotDragState.startTop + deltaY, gap),
            Math.max(gap, window.innerHeight - rect.height - gap)
        );

        robot.style.left = `${left}px`;
        robot.style.top = `${top}px`;
        robot.style.right = 'auto';
        robot.style.bottom = 'auto';

        positionChatBox();
    });

    const finishDragging = (event) => {
        if (
            !chatbotDragState ||
            chatbotDragState.pointerId !== event.pointerId
        ) {
            return;
        }

        const moved = chatbotDragState.moved;

        chatbotDragState = null;

        robot.classList.remove('is-dragging');

        if (moved) {
            chatbotSuppressClickUntil = Date.now() + 350;

            clampRobotPosition(positionChatBox);
            saveRobotPosition();
        }
    };

    button.addEventListener('pointerup', finishDragging);
    button.addEventListener('pointercancel', finishDragging);

    button.addEventListener('click', (event) => {
        if (Date.now() < chatbotSuppressClickUntil) {
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    }, true);

    restoreRobotPosition(positionChatBox);
}

