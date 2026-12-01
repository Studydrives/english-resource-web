'use strict';

/**
 * HUFLIT English Hub
 * Renders curated learner stories and feedback submitted in this browser.
 */

const FEEDBACK_SURVEY_STORAGE_KEY = 'huflit_english_hub_surveys';

const FEATURED_FEEDBACK = [
    {
        "name": "Trần Minh Quân",
        "year": "Sinh viên Năm 3",
        "major": "Ngôn ngữ Anh",
        "stars": 5,
        "comment": "Web tối giản đỉnh chóp lun, tìm tài liệu Business English ôn thi cuối kỳ phê lòi :v",
        "date": "Hôm qua"
    },
    {
        "name": "Lê Hoàng Yến",
        "year": "Sinh viên Năm 2",
        "major": "Quản trị KD",
        "stars": 4,
        "comment": "Kho tài liệu phong phú vãi, phần Quiz 5 câu hay phết. Mong web add thêm audio nghe nha.",
        "date": "2 ngày trước"
    },
    {
        "name": "Nguyễn Hải Nam",
        "year": "Sinh viên Năm 4",
        "major": "Hệ thống thông tin",
        "stars": 5,
        "comment": "Giao diện mượt, search gợi ý nhanh gọn. Thích nhất khoản k cần tải file rườm rà click đọc lun.",
        "date": "3 ngày trước"
    },
    {
        "name": "Phạm Quỳnh Chi",
        "year": "Sinh viên Năm 1",
        "major": "Kế toán - Kiểm toán",
        "stars": 5,
        "comment": "Mới vô trường k biết kiếm tài liệu đâu, may ô giới thiệu web này. Quá ổn áp cho sv năm 1!",
        "date": "3 ngày trước"
    },
    {
        "name": "Đặng Tuấn Kiệt",
        "year": "Sinh viên Năm 3",
        "major": "Ngôn ngữ Anh",
        "stars": 4,
        "comment": "Font chữ đẹp, màu đen trắng nhìn sang kiểu Studocu. Tốc độ load web nhanh ko bị lag.",
        "date": "4 ngày trước"
    },
    {
        "name": "Vũ Thị Thảo",
        "year": "Sinh viên Năm 2",
        "major": "Marketing",
        "stars": 5,
        "comment": "Tài liệu marketing case study đọc cuốn cực. Cho web 10 điểm k nhưng nhé hahaha.",
        "date": "5 ngày trước"
    },
    {
        "name": "Hoàng Văn Long",
        "year": "Sinh viên Năm 4",
        "major": "Tài chính Ngân hàng",
        "stars": 4,
        "comment": "Nhiều từ vựng chuyên ngành khá chuẩn. Cần bổ sung thêm đề thi mẫu các năm trc nữa là hoàn hảo.",
        "date": "5 ngày trước"
    },
    {
        "name": "Bùi Ngọc Mai",
        "year": "Sinh viên Năm 1",
        "major": "Quản trị Khách sạn",
        "stars": 5,
        "comment": "Giao diện tối giản xịn xò quá chời. Bot robot chat cute phô mai que nữa chứ :3",
        "date": "6 ngày trước"
    },
    {
        "name": "Ngô Quang Huy",
        "year": "Sinh viên Năm 3",
        "major": "Luật Thương mại",
        "stars": 5,
        "comment": "Đọc phần Supply Chain với Incoterms 2020 thấy tóm tắt ngắn gọn dễ hiểu vãi.",
        "date": "1 tuần trước"
    },
    {
        "name": "Lý Gia Hân",
        "year": "Sinh viên Năm 2",
        "major": "Ngôn ngữ Anh",
        "stars": 4,
        "comment": "Nói chung là ưng cái bụng, lướt mượt mà, tài liệu không bịa đặt lung tung.",
        "date": "1 tuần trước"
    },
    {
        "name": "Phạm Gia Bảo",
        "year": "Sinh viên Năm 3",
        "major": "Ngôn ngữ Anh",
        "stars": 5,
        "comment": "Điểm mình đánh giá cao là cách trình bày thuật ngữ theo từng chủ đề. Phần giải thích tiếng Việt giúp mình hiểu ý trước, sau đó đối chiếu tiếng Anh nên ghi nhớ và vận dụng dễ hơn.",
        "date": "Hôm nay"
    },
    {
        "name": "Nguyễn Khánh Linh",
        "year": "Sinh viên Năm 2",
        "major": "Marketing",
        "stars": 5,
        "comment": "Các tài liệu về Marketing Mix và hành vi người tiêu dùng được hệ thống khá rõ. Mình có thể dùng để ôn nhanh trước buổi học mà không phải mở quá nhiều nguồn khác nhau.",
        "date": "Hôm qua"
    },
    {
        "name": "Trần Quốc Huy",
        "year": "Sinh viên Năm 4",
        "major": "Công nghệ thông tin",
        "stars": 5,
        "comment": "Giao diện nhẹ, bố cục dễ theo dõi và thao tác tìm kiếm khá trực quan. Mình thường mở tài liệu trên laptop để tra thuật ngữ chuyên ngành trong lúc làm bài tập.",
        "date": "2 ngày trước"
    },
    {
        "name": "Võ Minh Anh",
        "year": "Sinh viên Năm 1",
        "major": "Ngôn ngữ Trung Quốc",
        "stars": 4,
        "comment": "Với sinh viên năm nhất, phần tài liệu song ngữ khá hữu ích vì nội dung được chia thành từng mục nhỏ. Mình mong sau này có thêm phần luyện nghe để việc học cân bằng hơn.",
        "date": "3 ngày trước"
    },
    {
        "name": "Lê Phương Thảo",
        "year": "Sinh viên Năm 3",
        "major": "Quản trị kinh doanh",
        "stars": 5,
        "comment": "Mình thích cách các khái niệm kinh doanh được đặt trong ngữ cảnh cụ thể thay vì chỉ liệt kê từ vựng. Nhờ vậy, việc đọc case study và ghi chú trên lớp thuận tiện hơn.",
        "date": "4 ngày trước"
    },
    {
        "name": "Đỗ Hoàng Nam",
        "year": "Sinh viên Năm 2",
        "major": "Kinh doanh quốc tế",
        "stars": 5,
        "comment": "Nhóm nội dung về thương mại quốc tế và logistics có tính ứng dụng tốt. Các thuật ngữ được giải thích ngắn gọn, đủ trọng tâm để mình tra cứu khi chuẩn bị thuyết trình.",
        "date": "5 ngày trước"
    },
    {
        "name": "Nguyễn Ngọc Trâm",
        "year": "Sinh viên Năm 4",
        "major": "Tài chính - Ngân hàng",
        "stars": 5,
        "comment": "Phần thuật ngữ tài chính được sắp xếp mạch lạc, đặc biệt là các cặp khái niệm dễ nhầm lẫn. Đây là nguồn tham khảo tiện lợi khi mình cần hệ thống lại kiến thức trước kỳ thi.",
        "date": "6 ngày trước"
    },
    {
        "name": "Bùi Nhật Minh",
        "year": "Sinh viên Năm 3",
        "major": "Quản trị khách sạn",
        "stars": 4,
        "comment": "Nội dung có cấu trúc rõ và không quá nặng chữ. Mình có thể đọc nhanh các tình huống giao tiếp dịch vụ, sau đó ghi lại những cụm từ phù hợp để dùng trong thực hành.",
        "date": "1 tuần trước"
    },
    {
        "name": "Phan Thu Hà",
        "year": "Sinh viên Năm 2",
        "major": "Ngôn ngữ Hàn Quốc",
        "stars": 5,
        "comment": "Cách kết hợp phần giải nghĩa, ví dụ và câu hỏi tự kiểm tra khiến việc ôn tập chủ động hơn. Mình hy vọng thư viện sẽ tiếp tục được mở rộng với nhiều chủ đề học thuật mới.",
        "date": "1 tuần trước"
    },
    {
        "name": "Đặng Đức Anh",
        "year": "Sinh viên Năm 4",
        "major": "Luật kinh tế",
        "stars": 5,
        "comment": "Mình đánh giá cao những nội dung có thuật ngữ đặt trong bối cảnh thực tế. Cách trình bày cô đọng giúp tiết kiệm thời gian tra cứu, nhất là khi cần chuẩn bị nội dung bằng tiếng Anh.",
        "date": "8 ngày trước"
    },
    {
        "name": "Lý Bảo Châu",
        "year": "Sinh viên Năm 1",
        "major": "Ngôn ngữ Nhật Bản",
        "stars": 4,
        "comment": "Bố cục thân thiện và các phần học được chia khá hợp lý. Mình thường dùng tài liệu để làm quen với cách diễn đạt học thuật tiếng Anh, rất phù hợp để bắt đầu từ những chủ đề cơ bản.",
        "date": "9 ngày trước"
    },
    {
        "name": "Hoàng Minh Khang",
        "year": "Sinh viên Năm 3",
        "major": "Marketing",
        "stars": 5,
        "comment": "Các ví dụ liên quan đến chiến lược và hành vi khách hàng giúp mình kết nối kiến thức tiếng Anh với môn chuyên ngành. Phần tìm kiếm cũng hỗ trợ tốt khi cần xem lại một thuật ngữ cụ thể.",
        "date": "10 ngày trước"
    },
    {
        "name": "Trương Mỹ Duyên",
        "year": "Sinh viên Năm 2",
        "major": "Quan hệ quốc tế",
        "stars": 5,
        "comment": "Mình thích trải nghiệm đọc song ngữ vì có thể kiểm tra cách diễn đạt mà không bị ngắt quãng quá nhiều. Nội dung được trình bày gọn gàng, phù hợp cho cả việc tự học lẫn chuẩn bị bài.",
        "date": "11 ngày trước"
    },
    {
        "name": "Đinh Tuấn Phong",
        "year": "Sinh viên Năm 4",
        "major": "Kế toán",
        "stars": 4,
        "comment": "Những chủ đề về báo cáo tài chính và dòng tiền được diễn giải dễ tiếp cận. Nếu bổ sung thêm bài tập tình huống có đáp án giải thích thì nền tảng sẽ hỗ trợ ôn tập chuyên sâu hơn nữa.",
        "date": "12 ngày trước"
    },
    {
        "name": "Mai Anh Thư",
        "year": "Sinh viên Năm 1",
        "major": "Truyền thông đa phương tiện",
        "stars": 5,
        "comment": "Trải nghiệm tổng thể khá chỉn chu, từ cách phân nhóm nội dung đến giao diện đọc tài liệu. Mình có thể nhanh chóng tìm được chủ đề cần học và quay lại tiếp tục mà không mất nhiều thời gian làm quen.",
        "date": "2 tuần trước"
    }
];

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
            (typeof survey.rating === 'string' || (
                typeof survey.rating === 'number' &&
                Number.isFinite(survey.rating) &&
                survey.rating >= 1 &&
                survey.rating <= 5
            )) &&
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

