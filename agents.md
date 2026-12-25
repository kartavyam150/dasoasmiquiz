# Project Rules — Dasoasmi Daily Quiz

## Daily Enhancement Log on Every Commit
Whenever the user asks to commit changes:
1. Check whether `YYYY-MM-DD-enhancements.md` already exists in the repository root for the current local date (e.g., `2026-12-26-enhancements.md`).
2. If it does not exist, create it following the format of the recent daily logs (header with date, branch, and status, plus concise bullet points grouped by change).
3. If it already exists, append all new changes being committed under a new numbered section without removing existing entries.
4. Stage and commit the updated `YYYY-MM-DD-enhancements.md` file in the **same commit** as the code changes.
