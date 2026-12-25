# Dasoasmi Daily Quiz — Pending Enhancements

- **Created:** 2026-12-26
- **Branch:** `enhancements`
- **Purpose:** Track discussed features saved for a future session, including design options and open decisions to confirm before implementing.

---

## 1. Weekly & Monthly Leaderboard (+ WhatsApp Summary)

### Goal
Expand **Admin → Dashboard → Leaderboard** beyond Daily and All-Time so admins can recognize consistent players every week (e.g., Sunday shoutouts) and every month — with zero extra Firestore reads.

### Planned Scope
- Add a period switcher inside **Dashboard → Leaderboard**: `Daily` | `This Week` | `This Month`.
- Support multiple tied toppers cleanly (no phone numbers, age, or gender in shareable summaries).
- Automatically switch the WhatsApp Summary button between **`Today's WhatsApp Summary`**, **`Weekly WhatsApp Summary`**, and **`Monthly WhatsApp Summary`** based on the active period.
- Show games played count per participant alongside score and total time taken.

### Open Decisions (confirm before implementing)
1. **Ranking method for Weekly / Monthly:**
   - **Option A (Recommended):** Sum of **total score** across all quizzes played in the period (rewards both accuracy and daily consistency; tie-breaker: fastest total time).
   - **Option B:** **Average score %** (rewards accuracy regardless of how many days played).
2. **Week start day:** Monday–Sunday (standard) or Sunday–Saturday?

---

## 2. Bilingual Questions (English + Hindi)

### Goal
Allow participants to toggle cleanly between **English** and **Hindi** so families and non-English readers can participate comfortably without duplicating questions or affecting existing data.

### Planned Scope (Option A — Recommended)
- Keep existing `text`, `options`, and `explanation` fields for English (100% backward compatible).
- Add **optional** Hindi fields on questions: `textHi`, `optionsHi` (4 items), `explanationHi` in:
  - `src/types/quiz.ts`
  - `firestore.rules` & `firebase-blueprint.json`
  - Question Bank Add/Edit modal (`src/components/admin/QuestionBankTab.tsx`)
  - Excel import template & parser (`src/utils/quizUtils.ts`)
- Add an **`EN | हिंदी`** toggle on `src/pages/QuizPage.tsx` (shown when Hindi text exists; gracefully falls back to English for any question missing Hindi).

### Open Decisions (confirm before implementing)
1. **Translation scope:** Translate **questions, options & explanations only**, or also translate **quiz UI buttons/labels** (*Start Quiz*, *Next*, *Submit*, *Score*, etc.)?

---

## Optional Future Ideas (Previously Noted)
- **Automated Daily Report Bot (Way A):** Free Telegram bot (via Vercel Cron reading Firestore with Admin SDK) or Meta WhatsApp Cloud API bot on a dedicated business number.
