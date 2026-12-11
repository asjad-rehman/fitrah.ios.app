# Sabilo Mobile — Reproducible iOS & Android Device Verification Checklist

> **Current status:** Mobile P0 remains **unverified on live iOS Simulator/device and Android Emulator/device** because Replit's Linux sandbox cannot run Xcode Simulator or Android Studio Emulator. Both platforms have passed TypeScript strict checks, unit/regression tests, Expo Doctor (20/20), and Expo SDK 58 Hermes bundle exports (`export:ios`, `export:android`).

## Prerequisites & Launch

```bash
cd apps/mobile
npm ci
npm run typecheck
npm test
npm run doctor
```

- **iOS Simulator (macOS + Xcode):** `npm run ios` (or `npx expo start --ios`)
- **Android Emulator / Device (Android Studio + ADB):** `npm run android` (or `npx expo start --android`)

## Walkthrough Checklist (Run on BOTH iOS and Android)

1. **Cold launch & Guest onboarding**
   - [ ] App launches cleanly inside safe areas (notch/Dynamic Island/status bar/home indicator/gesture bar) with zero clipping.
   - [ ] Onboarding lets the guest select a starting point (e.g., _Exploring & curious_ or _Go straight to Practice_) with no account prompt and no religious declaration.
2. **Publication gate & opt-in Draft Review Sandbox**
   - [ ] Journey clearly states **0** religious lessons are published awaiting scholarly review; no draft religious text appears as public guidance.
   - [ ] Tap **Preview in Draft Review Sandbox** -> persistent `Draft Review Sandbox (non-authoritative)` banner appears at the top of Journey, Lesson, and Practice screens.
3. **Lesson player, RTL Arabic, exercise & encouraging feedback**
   - [ ] Open _Who is Allah? Beginning with clarity_.
   - [ ] Step 1 displays the Arabic Bismillah excerpt right-to-left (`writingDirection: rtl`) without reversing the surrounding English UI; transliteration and English meaning remain readable together.
   - [ ] Advance to Step 2 and force-close/relaunch the app -> Journey shows **Resume · Step 2** and opening the lesson resumes directly at Step 2.
   - [ ] Complete Step 3 -> enter comprehension check -> select an incorrect choice -> verify gentle, non-shaming corrective feedback is shown and announced to VoiceOver/TalkBack.
   - [ ] Select the correct choice (_Compassion and mercy_) -> verify confirming feedback and tap **Finish lesson** -> Completion screen saves locally and survives relaunch.
4. **Direct Practice & First Ramadan (no prerequisites)**
   - [ ] Before or after completing any lesson, open the **Practice** tab -> Guided Wudu, Two-Rakah Prayer Rehearsal, and First Ramadan are directly reachable.
   - [ ] With Sandbox OFF: each guide displays the honest _Pending qualified scholarly review_ notice with zero fabricated steps.
   - [ ] With Sandbox ON: step check-offs persist across app relaunch and school-of-thought scope notes are visible.
5. **Ask unavailable state & keyboard handling**
   - [ ] Open the **Ask** tab -> honest unavailable notice is clearly shown (no fabricated answers or citations).
   - [ ] Focus the question input -> keyboard opens smoothly without obscuring controls; submitting empty text shows `invalid_request`, submitting a valid question shows typed `unavailable` (503) notice.
6. **Profile, accessibility, dynamic text, reduced motion & reset**
   - [ ] Toggle **Larger reading text** and verify text scales cleanly without overlapping or clipping (also check OS Dynamic Type / Font Size).
   - [ ] Toggle **Show transliteration** off and confirm transliteration hides on Arabic passages.
   - [ ] Enable OS Reduce Motion (and in-app **Reduce motion**) and verify Profile reflects system reduced-motion state.
   - [ ] Verify VoiceOver (iOS) / TalkBack (Android) announces tab labels, buttons, radio states, checkboxes, and feedback banners.
   - [ ] Tap **Reset local progress** -> native confirmation dialog appears -> confirming clears progress and returns to onboarding while keeping reading preferences.

## Evidence Log

| Platform | Device / OS                    | Build / Commit                 | Result                                | Notes / Screenshots                                 |
| -------- | ------------------------------ | ------------------------------ | ------------------------------------- | --------------------------------------------------- |
| iOS      | _Pending simulator/device run_ | `feat/mobile-guest-experience` | Bundle export passed; live UI pending | Run on Xcode iOS Simulator or TestFlight/dev client |
| Android  | _Pending emulator/device run_  | `feat/mobile-guest-experience` | Bundle export passed; live UI pending | Run on Android Emulator or USB device               |
