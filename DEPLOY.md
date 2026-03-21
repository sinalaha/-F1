# Деплой: GitHub + Vercel / GitHub Pages

Репозиторий: [AI_Delivery_Audit](https://github.com/NickolasCage52/AI_Delivery_Audit)

## GitHub Pages (GitHub Actions) — статическая витрина

Файл: [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml)

**Важно:** Pages отдаёт только **статические файлы**. При сборке скрипт **временно убирает** `src/app/api` и `middleware.ts`, иначе Next.js не сделает `output: export`.

| На GitHub Pages | Не работает без бэкенда |
|-----------------|-------------------------|
| Главная, вёрстка, переходы по UI | Вход, аудиты, БД, PDF, AI |

То есть это **демо-оболочка** или лендинг. **Полный продукт** — Vercel / Railway / VPS + Postgres.

### Настройка в репозитории (один раз)

1. GitHub → репозиторий → **Settings** → **Pages**
2. **Build and deployment** → **Source**: **GitHub Actions** (не «Deploy from branch»).

### Команды в консоли (после правок в коде)

```bash
git add .
git commit -m "Deploy: обновление"
git push origin main
```

Workflow запустится сам; сайт: `https://<ваш-логин>.github.io/AI_Delivery_Audit/`

### Если переименуете репозиторий

В `deploy-pages.yml` поменяйте `BASE_PATH: /AI_Delivery_Audit` и `NEXTAUTH_URL` на новое имя репо.

### Локальная проверка статической сборки

```bash
node scripts/gh-pages-pre.mjs
npm run build:gh-pages
node scripts/gh-pages-restore.mjs
```

Папка `out/` — результат. После проверки **обязательно** `gh-pages-restore`, иначе пропадут API.

---

## Отличие: GitHub Pages vs Vercel

| | GitHub Pages (эта сборка) | Vercel |
|---|---------------------------|--------|
| Подходит для | статический экспорт, **без API** | **Next.js** с API, БД, NextAuth |
| Ваш проект полностью | нет | да (с `DATABASE_URL`, секретами) |

Для **рабочего аудита с логином** используйте **Vercel** (и исправьте `NEXTAUTH_URL` / `NEXTAUTH_SECRET` — частая причина «Server error»).

---

## Часть 1. GitHub (консоль)

Откройте **PowerShell** или **cmd** в папке проекта (`calc_audit_ai_delivery`).

### 1.1 Проверка Git

```bash
git --version
```

Если Git не установлен: [https://git-scm.com/download/win](https://git-scm.com/download/win)

### 1.2 Инициализация репозитория (если ещё не сделано)

```bash
cd "путь\к\calc_audit_ai_delivery"
git init
git branch -M main
```

### 1.3 Первый коммит

```bash
git add .
git status
git commit -m "Initial commit: AI Delivery Audit"
```

Убедитесь, что **нет** файла `.env` в списке на коммит (он в `.gitignore`).

### 1.4 Привязка к GitHub и push

```bash
git remote add origin https://github.com/NickolasCage52/AI_Delivery_Audit.git
git push -u origin main
```

Если `remote origin` уже существует:

```bash
git remote set-url origin https://github.com/NickolasCage52/AI_Delivery_Audit.git
git push -u origin main
```

**Авторизация:** GitHub больше не принимает пароль от аккаунта для HTTPS. Нужен **Personal Access Token (classic)** с правом `repo`:

1. GitHub → **Settings** → **Developer settings** → **Personal access tokens**
2. Создать token, при `git push` вместо пароля вставить token.

Либо установить [GitHub CLI](https://cli.github.com/) и выполнить `gh auth login`, затем снова `git push`.

### 1.5 Дальнейшие обновления

```bash
git add .
git commit -m "Описание изменений"
git push
```

---

## Часть 2. База данных (до или сразу после Vercel)

На Vercel **нет** локального PostgreSQL. Нужен облачный Postgres, например:

- [Neon](https://neon.tech) (удобно с Vercel)
- [Supabase](https://supabase.com)
- [Vercel Postgres](https://vercel.com/storage/postgres) (если доступен в регионе)

1. Создайте проект БД, скопируйте **connection string** (формат как в `.env.example`).
2. Локально (один раз), с вашим продакшен `DATABASE_URL`:

```bash
npx prisma db push
npx prisma db seed
```

Или через Prisma Migrate, если появятся папки `prisma/migrations`.

---

## Часть 3. Vercel (первый раз)

### 3.1 Регистрация

1. Зайдите на [vercel.com](https://vercel.com) → **Sign Up** → **Continue with GitHub**.
2. Разрешите доступ к репозиториям (можно только к `AI_Delivery_Audit`).

### 3.2 Импорт проекта

1. **Add New…** → **Project**.
2. Выберите репозиторий **NickolasCage52/AI_Delivery_Audit**.
3. **Framework Preset:** Next.js (определится сам).
4. **Root Directory:** `./` (корень репо).
5. **Build Command:** `next build` (по умолчанию).
6. **Install Command:** `npm install` (по умолчанию). После установки пакетов выполнится **`postinstall` → `prisma generate`** — так Prisma Client попадает в сборку на Vercel.

### 3.3 Переменные окружения (Environment Variables)

В настройках проекта на Vercel добавьте **все** переменные из `.env.example` для окружений **Production** (и при желании Preview):

| Переменная | Production |
|------------|------------|
| `DATABASE_URL` | строка подключения облачного Postgres |
| `NEXTAUTH_SECRET` | случайная строка ≥ 16 символов (например `openssl rand -base64 32`) |
| `NEXTAUTH_URL` | **точный** URL сайта Vercel, например `https://ai-delivery-audit.vercel.app` |
| `OLLAMA_BASE_URL` | если Ollama не в интернете — оставьте заглушку или URL вашего сервера с Ollama |
| `OLLAMA_MODEL` | имя модели |
| `STORAGE_PATH` | для serverless часто `/tmp` или оставьте как в примере — зависит от кода |
| `CHROME_PATH` | для Puppeteer на Vercel обычно нужна отдельная настройка; если PDF не критичен сразу — можно оставить пустым и доработать позже |

После первого деплоя скопируйте выданный домен и **обновите** `NEXTAUTH_URL`, затем **Redeploy** (Deployments → ⋮ → Redeploy).

### 3.4 Деплой

Нажмите **Deploy**. Логи сборки смотрите в интерфейсе Vercel.

---

## Часть 4. Важные ограничения

1. **Ollama** на вашем ПК с Vercel **не связана**. Нужен публичный URL к Ollama или другой AI API, либо функции AI временно недоступны в облаке.
2. **Puppeteer / Chrome** в serverless среде часто требуют отдельный пакет и лимиты по памяти/времени — при ошибках генерации PDF смотрите логи функции.
3. **Секреты** никогда не коммитьте: только Vercel Env + локальный `.env`.

---

## Часть 5. Связка GitHub ↔ Vercel

После подключения репозитория каждый `git push` в ветку `main` (или настроенную ветку) даёт **новый деплой** автоматически — аналогично идее CI в GitHub Actions, но без отдельного workflow для хостинга.

---

## Быстрая шпаргалка команд

```bash
git add .
git commit -m "Сообщение"
git push
```

Проверка сборки локально перед push:

```bash
npm run build
```
