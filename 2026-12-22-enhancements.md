# Daymark Daily Quiz — Enhancements Plan

- **Date:** 2026-12-22
- **Branch:** `enhancements`
- **Status:** Implemented (verify Firestore rules deploy & any extra About page info)

---

## 1. Delete Multiple Questions / Delete Sample Questions at Once

**Request:** When sample questions (or multiple questions) are added, there is currently no option to delete multiple questions or remove them all at once—they must be deleted one by one.

**Current Behavior:**
- `src/services/adminService.ts` only provides `deleteQuestion(questionId: string)` (lines 147–154).
- `src/components/admin/QuestionBankTab.tsx` only shows a single-row delete button (`Trash2` icon, lines 387–394) that triggers one `ConfirmDialog` at a time.

**Where & What to Change:**
- **`src/services/adminService.ts`**
  - Add `bulkDeleteQuestions(questionIds: string[]): Promise<number>` using chunked Firestore `writeBatch` (chunks of 400, matching `bulkImportQuestions`).
- **`src/components/admin/QuestionBankTab.tsx`**
  - Add multi-select state (`selectedIds: Set<string>`).
  - Add a checkbox per question row and a **Select All (visible/filtered)** checkbox.
  - Show a bulk-action bar when one or more questions are selected with **Delete Selected (N)** and **Clear Selection**.
  - Add a **Delete Sample Questions (N)** button (shown when questions prefixed with `[Sample]` exist) to quickly select/remove all sample questions at once.
  - Add a `ConfirmDialog` confirming the exact count before executing `bulkDeleteQuestions`.
  - Clear selection and refresh the list after deletion.

---

## 2. Excel Import, Template Download & Upload Overview Card

**Request:** In Bulk Import, add support for importing Excel files, add an option to download an import template containing one example row and column details, and display a small overview card showing how many questions will be added when a file is uploaded.

**Current Behavior:**
- `package.json` has no Excel parsing/generation library installed.
- `src/utils/quizUtils.ts` (`parseQuestionsImport`, lines 267–429) only parses `.json` and `.csv` text content.
- `src/components/admin/QuestionBankTab.tsx` Bulk Import modal (lines 558–661) only accepts `.json,.csv,application/json,text/csv`, uses `FileReader.readAsText`, has no template download button, and shows only a minimal green banner with the valid count and first question text.

**Where & What to Change:**
- **`package.json`**
  - Install an Excel library (e.g., `xlsx` / SheetJS) to parse `.xlsx`/`.xls` files and generate downloadable `.xlsx` templates in the browser.
- **`src/utils/quizUtils.ts`**
  - Add Excel parsing helper (e.g., `parseQuestionsExcel(buffer: ArrayBuffer, fileName: string): BulkImportParseResult`) reusing `validateQuestionInput` and supporting header names case-insensitively (`text`, `optionA`, `optionB`, `optionC`, `optionD`, `correctIndex`, `category`, `difficulty`, `explanation`, `isActive`).
  - Add `downloadQuestionImportTemplate()` to generate and download an `.xlsx` template with:
    - **`Questions` sheet:** Required/optional column headers + **1 complete example row** demonstrating valid formatting for every column.
    - **`Instructions` sheet:** Column-by-column details (name, required vs. optional, allowed values such as `correctIndex` `0–3` where `0=A, 1=B, 2=C, 3=D`, `difficulty`: `Easy`/`Medium`/`Hard`, `isActive`: `true`/`false`, and character limits).
- **`src/components/admin/QuestionBankTab.tsx`**
  - Update the file `<input>` `accept` attribute to `.xlsx,.xls,.csv,.json,application/json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel`.
  - Read `.xlsx`/`.xls` files via `arrayBuffer()` / `readAsArrayBuffer` and route them to the Excel parser; keep `.csv`/`.json` support intact.
  - Add a **Download Excel Template** button inside the Bulk Import modal with a short helper note explaining the example row and column guide.
  - Render a compact **Upload Overview Card** after file selection showing:
    - File name
    - Total rows found
    - **Questions to be added** (valid count)
    - Validation issues / skipped rows (if any)
    - Optional quick breakdown (active vs. inactive count and first question preview)

