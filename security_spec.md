# Security Specification — Daymark Daily Quiz

## 1. Data Invariants
1. **Admin Allowlist Integrity (`admins/{uid}`):** Authenticated users can only `get` their own document (`request.auth.uid == uid`). Listing and all client writes are strictly denied.
2. **Configuration & Question Bank (`settings/quizConfig`, `questions/{questionId}`):** Publicly readable (`settings/quizConfig` get, `questions` get and active-only list). Only verified admins (whose `admins/{uid}` doc exists) may create, update, or delete.
3. **Daily Set Immutability (`dailySets/{dateKey}`):** Public `get`, admin-only `list`. Any client may `create` a daily set **only if it does not already exist**, enforcing `dateKey` match and bounded `questionIds` (1–20 strings). Only admins may `update` or `delete`.
4. **Zero-PII Attempt Locks (`attemptLocks/{lockId}`):** Public `get` only; `list` is strictly denied. Document must contain **only** `dateKey` and `submittedAt` (`== request.time`). Creation requires an atomic sibling `entries/{lockId}` document via `existsAfter()`.
5. **Strict Entry PII Isolation (`entries/{entryId}`):** Strictly admin-only `get`, `list`, `update`, and `delete`. Public `create` is allowed **only if** the document does not already exist, `entryId == normalizedPhone + '_' + dateKey`, payload strictly matches allowed keys and bounds, `submittedAt == request.time`, and the matching `attemptLocks/{entryId}` is written atomically via `existsAfter()`.
6. **Temporal Integrity:** All `createdAt`, `updatedAt`, and `submittedAt` fields must equal `request.time`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Shadow Admin Creation:** Unauthenticated or authenticated write to `admins/{uid}` with `{ email: "evil@x.com", role: "admin" }` -> DENIED.
2. **Cross-UID Admin Read:** Authenticated user A calling `get` on `admins/{userB}` -> DENIED.
3. **Public Entries List:** Unauthenticated user calling `list` on `entries` -> DENIED.
4. **Public Entry Get:** Unauthenticated user calling `get` on `entries/9876543210_2026-12-21` -> DENIED.
5. **PII Leak in AttemptLock:** Creating `attemptLocks/9876543210_2026-12-21` with extra key `name: "Alice"` -> DENIED by `hasOnly(['dateKey', 'submittedAt'])`.
6. **Orphaned AttemptLock:** Creating `attemptLocks/9876543210_2026-12-21` without creating `entries/9876543210_2026-12-21` in the same batch -> DENIED by `existsAfter`.
7. **Orphaned Entry (Bypassing Daily Limit):** Creating `entries/9876543210_2026-12-21` without creating `attemptLocks/9876543210_2026-12-21` -> DENIED by `existsAfter`.
8. **Duplicate Attempt Overwrite:** Calling `create` or `update` on an existing `entries/9876543210_2026-12-21` as a participant -> DENIED.
9. **Spoofed Timestamp:** Submitting an entry with `submittedAt` set to a client date from yesterday -> DENIED by `submittedAt == request.time`.
10. **Daily Set Key Poisoning:** Creating `dailySets/invalid_id` or `dailySets/2026-12-21` with `dateKey: "2026-12-20"` -> DENIED.
11. **Oversized Array / String Exhaustion:** Creating an entry with 500 `questionIds` or a 10KB `name` -> DENIED by `.size()` guards.
12. **Non-Admin Settings Tampering:** Updating `settings/quizConfig` as a non-admin user -> DENIED.
