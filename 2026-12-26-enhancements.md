# Dasoasmi Daily Quiz — Enhancements Log

- **Date:** 2026-12-26
- **Branch:** `enhancements`
- **Repository:** `https://github.com/kartavyam150/dasoasmiquiz.git` (remote updated today)
- **Firebase Project / Named DB:** `igneous-cinema-mm2sj` / `ai-studio-b76660ef-800b-4e29-bc60-39f6434d2fa1`
- **Status:** Implemented, verified (`tsc --noEmit` & `vite build`), Firestore rules deployed (`06cfee1`, `781bb74` pushed; WhatsApp Summary & day-wise logs ready to commit)

---

## Completed Today — 2026-12-26

### 1. Pre-Submission Lead Capture (`quizStarts`) — Commit `06cfee1`
**Goal:** Retain participant contact details (especially valid 10-digit phone numbers) even if someone leaves before submitting the quiz, **without** breaking the daily one-attempt-per-phone rule.

- **`src/types/quiz.ts`**
  - Added `QuizStartRecord` (`id`, optional `name`, `age`, `gender`, required `normalizedPhone`, `displayPhone`, `dateKey`, `startedAt`).
- **`src/services/quizService.ts`**
  - Added `recordQuizStart(...)` performing a write-once `setDoc` to `quizStarts/{normalizedPhone}_{dateKey}`.
  - Double-checks 10-digit Indian mobile validity client-side before writing; silently ignores duplicate/transient errors so starting the quiz is never blocked.
  - Does **not** create an `attemptLocks` document (locks are still created atomically only on submission alongside `entries`).
- **`src/services/adminService.ts`**
  - Added `listQuizStarts()` (returns `[]` on error, limit `5000`) and `deleteQuizStart(startId)`.
- **`src/utils/quizUtils.ts`**
  - Added `exportQuizStartsToCsv(starts, completedIds, timezone, filename)` with UTF-8 BOM and graceful handling for optional `name`/`age`/`gender`.
- **`firestore.rules` & `firebase-blueprint.json`**
  - Added `isValidQuizStart` and `match /quizStarts/{startId}`: public write-once `create` (`startedAt == request.time`), `update: if false`, and strictly admin-only `get`/`list`/`delete`.
  - Deployed rules to Firebase project `igneous-cinema-mm2sj` (`Deploy complete!`).

### 2. Registration Form UX & Autofill — Commits `06cfee1` & `781bb74`
- **`src/pages/QuizPage.tsx`**
  - Moved **Phone number** above **Age** and **Gender** (new order: Full name → Phone number → Age | Gender).
  - Added silent async `onBlur` capture (`handlePhoneBlur`) on the phone input: validates 10-digit number (starting with `6–9`, blocking dummy/sequential patterns) before saving once per phone/day session via `capturedStartsRef`.
  - Removed non-error helper/status text below the phone field (`Attempt key` / saved / not saved lines) so only validation errors appear.
  - Kept `recordQuizStart(participant, todayKey)` on **Start Daily Quiz** as a fallback if a user submits without blurring.
  - Added explicit HTML autofill attributes: `autoComplete="on"` on `<form>`, and `name="name"`, `name="tel"`, `name="age"`, `name="gender"` on the fields (alongside existing `autoComplete="name"` and `autoComplete="tel"`).

### 3. Admin Entries: Started / Not Submitted View & WhatsApp Follow-Up — Commits `06cfee1` & `781bb74`
- **`src/pages/AdminDashboardPage.tsx`**
  - Loaded `quizStarts` in parallel inside `loadAll` and passed it to both `EntriesTab` and `DashboardTab`.
- **`src/components/admin/EntriesTab.tsx`**
  - Added a **Completed** | **Started / Not Submitted** tab switcher.
  - Shows incomplete leads (computed by excluding IDs already in `entries`), with KPI strip, shared search/date/gender/age filters, mobile cards + desktop table, pagination (`15`/page), CSV export, and press-and-hold **Delete record**.
  - Added a one-tap **WhatsApp Follow-Up** (`MessageCircle`) button on every incomplete lead card/row opening `https://wa.me/91<phone>` with a polite pre-filled reminder linking to `https://dasoasmiquiz.vercel.app/`.