function createRatingStars(rating) {
    const stars = document.createElement('div');
    const score = Math.min(5, Math.max(0, Number(rating) || 0));

    stars.className = 'feedback-stars flex items-center gap-1 text-amber-400 text-xs';
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', `${score} trên 5 sao`);

    for (let index = 0; index < score; index += 1) {
        const star = document.createElement('i');
        star.className = 'fa-solid fa-star';
        star.setAttribute('aria-hidden', 'true');
        stars.appendChild(star);
    }

    return stars;
}

function createFeaturedFeedbackCard(feedback) {
    const card = document.createElement('article');

    card.className =
        'feedback-card feedback-card-featured border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm flex flex-col';

    const header = document.createElement('div');
    header.className = 'feedback-card-header flex items-start justify-between gap-3 mb-4';

    const identity = document.createElement('div');
    identity.className = 'feedback-featured-identity min-w-0';

    const name = document.createElement('h4');
    name.className = 'feedback-author font-semibold text-sm text-neutral-900';
    name.textContent = feedback.name;

    const details = document.createElement('p');
    details.className = 'feedback-author-details text-xs text-neutral-500 mt-1';
    details.textContent = `${feedback.year} · ${feedback.major}`;

    identity.append(name, details);

    const date = document.createElement('time');
    date.className = 'feedback-date text-xs text-neutral-400 shrink-0';
    date.textContent = feedback.date;

    header.append(identity, date);

    const comment = document.createElement('p');
    comment.className =
        'feedback-comment text-sm text-neutral-700 leading-relaxed whitespace-pre-wrap';
    comment.textContent = feedback.comment;

    card.append(header, createRatingStars(feedback.stars), comment);

    return card;
}