---

## 3. Comment Out `{uid}` Info Line on Admin Login Page

**Request:** Comment out the line on the admin login page containing `{uid}` text.

**Current Behavior:**
- `src/pages/AdminLoginPage.tsx` (lines 199–203) displays:
  ```tsx
  <p className="mt-5 text-xs leading-relaxed text-[#6B7280]">
    Access requires Email/Password authentication enabled in Firebase Console and an authorized{' '}
    <code className="font-mono text-[#111827]">admins/{'{uid}'}</code> document.
  </p>
  ```
- *(Note: lines 64–75 and 102–107 also reference `admins/{'{uid}'}`, but only in the `signedInNotAdmin` state shown after someone signs in without an admin record. Only lines 199–203 will be commented out unless you want the post-login message changed too.)*

**Where & What to Change:**
- **`src/pages/AdminLoginPage.tsx`**
  - Comment out the JSX `<p>` block at lines 199–203.

---

## 4. Restrict Gender Options to Male & Female Only

**Request:** Only `Male` and `Female` should be available for Gender.

**Current Behavior:**
- `src/types/quiz.ts` (lines 5–17) defines:
  - `'Male'`, `'Female'`, `'Non-binary / Other'`, `'Prefer not to say'`
- `src/pages/QuizPage.tsx` (lines 467–471) reads from `GENDER_OPTIONS`.
- `src/components/admin/EntriesTab.tsx` (lines 259–263) reads from `GENDER_OPTIONS`.
- `firestore.rules` (line 195) validates `data.gender in ['Male', 'Female', 'Non-binary / Other', 'Prefer not to say']`.
- `firebase-blueprint.json` (line 193) defines `"enum": ["Male", "Female", "Non-binary / Other", "Prefer not to say"]`.

**Where & What to Change:**
- **`src/types/quiz.ts`**
  - Update `GenderOption` and `GENDER_OPTIONS` to only `'Male'` and `'Female'`.
- **`src/pages/QuizPage.tsx`**
  - Guard draft hydration (line 112) so a previously saved local draft with an old removed gender value resets cleanly to `''` instead of holding an invalid option.
- **`firestore.rules`**
  - Update line 195 to `data.gender in ['Male', 'Female']`. *(Reminder: redeploy Firestore rules after changing.)*
- **`firebase-blueprint.json`**
  - Update line 193 enum to `["Male", "Female"]`.

*(Note: `QuizPage.tsx` and `EntriesTab.tsx` dropdown options automatically update from `GENDER_OPTIONS`.)*

---

## 5. Dedicated Dedication Line on About Page

**Request:** Include one line on the About page dedicated to the lotus feet of HH Lokanath Swami Maharaj.

**Where & What to Change:**
- **`src/pages/AboutPage.tsx`** (new file)
  - Include a respectful, clearly styled dedication line such as:
    > *Dedicated to the lotus feet of HH Lokanath Swami Maharaj.*

---

## 6. Add "About" Page (App Info, Youth Preaching Focus & Instagram Link)

**Request:** Create an About page with brief details about what the application is, highlighting that the quiz focuses on youth preaching, and linking the Instagram account (`@chiyf__`). Keep deciding any extra content for the very end.

**Current Behavior:**
- `src/App.tsx` (lines 38–42) only defines `/` (`QuizPage`), `/admin` (`AdminRoute`), and fallback `*`.
- `src/components/AppHeader.tsx` only accepts `activeRoute: 'quiz' | 'admin' | 'login'` and renders `Daily Quiz` and `Admin` links (hidden on mobile via `hidden sm:flex`).

