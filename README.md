# HUFLIT English Learning Hub

A bilingual English learning platform that brings together study materials, interactive quizzes, document viewing, and learning support tools for students.

## Features

- **Bilingual Study Materials:** 25 learning resources in Vietnamese and English.
- **Search and Filtering:** Find resources by keyword and category.
- **Document Viewer:** Read learning materials directly on the website.
- **Interactive Quiz:** Five-question knowledge checks.
- **Learning Assistant:** Chatbot for learning-related questions.
- **Feedback and Survey:** Submit feedback and participate in user experience surveys.
- **Cosmic Easter Egg:** An interactive Three.js experience with three randomly selected scenes: Solar System, Spiral Galaxy, and Black Hole.
- **Responsive Interface:** Layouts for desktop, tablet, and mobile devices.

## Technologies

- HTML5, CSS3, JavaScript
- Three.js 0.180.0 (loaded on demand)
- Tailwind CSS
- Font Awesome
- Google Fonts

## Project Structure

```text
english-resource-web/
├── .github/
│   └── workflows/
│       └── compile-survey.yml
├── css/
│   ├── base.css
│   ├── pages/
│   │   └── home.css
│   ├── layout.css
│   ├── responsive.css
│   ├── components.css
│   ├── chatbot.css
│   ├── sections.css
│   ├── easter-egg.css
│   └── easter-eggs/
│       ├── effects.css
│       ├── solar-system.css
│       ├── galaxy.css
│       ├── responsive.css
│       └── controls.css
├── js/
│   ├── main.js
│   ├── resources.js
│   ├── search.js
│   ├── document-viewer.js
│   ├── quiz.js
│   ├── survey.js
│   ├── feedback.js
│   ├── chatbot.js
│   └── easter-egg.js
├── submissions/
├── index.html
├── README.md
└── survey-report.md
```

### Stylesheet organization

The page loads the modular stylesheets listed in `index.html`. The cosmic experience styles are grouped behind `css/easter-egg.css`, which imports shared effects, scene-specific Solar System and Galaxy styles, responsive rules, and controls.

The old standalone `css/style.css` stylesheet is not loaded by the application; it has been removed rather than kept as a misleading alternate source of styles.

## Getting Started

1. Clone the repository:

   ```bash
   git clone https://github.com/Thang4869/english-resource-web.git
   cd english-resource-web
   ```

2. Open `index.html` in a browser, or use the Live Server extension in Visual Studio Code.

An active Internet connection is required for external CDN resources, Google Fonts, and the on-demand Three.js module.

## Project Goal

To provide students with a convenient bilingual environment for accessing learning materials, practicing English, and sharing feedback.

---

**HUFLIT English Learning Hub**  
*Learn. Practice. Improve.*
