'use strict';

/**
 * HUFLIT English Hub
 * Renders feedback submitted and stored in the current browser.
 */

const FEEDBACK_SURVEY_STORAGE_KEY = 'huflit_english_hub_surveys';

function getSubmittedSurveys() {
    try {
        const storedData = localStorage.getItem(
            FEEDBACK_SURVEY_STORAGE_KEY
        );

        if (!storedData) {
            return [];
        }

        const surveys = JSON.parse(storedData);

        if (!Array.isArray(surveys)) {
            return [];
        }

        return surveys.filter((survey) => (
            survey &&
            typeof survey === 'object' &&
            typeof survey.rating === 'string' &&
            typeof survey.comments === 'string'
        ));
    } catch (error) {
        console.error(
            '[Feedback] Unable to read submitted surveys:',
            error
        );

        return [];
    }
}

function formatSurveyDate(timestamp) {
    if (!timestamp) {
        return 'Không rõ thời gian';
    }

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        return 'Không rõ thời gian';
    }

    return date.toLocaleString('vi-VN', {
        dateStyle: 'medium',
        timeStyle: 'short'
    });
}

function createEmptyFeedbackMessage() {
    const emptyMessage = document.createElement('p');

    emptyMessage.className =
        'feedback-empty-state col-span-full text-sm text-neutral-500 py-4';

    emptyMessage.textContent = 'Chưa có đánh giá nào.';

    return emptyMessage;
}

function createSubmittedFeedbackCard(survey) {
    const card = document.createElement('article');

    card.className =
        'feedback-card feedback-card-submitted border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm';

    const header = document.createElement('div');

    header.className =
        'feedback-card-header flex items-center justify-between gap-3 mb-4';

    const label = document.createElement('span');

    label.className =
        'feedback-rating-label text-xs font-semibold bg-neutral-100 text-neutral-700 px-3 py-1 rounded-full';

    label.textContent = survey.rating;

    const date = document.createElement('time');

    date.className = 'feedback-date text-xs text-neutral-400';
    date.textContent = formatSurveyDate(survey.timestamp);

    if (survey.timestamp) {
        date.dateTime = survey.timestamp;
    }

    header.append(label, date);

    const comment = document.createElement('p');

    comment.className =
        'feedback-comment text-sm text-neutral-700 leading-relaxed whitespace-pre-wrap';

    comment.textContent = survey.comments;

    card.append(header, comment);

    return card;
}

function renderSubmittedSurveys() {
    const list = document.getElementById('submittedFeedbackList');

    if (!list) {
        console.warn('[Feedback] Feedback list element not found.');
        return;
    }

    list.replaceChildren();

    const surveys = getSubmittedSurveys().sort((a, b) => (
        new Date(b.timestamp || 0).getTime() -
        new Date(a.timestamp || 0).getTime()
    ));

    if (surveys.length === 0) {
        list.appendChild(createEmptyFeedbackMessage());
        return;
    }

    surveys.forEach((survey) => {
        list.appendChild(createSubmittedFeedbackCard(survey));
    });
}

function initializeFeedback() {
    renderSubmittedSurveys();

    const surveyForm = document.getElementById('surveyForm');

    if (surveyForm) {
        // survey.js registers its submit handler before this handler.
        surveyForm.addEventListener('submit', () => {
            renderSubmittedSurveys();
        });
    }

    window.addEventListener('storage', (event) => {
        if (event.key === FEEDBACK_SURVEY_STORAGE_KEY) {
            renderSubmittedSurveys();
        }
    });
}

document.addEventListener('DOMContentLoaded', initializeFeedback);
