# Tharun Kumar Gangavarapu — Full-Stack Database-Backed AI Portfolio

Full-stack developer portfolio combining a **React 18 + Vite 6 + Tailwind CSS** frontend (with `React.lazy` code splitting, server-side pagination/search, and an authenticated Admin CMS) and a **Spring Boot 3.4 (Java 21)** backend backed by **normalized Supabase PostgreSQL tables**, **BCrypt + HMAC-SHA256 Bearer auth**, **Gemini AI**, **Hybrid RAG**, and **Gmail SMTP**.

Every portfolio section (Hero/Profile/Stats/Theme, Featured Projects, Additional Projects, Skills, Experience/Education, Achievements, Certifications, Chatbot config & FAQs, Contact Inbox, Chat Logs, Unanswered Questions, and Admin Credentials) is stored in PostgreSQL and synced across all browsers, devices, and accounts.

---

## Project Structure

```text
tharun_portifilio/
├── render.yaml                  # Render Blueprint for backend Docker deploy
├── .gitignore                   # Ignores node_modules, target, dist, and .env secrets
├── frontend/                    # React 18 + Vite 6 + Tailwind v4 + Framer Motion
│   ├── netlify.toml             # Netlify SPA redirect & build config (publish = dist)
│   ├── vercel.json              # Vercel SPA rewrites + security headers
│   ├── .env.example             # VITE_API_BASE_URL template
│   ├── public/
│   │   ├── favicon.svg
│   │   └── hero-portrait.jpg
│   └── src/
│       ├── components/          # Navbar, HeroSection, PortfolioSections, ChatbotWidget, AdminPortal
│       ├── context/             # PortfolioContext (DB-first hydration, async CRUD, auth session)
│       ├── data/                # defaultPortfolio.js (offline fallback seed)
│       └── services/            # apiClient.js (REST + Bearer auth + no-store), chatService.js
└── backend/                     # Spring Boot 3.4 + Java 21 (Portfolio CMS + AI Chatbot API)
    ├── Dockerfile               # Multi-stage Java 21 container build
    ├── .dockerignore            # Keeps .env & build artifacts out of Docker image
    ├── .env.example             # Backend environment variables template
    ├── pom.xml
    ├── run-backend.ps1          # Local PowerShell launcher (loads .env + cached Maven)
    └── src/
        ├── main/java/com/tharun/chatbot/
        │   ├── config/          # CorsConfig (merges baseline Netlify/Vercel/localhost + PUT/PATCH)
        │   ├── controller/      # AuthController, PortfolioController, ChatController
        │   ├── entity/          # Normalized JPA entities (projects, skills, experience, admin_users, etc.)
        │   ├── rag/             # RagService (auto-syncs on every DB write), EmbeddingService
        │   ├── repository/      # Spring Data JPA repositories (@Profile("supabase"))
        │   └── service/         # PortfolioDatabaseService, AdminAuthService, ChatbotService, EmailEscalationService
        ├── main/resources/
        │   ├── application.yml
        │   ├── application-supabase.yml
        │   ├── portfolio-seed.json       # Idempotent initial seed (runs only when tables are empty)
        │   └── rag/knowledge-base.json
        └── test/java/com/tharun/chatbot/
            ├── ChatbotServiceTest.java
            └── PortfolioDatabaseAndAuthTest.java
```

---

## Database Tables (Supabase PostgreSQL)

- `portfolio_state` — brand, hero, about, stats, tech strip, target roles, socials, chatbot config & custom FAQs
- `projects` — featured projects (server-side pagination, category filter, and keyword search)
- `additional_projects` — additional builds & experiments
- `skills` — categorized technical skills with proficiency levels
- `experience_entries` — internships, education & highlights
- `achievements` — awards, hackathons, leadership & milestones
- `certifications` — credentials & verification links
- `contact_messages` — visitor inquiries (paginated admin inbox)
- `admin_users` — BCrypt-hashed administrator credentials
- `chat_logs` — chatbot conversation history
- `unanswered_questions` — queries queued for Admin review & AI training

---

## Local Development

```powershell
# Terminal 1 — Backend (loads backend/.env automatically)
cd backend
.\run-backend.ps1

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`**.

---

## Production Deployment

