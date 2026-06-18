# Text-to-Learn — Complete Project Documentation

> **Text-to-Learn** is a full-stack web application that turns any topic (e.g. "Intro to React Hooks") into a structured online course with modules, lessons, quizzes, code examples, and YouTube videos — powered by AI.

This README is written so that **someone with no prior experience in Node.js or React** can understand what the project does, how it is organized, and how to run it locally.

---

## Table of Contents

1. [What does this app do?](#1-what-does-this-app-do)
2. [Beginner glossary](#2-beginner-glossary)
3. [Big picture — how everything connects](#3-big-picture--how-everything-connects)
4. [Technology stack](#4-technology-stack)
5. [Repository layout](#5-repository-layout)
6. [Frontend (`client/`) — detailed walkthrough](#6-frontend-client--detailed-walkthrough)
7. [Backend (`server/`) — detailed walkthrough](#7-backend-server--detailed-walkthrough)
8. [Database structure](#8-database-structure)
9. [How data flows — step by step](#9-how-data-flows--step-by-step)
10. [Environment variables explained](#10-environment-variables-explained)
11. [Prerequisites — what to install](#11-prerequisites--what-to-install)
12. [Step-by-step setup from scratch](#12-step-by-step-setup-from-scratch)
13. [How to run the project](#13-how-to-run-the-project)
14. [API reference](#14-api-reference)
15. [Deployment overview](#15-deployment-overview)
16. [Troubleshooting](#16-troubleshooting)
17. [Roadmap — what is done vs planned](#17-roadmap--what-is-done-vs-planned)

---

## 1. What does this app do?

### For end users

1. **Sign up / log in** with email and password.
2. **Enter a topic** on the home page (e.g. "Basics of Machine Learning").
3. The app **generates a course outline** using AI (title, description, modules, lesson titles).
4. The user **opens lessons** — each lesson's full content is generated on demand (text, code, MCQs, video).
5. **Courses are saved** in the database and appear on the home page when the user logs back in.

### For developers

The project is split into two apps in one repository (**monorepo**):

| Part | Folder | Runs on | Purpose |
|------|--------|---------|---------|
| **Frontend** | `client/` | Browser (port 5173) | What the user sees and clicks |
| **Backend** | `server/` | Your computer / cloud (port 5100) | Business logic, AI calls, database |

They talk to each other over **HTTP** (the backend exposes a **REST API**).

---

## 2. Beginner glossary

| Term | Simple explanation |
|------|-------------------|
| **Node.js** | Lets you run JavaScript on your computer (outside the browser). Powers the backend. |
| **npm** | Node's package manager — downloads libraries (called **dependencies**) listed in `package.json`. |
| **React** | A JavaScript library for building interactive user interfaces with reusable **components**. |
| **Vite** | A fast tool that bundles the React app and provides a dev server with hot reload. |
| **Express** | A minimal web framework for Node.js — handles HTTP routes like `GET /api/courses`. |
| **MongoDB** | A document database — stores data as JSON-like **documents** (courses, users, lessons). |
| **Mongoose** | A library that defines **schemas** (structure) for MongoDB documents in Node.js. |
| **API** | Application Programming Interface — the backend's list of URLs the frontend can call. |
| **REST API** | APIs that use HTTP methods: `GET` (read), `POST` (create), etc. |
| **JWT** | JSON Web Token — a signed string proving the user is logged in, sent on each API request. |
| **CORS** | Cross-Origin Resource Sharing — browser security; the server must allow requests from the frontend URL. |
| **`.env` file** | Stores secret configuration (API keys, database URL) — **never commit to Git**. |
| **Component** | A reusable piece of UI in React (e.g. a button, a form, a lesson block). |
| **Route** | A URL path in the app (e.g. `/courses/123`) mapped to a page component. |

---

## 3. Big picture — how everything connects

```mermaid
flowchart TB
  subgraph browser [Browser - localhost:5173]
    ReactApp[React App]
    AuthContext[JWT in localStorage]
  end

  subgraph server [Node Server - localhost:5100]
    Express[Express API]
    AuthMW[JWT Middleware]
    CourseSvc[Course Service]
    LLMSvc[OpenRouter AI]
    YTSvc[YouTube API]
  end

  subgraph external [External Services]
    MongoDB[(MongoDB Atlas)]
    OpenRouter[OpenRouter API]
    YouTube[YouTube Data API]
  end

  ReactApp -->|HTTP + Bearer token| Express
  AuthContext --> ReactApp
  Express --> AuthMW
  AuthMW --> CourseSvc
  CourseSvc --> MongoDB
  CourseSvc --> LLMSvc
  LLMSvc --> OpenRouter
  Express --> YTSvc
  YTSvc --> YouTube
```

**In plain English:**

- The **browser** shows the React UI.
- When you click "Generate Course", the frontend sends a request to the **Express server**.
- The server checks your **JWT token**, calls **OpenRouter** to generate content, saves results in **MongoDB**, and returns JSON to the frontend.
- When a lesson has a video block, the frontend asks the server to search **YouTube** and returns an embed URL.

---

## 4. Technology stack

| Layer | Technology | Why we use it |
|-------|------------|---------------|
| Frontend UI | **React 19** | Component-based, widely used |
| Build tool | **Vite** | Fast dev server and builds |
| UI styling | **Chakra UI v3** | Pre-built accessible components |
| Routing | **React Router v7** | Multiple pages without full reload |
| HTTP client | **Axios** | Easy API calls from the browser |
| Backend | **Express 4** | Simple, popular Node.js server |
| Database ODM | **Mongoose 8** | MongoDB schemas and queries |
| Auth | **JWT + bcrypt** | Email/password login, stateless tokens |
| AI | **OpenRouter** | Access to GPT and other models via one API |
| Videos | **YouTube Data API v3** | Search and embed educational videos |
| Deploy (planned) | **Vercel** (client) + **Render** (server) | Free tiers for hackathons |

---

## 5. Repository layout

```
hackathon/                          ← Project root (monorepo)
│
├── client/                         ← FRONTEND (everything the user sees)
│   ├── src/                        ← Source code (what you edit)
│   │   ├── main.jsx                ← App entry point — mounts React to the page
│   │   ├── App.jsx                 ← Layout shell (sidebar + page outlet)
│   │   ├── index.css               ← Global CSS
│   │   │
│   │   ├── pages/                  ← Full-screen views (one per URL)
│   │   │   ├── Home.jsx            ← / — course list + generate form
│   │   │   ├── Login.jsx           ← /login
│   │   │   ├── Signup.jsx          ← /signup
│   │   │   ├── CoursePage.jsx      ← /courses/:id — module/lesson list
│   │   │   └── LessonPage.jsx      ← /courses/.../lesson/... — lesson viewer
│   │   │
│   │   ├── components/             ← Reusable UI pieces
│   │   │   ├── PromptForm.jsx      ← "Generate Course" textarea + button
│   │   │   ├── SidebarNavigation.jsx
│   │   │   ├── ProtectedRoute.jsx  ← Redirects to /login if not authenticated
│   │   │   ├── LessonRenderer.jsx  ← Renders lesson content blocks
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── ErrorMessage.jsx
│   │   │   ├── blocks/             ← One component per lesson content type
│   │   │   │   ├── HeadingBlock.jsx
│   │   │   │   ├── ParagraphBlock.jsx
│   │   │   │   ├── CodeBlock.jsx
│   │   │   │   ├── VideoBlock.jsx  ← Fetches YouTube embed
│   │   │   │   └── MCQBlock.jsx    ← Interactive quiz
│   │   │   └── ui/
│   │   │       ├── provider.jsx    ← Chakra UI theme wrapper
│   │   │       └── toaster.jsx     ← Toast notifications
│   │   │
│   │   ├── context/
│   │   │   └── AuthContext.jsx     ← Login state + JWT storage
│   │   │
│   │   ├── hooks/
│   │   │   └── useApi.js           ← Authenticated API calls helper
│   │   │
│   │   └── utils/
│   │       └── api.js              ← Backend base URL constant
│   │
│   ├── public/                     ← Static files (favicon, etc.)
│   ├── dist/                       ← Production build output (generated)
│   ├── package.json                ← Frontend dependencies + scripts
│   ├── vite.config.js              ← Vite settings (port 5173)
│   ├── vercel.json                 ← Vercel deployment config
│   └── .env                        ← Frontend secrets (not in Git)
│
├── server/                         ← BACKEND (API + database + AI)
│   ├── server.js                   ← Entry point — starts Express
│   ├── package.json                ← Backend dependencies + scripts
│   ├── render.yaml                 ← Render deployment hints
│   ├── .env                        ← Backend secrets (not in Git)
│   │
│   ├── config/
│   │   └── db.js                   ← MongoDB connection
│   │
│   ├── models/                     ← Database document shapes (Mongoose)
│   │   ├── User.js
│   │   ├── Course.js
│   │   ├── Module.js
│   │   └── Lesson.js
│   │
│   ├── routes/
│   │   └── api.js                  ← Maps URLs to controller functions
│   │
│   ├── controllers/                ← Handle HTTP request/response
│   │   ├── authController.js       ← register, login, me
│   │   ├── courseController.js     ← courses + lessons
│   │   └── youtubeController.js    ← YouTube search
│   │
│   ├── services/                   ← Business logic (no HTTP details)
│   │   ├── courseService.js        ← Create/fetch courses in DB
│   │   ├── llmService.js           ← OpenRouter AI prompts
│   │   └── youtubeService.js       ← YouTube API + cache
│   │
│   ├── middlewares/
│   │   ├── auth.js                 ← Verifies JWT on protected routes
│   │   └── errorHandler.js         ← Catches errors, sends JSON response
│   │
│   └── utils/
│       └── jwt.js                  ← Sign and verify tokens
│
├── .github/workflows/ci.yml        ← Automated build checks on GitHub
├── .gitignore                      ← Files Git should ignore
├── .nvmrc                          ← Recommended Node version (24)
├── .env.example                    ← Pointer to client/server env files
└── README.md                       ← This file
```

### Folders you can ignore

| Folder | What it is |
|--------|------------|
| `node_modules/` | Downloaded dependencies (auto-generated by `npm install`) |
| `client/dist/` | Production build of the frontend (auto-generated by `npm run build`) |
| `package-lock.json` | Exact dependency versions (auto-generated) |

---

## 6. Frontend (`client/`) — detailed walkthrough

### Entry point: `main.jsx`

This file:

1. Wraps the app in **AuthProvider** (login state).
2. Wraps in **Chakra UI** provider (styling).
3. Sets up **React Router** (URL → page mapping).
4. Renders the **Toaster** (success/error popups).

### Pages and URLs

| URL | File | What the user sees |
|-----|------|-------------------|
| `/login` | `Login.jsx` | Email + password form |
| `/signup` | `Signup.jsx` | Registration form |
| `/` | `Home.jsx` | Course list + "Generate Course" form |
| `/courses/:courseId` | `CoursePage.jsx` | Modules and lessons for one course |
| `/courses/:courseId/module/:moduleIndex/lesson/:lessonIndex` | `LessonPage.jsx` | Full lesson content |

Routes inside `/` are **protected** — if you're not logged in, you're redirected to `/login`.

### Authentication: `context/AuthContext.jsx`

- On **login/signup**, the server returns a **JWT token** + user info.
- The token is saved in **localStorage** (browser storage).
- On every API call, `hooks/useApi.js` attaches: `Authorization: Bearer <token>`.
- On **logout**, localStorage is cleared.

### Lesson content blocks

AI generates lessons as a JSON array of blocks. `LessonRenderer.jsx` picks the right component:

```json
[
  { "type": "heading", "text": "Introduction" },
  { "type": "paragraph", "text": "..." },
  { "type": "code", "language": "python", "text": "print('hi')" },
  { "type": "video", "query": "python tutorial for beginners" },
  { "type": "mcq", "question": "...", "options": ["A","B"], "answer": 0, "explanation": "..." }
]
```

| `type` | Component | Behavior |
|--------|-----------|----------|
| `heading` | `HeadingBlock` | Section title |
| `paragraph` | `ParagraphBlock` | Body text |
| `code` | `CodeBlock` | Syntax-highlighted code |
| `video` | `VideoBlock` | Calls `/api/youtube`, shows iframe |
| `mcq` | `MCQBlock` | Clickable quiz with explanation |

---

## 7. Backend (`server/`) — detailed walkthrough

### Entry point: `server.js`

1. Loads environment variables from `.env`.
2. Connects to **MongoDB**.
3. Enables **CORS** (allows frontend origin).
4. Parses JSON request bodies.
5. Mounts all routes under `/api`.
6. Uses global **error handler**.
7. Listens on `PORT` (default **5100** — see [Troubleshooting](#16-troubleshooting) for macOS port 5000).

### Layered architecture

```
HTTP Request
    ↓
routes/api.js          ← "Which URL maps to which function?"
    ↓
middlewares/auth.js    ← "Is the user logged in?" (on protected routes)
    ↓
controllers/*.js       ← "Read req, call service, send res"
    ↓
services/*.js          ← "Actual work: DB, AI, YouTube"
    ↓
models/*.js            ← "Database schemas"
```

**Why layers?** Keeps code organized. Routes don't contain business logic; services don't know about HTTP.

### Key services

| Service | File | Responsibility |
|---------|------|----------------|
| Course | `courseService.js` | Save/fetch courses; orchestrate AI generation |
| LLM | `llmService.js` | Send prompts to OpenRouter; validate JSON with Zod |
| YouTube | `youtubeService.js` | Search YouTube; cache results 1 hour |

### AI generation strategy (two phases)

To save time and API cost:

1. **Course creation** (`POST /api/generate-course`) — AI generates **outline only** (module titles + lesson titles). Empty lesson stubs saved to DB.
2. **Lesson open** (`GET /api/lessons/:id`) — If lesson not yet enriched, AI generates **full content** on first visit.

---

## 8. Database structure

MongoDB stores **documents** in **collections**. Relationships use **ObjectId** references.

```mermaid
erDiagram
  User ||--o{ Course : creates
  Course ||--|{ Module : contains
  Module ||--|{ Lesson : contains

  User {
    string email
    string passwordHash
    string name
  }
  Course {
    string title
    string description
    string creator
    array tags
  }
  Module {
    string title
    ObjectId course
  }
  Lesson {
    string title
    array objectives
    array content
    boolean isEnriched
    ObjectId module
  }
```

| Collection | Model file | Key fields |
|------------|------------|------------|
| `users` | `User.js` | `email`, `passwordHash` (never store plain passwords) |
| `courses` | `Course.js` | `title`, `description`, `creator` (user id), `modules[]` |
| `modules` | `Module.js` | `title`, `course`, `lessons[]` |
| `lessons` | `Lesson.js` | `title`, `content[]`, `isEnriched`, `objectives[]` |

---

## 9. How data flows — step by step

### A. User signs up

```
Browser (Signup.jsx)
  → POST /api/auth/register { email, password, name }
  → authController.register
  → Hash password with bcrypt
  → Save User to MongoDB
  → Sign JWT with jwt.sign()
  → Return { token, user } to browser
  → AuthContext saves token in localStorage
```

### B. User generates a course

```
Browser (PromptForm.jsx)
  → POST /api/generate-course { topic: "React Hooks" }
     Header: Authorization: Bearer <jwt>
  → auth middleware verifies JWT
  → courseController.generateCourse
  → courseService.createCourseFromTopic
  → llmService.generateCourseOutline (OpenRouter)
  → Save Course + Modules + empty Lessons to MongoDB
  → Return full course JSON
  → Browser navigates to /courses/:id
```

### C. User opens a lesson

```
Browser (LessonPage.jsx)
  → GET /api/lessons/:lessonId
  → If lesson.isEnriched === false:
       llmService.generateLessonContent (OpenRouter)
       Save content to lesson, set isEnriched = true
  → Return lesson with content[]
  → LessonRenderer maps each block to a component
  → VideoBlock calls GET /api/youtube?query=...
  → YouTube iframe displayed
```

---

## 10. Environment variables explained

### `server/.env` (backend secrets)

Copy from `server/.env.example`:

```bash
cp server/.env.example server/.env
```

| Variable | Required | What it does |
|----------|----------|--------------|
| `PORT` | Yes | Port the server listens on. Use **5100** on macOS (5000 is used by AirPlay). |
| `MONGO_URI` | Yes | Connection string to your MongoDB Atlas cluster. |
| `JWT_SECRET` | Yes | Random long string used to sign login tokens. Change in production! |
| `OPENROUTER_API_KEY` | Yes | API key from [openrouter.ai/keys](https://openrouter.ai/keys) for AI generation. |
| `OPENROUTER_MODEL` | No | AI model slug. Default: `openai/gpt-4o-mini`. |
| `YOUTUBE_API_KEY` | For videos | Google Cloud API key with YouTube Data API v3 enabled. |
| `CLIENT_URL` | Yes | Frontend URL for CORS, e.g. `http://localhost:5173`. |
| `APP_URL` | No | Sent to OpenRouter as referrer metadata. |

### `client/.env` (frontend config)

```bash
cp client/.env.example client/.env
```

| Variable | Required | What it does |
|----------|----------|--------------|
| `VITE_API_URL` | Yes | Backend URL, e.g. `http://localhost:5100`. Must match server `PORT`. |

> **Note:** Only variables starting with `VITE_` are visible to the React app. Never put secret keys in `client/.env` — they would be exposed in the browser.

---

## 11. Prerequisites — what to install

### 1. Node.js (version 20 or higher)

Node.js runs JavaScript on your computer.

- Download: [https://nodejs.org](https://nodejs.org) (LTS version)
- Or use **nvm** (Node Version Manager): this project recommends **Node 24** (see `.nvmrc`)

Verify installation:

```bash
node -v    # Should print v20.x or higher
npm -v     # Should print 10.x or higher
```

### 2. A code editor

- [Visual Studio Code](https://code.visualstudio.com/) (recommended)

### 3. Git (optional but recommended)

- [https://git-scm.com](https://git-scm.com)

### 4. External accounts (free tiers available)

| Service | Purpose | Sign up |
|---------|---------|---------|
| **MongoDB Atlas** | Cloud database | [mongodb.com/atlas](https://www.mongodb.com/atlas) |
| **OpenRouter** | AI course/lesson generation | [openrouter.ai](https://openrouter.ai) |
| **Google Cloud** | YouTube video search | [console.cloud.google.com](https://console.cloud.google.com) |

---

## 12. Step-by-step setup from scratch

### Step 1 — Clone or open the project

```bash
cd hackathon
```

### Step 2 — MongoDB Atlas

1. Create a free **M0 cluster** at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. **Database Access** → Add user → note username + password.
3. **Network Access** → Add IP Address → `0.0.0.0/0` (allows all IPs — fine for development).
4. **Database** → Connect → Drivers → copy connection string.
5. Replace `<password>` with your user's password.
6. Add database name: `...mongodb.net/text-to-learn?...`

Example:

```
mongodb+srv://myuser:mypassword@cluster0.xxxxx.mongodb.net/text-to-learn?retryWrites=true&w=majority
```

### Step 3 — OpenRouter API key

1. Go to [openrouter.ai/keys](https://openrouter.ai/keys).
2. Create an API key.
3. Add credits if required (pay-as-you-go).

### Step 4 — YouTube API key (optional but needed for video embeds)

1. [Google Cloud Console](https://console.cloud.google.com/) → New project.
2. **APIs & Services** → **Library** → search **YouTube Data API v3** → **Enable**.
3. **Credentials** → **Create credentials** → **API key**.
4. Copy the key.

### Step 5 — Create environment files

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env` — fill in all values:

```env
PORT=5100
MONGO_URI=mongodb+srv://YOUR_USER:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/text-to-learn?retryWrites=true&w=majority
JWT_SECRET=pick-a-long-random-string-at-least-32-characters
OPENROUTER_API_KEY=sk-or-v1-xxxxxxxx
OPENROUTER_MODEL=openai/gpt-4o-mini
YOUTUBE_API_KEY=AIzaSyxxxxxxxx
APP_URL=http://localhost:5173
CLIENT_URL=http://localhost:5173
```

Edit `client/.env`:

```env
VITE_API_URL=http://localhost:5100
```

### Step 6 — Install dependencies

Open **two terminal windows** (or tabs).

**Terminal 1 — Backend:**

```bash
cd server
npm install
```

**Terminal 2 — Frontend:**

```bash
cd client
npm install
```

`npm install` reads `package.json` and downloads all libraries into `node_modules/`.

---

## 13. How to run the project

### Every time you develop

**Terminal 1 — Start the backend:**

```bash
cd server
npm run dev
```

Expected output:

```
MongoDB connected
Server running on port 5100
```

**Terminal 2 — Start the frontend:**

```bash
cd client
npm run dev
```

Expected output:

```
  VITE v8.x.x  ready in xxx ms
  ➜  Local:   http://localhost:5173/
```

### Open the app

Go to **[http://localhost:5173](http://localhost:5173)** in your browser.

### First-time usage checklist

- [ ] Click **Sign up** → create an account
- [ ] You should land on the **Home** page
- [ ] Enter a topic → click **Generate Course**
- [ ] Wait 30–60 seconds for AI outline generation
- [ ] Click into a lesson → wait for content generation
- [ ] Verify video embed loads (if `YOUTUBE_API_KEY` is set)

### Stopping the servers

Press `Ctrl + C` in each terminal.

### Production build (optional)

```bash
cd client && npm run build    # Output in client/dist/
cd server && npm start        # Runs without auto-reload
```

---

## 14. API reference

Base URL (local): `http://localhost:5100`

Protected routes require header: `Authorization: Bearer <your-jwt-token>`

| Method | Endpoint | Auth | Body / Params | Description |
|--------|----------|------|---------------|-------------|
| `GET` | `/api/health` | No | — | Server health check |
| `POST` | `/api/auth/register` | No | `{ email, password, name? }` | Create account |
| `POST` | `/api/auth/login` | No | `{ email, password }` | Log in |
| `GET` | `/api/auth/me` | Yes | — | Current user profile |
| `POST` | `/api/generate-course` | Yes | `{ topic }` | AI-generate + save course |
| `GET` | `/api/courses` | Yes | — | List user's courses |
| `GET` | `/api/courses/:id` | Yes | — | Course with modules/lessons |
| `GET` | `/api/lessons/:id` | Yes | — | Lesson detail (auto-generates if pending) |
| `POST` | `/api/lessons/:id/generate` | Yes | — | Force regenerate lesson |
| `GET` | `/api/youtube?query=...` | Yes | `query` string | YouTube search for embed |

---

## 15. Deployment overview

| App | Platform | Root folder | Build | Start |
|-----|----------|-------------|-------|-------|
| Frontend | [Vercel](https://vercel.com) | `client` | `npm run build` | static |
| Backend | [Render](https://render.com) | `server` | `npm install` | `node server.js` |

After deploying:

1. Set `VITE_API_URL` on Vercel → your Render backend URL.
2. Set `CLIENT_URL` on Render → your Vercel frontend URL.
3. Add all `server/.env` variables on Render's **Environment** tab.
4. Allow MongoDB Atlas access from cloud IPs (`0.0.0.0/0` or Render's IP ranges).

---

## 16. Troubleshooting

### `CORS` / `blocked by CORS policy`

- Ensure `CLIENT_URL=http://localhost:5173` in `server/.env`.
- Ensure `VITE_API_URL` points to the **same port** the server is running on.
- Restart both servers after changing `.env`.

### Port 5000 already in use (macOS)

macOS **AirPlay Receiver** uses port 5000. This project uses **5100** instead.

- Server: `PORT=5100` in `server/.env`
- Client: `VITE_API_URL=http://localhost:5100` in `client/.env`

### `401 Unauthorized` when generating a course

| Cause | Fix |
|-------|-----|
| Not logged in | Sign up / log in again |
| Expired or invalid token | Log out, clear site data, log in again |
| Wrong OpenRouter key | Check `OPENROUTER_API_KEY` — a bad AI key can look like "Unauthorized" |

### `MongoDB connection` errors

- Check `MONGO_URI` username, password, and cluster hostname.
- Ensure Network Access in Atlas allows your IP.
- URL-encode special characters in passwords (`@` → `%40`).

### `Vite requires Node.js 20+`

```bash
nvm install 24
nvm use 24
```

### Videos not loading

- Set a valid `YOUTUBE_API_KEY` in `server/.env`.
- Enable **YouTube Data API v3** in Google Cloud Console.
- Restart the server.

### `npm install` errors

```bash
rm -rf node_modules package-lock.json
npm install
```

Run separately in `client/` and `server/`.

### Changes to `.env` not taking effect

- Restart the dev server (`Ctrl+C`, then `npm run dev` again).
- Vite only reads `.env` at startup.

---

## 17. Roadmap — what is done vs planned

| Feature | Status |
|---------|--------|
| Email/password auth (JWT) | Done |
| AI course outline generation (OpenRouter) | Done |
| On-demand lesson content generation | Done |
| Rich lesson blocks (heading, text, code, MCQ) | Done |
| YouTube video embeds | Done |
| PDF lesson export | Planned |
| Hinglish text-to-speech | Planned |
| Lesson progress tracking | Planned |
| GitHub Actions CI/CD deploy | Partial (build check only) |

---

## Quick reference card

```bash
# Install (once)
cd server && npm install
cd client && npm install

# Run (every session — two terminals)
cd server && npm run dev     # → http://localhost:5100
cd client && npm run dev     # → http://localhost:5173

# App URL
open http://localhost:5173
```

---

## License

MIT
