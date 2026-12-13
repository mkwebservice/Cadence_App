# Cadence — Habit & Goal Tracker (Desktop Web & Android PWA)

Cadence is a calm, minimalist habit tracker built as an offline-first Progressive Web App (PWA) for Desktop web browsers and Android smartphones.

## Features

- **Today Focus View**: 1-tap boolean check-ins, measurable numeric targets (e.g., `2000 ml`, `90 min`, `20 pages`), daily progress ring, date navigation, streaks, and category filters.
- **Weekly Overview**: Interactive 7-day habit matrix (Mon–Sun) where every cell can be toggled directly, paired with weekly score and category balance bars.
- **Monthly Overview**: Consistency heatmap calendar with day-level inspection, monthly category balance, and per-habit goal progress cards (`Goal Reached`, `On Track`, `Needs Focus`) with target markers and current/best streaks.
- **Categories & Goals**: Ships with **Health**, **Business**, and **Personal Development**, plus custom category creation. Every habit supports a short description, personal goal statement, monthly consistency target %, and flexible regular plans (Daily, Specific Weekdays, or X times/week).
- **Bilingual (EN / DE) & Theme**: Instant English/German switcher and Light/Dark/System theme.
- **Local-First + Optional Cloud Sync**: Data is stored locally in IndexedDB (works 100% offline with JSON export/import). Optionally connect a free Supabase project in **Settings** (using [supabase/schema.sql](./supabase/schema.sql)) to sync across Desktop and Android.

## Local Development

```bash
npm install
npm run dev
```

## Testing & Production Build

```bash
npm run typecheck
npm run test
npm run build
```

## Installing on Android (via GitHub Pages)

1. Push this repository to GitHub (`main` branch).
2. In your GitHub repository, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Wait ~1 minute for the included workflow (`.github/workflows/deploy.yml`) to build and publish your HTTPS URL (`https://<your-username>.github.io/<repo-name>/`).
4. Open that URL in **Chrome on Android** and tap the menu (`⋮`) → **Install app** (or **Add to Home screen**).
5. Cadence launches full-screen from your home screen and works offline.
