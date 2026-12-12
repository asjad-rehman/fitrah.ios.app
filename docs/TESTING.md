# Testing and CI gates

This repository currently has specs only. Add scripts and CI with the first scaffold change, a committed lockfile, and pinned runtime. These gates are requirements, not claims that checks already run.

Local: install from lockfile, lint, format check, TypeScript typecheck, unit tests, production build, and preview smoke test. Test schema validation and publication filtering; progress persistence, resume, corrupt-data recovery, and idempotent merge; lesson feedback; API validation, rate limits, citation abstention, and failure states; RLS cross-user isolation once Supabase exists. A mock does not count as a live Qaf test.

Browser smoke: first guest visit → lesson → feedback → completion → refresh/resume; direct Practice access; offline core content if implemented; assistant unavailable state; keyboard and focus. Check 320px and desktop widths, 200% zoom, reduced motion, Arabic/RTL, contrast, and screen-reader names. Record browser/device and observed result.

CI on pull requests and main pushes: deterministic install, lint, typecheck, unit tests, build; add browser smoke when app exists. Use least-privilege permissions, no production secrets for PRs, lockfile-keyed cache, timeouts, and no deployment from untrusted PRs. Protect main with required checks once CI works.

A task is complete when its acceptance checks pass locally and in CI where available, with evidence in docs/TASKS.md. Religious approval is a separate human gate. A public demo needs a tested URL and manual smoke evidence. Report unavailable checks plainly.

## Mobile P0 verification

The web checks above verify the prototype only. Add iOS and Android mobile CI when the Expo app exists: TypeScript, lint, content/publication tests, component tests, and platform bundle checks. Run guest onboarding, lesson/resume, direct Practice, draft exclusion, and Ask unavailable flows on an iOS simulator and Android emulator or physical device. Check VoiceOver/TalkBack labels, dynamic text, reduced motion, safe areas, touch targets, Arabic/RTL, offline behavior, and on-device persistence. Record OS/device and results. Do not claim mobile P0 complete from Playwright or PWA build output.

Development builds include three picture sheets for checking art by eye: `dev-scenes` (every chapter, bare and fully built, at three widths), `dev-cast` (every character in every mood) and `dev-guides` (every practice-guide picture at five moments; open `/dev-guides?g=wudu`, `prayer`, `nw`, `ill` or `trip`, and add `&wear=scarf` for the second figure). They redirect home in release builds.
