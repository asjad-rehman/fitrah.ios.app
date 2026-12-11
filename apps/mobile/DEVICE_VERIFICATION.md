# Sabilo Mobile — Reproducible iOS & Android Device Verification Checklist

> **Current status (`9f39c84`):** The guest flow passes on an iOS simulator and an Android emulator, and an Android release build passes with no network. Nobody has used the app with a screen reader or on a physical device yet, so mobile P0 is not complete.
>
> **Not yet verified:**
>
> - VoiceOver and TalkBack in use: spoken output, focus order, and announcements. Labels, roles and values were checked in both platforms' accessibility trees, and Xcode's accessibility audit ran on 12 iOS screens.
> - Any physical device.
> - iOS release build and iOS offline launch. The iOS simulator shares the Mac's network, so it cannot be taken offline on its own.
> - The iOS system Reduce Motion setting on a running app. It is covered by `npm run test:screens` and was observed on Android.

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
