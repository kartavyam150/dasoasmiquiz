# Dasoasmi Daily Quiz — Enhancements Log

- **Date:** 2026-12-24
- **Commit:** `a7201f0` (PR #5 from `ui-redesign`)

---

## Festival & Scripture Theme Engine (11 Themes)
- **`src/types/theme.ts` (new)**: Defined 11 themes (`classic`, `mandalaArt`, `templeGold`, `lotusIvory`, `indigoVeda`, `gita`, `rathYatra`, `janmashtami`, `kartik`, `neoYouth`, `royalGlass`) with distinct palettes, typography, greetings, and confetti colors.
- **`src/context/ThemeContext.tsx` (new)**: Loads/syncs global theme config from Firestore (`settings/themeConfig`), applies CSS custom properties, and supports per-user switching across admin-allowed themes.
- **`src/components/theme/ThemeDecor.tsx` & `src/components/theme/ThemeSwitcher.tsx` (new)**: Added themed hero banners, card corner ornaments, dividers, backdrop layers, and user-facing theme picker popover.
- **`src/components/admin/ThemesTab.tsx` (new)**: Admin tab to preview themes, set the global active theme, and toggle `allowedThemes` visibility checkboxes for participants.
- **Festival Artwork (`public/themes/`)**: Added 4 generated artwork banners (`gita.jpg`, `rathyatra.jpg`, `janmashtami.jpg`, `kartik.jpg`).
- **Packages (`package.json` / `package-lock.json`)**: Installed `framer-motion` and `canvas-confetti` (with `@types/canvas-confetti`) for celebration bursts on full score and smooth theme transitions.
- **Firestore Config & Rules (`firebase.json`, `firestore.rules`, `firebase-blueprint.json`, `src/services/quizService.ts`, `src/services/adminService.ts`)**:
  - Added `firebase.json` targeting named database `ai-studio-b76660ef-800b-4e29-bc60-39f6434d2fa1`.
  - Added rules and service methods for `settings/themeConfig` and `allowedThemes`.
- **Semantic Theme Token Refactor & Mobile Fixes (`src/index.css`, `index.html`, all pages & admin tabs)**:
  - Migrated hardcoded light colors to semantic theme tokens (`bg-canvas`, `bg-surface`, `text-ink`, `bg-accent`, etc.) across all pages and admin components so light and dark themes render cleanly.
  - Fixed mobile header overflow, dark-theme body background override, and horizontal scroll issues (`overflow-x: clip`).
