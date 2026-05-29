# AuditPro — Business Efficiency Audit Tool

Business efficiency audit web application for AI automation agencies. Conducts 45-question audits across 9 dimensions, calculates financial losses in real-time, scores business maturity, generates AI summaries via Ollama, and produces professional PDF reports.

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui, Recharts
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL + Prisma 5
- **Auth**: NextAuth.js (Credentials)
- **AI**: Ollama (local HTTP, server-side only)
- **PDF**: HTML report generation (Puppeteer-ready)
- **State**: Zustand (client-side calculator, autosave)

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL (running locally or via Docker — см. ниже `docker-compose`)
- Ollama (optional, for AI summaries)

### PostgreSQL через Docker

Если нужна чистая БД локально:

```bash
docker compose up -d
```

В `.env` укажите (пароль совпадает с `docker-compose.yml`):

```env
DATABASE_URL="postgresql://postgres:auditpro_dev@localhost:5433/auditpro?schema=public"
```

При первом запуске контейнера выполните `npx prisma db push` и `npx prisma db seed` (см. Setup). По умолчанию Postgres в compose слушает **5433** на хосте (чтобы не конфликтовать с другим PostgreSQL на 5432). Нужен именно 5432 — поменяйте проброс в `docker-compose.yml` и остановите другой сервис.

### Setup

```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your DATABASE_URL (для compose — см. блок выше)

# Generate Prisma client
npx prisma generate

# Push schema to database
npx prisma db push

# Seed database (9 blocks, 45 questions, admin user)
npx prisma db seed

# Start development server
npm run dev
```

### Default Login

- **Email**: admin@audit.local
- **Password**: admin123

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── (auth)/login/       # Login page
│   ├── (dashboard)/        # Authenticated pages
│   │   ├── audits/         # Audit list, create, detail
│   │   │   └── [id]/       # Audit runner, results, presentation
│   │   └── admin/          # Template management
│   └── api/                # API routes
│       ├── audits/         # CRUD + answers, calculator, findings, score
│       ├── ai/             # Ollama generation
│       ├── pdf/            # Report generation
│       └── templates/      # Block/question templates
├── components/
│   ├── audit/              # AuditRunner, CalculatorPanel, QuestionField
│   ├── results/            # Score visualizations
│   └── ui/                 # shadcn/ui components
├── lib/
│   ├── calculator/         # Financial calculation engine
│   ├── scoring/            # Block & global scoring engine
│   ├── findings/           # Auto-generated findings engine
│   ├── ai/                 # Ollama client, prompts, schema validation
│   └── db/                 # Prisma client
├── stores/                 # Zustand stores
├── types/                  # TypeScript type definitions
└── constants/              # Calculator defaults, scoring weights
```

## Key Features

### Audit Runner (3-column layout)
- Left: Block navigation with completion tracking
- Center: Question forms (10 answer types)
- Right: Live calculator panel with period switching

### Calculator Engine
- 15 financial inputs (derived from answers + manual override)
- Calculates: lost revenue, manual work cost, owner time cost, error losses
- ROI, payback period, cost of inaction
- Period switching: month / quarter / year

### Scoring Engine
- 9 dimensions mapped to 9 question blocks
- Formula: `(rule_based × 0.7) + (numeric_metric × 0.2) + (manual_adj × 0.1)`
- Color bands: Critical (0-39), Low (40-59), Medium (60-79), High (80-100)
- Auto-detected risk flags

### Findings Engine
- 13 rules auto-generate findings from answers + calculator data
- Prioritized: P1 (critical), P2 (important), P3 (recommendations)
- Financial impact attached where calculable

### AI Integration (Ollama)
- Server-side only, configurable model
- Structured JSON output with Zod validation
- Retry logic (2 retries) + deterministic fallback
- Generation types: global summary, recommendations, sales transition

### Presentation Mode
- Full-screen, keyboard-navigable slides
- Score → Block scores → Findings → Automation points → CTA
- Premium dark aesthetic for screen-sharing

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `NEXTAUTH_SECRET` | NextAuth session secret | Required |
| `NEXTAUTH_URL` | Application URL | `http://localhost:3000` |
| `OLLAMA_BASE_URL` | Ollama API endpoint | `http://localhost:11434` |
| `OLLAMA_MODEL` | LLM model name | `llama3` |
| `STORAGE_PATH` | File storage path | `./uploads` |
| `CHROME_PATH` | Chrome binary path (for Puppeteer) | System default |

## Deployment

### Docker / VPS

```bash
npm run build
npm start
```

For production, use PM2 or Docker:

```bash
# PM2
pm2 start npm --name "audit" -- start

# Ensure PostgreSQL is accessible
# Ensure Ollama is running (optional)
```
