# Dasoasmi Daily Quiz — Enhancements Log

- **Date:** 2026-12-23
- **Commits:** `7f0b236` (PR #2), `719b232` (PR #3), `6943911` (PR #4)

---

## 1. Rebrand Daymark → Dasoasmi & Expand About Page — `7f0b236`
- Renamed visible branding and exported CSV/template filenames from **Daymark** to **Dasoasmi** across `index.html`, `metadata.json`, `src/components/AppHeader.tsx`, `src/components/admin/EntriesTab.tsx`, `src/pages/AdminLoginPage.tsx`, and `src/utils/quizUtils.ts`.
- Kept internal `localStorage` keys intact so existing user drafts remained compatible.
- **`src/pages/AboutPage.tsx`**: Added `@_dasoasmi_` Instagram link and `https://dasoasmi.vercel.app/` website link alongside `@chiyf__`.

## 2. Dedicated Dashboard Tab, WhatsApp Settings, Share Score & QR Poster — `719b232`
- **`src/components/admin/DashboardTab.tsx` (new)**: Dedicated default Admin tab with 4 KPI cards, Top Scorer(s) of the Day (multiple ties), All-Time Top Scorer(s) (multiple ties), Daily Leaderboard with Day CSV export & pagination, Recent 7 Days bar chart, and `[Sample]` question reminder banner.
- **`src/components/admin/WhatsAppTab.tsx` (new)**: Admin tab to edit, toggle, test, and reset live `settings/whatsappConfig` group invite URL.
- **`src/services/quizService.ts`, `src/services/adminService.ts`, `src/types/quiz.ts`, `firestore.rules`, `firebase-blueprint.json`**: Added `WhatsappConfig` and security rules for `settings/whatsappConfig`.
- **`src/pages/QuizPage.tsx`**: Compact mobile completion card highlighting the live WhatsApp group invite button, dynamic **Share Score** (WhatsApp + Copy) with automatic **Leaderboard Topper** tag on full score.
- **`src/pages/PosterPage.tsx` (new) & `poster/`**: Bilingual (EN + HI) A4 printable QR poster (`public/dasoasmi-quiz-qr.jpg`, `poster/dasoasmi-quiz-qr.jpg`, `poster/dasoasmi-daily-quiz-poster.html`), protected by `ProtectedRoute` in `src/App.tsx`.
- **`src/components/ConfirmDialog.tsx`**: Upgraded destructive delete actions to **press-and-hold (1.5s)** confirmation bar.
- **`src/components/admin/EntriesTab.tsx` & `src/services/adminService.ts`**: Added atomic delete of entry + matching `attemptLocks` (`deleteEntryWithLock`).
- **`src/components/admin/QuestionBankTab.tsx` & `src/utils/quizUtils.ts`**: Added Question Bank Excel export and `15`-per-page pagination.
- **`public/favicon.svg`, `public/og-image.jpg`, `index.html`**: Added branded favicon and Open Graph / Twitter social preview tags.
- **`vercel.json` (new) & `vite.config.ts`**: Added SPA rewrite for client-side routes and replaced `__dirname` with `import.meta.dirname`.
- **`2026-12-22-enhancements.md`**: Appended follow-up completion notes.

## 3. Strict 10-Digit Frontend Phone Validation — `6943911`
- **`src/utils/quizUtils.ts` & `src/pages/QuizPage.tsx`**:
  - Enforced exactly 10-digit Indian mobile numbers starting with `6–9`.
  - Rejected repeated-digit (`0000000000`, `9999999999`, etc.) and obvious sequential dummy numbers (`0123456789`, `1234567890`).
  - Handled pasting `+91 ...` / leading `0` cleanly by normalizing inside `onChange` instead of relying on HTML `maxLength`.
