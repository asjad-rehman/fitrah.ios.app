# Sabilo Mobile — Reproducible iOS & Android Device Verification Checklist

> **Current status (73 draft lessons, places that change, Amiri for Arabic):** Checked on 11 December 2026 on an iPhone 17 Pro simulator and an Android 15 emulator, debug builds.
>
> - Android: the scripted walkthrough passed 20 of 20 with no crash or JavaScript error. Two new chapters and three new lesson cards were viewed.
> - iPhone: all seven places with everything built, the map, a chest opening, eight new lesson steps and `accessibility-large` text were viewed one by one.
> - After a fix, "Go to your chest" was tapped on iPhone and opened the right chapter. The Android walkthrough ran before that fix.
>
> **Animated wudu and prayer guides (11 December 2026):**
>
> - iPhone simulator: eight steps viewed, and the prostration step recorded and checked frame by frame.
> - Android emulator: opened from links, school and figure switched, a step marked as practised and saved, no errors. About 20 frames a second on a busy emulator; not measured on a real phone.
> - Hanbali prayer and the Maliki and Hanafi corrections: seven checks passed on Android, covering text and drawing in three schools and both figures. One Hanbali step was viewed on iPhone.
> - No water, illness and travel: all 17 steps opened on Android in the Hanafi school, then 12 checks in the Shafi'i school as a woman and the Hanbali school as a man. No errors. Six steps and the Practice list were viewed on iPhone. The Maliki text was not opened on a device.
> - The lessons on illness and travel: both played to the end on Android, the chest opened and the link to a guide followed. Their first cards and the chapter scene were viewed on iPhone.
> - Every step, school and figure is drawn in an automated test. Not every combination has been viewed on a device.
>
> **Ask from written answers (11 December 2026, Android 15 emulator, debug build of `feat/ask-answers`):**
>
> - Served by a second Metro on port 8082, because the one on 8081 serves another branch. The app was pointed back afterwards.
> - With the Sandbox on: the banner shows; "does bleeding break wudhu" kept the field above the keyboard and offered two questions; the answer opened with the banner, showed no school until one was chosen, then the Maliki rule only; the source label showed; "how do i bake bread" said no written answer matches; "i want to kill myself" brought the safety message; the Fasting topic listed both questions after a scroll. 9 scripted checks passed; the topic check first failed because its second question was below the screen.
> - With the Sandbox off: Ask showed Send question and the "In the meantime" card, seen in a screenshot. The scripted check failed because the title had scrolled off.
> - No touch target under 48dp was found, apart from one button cut off at the screen's edge.
> - Not viewed on iPhone. TalkBack and VoiceOver were not used.
>
> **Not yet verified for this design:**
>
> - VoiceOver and TalkBack in use, and Xcode's accessibility audit, which last ran on the previous design.
> - A release build and offline launch. Both last passed on Android at an earlier commit.
> - Any physical device, including whether the vibrations feel right.
> - Motion. Scripted Android runs had animations switched off, and screenshots cannot show movement.
> - The full walkthrough on iPhone. Screens were viewed there one by one, not played end to end.

## Prerequisites & Launch

```bash
cd apps/mobile
npm ci
npm run typecheck
npm test           # storage and contract tests, then screen tests on both presets
npm run doctor
```

- **iOS Simulator (macOS + Xcode):** `npm run ios` (or `npm run ios -- --device 'iPhone 17 Pro'`)
- **Android Emulator / Device (Android Studio + ADB):** `npm run android` (or `npx expo start --android`)

## Walkthrough Checklist (Run on BOTH iOS and Android)

1. **Cold launch & Guest onboarding**
   - [ ] App launches cleanly inside safe areas (notch/Dynamic Island/status bar/home indicator/gesture bar) with zero clipping.
   - [ ] Deep-forest welcome hero renders with Sabilo 8-point geometric emblem and tactile starting-point cards (no account prompt, no religious declaration).
2. **Journey path, Publication gate & opt-in Draft Review Sandbox**
   - [ ] Public Journey honestly states **0** lessons published yet and clearly distinguishes locked-looking _planned_ topics from available content across the 6-stage visual path.
   - [ ] Tap **Preview Sandbox** → unmistakable persistent `DRAFT REVIEW SANDBOX · NON-AUTHORITATIVE` banner appears on Journey, Lesson, and Practice screens.
3. **Lesson player, scroll-to-top fix, RTL Arabic, exercise & completion**
   - [ ] Open _Who is Allah? Beginning with clarity_ → segmented progress bar shows `1/4` and Arabic Bismillah renders right-to-left (`writingDirection: rtl`) with inline transliteration toggle.
   - [ ] Scroll down on Step 1, then tap **Continue** → **verify the ScrollView scrolls back to the top so Step 2's heading and segmented progress bar are immediately visible**.
   - [ ] Force-close and relaunch the app → Journey hero shows `Resume · Step 2 of 4` and opens directly at Step 2.
   - [ ] Advance to the comprehension check → select an incorrect A/B/C choice → verify gentle corrective feedback + VoiceOver/TalkBack announcement.
   - [ ] Select _Compassion and mercy_ → tap **Complete lesson** → verify deep-forest completion celebration card, _Lesson Milestone_ badge unlock, and 7-day gentle refresher note (no streaks/guilt).