### 4. Public QR Poster Page — Commit `06cfee1`
- **`src/App.tsx`**
  - Removed the admin-only `ProtectedRoute` wrapper from `/poster` so anyone using the press-and-hold logo shortcut (or visiting `/poster`) can view and print the bilingual QR poster without signing in.
- **`src/pages/PosterPage.tsx`**
  - Changed the **Back** button from a hardcoded `/admin` link to `navigate(-1)` with fallback to `/`.

### 5. Replace `xlsx` with Lazy-Loaded `exceljs` — Commit `781bb74`
- **`package.json` & `package-lock.json`**
  - Uninstalled `xlsx` (removing its direct prototype pollution / ReDoS advisories) and installed `exceljs`.
- **`src/utils/quizUtils.ts`**
  - Rewrote `parseQuestionsExcel`, `downloadQuestionImportTemplate`, and `exportQuestionsToExcel` to use `exceljs` via dynamic `await import('exceljs')` with bold headers and safe cell unwrapping (`richText`, formulas, hyperlinks, dates).
  - Shrunk the main participant JS bundle from **~1,656 kB → ~1,264 kB** (`exceljs` loads lazily only when admins use Excel import/export/template).
- **`src/components/admin/QuestionBankTab.tsx`**
  - Updated handlers to `await` async Excel helpers and restricted Excel uploads to `.xlsx` (with a clear message for legacy `.xls` files).
- *Note:* `npm audit` still flags 2 transitive Node-only sub-dependencies inside `exceljs` (`unzipper <= 0.12.4`, `uuid < 11.1.1`) which are not executed in the browser bundle.

### 6. Dashboard Insights, Avg Time KPI & Compact Sub-Tabs — Commit `781bb74`
- **`src/components/admin/DashboardTab.tsx`**
  - Added **Avg time taken** KPI card (with **Fastest** time subtext); updated KPI grid to `lg:grid-cols-5` (balanced `2×2` + full-width 5th card on mobile).
  - Restructured the dashboard into **3 compact sub-tabs** with **Tab Pill Glide** (`framer-motion` `layoutId`), **Badge Pop** count pills, and smooth vertical `AnimatePresence` transitions (inspired by `visual-ideas.md`):
    1. **Leaderboard** *(default)* — Top Scorer(s) of the Day, All-Time Top Scorer(s), Daily Leaderboard, Recent 7 Days.
    2. **Engagement** — Start → Submit Conversion (today & all-time), Repeat vs New Participants (today & all-time repeat rate), and Demographics Snapshot (Male/Female split + Age groups across unique phone numbers).
    3. **Questions** — Most-Missed Questions (top 5 lowest accuracy), Most Simple Questions (top 5 highest accuracy / *"Never missed"*), and 2-column Category-wise Accuracy progress bars.
  - All insights are computed client-side from existing data with **zero extra Firestore reads**.

### 7. PWA (Add to Home Screen) & One-Tap Install Button — Commit `781bb74`
- **Generated PNG app icons** matching `public/favicon.svg`:
  - `public/apple-touch-icon.png` (`180×180`)
  - `public/icon-192.png` (`192×192`)
  - `public/icon-512.png` (`512×512`)
  - `public/icon-512-maskable.png` (`512×512`, maskable safe padding)
- **`public/manifest.webmanifest`** — App name, short name, `standalone` display, theme `#1E3A5F`, background `#F6F7F9`, and PNG icons.
- **`public/sw.js`** — Lightweight service worker (network-first for navigation, cache-first for same-origin static assets, ignores Firebase/Google/external APIs).
- **`src/main.tsx`** — Registers `/sw.js` in production builds (`import.meta.env.PROD`).
- **`index.html`** — Added manifest link, `apple-touch-icon`, `theme-color`, and mobile web-app meta tags.
- **`vercel.json`** — Added headers for fresh `sw.js` (`max-age=0, must-revalidate`) and `application/manifest+json`.
- **`src/hooks/useInstallPrompt.ts` & `src/components/InstallAppButton.tsx`** — Captures `beforeinstallprompt` globally for one-tap install on Android/Chrome/Edge, shows an inline Safari tip on iOS, and auto-hides once installed.
- Placed cleanly on **Quiz start** (`QuizPage.tsx`), **Completion card** (`QuizPage.tsx`), and **About** (`AboutPage.tsx`).

