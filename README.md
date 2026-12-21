# Daymark Daily Quiz

A clean, minimal, mobile-responsive Daily Quiz web application built with React, TypeScript, Tailwind CSS, Firebase Firestore, and Firebase Authentication (client-side Web SDK only).

## Routes
- `/` — Public participant flow (registration, daily attempt check, local draft resume, timed MCQ quiz, and score summary).
- `/admin` — Protected administrator dashboard (Quiz Settings, Question Bank, Participant Entries & Scores, Daily Sets Inspector).

## Project Structure
- `src/types/quiz.ts` — Strict TypeScript interfaces and validation limits synced with `firebase-blueprint.json`.
- `src/lib/firebase.ts` — Firebase Web SDK initialization, connectivity check, and structured Firestore error helper.
- `src/services/quizService.ts` — Participant Firestore queries, daily freshness selection, `localStorage` draft persistence, and atomic `writeBatch` submission.
- `src/services/adminService.ts` — Admin Firestore CRUD, bulk import, 60-question sample seeding, daily set regeneration, and pool health checks.
- `src/hooks/useAuth.ts` — Email/Password authentication hook verified against `admins/{uid}`.
- `src/data/sampleQuestions.ts` — 60 sample general-knowledge MCQ questions for testing multi-day uniqueness.
- `src/pages/` — `QuizPage.tsx`, `AdminLoginPage.tsx`, `AdminDashboardPage.tsx`.
- `firestore.rules` — Hardened security rules enforcing strict PII isolation and atomic entry + lock creation.

## Setup Instructions

### 1. Enable Email/Password Authentication
1. Open the [Firebase Console](https://console.firebase.google.com/) and select your project (`igneous-cinema-mm2sj`).
2. Navigate to **Authentication → Sign-in method**.
3. Enable **Email/Password** and click **Save**.
4. Open the **Users** tab and click **Add user** to create your admin account (email + password).
5. Copy the newly created user's **User UID**.

### 2. Create the `admins/{uid}` Document
1. In Firebase Console, open **Firestore Database** and select database `ai-studio-b76660ef-800b-4e29-bc60-39f6434d2fa1`.
2. Start a collection named `admins`.
3. Set the **Document ID** to the exact **User UID** copied in Step 1.
4. Add two string fields:
   - `email`: your admin email address
   - `role`: `admin`
5. Click **Save**.

### 3. Deploy Firestore Security Rules
If you edit `firestore.rules` locally, deploy it using the Firebase CLI:
```bash
firebase deploy --only firestore:rules
```
You can also paste the contents of `firestore.rules` directly into **Firestore Database → Rules** in Firebase Console and click **Publish**.

### 4. Seed Sample Questions & Test
1. Sign in at `/admin` with your admin email and password.
2. Open the **Question Bank** tab and click **Load 60 Sample Questions** (each question is prefixed with `[Sample]` so you can edit or delete them anytime).
3. Open **Quiz Settings** to adjust question count (10–20), distribution mode (`Same set for all users` vs `Random & different per user`), shuffling, answer review, timer, and timezone (`Asia/Kolkata` by default).
4. Visit `/` on any device to take the daily quiz.

## Security Rules Summary
- `admins/{uid}`: Authenticated users can only `get` their own document; no client writes or listing.
- `settings/quizConfig`: Public `get`; admin-only write.
- `questions/{questionId}`: Public `get` and active-only `list`; admin-only full list and write.
- `dailySets/{dateKey}`: Public `get`; admin-only `list`; `create` allowed once if absent; admin-only `update`/`delete`.
- `attemptLocks/{normalizedPhone}_{dateKey}`: Public `get` only (no `list`); zero PII (`dateKey` and `submittedAt` only); atomic `create` required alongside `entries/{id}`.
- `entries/{normalizedPhone}_{dateKey}`: Admin-only `read`/`update`/`delete`; atomic `create` once if absent alongside `attemptLocks/{id}`.