**Where & What to Change:**
- **`src/pages/AboutPage.tsx`** (new file)
  - Reuse `AppHeader` with `activeRoute="about"` and match the existing clean Tailwind styling (`#F6F7F9` background, white bordered cards, serif heading, `#1E3A5F` accent).
  - Include:
    - Brief description of the Daymark Daily Quiz application.
    - Note that this quiz focuses on youth preaching.
    - Instagram link: `@chiyf__` → `https://www.instagram.com/chiyf__/` (opens in a new tab with `rel="noopener noreferrer"`).
    - Dedication line from Item #5 above.
- **`src/App.tsx`**
  - Import `AboutPage` and add `<Route path="/about" element={<AboutPage />} />`.
- **`src/components/AppHeader.tsx`**
  - Extend `activeRoute` prop union to include `'about'`.
  - Add an `About` navigation link (and make sure it is reachable on both desktop and mobile screens).

---

## Open Questions (to confirm before/while implementing)

1. **Additional About page content:** Confirmed — current content is sufficient.

---

## Additional Enhancements Added (2026-12-22)

### 7. Daily Sets Pagination & Delete
- **`src/services/adminService.ts`**: Added `deleteDailySet(dateKey: string)`.
- **`src/components/admin/DailySetsTab.tsx`**: Added pagination (`10` sets per page) on the locked daily sets list, per-row delete icon button, **Delete Set** button in the inspector header, and a confirmation dialog before deleting.
- **`src/pages/AdminDashboardPage.tsx`**: Passed `onRefresh` to `DailySetsTab`.

### 8. Devanagari (Hindi / Marathi) Font & CSV Polish
- **`index.html` & `src/index.css`**: Added `Noto Sans Devanagari` and `Noto Serif Devanagari` Google Fonts fallbacks.
- **`src/utils/quizUtils.ts`**: Prepended UTF-8 BOM (`\uFEFF`) to `exportEntriesToCsv` for clean rendering in Windows Excel.
- **`src/pages/QuizPage.tsx` & `src/components/admin/DailySetsTab.tsx`**: Relaxed question heading line-height to `leading-relaxed` so Devanagari vowel marks display cleanly.

---

## Backlog / Planned for Later

### 9. KPI Dashboard & Leaderboard (To Be Designed Later)
- **Daily Leaderboard:** View rankings for each individual day (score % descending, duration ascending).
- **Top of Each Day:** Support **multiple toppers** when participants tie for the highest score.
- **All-Time Top Scorers:** Track overall top performers across days (supporting ties / multiple toppers).
- **Additional Admin KPIs:** To be finalized with the user before designing the dashboard.
- **Privacy Requirement:** Any public leaderboard must use a separate non-PII collection (never expose phone numbers, age, or gender from `entries`).

### 10. Completed in Follow-Up Pass (2026-12-23)
- **Share Score (WhatsApp + Copy):** Added in `src/pages/QuizPage.tsx` with automatic **Leaderboard Topper** badge & tag when `score === totalQuestions`.
- **`vercel.json` SPA Rewrite:** Added so `/about`, `/admin`, and `/poster` resolve properly on refresh/direct visits on Vercel.
- **QR Poster:** Kept existing QR image since old URL redirects to `https://dasoasmiquiz.vercel.app/`.
- **Admin Convenience (Point 3):** Delete entry + attempt lock (`EntriesTab.tsx` / `adminService.ts`), Export Question Bank to Excel (`quizUtils.ts` / `QuestionBankTab.tsx`), and Question Bank pagination (`15` per page).
- **Small Cleanups (Point 4):** Replaced `__dirname` with `import.meta.dirname` in `vite.config.ts` and protected `/poster` via `ProtectedRoute` in `src/App.tsx`.
- **Safety Polish:** Upgraded `ConfirmDialog.tsx` destructive buttons to **press-and-hold (1.5s)** to delete.
