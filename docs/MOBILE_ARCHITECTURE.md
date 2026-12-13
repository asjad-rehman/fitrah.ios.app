# Mobile architecture

How `apps/mobile` is built. Read with [AGENTS.md](../AGENTS.md), [CONTENT_POLICY.md](CONTENT_POLICY.md) and [UI_GRAPHICS.md](UI_GRAPHICS.md). [ARCHITECTURE.md](ARCHITECTURE.md) gives the wider direction, including the backend.

## Stack

| Layer      | Choice                                                                                                                      |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| Runtime    | Expo SDK 58.1, React Native 0.88.2, React 19.3, Hermes                                                                      |
| Navigation | Expo Router 58 (file-based, `src/app`)                                                                                      |
| Drawing    | `react-native-svg` 15.16. Every picture in the app is code; there are no image files besides the app icon.                  |
| Storage    | `@react-native-async-storage/async-storage` 2.2, on the phone only                                                          |
| Fonts      | Baloo Bhaijaan 2 (display), system sans (body), Amiri (Arabic), via `@expo-google-fonts`                                    |
| Other      | `expo-haptics` (feedback), `expo-linking` (sources open in the browser)                                                     |
| Tests      | `node:test` for rules (`npm run test:unit`), Jest with `expo-router/testing-library` for screens on iOS and Android presets |

The app is offline-first. Nothing it needs comes from a server, apart from the optional private beta search in Ask.

## Screens (`src/app`)

| Route              | File                                               | What it does                                                                                         |
| ------------------ | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `/`                | `(tabs)/index.tsx`                                 | Guest welcome, starting point, and optional review preview, then the Journey chapter and next lesson |
| `/practice`        | `(tabs)/practice.tsx`                              | The guides as cards; "When things change" group                                                      |
| `/quests`          | `(tabs)/quests.tsx`                                | Daily and weekly quests, learning days                                                               |
| `/ask`             | `(tabs)/ask.tsx`                                   | Written answers (Sandbox), browse by topic, private beta Qaf search                                  |
| `/profile`         | `(tabs)/profile.tsx`                               | Level, crew (choose your guide), outfits, badges, school and reading settings, reset                 |
| `/lesson/[slug]`   | `lesson/[slug].tsx`                                | The lesson player: read cards and exercises, feedback, completion, chest                             |
| `/practice/[slug]` | `practice/[slug].tsx`                              | An animated guide: step strip, school and figure pickers, sources                                    |
| `/answer/[id]`     | `answer/[id].tsx`                                  | One written answer, one school at a time, with its passages                                          |
| `/map`             | `map.tsx`                                          | All seven places with progress                                                                       |
| `/review`          | `review.tsx`                                       | Review rounds of finished lessons' exercises                                                         |
| `/support`         | `support.tsx`                                      | What a gift would pay for. Takes no money.                                                           |
| `/dev-*`           | `dev-scenes.tsx`, `dev-cast.tsx`, `dev-guides.tsx` | Development-only picture sheets                                                                      |

Tabs are in `(tabs)/_layout.tsx`. The stack and fonts load in `_layout.tsx`. Onboarding records the chosen path and review preview choice in one local write. Draft players show review status alongside their lower controls. List cards and written answers carry status at the point where the draft appears.

## State (`src/state`)

Two stores, both in AsyncStorage, both versioned, both parsed defensively so a bad or old value never crashes the app.

- **Guest progress** (`storage.ts`, `guest.tsx`, `guest-context.ts`), key `PROGRESS_STORAGE_KEY`: starting point, lesson records (`lessonId`, `lessonVersion`, `status`, `currentStepIndex`), guide checklists, preferences (Sandbox, larger text, transliteration, reduced motion). Writes are idempotent; nothing is written before the saved state has loaded.
- **Game** (`game.ts`, `game-context.tsx`, `milestones.ts`), key `sabilo.mobile.game.v1`, `schemaVersion: 1`: sparks, learning days (count only goes up), quests, chests opened, outfits, badges, the chosen guide (`guide`, one of the five characters). `parseGame` drops anything invalid. `resetGame` keeps the chosen guide.

Practice and school-specific written answers start in the Hanafi school. Profile Settings, guides and those answers offer all four Sunni fiqh schools for the current app session. The school choice is **never** saved. Belief lessons begin with al-Tahawi and al-Maydani and explain Maturidi belief while noting some Ash'ari differences; the fiqh picker does not rewrite those lessons. Nothing typed into Ask is saved.

## Content (`src/content`)