### 8. One-Click WhatsApp Daily Summary (Dashboard) — Local (Ready to Commit)
- **`src/components/admin/DashboardTab.tsx`**
  - Added **`Today's WhatsApp Summary`** (`wa.me/?text=...`) and **`Copy`** buttons right beside the Dashboard sub-tabs (automatically tracks the selected date, defaulting to today).
  - Privacy-safe formatted message (no phone numbers, age, or gender) containing:
    - `*Today's attempts:*` (or `*Attempts:*` for past dates)
    - `*Conversion:*` submitted / started (`%`) when incomplete starts exist
    - `*Players:*` `repeat · new`
    - `*Top Scorer(s)*` (supports multiple ties)
    - `*Most-Missed*` and `*Most Simple*` questions for that day (with `% right`)
  - Excluded Avg Score, Avg Time, and footer play link per preference.

### 9. Repo Housekeeping & Day-Wise Logs
- Updated local git `origin` remote to `https://github.com/kartavyam150/dasoasmiquiz.git`.
- Deployed updated `firestore.rules` to `igneous-cinema-mm2sj`.
- Added day-wise enhancement logs covering full repo history (`2026-12-21-enhancements.md` through `2026-12-26-enhancements.md`).

### 10. Project Rule in `agents.md`
- **`agents.md`**: Added the **Daily Enhancement Log on Every Commit** workspace rule so every future commit creates or updates that day's `YYYY-MM-DD-enhancements.md` and stages it alongside code changes in the same commit.

### 11. PWA Install Button Visibility & Early Prompt Capture Fix
- **`src/hooks/useInstallPrompt.ts` & `src/main.tsx`**: Exported and invoked `initInstallPrompt()` immediately at app startup so early `beforeinstallprompt` events fired while Firestore config loads are never missed.
- **`src/components/InstallAppButton.tsx`**: Updated `canShow` to stay visible on all non-installed browsers; triggers the native 1-tap install dialog when ready, shows a Safari Share tip on iOS, and shows a browser menu (`⋮`) fallback tip on other browsers until installed.

### 12. Full Backup, Duplicate Question Checker, Pre-Scheduled Quizzes, Offline Banner & Festival Theme Auto-Schedule
- **One-Click Full Backup (`src/components/admin/SettingsTab.tsx`, `src/pages/AdminDashboardPage.tsx`, `src/utils/quizUtils.ts`)**: Added `exportFullBackupJson` and a **Download Backup** card exporting Questions, Entries, Started Leads, Daily Sets, and Settings to `dasoasmi-backup-YYYY-MM-DD.json`.
- **Duplicate Question Checker (`src/components/admin/QuestionBankTab.tsx`, `src/utils/quizUtils.ts`)**:
  - Preserved source `rowNumbers` across `.xlsx`, `.csv`, and `.json` bulk imports and added `normalizeQuestionText`.
  - Inline duplicate warning inside the single Add / Edit Question modal.
  - Bulk Import modal shows a 4-stat overview (`Rows detected` | `New to add` | `Duplicates` | `Issues`), lists every duplicate with its exact row number and reason (already in bank or repeats an earlier row in the file), includes a quick `Delete Sample Questions (N)` shortcut when samples exist, and uses a dynamic submit button (`Add N without duplicates` / `Import N Questions` / disabled when all rows duplicate).