### 1. Backend (`backend/`) on Render (Docker)
Environment variables:
- `SPRING_PROFILES_ACTIVE` = `supabase`
- `DATABASE_URL` = `jdbc:postgresql://<supabase-pooler-host>:5432/postgres?sslmode=require&prepareThreshold=0`
- `DATABASE_USERNAME` = `postgres.<project-ref>`
- `DATABASE_PASSWORD` = `<supabase-password>`
- `GEMINI_API_KEY` = `<gemini-api-key>`
- `GEMINI_CHAT_MODEL` = `gemini-3.1-flash-lite`
- `GEMINI_EMBEDDING_MODEL` = `gemini-embedding-001`
- `MAIL_USERNAME` = `<gmail-address>` *(used for Gmail SMTP fallback and Brevo sender email)*
- `MAIL_PASSWORD` = `<16-char-gmail-app-password-no-spaces>` *(SMTP fallback only — note: Render Free blocks outbound SMTP ports 25/465/587)*
- `MAIL_TO` = `<receiving-email>`
- `BREVO_API_KEY` = `<recommended-for-render-free>` *(HTTPS port 443, 300 free emails/day, supports verified Gmail sender + HTML visitor auto-replies)*
- `RESEND_API_KEY` = `<alternative-for-render-free>` *(HTTPS port 443, 100 free emails/day, instant owner notifications via `RESEND_FROM=onboarding@resend.dev`)*
- `PORTFOLIO_URL` = `https://<your-site>.netlify.app`
- `MAIL_AUTO_REPLY` = `true`
- `ALLOWED_ORIGINS` = `https://<your-site>.netlify.app,https://*.netlify.app,https://*.vercel.app`
- `ADMIN_USERNAME` = `<optional-initial-admin-username>` *(used only when `admin_users` table is empty)*
- `ADMIN_PASSWORD` = `<optional-initial-admin-password>` *(used only when `admin_users` table is empty)*
- `ADMIN_TOKEN_SECRET` = `<long-random-hmac-secret>` *(recommended in production so Bearer sessions survive restarts)*

Verify once deployed: `GET https://<your-backend>.onrender.com/api/chat/health`.

### 2. Frontend (`frontend/`) on Netlify or Vercel
- **Base / Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Publish / Output Directory:** `dist`
- **Env Variable:** `VITE_API_BASE_URL` = `https://<your-backend>.onrender.com`

---

## API Endpoints

### Auth
| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Verify credentials (BCrypt) and issue signed 7-day Bearer token |
| `GET` | `/api/auth/me` | Bearer | Validate current session token |
| `PUT` | `/api/auth/credentials` | Bearer | Update admin username & password in `admin_users` |

### Portfolio CMS & Public Reads
| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/portfolio` | Public (`no-store`) | Full portfolio snapshot from PostgreSQL |
| `PUT` | `/api/portfolio` | Bearer | Atomic full-portfolio import/replace |
| `POST` | `/api/portfolio/reset` | Bearer | Reset all tables to `portfolio-seed.json` |
| `GET` / `PUT` | `/api/profile` | Public / Bearer | Brand, hero, about, stats, techStrip, targetRoles, socials, chatbot |
| `GET` | `/api/projects?category=&search=&page=0&size=6` | Public (`no-store`) | Server-side paginated & filtered projects |
| `POST` / `PUT` / `DELETE` | `/api/projects[/{id}]` | Bearer | Manage featured projects (syncs RAG) |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/additional-projects[/{id}]` | Public / Bearer | Manage additional projects |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/skills[/{id}]` | Public / Bearer | Manage skills (`?category=` filter supported) |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/experience[/{id}]` | Public / Bearer | Manage experience & education |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/achievements[/{id}]` | Public / Bearer | Manage achievements |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/certifications[/{id}]` | Public / Bearer | Manage certifications |
| `POST` | `/api/contact` | Public | Store contact message in PostgreSQL |
| `GET` | `/api/messages?page=0&size=10` | Bearer | Paginated contact inbox |
| `PATCH` / `DELETE` | `/api/messages/{id}[/read]` | Bearer | Mark read/unread or delete message |
| `GET` | `/api/db/stats` | Public | Live row counts across portfolio tables |

### AI Chatbot & RAG
| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/chat/health` | Public | Status, Supabase connectivity & `databaseTables` counts |
| `POST` | `/api/chat` | Public | AI portfolio chat (`reply`, `unanswered`, `suggestions`) |
| `GET` / `DELETE` | `/api/chat/history` | Public / Bearer | View or clear chat logs |
| `POST` | `/api/chat/escalate` | Public | Send email notification via Gmail SMTP |
| `GET` | `/api/chat/unanswered` | Public | List unanswered visitor questions |
| `POST` | `/api/chat/unanswered/{id}/resolve` | Bearer | Resolve & optionally train AI knowledge base |
| `DELETE` | `/api/chat/unanswered/{id}` | Bearer | Delete an unanswered question |
| `POST` | `/api/chat/rag/ingest` · `/api/chat/rag/reindex` | Bearer | Ingest custom chunks or re-embed vectors |

---

## Security Checklist
- Keep `backend/.env` local and gitignored — never commit secrets.
- Change the initial Admin password inside **Admin Access → Settings** immediately after deployment, and configure `ADMIN_TOKEN_SECRET` in Render.
- Rotate any API keys, DB passwords, or SMTP App Passwords that were previously shared outside environment settings.
