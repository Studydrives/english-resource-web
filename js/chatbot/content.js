export const CHATBOT_CONFIG = Object.freeze({
    storageKey: 'huflit_chatbot_position',
    maxSuggestions: 4,
    typingDelay: 420,
    edgeGap: 12,
    dragThreshold: 5,
    panelWidth: 380,
    mobileBreakpoint: 520
});

export const CHATBOT_SUGGESTIONS = [
    'Tôi muốn tìm tài liệu tiếng Anh.',
    'Có tài liệu dành cho người mới bắt đầu không?',
    'Tôi muốn luyện Listening và phát âm.',
    'Gợi ý tài liệu Grammar và Vocabulary.',
    'Tôi muốn làm bài Quiz.',
    'Có tài liệu IELTS hoặc TOEIC không?'
];

export const CHATBOT_INTENTS = [
    {
        id: 'grammar',
        keywords: ['grammar', 'ngu phap', 'tense', 'thì', 'sentence', 'verb', 'clause'],
        terms: ['grammar', 'syntax', 'sentence', 'linguistics', 'writing']
    },
    {
        id: 'vocabulary',
        keywords: ['vocabulary', 'tu vung', 'word', 'lexical', 'collocation'],
        terms: ['vocabulary', 'lexical', 'word', 'terminology', 'business']
    },
    {
        id: 'listening',
        keywords: ['listening', 'nghe', 'pronunciation', 'phat am', 'phonetic', 'phonology'],
        terms: ['listening', 'pronunciation', 'phonetics', 'phonology']
    },
    {
        id: 'speaking',
        keywords: ['speaking', 'noi', 'giao tiep', 'communication', 'presentation'],
        terms: ['speaking', 'communication', 'presentation', 'ielts']
    },
    {
        id: 'reading',
        keywords: ['reading', 'doc hieu', 'doc tai lieu', 'comprehension'],
        terms: ['reading', 'comprehension', 'academic']
    },
    {
        id: 'writing',
        keywords: ['writing', 'viet', 'essay', 'email', 'report'],
        terms: ['writing', 'essay', 'email', 'report', 'academic']
    },
    {
        id: 'ielts',
        keywords: ['ielts'],
        terms: ['ielts']
    },
    {
        id: 'toeic',
        keywords: ['toeic'],
        terms: ['toeic']
    },
    {
        id: 'business',
        keywords: ['business', 'kinh doanh', 'cong viec', 'thuong mai', 'workplace'],
        terms: ['business', 'corporate', 'workplace', 'finance', 'customer']
    }
];

export function normalizeChatText(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .toLowerCase()
        .trim();
}

export function getChatbotReply(message) {
    const text = normalizeChatText(message);

    if (/^(hi|hello|hey|xin chao|chao|helo)\b/.test(text)) {
        return {
            text: 'Xin chào! Mình là HUFLIT Learning Robot. Bạn muốn tìm tài liệu hay luyện tập nội dung nào hôm nay?',
            showSuggestions: true
        };
    }

    if (/\b(quiz|kiem tra|test|trac nghiem|bai thi)\b/.test(text)) {
        return {
            text: 'Website hiện có bài Quiz gồm 5 câu hỏi. Bạn có thể mở trang Quiz để bắt đầu luyện tập.',
            action: {
                label: 'Mở trang Quiz',
                callback: () => {
                    if (typeof switchPage === 'function') switchPage('quiz');
                }
            }
        };
    }

    if (/\b(resource|tai lieu|document|hoc tieng anh|grammar|vocabulary|listening|speaking|reading|writing|ielts|toeic|pronunciation)\b/.test(text)) {
        return {
            text: 'Mình đã đối chiếu câu hỏi với kho tài liệu hiện có và chọn một số nội dung liên quan.',
            showResources: true
        };
    }

    if (/\b(cam on|thank|thanks)\b/.test(text)) {
        return {
            text: 'Rất vui được hỗ trợ bạn. Chúc bạn học tập hiệu quả!'
        };
    }

    if (/\b(ban la ai|who are you|robot)\b/.test(text)) {
        return {
            text: 'Mình là HUFLIT Learning Robot, trợ lý tra cứu tài liệu và hướng dẫn sử dụng các chức năng hiện có trên website.'
        };
    }

    if (/\b(help|giup|huong dan|co the lam gi)\b/.test(text)) {
        return {
            text: 'Mình có thể gợi ý tài liệu theo chủ đề, mở trang Quiz và hướng dẫn bạn tìm nội dung trong website.',
            showSuggestions: true
        };
    }

    if (/\b(home|trang chu)\b/.test(text)) {
        return {
            text: 'Bạn có thể quay lại trang chủ để xem giới thiệu và các lối tắt đến kho tài liệu, Quiz.',
            action: {
                label: 'Về trang chủ',
                callback: () => {
                    if (typeof switchPage === 'function') switchPage('home');
                }
            }
        };
    }

    return {
        text: 'Mình chưa xác định được chủ đề bạn muốn hỏi. Hãy thử nêu tên kỹ năng hoặc chức năng, ví dụ Grammar, Listening, IELTS, tài liệu hoặc Quiz.',
        showSuggestions: true
    };
}
