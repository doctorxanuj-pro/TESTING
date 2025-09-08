# 🧪 TESTER — Quantum‑grade Testing Platform

A professional, modern web app to create, manage and attempt tests with style. Built on React + TypeScript + Supabase, infused with a stunning UI, animated branding, URL‑shortening, Telegram login flow, and an Admin Command Center.

<p align="center">
  <img src="https://imgvb.com/images/2025/09/07/4d396afcf420fb8b058443c82e62c305.png" alt="TESTER logo" width="88"/>
</p>

---

## Table of Contents
- Overview
- Features
- Tech Stack
- Getting Started (Dev & Build)
- Environment Variables
- Database Setup (Supabase)
- URL Shortener + Telegram Bypass
- Telegram Bot (optional)
- Project Structure
- Scripts
- Admin Panel
- Design System & Animations
- Deployment (Vercel/Netlify)
- Security Notes
- Contributing
- License

---

## Overview
TESTER delivers a clean and robust testing experience with animated branding, slick gradients, and a production‑ready data model. The platform supports both content discovery (tests/subjects) and professional test‑taking (timer, navigation, progress, result view).

## ✨ Features

### 🎯 Test & Content Management
- Subjects with icons and institute mapping
- Test Papers: practice, mock, previous year
- Permissions per test: view, download, attempt
- PDF viewer + optional stamping (via proxy)

### 🧪 Test Experience
- Full‑screen, distraction‑free UI
- Numbered navigation, mark/skip and review
- Smart timer and progress indicators
- Detailed result summary and shareable links

### 📊 Analytics (initial)
- Attempts and simple aggregates
- Per‑user progress (table scaffolded)

### 🔗 URL Shortener + Bypass
- Internal short links for downloads/tests
- Admin can add Telegram IDs to bypass shortener and start tests directly

### 🤖 Telegram Login Flow (optional)
- Serverless token verification (Netlify)
- Telegram bot helper to generate login links

### 🎨 Pro UI/UX
- Animated logo (orb + ring + orbiters + sheen)
- Light/Dark themes, glass effects, neon rails
- Responsive layout (mobile‑first)

## 🧰 Tech Stack
- React 18 • TypeScript • Vite
- Tailwind CSS • shadcn/ui • Radix Primitives
- Supabase (Postgres, RLS, RPC)
- React Router • TanStack Query
- Netlify Functions (serverless helpers)

---

## 🚀 Getting Started

### Prerequisites
- Node.js ≥ 18
- npm or pnpm or yarn
- Supabase project

### 1) Clone & Install
```bash path=null start=null
git clone <your-repo-url>
cd TESTER
npm install
```

### 2) Environment Variables
Create .env.local in project root:
```env path=null start=null
# Supabase (client)
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=

# Optional: Branding & links
VITE_INSTAGRAM_URL=
VITE_TELEGRAM_CHANNEL_URL=
VITE_WHATSAPP_CHANNEL_URL=
VITE_YOUTUBE_URL=
VITE_PORTFOLIO_URL=

# Optional PDF proxy for stamped downloads
VITE_PDF_PROXY_URL=
```
Serverless/secret-only (Netlify function + Telegram bot):
```env path=null start=null
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_TABLE_LOGIN_TOKENS=login_tokens
```

### 3) Database Setup (Supabase)
Open Supabase → SQL editor and run the following (in order):
- supabase/setup_full_reset.sql
- supabase/migrations/20250906073100_auto_quiz_setup.sql
- supabase/migrations/20250906131300_create_subjects_and_test_papers.sql
- url_shortener_setup.sql (or admin_panel_database_setup.sql for broader setup)

This creates: institutes, subjects, test_papers, quiz_questions, users, user_progress, url_shortener_settings, short_urls, plus function insert_test_paper.

### 4) Dev Server
```bash path=null start=null
npm run dev
```
Open http://localhost:5173 (Vite default) or as shown in your terminal.

