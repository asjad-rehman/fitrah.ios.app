# Sabilo agent rules

Read all documents in docs/ before implementation. Follow docs/WORKSTREAMS.md: Antigravity owns backend/contracts, Replit owns the React Native app, and Codex audits backend pull requests before merge. The founder owns scope, religious publication approval, spending, and release decisions.

1. Build Sabilo as an iOS and Android app. The existing PWA is a prototype and reference, not the product deliverable. Do not rename the repository or publish to app stores without explicit approval.
2. Preserve existing work. Use focused branches from main, keep main deployable, follow workstream path ownership, and never force push.
3. Build one vertical slice first: guest onboarding, reviewed lesson, feedback, saved progress, resume, and direct practice access.
4. Follow docs/ARCHITECTURE.md and docs/API.md. Change contracts, implementation, and tests together. Verify third-party behavior before use.
5. Update docs/TASKS.md with test evidence, review status, demo paths, and blockers. Report actual results, never inferred results.
6. Welcome explorers, new Muslims, and returning learners. Guest use requires no account or declaration of religion.
7. Follow docs/CONTENT_POLICY.md. Published claims require traceable sources and qualified human approval. Drafts are not authoritative.
8. No AI fatwas, fabricated citations, synthetic Quran recitation presented as authentic, or silent merging of school-specific practice.
9. Gamify learning only. No piety score, worship ranking, punitive streak, or pressure to disclose religious identity.
10. Do not copy Duolingo assets, screens, text, sounds, or branding. Use original or licensed assets.
11. Keep secrets server-side. Never commit credentials, service-role keys, user data, .env files, or .dev.vars. No paid provisioning without approval.
12. Guest progress stays local. Personal database rows need owner-only RLS. Validate input/output, limit abuse, and avoid storing chats by default.
13. Core lessons work without AI. Failed services show an honest unavailable state.
14. Target accessible mobile UI: screen-reader labels, focus order, contrast, reduced motion, dynamic text sizing, touch targets, Arabic/RTL, and narrow devices. Retain WCAG 2.2 AA for the web prototype.
15. Use stable IDs and explicit content versions. Progress migration and writes must be idempotent.
16. Lock dependencies, use least privilege, and add no analytics until privacy and consent requirements are defined.
17. Run docs/TESTING.md checks. Do not claim CI, browser coverage, religious review, or live integrations that did not occur.
18. Ask for credentials, destructive changes, repository rename, publication of unreviewed content, paid services, or scope changes. Routine reversible engineering choices can proceed.
