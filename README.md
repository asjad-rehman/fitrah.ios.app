# Sabilo

**Learn Islam, one step at a time.** Sabilo is an iOS and Android app for people exploring Islam, new Muslims and returning learners. It works without an account, keeps progress on the phone, and treats learning as a journey through seven places, with guides that show how worship is done in each of the four Sunni schools.

The working brand is subject to trademark and domain clearance. The repository URL still says `fitrah.ios.app`; renaming it needs the founder's approval.

## Status

| Part                                                 | State                                                                                                                                                    |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mobile app (`apps/mobile`)                           | Expo SDK 58, React Native 0.88. Runs on iOS and Android. Release builds made for both.                                                                   |
| Lessons                                              | 73 lessons in 7 chapters and 25 units. **All drafts.** Published count is 0 until a qualified scholar approves them.                                     |
| Practice guides                                      | 7 animated guides (wudu, two-unit prayer, first Ramadan, no water, illness, travel, wiping over socks), each shown for one school at a time. All drafts. |
| Ask                                                  | 20 answers written in advance (drafts), plus a private beta search of Qaf's library through a Cloudflare Worker.                                         |
| Game                                                 | Sparks, learning days that never reset, daily and weekly quests, chests that build each place, outfits, badges, five characters to choose from.          |
| Web prototype (`src`, Vite)                          | Reference only. Not the product.                                                                                                                         |
| Backend (`worker`, `packages/contracts`, `supabase`) | Contracts, catalog, progress sync and migrations. Not yet used by the mobile app, which is offline-first.                                                |

Draft material appears only in the **Draft Review Sandbox**, behind a banner that says no scholar has reviewed it. Nothing has been published or submitted to an app store.

## Run the mobile app

Requirements: Node 22 (`/opt/homebrew/opt/node@22/bin`), Xcode 26.6 or later for iOS, Android SDK and Java 17 for Android.

```bash
cd apps/mobile
npm ci
npx expo start            # then press i (iOS simulator) or a (Android emulator)
```

The private beta search needs a Worker address at build time. Put it in `apps/mobile/.env.local` (git-ignored) as `EXPO_PUBLIC_ASK_ORIGIN=...`. Never commit it, because this repository is public. Without it, Ask still offers the written answers and asks for the address.

Development builds include picture sheets for checking art by eye: `/dev-scenes`, `/dev-cast` and `/dev-guides?g=wudu&school=maliki&wear=scarf`. They redirect home in release builds.

## Check it

```bash
cd apps/mobile
npm run typecheck          # tsc --noEmit
npm run test:unit          # node:test, content and game rules (141)
npx jest                   # screen tests on iOS and Android presets (228), plays every lesson to the end
cd ../..
npx eslint . && npx prettier --check . && python3 tools/check-rails.py
```

CI runs `backend`, `specs`, `verify` and `mobile` on every pull request. See [docs/TESTING.md](docs/TESTING.md).

## Where things are

```
apps/mobile/src/
  app/            screens (Expo Router): tabs, lesson, practice guide, answer, map, review, support, dev sheets
  content/        chapters, lessons, exercises, guides, Ask answers, the publication gate
  design/         tokens, fonts, UI kit, characters, chapter scenes, Practice covers, icons
  features/       lesson player, animated guide scenes (demo/), Ask search, journey path
  state/          guest progress and game state on the phone (AsyncStorage)
  __tests__/      unit tests (node:test) and screen tests (jest)
tools/            qaf.py (source checks against Qaf), rulings.py (school rulings cut from print)
worker/           Cloudflare Worker: API, private beta Ask search, progress sync
packages/contracts shared types, validation, publication gate
supabase/         database migrations (owner-only RLS)
docs/             product, architecture, design, content rules, tasks and test evidence
```

## Read next

- [AGENTS.md](AGENTS.md): rules every contributor and agent follows
- [docs/MOBILE_ARCHITECTURE.md](docs/MOBILE_ARCHITECTURE.md): how the app is built, and how content and sources flow
- [docs/UI_GRAPHICS.md](docs/UI_GRAPHICS.md): the visual system, characters, scenes and animated guides
- [docs/CONTENT_POLICY.md](docs/CONTENT_POLICY.md) and [docs/CONTENT_LIFECYCLE.md](docs/CONTENT_LIFECYCLE.md): how a draft becomes published
- [docs/GAME_PLAN.md](docs/GAME_PLAN.md): the game, chapters and cast
- [docs/API.md](docs/API.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/WORKSTREAMS.md](docs/WORKSTREAMS.md)
- [docs/TASKS.md](docs/TASKS.md): every change with its test evidence

## Rules in short

No account or declaration of religion is needed. Guest progress stays on the phone. Published religious claims need a traceable source and a qualified human's approval; drafts are never presented as guidance. No AI rulings, no invented citations, no blending of school positions, no piety scores or punishing streaks. Secrets stay server-side. No analytics, paid services, store submissions or publication without the founder's approval.