- **Pre-Schedule Tomorrow's / Festival Quizzes (`src/components/admin/DailySetsTab.tsx`, `src/services/adminService.ts`)**: Added `saveScheduledDailySet`, **Schedule** (`+ Schedule Date`), and **Edit Questions** modal to pick any date and lock 1–20 chosen active questions in `dailySets/{dateKey}`.
- **Offline-Safe Indicator (`src/components/OfflineBanner.tsx`, `src/App.tsx`)**: Added a global bottom banner notifying users when offline (answers stay saved locally) and confirming briefly when back online.
- **Festival Theme Auto-Schedule (`src/types/theme.ts`, `src/context/ThemeContext.tsx`, `src/components/admin/ThemesTab.tsx`, `src/services/quizService.ts`, `src/services/adminService.ts`, `firestore.rules`)**: Added optional date-range `schedules` on `settings/themeConfig` (IST) so festival themes activate automatically on scheduled dates and revert afterward.
- **Pending Enhancements Tracker (`pending-enhancements.md`)**: Recorded **Weekly & Monthly Leaderboard** (#4) and **Bilingual Questions (EN/HI)** (#6) with design options and open decisions for the next session.

### 13. Offline Theme Config Cache & Admin Offline Verification Fix
- **Fail-Closed Theme Default & Cache (`src/types/theme.ts`, `src/services/quizService.ts`, `src/context/ThemeContext.tsx`)**:
  - Changed `DEFAULT_THEME_CONFIG.allowUserOverride` to `false` so participants never see the Theme switcher before Firestore confirms it is allowed.
  - Added `dasoasmi_theme_config_cache` in `localStorage` so returning devices keep the exact published theme, greeting, `allowUserOverride`, `allowedThemes`, and festival `schedules` even offline with zero flash.
- **Admin Offline Access Check (`src/hooks/useAuth.ts`, `src/pages/AdminLoginPage.tsx`)**:
  - Distinguished `offline-error` from confirmed `not-admin` when `getDoc('admins/{uid}')` fails due to network/offline errors.
  - Added a clean **"Unable to verify access offline"** card (no false `"Admin record not found"`, no UID or Firebase Console setup instructions exposed on network errors) and automatic retry on `window 'online'`.

### 14. Offline Config Cache, Silent Auto-Retry on Reconnect & Security Headers
- **Cached Quiz & WhatsApp Configs (`src/services/quizService.ts`, `src/pages/QuizPage.tsx`)**:
  - Cached live `quizConfig` (`dasoasmi_quiz_config_cache`) and `whatsappConfig` (`dasoasmi_whatsapp_config_cache`) in `localStorage` so returning offline users see the exact admin question count, timer, and WhatsApp link instead of default values.
  - Hid the question-count / timer metadata line for first-time offline visitors without cached config (`hasRealConfig`), preventing a misleading default `15 questions` flash.
- **Silent Auto-Retry on Reconnect (`src/pages/QuizPage.tsx`, `src/context/ThemeContext.tsx`, `src/pages/AdminDashboardPage.tsx`)**:
  - Automatically re-fetches failed quiz config, theme config, and admin dashboard data on `window 'online'` without forcing a jarring full-page reload mid-quiz.
- **Security Headers (`vercel.json`)**:
  - Added global `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()` headers while keeping `sw.js` and `manifest.webmanifest` headers intact.

---

## Recap of Earlier Milestones Since `2026-12-22-enhancements.md`

- **2026-12-23 (`7f0b236`, `719b232`, `6943911`):**
  - Renamed UI/exports `Daymark` → `Dasoasmi`; added `@_dasoasmi_` and `https://dasoasmi.vercel.app/` links on About page.
  - Added dedicated **Dashboard** tab, **WhatsApp Settings** tab (`settings/whatsappConfig`), compact mobile completion card, dynamic Share Score (WhatsApp + Copy), press-and-hold delete (`ConfirmDialog`), bilingual A4 QR poster (`/poster` & `poster/`), `favicon.svg`, `og-image.jpg`, and `vercel.json`.
  - Added strict 10-digit frontend phone validation (`6–9`, blocking repeated/sequential dummy numbers).
- **2026-12-24 (`a7201f0` — PR #5):**
  - Added **Festival & Scripture Theme Engine** with 11 themes, 4 generated artwork banners in `public/themes/`, admin `allowedThemes` visibility controls, `framer-motion` + `canvas-confetti`, `firebase.json`, and mobile responsiveness fixes.
- **2026-12-25 (`a52f099` — PR #6; `5bfc7f7` — PR #7):**
  - Polished full-score share message to mention the Leaderboard Topper badge.
  - Added `visual-ideas.md` (reel-by-reel UI/UX research), loading skeletons, `Toggle Squash`, `Badge Pop`, `Accordion Glide` answer review, `Underline Sweep` / `Sticky Header Shrink`, mobile card layouts, dark-theme `StatusBanner` contrast fixes, and **press-and-hold (`1.2s`) logo shortcut to `/poster`**.

---

## Next Steps
- Merge `enhancements` → `main` on GitHub so Vercel deploys today's commits (`06cfee1` and `781bb74`).
- Optional: test the live **Install App** button on Android Chrome, iOS Safari, and desktop Chrome/Edge once deployed.
