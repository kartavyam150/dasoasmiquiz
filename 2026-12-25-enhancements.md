# Dasoasmi Daily Quiz — Enhancements Log

- **Date:** 2026-12-25
- **Commits:** `a52f099` (PR #6 from `ui-redesign`), `5bfc7f7` (PR #7 from `visual-changes`)

---

## 1. Share Message Polish — `a52f099`
- **`src/pages/QuizPage.tsx`**: Updated the full-score WhatsApp/copy share message to dynamically reference `score/totalQuestions` and state *"and earned the Leaderboard Topper badge!"* (removed broken emoji character).

## 2. Visual Micro-Interactions, Skeletons, Mobile Cards & Logo Poster Shortcut — `5bfc7f7`
- **`visual-ideas.md` (new)**: Collected reel-by-reel UI/UX, animation, and micro-interaction research notes (5 Instagram reels) with a shortlist tailored to Dasoasmi Daily Quiz.
- **`src/components/Skeleton.tsx` (new)**: Added `AuthCheckSkeleton`, `QuizLoadingSkeleton`, and `AdminLoadingSkeleton` (`Skeleton Handoff` replacing bare spinners across `src/App.tsx`, `src/pages/QuizPage.tsx`, and `src/pages/AdminDashboardPage.tsx`).
- **`src/components/AppHeader.tsx`**: Added `Sticky Header Shrink` on scroll, `layoutId` active nav underline sweep, responsive compact mobile layout, and **press-and-hold (`1.2s`) on logo / `Dasoasmi` text** to navigate directly to `/poster`.
- **`src/components/ToggleSwitch.tsx`**: Added playful `Toggle Squash` micro-interaction.
- **`src/components/theme/ThemeSwitcher.tsx`**: Upgraded popover with origin-aware enter/exit animation.
- **`src/components/StatusBanner.tsx`**: Fixed semantic error/success/warning contrast across dark themes.
- **`src/pages/QuizPage.tsx`**: Added `Badge Pop` celebration styling and `Accordion Glide` animated Answer Review sections.
- **`src/components/admin/EntriesTab.tsx` & `src/components/admin/DashboardTab.tsx`**: Added mobile-friendly stacked card lists (`sm:hidden`) and spring bottom sheet detail drawer on mobile / side drawer on desktop (`AnimatePresence`).
- **`src/components/admin/QuestionBankTab.tsx`**: Added `motion.div layout` filter reflow animation.
- **`src/components/admin/DailySetsTab.tsx` & `src/components/admin/ThemesTab.tsx`**: Updated subtle motion/styling polish.
- **`src/index.css`**: Added supporting transition/overflow safeguards (`overflow-x: clip`).