### 5) Build
```bash path=null start=null
npm run build
npm run preview
```

---

## 🔑 Admin Panel
- Route: /admin
- Password: ANUJPRO
- Manage subjects, institutes, tests
- URL Shortener controls, provider selection, and Telegram bypass list

---

## 🔗 URL Shortener & Telegram Bypass
Internal shortener uses table url_shortener_settings and short_urls. Admin can configure:
- download_shortener_enabled (boolean)
- test_shortener_enabled (boolean)
- shortener_provider: internal | bitly | tinyurl | shortio | rebrandly | custom
- api_key, api_url, custom_domain (provider‑specific)
- bypass_telegram_ids (JSON array of Telegram user IDs)

Behavior:
- If a logged‑in user’s telegram_id is listed in bypass_telegram_ids, Start Test opens directly (no short link).
- Admin UI includes a textarea to paste multiple IDs; stored as JSON.

---

## 🤖 Telegram Bot (optional)
The repo contains a helper bot in telegram_bot/ that can generate login tokens and store them in Supabase. Quickstart:
```bash path=null start=null
cd telegram_bot
python -m venv .venv && source .venv/bin/activate # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env  # fill BOT_TOKEN, OWNER_ID, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, WEBSITE_URL
python -m telegram_bot
```
Commands: /start, /help
- Generates a token stored in SUPABASE_TABLE_LOGIN_TOKENS with expiry. Frontend consumes via /api/verify-token serverless endpoint.

---

## 📁 Project Structure (key files)
```text path=null start=null
src/
  components/
    AnimatedLogo.tsx        # Pro animated logo (orb + ring + orbiters)
    AdminPanel.tsx          # Admin Command Center
    QuizInterface.tsx       # Test‑taking UI
    TelegramPopup.tsx       # Promo popup (Telegram + WhatsApp)
    ui/*                    # shadcn/ui primitives
  pages/
    Index.tsx               # Landing (animated background)
    Dashboard.tsx           # User dashboard
    Tests.tsx, Quiz.tsx, TestInstructions.tsx, Login.tsx, ...
  services/
    urlShortener.ts         # Shortener logic + providers
  integrations/supabase/*   # Supabase clients & types
  styles/
    admin-animations.css    # All shared animations (float, orbit, sheen)
netlify/functions/
  verify-token.js           # Verifies and consumes login tokens
  upsert-user.js            # Example helper for user upsert
telegram_bot/               # Optional Telegram bot
```

## 🧪 Scripts
```bash path=null start=null
npm run dev       # start vite dev server
npm run build     # production build
npm run preview   # preview production build
npm run lint      # lint (if configured)
```

## 🎨 Design System & Animations
- Tailwind tokens and CSS variables in src/index.css
- Animated backgrounds, neon 3D rails, and glass overlays
- AnimatedLogo: 3D tilt, rotating dashed ring, orbiters, glow layers, text sheen

---

## ☁️ Deployment
### Vercel
- Connect repo → auto framework detection (Vite)
- Set env vars (VITE_* and serverless secrets if using Edge Functions elsewhere)

### Netlify
- Drag‑and‑drop dist or connect repo
- Functions in netlify/functions work out‑of‑the‑box
- Required env vars for verify-token.js:
```env path=null start=null
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_TABLE_LOGIN_TOKENS=login_tokens
```

---

## 🔒 Security Notes
- Never expose SUPABASE_SERVICE_ROLE_KEY on the client
- Serverless functions should be the only consumer of secrets
- When sharing links/tokens, use short expiry & single‑use flags

---

## 🤝 Contributing
1) Fork → 2) Branch → 3) Commit → 4) PR
```bash path=null start=null
git checkout -b feat/awesome
# make changes
git commit -m "feat: add awesome"
git push origin feat/awesome
```

---

## 📝 License
MIT — see LICENSE.

---

Built with ❤️ and a lot of ☕