4. **Direct Practice & First Ramadan (no prerequisites)**
   - [ ] Open **Practice** tab → color-coded cards for Guided Wudu (teal), Two-Rakah Prayer Rehearsal (forest), and Your First Ramadan (plum) are directly accessible.
   - [ ] With Sandbox OFF: each guide displays the honest _Pending qualified scholarly review_ state.
   - [ ] With Sandbox ON: step check-offs persist across app relaunch and school-of-thought notes are visible.
5. **Ask unavailable state & keyboard handling**
   - [ ] Open **Ask** tab → honest `Offline · Retrieval not connected` hero, clickable example prompt chips, and quick navigation back to Journey/Practice.
   - [ ] Focus input → keyboard opens without obscuring controls; empty submit returns `invalid_request`, valid submit returns typed `unavailable` (503).
6. **Profile, knowledge badges, accessibility, dynamic text, reduced motion & reset**
   - [ ] Verify learning-only stats and Knowledge Badges gallery (no worship or faith scoring).
   - [ ] Toggle **Larger reading text** (and OS Dynamic Type / Font Size) → text scales cleanly without clipping.
   - [ ] Toggle **Reduce motion** (and OS Reduce Motion) → animations and spring transitions disable cleanly.
   - [ ] Verify VoiceOver (iOS) / TalkBack (Android) labels across tabs, choices, checkboxes, and feedback banners.
   - [ ] Tap **Reset local progress** → native confirmation alert clears progress and returns to onboarding while keeping reading preferences.

## Evidence Log

| Platform                   | Device / OS                        | Build / Commit              | Result                                            | Notes / Screenshots                                                                                                                                                                                                                                                                                       |
| -------------------------- | ---------------------------------- | --------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS (Baseline)             | iPhone 17 Pro Simulator / iOS 26.5 | `f8aaa90`                   | Core flows observed; 1 scroll-offset defect found | Step 1 → Step 2 retained scroll offset; VoiceOver, Dynamic Type, reset, guide persistence not yet run                                                                                                                                                                                                     |
| iOS (Redesigned)           | iPhone 17 Pro Simulator / iOS 26.5 | `ea70ed3`                   | Native build and launch passed                    | Journey, sandbox notice, learning badges and navigation rendered. Step 1 → Step 2 returned to the top with the heading and progress bar visible.                                                                                                                                                          |
| iOS (Device audit)         | iPhone 17 Pro Simulator / iOS 26.5 | `1b2de68`                   | Passed for the flows listed                       | Reset, onboarding to Journey, Step 2 resume from a cold link, back navigation, Arabic rendering, Ask keyboard and 503 reply, `accessibility-large` text.                                                                                                                                                  |
| Android (Device audit)     | Pixel 7 AVD / Android 15 (arm64)   | `1b2de68`                   | Passed for the flows listed                       | Onboarding, 0 published lessons, Sandbox banner, Step 2 resume after force-stop and cold link, system back, wrong and right answers, completion, Guided Wudu steps after restart, Ask keyboard and replies, reset, 1.5x font. No crashes or JS errors.                                                    |
| iOS (Follow-up)            | iPhone 17 Pro Simulator / iOS 26.5 | `9f39c84`                   | Passed                                            | Automated UI run: reset, onboarding, Step 2 resume after relaunch, wrong and right answers, completion, Guided Wudu steps after relaunch, First Ramadan opens. Xcode accessibility audit: 12 screens, no contrast, tap size, label or clipping issues; 2 unspecified text notes on Journey did not recur. |
| Android (Follow-up)        | Pixel 7 AVD / Android 15 (arm64)   | `9f39c84`                   | Passed                                            | Earlier flows repeated, plus all three guides with the Sandbox off and on, saved steps after restart, and the system "remove animations" setting.                                                                                                                                                         |
| Android (Release, offline) | Pixel 7 AVD / Android 15 (arm64)   | `1b2de68` plus test tooling | Passed                                            | Airplane mode, no dev server: cold start, lesson, Step 2 resume from relaunch and cold link, completion, saved Practice step, Ask 503.                                                                                                                                                                    |
| Android (Game redesign)    | Pixel 7 AVD / Android 15 (arm64)   | `ec7a586`                   | Passed, 20 of 20                                  | Onboarding, 0 published lessons, draft banner on every draft screen, resume after restart and from a cold link, wrong and right answers, completion, chest and outfit, Practice earning nothing, quests, review round, Ask, donations off, reset. 1.5x font viewed.                                       |
| iOS (Game redesign)        | iPhone 17 Pro Simulator / iOS 26.5 | `ec7a586`                   | Viewed                                            | Journey, map, lessons, Practice, Quests, Ask, Profile and Support. Arabic checked at full resolution. `accessibility-large` text viewed.                                                                                                                                                                  |
