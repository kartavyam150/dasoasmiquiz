# Dasoasmi Daily Quiz — Enhancements Log (Initial App)

- **Date:** 2026-12-21
- **Commit:** `8074330` — *initial full app*
- **Files:** 37 files created

---

## Initial Application Baseline

### Core Quiz Experience
- **`src/pages/QuizPage.tsx`**: Registration form (Full name, Age, Gender, Phone), daily attempt-once lock check, shuffled questions/options, optional timer (`OFF` / `PER_QUESTION` / `TOTAL`), auto-save local draft, atomic quiz submission, score summary, and optional answer review.
- **`src/services/quizService.ts`**: Firestore read/write helpers for `settings/quizConfig`, `attemptLocks`, `dailySets`, `questions`, and atomic `entries` + `attemptLocks` submission.
- **`src/types/quiz.ts` & `src/utils/quizUtils.ts`**: Core TypeScript types, timezone-aware `YYYY-MM-DD` date keys, phone normalization, CSV/JSON import parser, validation helpers, and CSV export.

### Admin Panel
- **`src/pages/AdminLoginPage.tsx` & `src/hooks/useAuth.ts`**: Firebase Email/Password authentication with `admins/{uid}` authorization guard.
- **`src/pages/AdminDashboardPage.tsx`**: Tabbed admin console with:
  - **`src/components/admin/SettingsTab.tsx`**: Question count, distribution mode (`SAME_FOR_ALL` / `RANDOM_PER_USER`), shuffling, answer review toggle, timer settings, and timezone.
  - **`src/components/admin/QuestionBankTab.tsx`**: CRUD for questions, filters, search, CSV/JSON bulk import, and `60` sample questions loader (`src/data/sampleQuestions.ts`).
  - **`src/components/admin/EntriesTab.tsx`**: Participant entries table, multi-filter search/date/gender/age/score, sorting, pagination, CSV export, and answer detail drawer.
  - **`src/components/admin/DailySetsTab.tsx`**: Inspect locked daily question sets per date.

### Shared UI, Firebase & Config
- **`src/components/`**: `AppHeader.tsx`, `ConfirmDialog.tsx`, `ErrorBoundary.tsx`, `StatusBanner.tsx`, `ToggleSwitch.tsx`.
- **Firebase & Security**: `firebase-applet-config.json`, `firebase-blueprint.json`, `firestore.rules`, `security_spec.md`, `src/lib/firebase.ts`.
- **Project Setup**: `index.html`, `package.json`, `package-lock.json`, `bun.lock`, `tsconfig.json`, `vite.config.ts`, `metadata.json`, `README.md`, `.env.example`, `.gitignore`.
