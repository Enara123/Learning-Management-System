# Learning Management System (MERN)

A full-stack **Learning Management System** built with **MongoDB**, **Express.js**, **React 18**, and **Node.js**—featuring dedicated **Lecturer** and **Student** portals, complexity-tagged quiz banks, batch-based student onboarding, Chart.js performance analytics, and printable PDF student reports.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![React 18](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-4-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-47A248?logo=mongodb&logoColor=white)
![Material UI](https://img.shields.io/badge/Material%20UI-5-007FFF?logo=mui&logoColor=white)
![Chart.js](https://img.shields.io/badge/Chart.js-4-FF6384?logo=chartdotjs&logoColor=white)

---

## Overview

This platform streamlines course administration, automated quiz delivery, and student progress evaluation for university/college batches:

- **Lecturer Portal:** Create and manage course modules, build complexity-tagged multiple-choice question banks (levels 1–5), schedule timed assessments, assign modules to specific student batches, visualize score vs. complexity trends with **Chart.js** line and pie charts, and export graded **PDF student reports** (`jsPDF` / `html2pdf.js`).
- **Student Portal:** Log in with batch-issued credentials (with `bcrypt`-hashed password updates), browse enrolled modules, attempt randomized 10-question quizzes that automatically exclude previously answered questions, and review personal quiz history.

---

## Architecture & Workflows

### System Architecture

![Learning Management System MERN Architecture](docs/images/architecture.png)

### Dual-Role User Workflows

![Dual-Role User Workflows](docs/images/user-workflows.png)

---

## UI Screenshots

### Student Strong-vs-Weak Profile & Radar Chart
![Student Strong vs Weak Analytics](docs/images/student-analytics.png)

### Post-Quiz Improvement Proof & Topic Mastery Deltas
![Adaptive Quiz Results and Improvement Proof](docs/images/adaptive-quiz-results.png)

### Student Dashboard (Weak-Side Alerts & Progress)
![Student Dashboard](docs/images/student-dashboard.png)

### Lecturer Cohort Skill-Gap Heatmap & Risk Ranking
![Lecturer Cohort Skill-Gap Heatmap](docs/images/lecturer-heatmap.png)

### Lecturer Dashboard (Live Risk, Pass Rates & Normalized Gain)
![Lecturer Dashboard](docs/images/lecturer-dashboard.png)

---

## How the Adaptive Learning Loop Works

1. **Diagnostic Baseline (`mode=diagnostic`):** Samples questions evenly across all module topics to establish each student's initial baseline mastery per skill.
2. **Strong-vs-Weak Profiling (`StudentSkillState`):** After every submission (`POST /api/quiz/submit`), the backend grades answers securely and updates **Bayesian Knowledge Tracing (BKT)** mastery probabilities, **3PL Item Response Theory (IRT)** ability estimates ($\theta$), and **response fluency** (`fluent`, `fragile`, `careless`, `gap`), classifying topics into **Strong**, **Developing**, and **Weak**.
3. **Weak-Side Remediation (`mode=remediate`):** Targets ~70% weak-topic questions matched to the student's IRT ability, ~20% previously missed items, and ~10% strong-topic reinforcement.
4. **Spaced Retest & Proof of Improvement (`mode=retest`):** Uses **FSRS-inspired spaced repetition** (`stability`, `dueDate`) to schedule retests with unseen questions in weak topics and quantifies genuine improvement via **Hake's normalized learning gain**:
   $$g = \frac{\text{Current Mastery} - \text{Baseline Mastery}}{1 - \text{Baseline Mastery}}$$

---

## Key Features

- **Role-Based Portals:** Single login screen routes `L*` usernames to the **Lecturer Dashboard** and batch IDs (e.g., `DSE23.3F-001`) to the **Student Dashboard**.
- **Batch Student Provisioning:** Automatically generates sequential student IDs and random initial passwords per batch (`POST /api/student/save`), with secure password rotation via `bcrypt`.
- **Complexity-Tagged Question Bank:** Lecturers can add, edit, delete, hide, or unhide questions and assessments per module, and control access per student batch.
- **Unseen Randomized Quizzes:** Students receive up to 10 randomized questions they have not previously answered in that module.
- **Analytics & Automated Grading:** Computes per-student accuracy, attempt counts, highest/lowest scores, complexity breakdowns, rankings, and letter grades (`A` &ge; 75%, `B` &ge; 60%, `C` &ge; 40%, `D` &ge; 30%, `F` &lt; 30%).
- **Predictive Strong-vs-Weak Analytics & Weak-Side Retesting:** Tracks per-topic mastery using Bayesian Knowledge Tracing (BKT), 3PL Item Response Theory (IRT) ability estimation, response fluency, and FSRS-inspired spaced repetition (`StudentSkillState`). Students take a **Diagnostic Baseline Quiz**, drill weak topics via **Targeted Remediation**, verify improvement with **Weak-Side Retests** (measured by Hake's normalized learning gain $g$), and view **Baseline vs. Current Radar Charts**; lecturers inspect a **Cohort Skill-Gap Heatmap** and live at-risk forecasts.
- **PDF Report Generation:** Export formatted student performance tables, risk levels, strong/weak topics, and normalized learning gains directly from the Lecturer portal.

---

## Getting Started

### Prerequisites

- **Node.js** 18+ and **npm**
- **MongoDB** (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or local MongoDB instance)

### 1. Clone the Repository

```bash
git clone https://github.com/Ockersz/LearningManagement.git
cd LearningManagement
```

### 2. Configure & Run the Backend (`backend/`)

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` and set your MongoDB connection string:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>?retryWrites=true&w=majority
PORT=5000
```

Install dependencies and start the API server:

```bash
npm install
npm run dev    # Uses nodemon for hot reload (or: npm start)
```

Verify the server is running by visiting `http://localhost:5000/api/health`.

### 3. Configure & Run the Frontend (`frontend/`)

Open a second terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm start    # Starts Vite dev server (or: npm run dev)
```

The React (Vite) app will open at `http://localhost:3000` and connect to `VITE_API_URL` (`http://localhost:5000/api` by default).

### 4. Seed Initial Accounts (Optional)

You can use [`backend/request.rest`](backend/request.rest) with the VS Code REST Client extension (or Postman/cURL) to create your first Lecturer account (`POST /api/lecturer/save` with a username starting with `L`, e.g. `L_admin`) and Student batch (`POST /api/student/save`).

### 5. Run Backend Unit Tests

```bash
cd backend
npm test
```

---

## REST API Reference

All routes are mounted under `/api` in [`backend/Server.js`](backend/Server.js):

| Group | Method & Endpoint | Description |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Server health & MongoDB connection state |
| **Lecturers** | `GET /api/lecturer` | List lecturers (password hashes excluded) |
| | `POST /api/lecturer/save` | Create lecturer with `bcrypt`-hashed password |
| | `PUT /api/lecturer/update/:id` | Update lecturer profile (optional password re-hash) |
| | `DELETE /api/lecturer/delete/:id` | Delete lecturer |
| | `POST /api/lecturer/login` | Authenticate lecturer (`L*` username) |
| **Students** | `GET /api/student` · `GET /api/student/batch/all` | List students or distinct batch prefixes |
| | `GET /api/student/batch` | Filter students by batch prefix |
| | `POST /api/student/save` | Bulk-generate student accounts for a batch |
| | `PUT /api/student/change-password` | Update student password (`bcrypt`-hashed) |
| | `POST /api/student/login` | Authenticate student by `studentId` |
| **Modules** | `GET /api/getmodules` · `GET /api/getmodule/:id` | List modules or fetch a single module |
| | `POST /api/savemodule` · `PUT /api/updatemodule/:id` · `DELETE /api/deletemodule/:id` | Create, update, or remove modules |
| | `PUT /api/module/:id/addquestion` *(+ update / delete / hide / unhide)* | Manage topic-tagged module quiz question bank |
| | `GET /api/module/:moduleId/getquestions/:studentId` | Fetch up to 10 randomized unseen quiz questions |
| | `GET /api/module/:moduleId/adaptive-quiz/:studentId` | Adaptive question selection (`mode=diagnostic\|standard\|remediate\|retest`) |
| | `PUT /api/module/:id/addassessment` *(+ update / delete / hide / unhide)* | Manage scheduled module assessments |
| | `PUT /api/module/:id/batch/save` | Grant a student batch access to a module |
| **Quizzes & Analytics** | `GET /api/quiz` · `POST /api/quiz/save` | List or record quiz attempts & answered IDs |
| | `POST /api/quiz/submit` | Server-side quiz grading, BKT/IRT/FSRS skill updates & topic deltas |
| | `GET /api/quiz/get/:studentId/:moduleId` | Fetch a student's attempts for a module |
| | `GET /api/quiz/getmarks/:moduleId` | Ranked performance, risk levels, predicted scores & complexity stats |
| | `GET /api/analytics/student/:studentId/module/:moduleId` | Per-topic strong/weak mastery, baseline vs. current & learning gain |
| | `GET /api/analytics/student/:studentId/overview` | Live student dashboard mastery & weak-topic retest summary |
| | `GET /api/analytics/module/:moduleId/cohort` | Lecturer cohort skill-gap heatmap & risk breakdown |
| | `GET /api/analytics/lecturer/overview` | Live lecturer dashboard risk distribution & module pass rates |
| **Users** | `GET /api/getuser` · `POST /api/saveuser` · `POST /api/login` · `PUT /api/updateuser/:id` · `DELETE /api/deleteuser/:id` | General user account management |

---

## Why This Was Built

This project was developed as a collaborative full-stack MERN application to explore how modern web engineering can improve academic assessment workflows—combining batch student provisioning, complexity-aware quiz banks, real-time visual performance analytics (score vs. question complexity), and one-click PDF reporting in a clean Material UI interface.

---

## Project Structure

```text
LearningManagement/
├── backend/
│   ├── controllers/        # Express route handlers (Analytics, Lecturer, Module, Quiz, Student, User)
│   ├── models/             # Mongoose schemas (incl. StudentSkillStateModel)
│   ├── routes/             # Express routers mounted under /api
│   ├── services/           # Psychometric & adaptive engine (BKT, 3PL IRT, FSRS, gain)
│   ├── tests/              # Node test runner unit tests (adaptiveEngine.test.js)
│   ├── .env.example        # Environment template (copy to .env)
│   ├── package.json
│   ├── request.rest        # Sample HTTP requests for local testing
│   └── Server.js           # Express + MongoDB entry point
├── docs/
│   └── images/
│       ├── adaptive-quiz-results.png
│       ├── architecture.png
│       ├── lecturer-dashboard.png
│       ├── lecturer-heatmap.png
│       ├── student-analytics.png
│       ├── student-dashboard.png
│       └── user-workflows.png
├── frontend/
│   ├── index.html          # Vite HTML entry point
│   ├── public/             # Static icons & manifest
│   ├── src/
│   │   ├── components/     # Reusable MUI cards, sidebars, date pickers, quiz fields
│   │   ├── icons/          # Dashboard & module icons
│   │   ├── scenes/
│   │   │   ├── lecDashboard/  # Live lecturer dashboard & cohort report views
│   │   │   ├── modules/       # Module, quiz, assessment, heatmap & PDF report views
│   │   │   ├── student/       # Student dashboard, courses, radar analytics & quiz runner
│   │   │   └── Login.js
│   │   ├── utils/
│   │   │   └── constant.js    # Configurable Vite API base URL (VITE_API_URL)
│   │   └── App.js
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js      # Vite configuration with JSX-in-.js support
├── .editorconfig
├── .gitignore
├── LICENSE
└── README.md
```

---

## Security Notes

- Environment files (`.env`, `backend/.env`, `frontend/.env`) are excluded via [`.gitignore`](.gitignore); only `.env.example` templates are tracked.
- Passwords are hashed with `bcrypt` (10 salt rounds) and omitted from `GET /api/lecturer` and `GET /api/getuser` responses.
- For production deployments, consider adding JWT/cookie session middleware to protect mutating API routes and restricting CORS origins in [`backend/Server.js`](backend/Server.js).

---

## Contributing

Contributions, bug fixes, and feature enhancements are welcome! Feel free to open an issue or submit a pull request.

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
