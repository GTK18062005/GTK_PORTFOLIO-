# Tharun Kumar Gangavarapu — AI Portfolio & Spring Boot Hybrid RAG Chatbot

Full-stack developer portfolio combining a **React + Vite + Tailwind CSS** frontend (with Admin CMS & Unanswered Questions trainer) and a dedicated **Spring Boot 3.4 (Java 21)** **Hybrid Vector RAG AI Chatbot** backend powered by **Gemini (`gemini-3.1-flash-lite` + `gemini-embedding-001`)**, **Supabase PostgreSQL**, and **Gmail SMTP**.

---

## Project Structure

```text
tharun_portifilio/
├── render.yaml                  # Render Blueprint for 1-click backend Docker deploy
├── .gitignore                   # Ignores node_modules, target, dist, and all .env secrets
├── frontend/                    # React 18 + Vite 6 + Tailwind v4 + Framer Motion
│   ├── vercel.json              # SPA rewrites + security headers for Vercel
│   ├── .env.example             # VITE_API_BASE_URL template
│   ├── public/
│   │   ├── favicon.svg
│   │   └── hero-portrait.jpg
│   └── src/
│       ├── components/          # Navbar, Hero, PortfolioSections, ChatbotWidget, AdminPortal
│       ├── context/             # PortfolioContext (CMS state, unanswered queue, admin auth)
│       ├── data/                # defaultPortfolio.js (real profile, 8 projects, MSAF-Net, certs)
│       └── services/            # chatService.js (RAG chat, unanswered sync, SMTP escalation)
└── backend/                     # Spring Boot 3.4 + Java 21 (Dedicated AI Chatbot API)
    ├── Dockerfile               # Multi-stage Java 21 container build (non-root, healthcheck)
    ├── .dockerignore            # Keeps .env & build artifacts out of Docker image
    ├── .env.example             # Backend environment variables template
    ├── pom.xml
    ├── run-backend.ps1          # Local PowerShell launcher (loads .env + cached Maven)
    └── src/
        ├── main/java/com/tharun/chatbot/
        │   ├── config/          # CorsConfig (supports wildcard origin patterns e.g. *.vercel.app)
        │   ├── controller/      # ChatController (/api/chat, /rag/*, /unanswered/*, /escalate)
        │   ├── entity/          # ChatLogEntity, UnansweredQuestionEntity (Supabase JPA)
        │   ├── model/           # Request/Response DTOs
        │   ├── rag/             # RagService, EmbeddingService, KnowledgeChunk, RetrievedChunk
        │   ├── repository/      # Spring Data JPA repositories (@Profile("supabase"))
        │   └── service/         # ChatbotService, EmailEscalationService
        ├── main/resources/
        │   ├── application.yml
        │   ├── application-supabase.yml
        │   └── rag/knowledge-base.json   # 18 independent factual chunks
        └── test/java/com/tharun/chatbot/ChatbotServiceTest.java
```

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

### 1. Deploy Backend (`backend/`) to Render (Docker)
1. Push this repo to GitHub *(verify `backend/.env` is NOT staged — it is gitignored)*.
2. In **Render → New → Blueprint**, select this repo (it reads [render.yaml](render.yaml)) **or** create a **Web Service → Docker** with Root Directory `backend`.
3. Add these **Environment Variables** in Render:
   - `SPRING_PROFILES_ACTIVE` = `supabase`
   - `DATABASE_URL` = `jdbc:postgresql://aws-0-eu-west-1.pooler.supabase.com:5432/postgres?sslmode=require&prepareThreshold=0`
   - `DATABASE_USERNAME` = `postgres.<your-project-ref>`
   - `DATABASE_PASSWORD` = `<your-rotated-supabase-password>`
   - `GEMINI_API_KEY` = `<your-rotated-gemini-api-key>`
   - `GEMINI_CHAT_MODEL` = `gemini-3.1-flash-lite`
   - `GEMINI_EMBEDDING_MODEL` = `gemini-embedding-001`
   - `MAIL_USERNAME` = `<your-gmail-address>`
   - `MAIL_PASSWORD` = `<your-16-char-gmail-app-password-no-spaces>`
   - `MAIL_TO` = `<receiving-email>`
   - `ALLOWED_ORIGINS` = `https://<your-site>.vercel.app,https://*.vercel.app`
4. Verify once deployed: `GET https://<your-backend>.onrender.com/api/chat/health`.

### 2. Deploy Frontend (`frontend/`) to Vercel
1. In **Vercel → Add New → Project**, import this repo.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable:
   - `VITE_API_BASE_URL` = `https://<your-backend>.onrender.com`
4. Deploy! [frontend/vercel.json](frontend/vercel.json) handles SPA routing and security headers automatically.

---

## API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/chat/health` | Status, active LLM, RAG stats, Supabase & SMTP status |
| `POST` | `/api/chat` | Hybrid RAG chat (`reply`, `unanswered`, `retrievedChunks`, `suggestions`) |
| `GET` / `DELETE` | `/api/chat/history` | List or clear chat logs (persisted in Supabase) |
| `POST` | `/api/chat/escalate` | Send visitor/recruiter email via Gmail SMTP |
| `GET` | `/api/chat/unanswered` | List questions the AI couldn't answer yet |
| `POST` | `/api/chat/unanswered/{id}/resolve` | Mark resolved & optionally train RAG with a new answer |
| `DELETE` | `/api/chat/unanswered/{id}` | Delete an unanswered question |
| `GET` | `/api/chat/rag/status` | Chunk count, embedded count, and mode |
| `GET` | `/api/chat/rag/chunks` | Inspect all RAG chunks & metadata |
| `POST` | `/api/chat/rag/search` | Raw Hybrid RAG retrieval test |
| `POST` | `/api/chat/rag/ingest` | Ingest a new knowledge chunk live |
| `POST` | `/api/chat/rag/reindex` | Re-embed all chunks with `gemini-embedding-001` |

---

## Security Checklist Before Going Public
- Rotate your **Gemini API key**, **Supabase database password**, and **Gmail App Password** before deploying publicly (do not reuse keys pasted into chat).
- Confirm `backend/.env` is ignored (`git status` should never list `.env`).
- Change your Admin Console login immediately inside **Admin Access → Settings** (client-side CMS auth is for demo/personal editing; move admin routes behind Spring Security + JWT for multi-user production apps).
