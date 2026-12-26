# Two-AI Collaboration Protocol (Author + Independent Reviewer)

How Antigravity (Author) and Codex / external reviewers collaborate on `sbcosmetics-atelier` without overwriting fixes or producing false PASS reports.

## 1. Roles
- **Author (primary coding agent):** implements changes in the main repository, runs local L1–L4 verification, commits atomically, pushes only when authorized, and monitors GitHub Actions to completion per the `Remote Verification Rule` in `AGENTS.md`.
- **Independent Reviewer (audit agent):** inspects the exact commit SHA, live app, and real CI logs/artifacts. Never pushes directly to `main` and never overwrites the working repository wholesale.

## 2. Handoff & Merge Rules
- Always reference the exact commit SHA (`git rev-parse HEAD`) and list modified files (`git diff --stat`).
- When porting improvements from a reviewer sandbox (e.g. a temporary V2 clone), **cherry-pick by merit** — never copy entire directories over `main` and never delete existing working fixes.
- Keep `1 logical concern = 1 atomic commit` using Conventional Commits (`feat`, `fix`, `refactor`, `test`, `ci`, `docs`).

## 3. Honesty & Completion Gate
- Local `PASS` never equals remote `DONE`. After any push, inspect every GitHub Actions job for that SHA and report actual URLs and conclusions.
- Never claim `DONE` while any required check or CI job is `queued`, `in_progress`, `failed`, `skipped`, `REVIEW REQUIRED`, or `BLOCKED`.
- Never weaken assertions, raise `design-system.baseline.json`, or run `test:visual:update` automatically to hide a failure.