- `world.ts`: the seven chapters (camp, belief, obligations, morals, prophet, quran, everyday). Each has colours, a host character and units. Each unit has lessons and a chest that adds something to the place.
- `chapters/*.ts`: lessons written as drafts with `buildChapter` (`build.ts`). A lesson is a list of beats: read cards and activities. `*Text.ts` files hold quoted passages (Quran, Bukhari, Muslim, Riyad al-Salihin, al-Tahawi) with book and page.
- `activities.ts`: the six exercise kinds (`choose`, `match`, `order`, `gap`, `sort`, `spot`). Every kind explains why the answer is right.
- `guides/practice.ts`, `guides/hardship.ts`: guide steps (`PracticeStep`) with `instruction`, `scene`, and per-school `schools` text, plus `women`/`womenInstead` where a book describes something different for women. `PRACTICE_STEPS` maps step ids to steps.
- `ask/answers.ts`: the 20 written answers, per school, with passages.
- `adapter.ts`: the catalog the screens read, the Practice cards (`PLANNED_PRACTICE_PATHWAYS`, `CHANGED_PRACTICE_PATHWAYS`) and `WRITTEN_BEATS`.
- `publicationGate.ts`, `schema.ts`: only `status: 'published'` with an approved review reaches the public catalog. Drafts reach the screens only through `getDraftSandboxCatalog`, when the Sandbox is on.

### How a religious statement gets its source

1. **Quoted passages** in lessons and answers carry book, volume and page. `tools/qaf.py check --save` compares each passage with Qaf's copy of the printed book and records the match.
2. **School rulings** in guides: every line in a step's `schools` must have a matching entry in `tools/rulings.json`. `tools/rulings.py` holds one line per ruling (step, school, book, search query, first words, last words). It searches the book through Qaf, cuts the exact words from the book text, and fails if they are not there. The unit test `practice.test.ts` fails if a school rule has no ruling.
3. **Review**: every lesson, guide and answer has a `review` field. Only a qualified person can approve. `npm run review-pack` writes the scholar's review document from the complete app catalog, including First Ramadan.

Qaf calls use the key in the macOS Keychain (`security find-generic-password -s sabilo-qaf -w`). It is never written to a file or sent to the app. Searches are cached in `dist/qaf`.

## Ask

- **Written answers** (Sandbox only): `features/assistant/match.ts` suggests answers for what is typed; `answer-finder.tsx` and `answer/[id].tsx` show them. The app never generates an answer.
- **Private beta search**: the primary search button opens tester code entry on first use and keeps the code in memory while Ask is open. Release builds use the configured Worker address. `features/assistant/source-search.ts` sends `POST {origin}/api/ask/sources` with `Authorization: Bearer <tester code>`, a descriptive `User-Agent`, and `{question, consent: true}`. The origin must match `https://sabilo-ask-beta.<account>.workers.dev`. The Worker (`worker/src/beta.ts`, `qafLookup.ts`) checks the code, limits searches to 6 a minute, calls Qaf's search, and returns up to three links to original passages. Errors become plain messages: wrong code, busy, unavailable, no connection. The raw network error is never shown.
- The Worker's secrets (`QAF_API_KEY`, `BETA_ACCESS_CODE`) live in Cloudflare only. Its config is `wrangler.beta.jsonc`, which needs the `fetch_redirect_error` compatibility flag.

## Builds

- `app.json`: bundle `com.asjadrehman.sabilo`, scheme `sabilo`, Android `blockedPermissions` (only internet and vibrate remain), iOS `usesNonExemptEncryption: false`.
- `android/` and `ios/` are generated by `npx expo prebuild` and git-ignored.
- **Android release**: `cd apps/mobile/android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a` with Java 17 and Node 22. Signed with the debug key, so it installs directly but is not ready for the Play Store, which needs an upload key and an AAB.
- **iOS release**: `xcodebuild archive`, then `-exportArchive` with an upload export plist, signed by an App Store Connect API key. Bump `CFBundleVersion` for every upload.
- Set `EXPO_PUBLIC_ASK_ORIGIN` at build time through `.env.local`. After any build, search the bundle to confirm that no tester code or Qaf key is in it.

## Tests and what they guarantee

- `chapters.test.ts`: every lesson is placed once, every exercise is sound, every chest has a drawing.
- `contentGate.test.ts`: drafts never reach the public catalog. Counts: 73 lessons, 7 guides.
- `practice.test.ts`: every school rule has its words and page in print; all four schools wherever positions differ; drafts cite only known sources.
- `ask.test.ts`, `sourceSearch.test.ts`: answers and the search client's messages.
- `game.test.ts`, `milestones.test.ts`, `guestStorage.test.ts`: the game never punishes, storage survives bad data.
- `screens/guestFlow.test.tsx`: plays every written lesson to the end, draws every guide frame for every school and figure, checks screen-reader labels and the Sandbox gate.
