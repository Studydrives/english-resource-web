'use strict';

/**
 * HUFLIT English Hub
 * Frontend-only student profile flow for interface personalization.
 */

const STUDENT_PROFILE_STORAGE_KEY = 'huflit_student_profile';
const STUDENT_ID_PATTERN = /^(1[89]|2[0-6])DH\d{6}$/i;

let pendingStudentProfile = null;

function getStudentProfile() {
    try {
        const rawProfile = localStorage.getItem(STUDENT_PROFILE_STORAGE_KEY);

        if (!rawProfile) {
            return null;
        }

        const profile = JSON.parse(rawProfile);

        if (
            !profile ||
            typeof profile.studentId !== 'string' ||
            typeof profile.displayName !== 'string' ||
            typeof profile.major !== 'string'
        ) {
            return null;
        }

        const studentYear = calculateStudentYear(profile.studentId);

        if (studentYear === null) {
            return null;
        }

        profile.studentYear = studentYear;
        profile.yearLabel = `Sinh viên năm ${studentYear}`;

        try {
            localStorage.setItem(STUDENT_PROFILE_STORAGE_KEY, JSON.stringify(profile));
        } catch (storageError) {
            console.warn('[StudentAuth] Unable to refresh stored student year:', storageError);
        }

        return profile;
    } catch (error) {
        console.error('[StudentAuth] Unable to read student profile:', error);
        return null;
    }
}

function calculateStudentYear(studentId) {
    const match = String(studentId).toUpperCase().match(STUDENT_ID_PATTERN);

    if (!match) {
        return null;
    }

    const admissionYear = 2000 + Number(match[1]);

    return Math.max(1, new Date().getFullYear() - admissionYear);
}

function getStudentElements() {
    return {
        modal: document.getElementById('studentAuthModal'),
        loginButton: document.getElementById('studentLoginButton'),
        profileArea: document.getElementById('studentProfileArea'),
        avatar: document.getElementById('studentAvatar'),
        displayName: document.getElementById('studentDisplayName'),
        displayMeta: document.getElementById('studentDisplayMeta'),
        logoutButton: document.getElementById('studentLogoutButton'),
        closeButton: document.getElementById('closeStudentAuth'),
        loginStep: document.getElementById('studentLoginStep'),
        nameStep: document.getElementById('studentNameStep'),
        loginForm: document.getElementById('studentLoginForm'),
        nameForm: document.getElementById('studentNameForm'),
        studentId: document.getElementById('studentId'),
        major: document.getElementById('studentMajor'),
        displayNameInput: document.getElementById('studentName'),
        status: document.getElementById('studentAuthStatus')
    };
}

function setStudentAuthStatus(message, type = 'info') {
    const { status } = getStudentElements();

    if (!status) {
        return;
    }

    status.textContent = message;
    status.dataset.state = type;
}

function renderStudentAccount() {
    const elements = getStudentElements();
    const profile = getStudentProfile();

    if (!elements.loginButton || !elements.profileArea) {
        return;
    }

    const isLoggedIn = Boolean(profile);

    elements.loginButton.hidden = isLoggedIn;
    elements.profileArea.hidden = !isLoggedIn;

    if (!profile) {
        return;
    }

    const initials = profile.displayName
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map((part) => part.charAt(0))
        .join('')
        .toUpperCase();

    elements.avatar.textContent = initials || 'SV';
    elements.displayName.textContent = profile.displayName;
    elements.displayMeta.textContent =
        `${profile.major} · Sinh viên năm ${profile.studentYear}`;
}

function openStudentAuth() {
    const elements = getStudentElements();

    if (!elements.modal) {
        return;
    }

    elements.loginStep.hidden = false;
    elements.nameStep.hidden = true;
    elements.modal.hidden = false;
    elements.modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('student-auth-open');

    setStudentAuthStatus('', 'info');

    window.requestAnimationFrame(() => {
        elements.studentId?.focus();
    });
}

function closeStudentAuth() {
    const elements = getStudentElements();

    if (!elements.modal) {
        return;
    }

    elements.modal.hidden = true;
    elements.modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('student-auth-open');
}

function completeStudentLogin(event) {
    event.preventDefault();

    const elements = getStudentElements();
    const studentId = elements.studentId.value.trim().toUpperCase();
    const major = elements.major.value;

    if (!STUDENT_ID_PATTERN.test(studentId)) {
        setStudentAuthStatus(
            'Mã sinh viên phải đúng định dạng YYDHXXXXXX, trong đó YY từ 18 đến 26.',
            'error'
        );
        elements.studentId.focus();
        return;
    }

    if (!major) {
        setStudentAuthStatus('Vui lòng chọn ngành học.', 'error');
        elements.major.focus();
        return;
    }

    const studentYear = calculateStudentYear(studentId);

    pendingStudentProfile = {
        studentId,
        major,
        studentYear
    };

    elements.loginStep.hidden = true;
    elements.nameStep.hidden = false;

    setStudentAuthStatus(
        `Thông tin đã được ghi nhận. Hãy chọn tên hiển thị cho hồ sơ của bạn.`,
        'success'
    );

    elements.displayNameInput.focus();
}

function saveStudentProfile(event) {
    event.preventDefault();

    const elements = getStudentElements();
    const displayName = elements.displayNameInput.value.trim();

    if (!pendingStudentProfile || displayName.length < 2) {
        setStudentAuthStatus('Tên hiển thị cần có ít nhất 2 ký tự.', 'error');
        elements.displayNameInput.focus();
        return;
    }

    const profile = {
        ...pendingStudentProfile,
        displayName,
        yearLabel: `Sinh viên năm ${pendingStudentProfile.studentYear}`
    };

    try {
        localStorage.setItem(
            STUDENT_PROFILE_STORAGE_KEY,
            JSON.stringify(profile)
        );
    } catch (error) {
        console.error('[StudentAuth] Unable to save student profile:', error);
        setStudentAuthStatus('Không thể lưu hồ sơ trên trình duyệt này.', 'error');
        return;
    }

    pendingStudentProfile = null;
    elements.loginForm.reset();
    elements.nameForm.reset();

    renderStudentAccount();
    closeStudentAuth();

    window.dispatchEvent(new CustomEvent('student:profile-change', {
        detail: profile
    }));
}

function logoutStudent() {
    localStorage.removeItem(STUDENT_PROFILE_STORAGE_KEY);
    pendingStudentProfile = null;

    renderStudentAccount();

    window.dispatchEvent(new CustomEvent('student:profile-change', {
        detail: null
    }));
}

function initializeStudentAuth() {
    const elements = getStudentElements();

    elements.loginButton?.addEventListener('click', openStudentAuth);
    elements.closeButton?.addEventListener('click', closeStudentAuth);
    elements.logoutButton?.addEventListener('click', logoutStudent);
    elements.loginForm?.addEventListener('submit', completeStudentLogin);
    elements.nameForm?.addEventListener('submit', saveStudentProfile);

    elements.modal?.addEventListener('click', (event) => {
        if (event.target === elements.modal) {
            closeStudentAuth();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && elements.modal && !elements.modal.hidden) {
            closeStudentAuth();
        }
    });

    renderStudentAccount();
}

window.StudentAuth = Object.freeze({
    getProfile: getStudentProfile,
    calculateStudentYear,
    openModal: openStudentAuth,
    closeModal: closeStudentAuth
});

document.addEventListener('DOMContentLoaded', initializeStudentAuth);