function createSubmittedFeedbackCard(survey) {
    const card = document.createElement('article');

    card.className =
        'feedback-card feedback-card-submitted border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm';

    const header = document.createElement('div');

    header.className =
        'feedback-card-header flex items-center justify-between gap-3 mb-4';

    const date = document.createElement('time');

    date.className = 'feedback-date text-xs text-neutral-400';
    date.textContent = formatSurveyDate(survey.timestamp);

    if (survey.timestamp) {
        date.dateTime = survey.timestamp;
    }

    header.append(date);

    const comment = document.createElement('p');

    comment.className =
        'feedback-comment text-sm text-neutral-700 leading-relaxed whitespace-pre-wrap';

    comment.textContent = survey.comments;

    const rating = Number(survey.rating) || (
        survey.rating === 'Rất tốt' ? 5 :
        survey.rating === 'Bình thường' ? 3 :
        survey.rating === 'Cần cải thiện' ? 1 : 0
    );

    const author = survey.author && typeof survey.author.name === 'string'
        ? document.createElement('div')
        : null;

    if (author) {
        author.className = 'feedback-submitted-author mb-3';

        const authorName = document.createElement('p');
        authorName.className = 'font-semibold text-sm text-neutral-900';
        authorName.textContent = survey.author.name;

        const authorDetails = document.createElement('p');
        authorDetails.className = 'text-xs text-neutral-500 mt-1';
        authorDetails.textContent = [
            survey.author.major,
            survey.author.year
        ].filter(Boolean).join(' · ');

        author.append(authorName, authorDetails);
    }

    if (author) {
        card.append(header, author, createRatingStars(rating), comment);
    } else {
        card.append(header, createRatingStars(rating), comment);
    }

    return card;
}

function renderSubmittedSurveys() {
    const list = document.getElementById('feedbackList');

    if (!list) {
        console.warn('[Feedback] Feedback list element not found.');
        return;
    }

    list.replaceChildren();

    const surveys = getSubmittedSurveys().sort((a, b) => (
        new Date(b.timestamp || 0).getTime() -
        new Date(a.timestamp || 0).getTime()
    ));

    const fragment = document.createDocumentFragment();

    surveys.forEach((survey) => {
        fragment.appendChild(createSubmittedFeedbackCard(survey));
    });

    FEATURED_FEEDBACK.forEach((entry) => {
        fragment.appendChild(createFeaturedFeedbackCard(entry));
    });

    if (!surveys.length && !FEATURED_FEEDBACK.length) {
        fragment.appendChild(createEmptyFeedbackMessage());
    }

    list.appendChild(fragment);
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
