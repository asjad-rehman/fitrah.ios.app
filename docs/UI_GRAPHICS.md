# UI and graphics

Every picture in Sabilo is drawn in code with `react-native-svg`. This document says how the visual system fits together, and how to add to it without breaking it. [DESIGN.md](DESIGN.md) holds the broader design principles; [GAME_PLAN.md](GAME_PLAN.md) the game and cast.

## Foundations (`src/design`)

| File          | What it holds                                                                                               |
| ------------- | ----------------------------------------------------------------------------------------------------------- |
| `tokens.ts`   | Colours (`colors`), spacing, radii, `fonts` (display: Baloo Bhaijaan 2, Arabic: Amiri)                      |
| `text.tsx`    | `Title`, `Body`, `Subheading`, with `maxFontSizeMultiplier` limits so large text never breaks layouts       |
| `ui.tsx`      | Screen frame, `Card`, `Action` (primary and secondary buttons), `Tile`, `Bubble`, `Notice`, `SandboxBanner` |
| `game-ui.tsx` | `Meter`, spark and day counters, `StarBurst`                                                                |
| `icons.tsx`   | Tab and inline icons                                                                                        |
| `feedback.ts` | Haptics for right and wrong answers                                                                         |

Rules that hold everywhere:

- Every control has a screen-reader label and role. Decorative pictures are hidden from screen readers (`accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"`).
- Touch targets are at least 44 points. Text wraps; nothing important is cut off at 200% font size (checked on Android).
- Reduced motion (device setting, or the app's own switch) stops every animation. Animated guides then start at rest and play only when asked.
- The Draft Review Sandbox banner is shown above any draft material.

## Characters (`characters.tsx`)

Five hosts, each with a short bio in `CHARACTERS`:

| Name       | Who                | Host of                                           |
| ---------- | ------------------ | ------------------------------------------------- |
| `fanoos`   | A brass lantern    | Base camp, Belief (or the guide the player chose) |
| `jamal`    | A camel            | Obligations, The Prophet's life                   |
| `mishmish` | A ginger cat       | Morals, Everyday life                             |
| `nahla`    | A bee with glasses | The Quran, Practice, Review                       |
| `nuqta`    | A ladybug          | Can be chosen as guide in Profile                 |

- `<Character name mood size still />`, viewBox `0 0 120 130`. Moods: `idle`, `happy`, `thinking`, `encouraging`, `celebrating`, `resting`.
- Shared helpers: `Face` (eyes and mouth by mood) and `arms()`. `trim` colours come from outfits.
- The chosen guide replaces Fanoos wherever Fanoos would host: `hostFor(host)` in `game-context.tsx`.
- **Lesson learnt:** a `ClipPath` inside an animated character failed on device, so Nuqta's spots are drawn inside the shell without clipping.

## Chapter scenes (`scenes.tsx`, `additions.tsx`)

- `<Scene chapter height />` draws a place in a viewBox of **360 × 220** with `preserveAspectRatio="xMidYMax slice"`, so the bottom is anchored and the top may be cropped. Its height is never less than the drawing's own ratio at the screen width, so nothing is lost on phones.
- **Zones** (viewBox units) keep text and art apart: title 0–220 × 0–86; host 228–350 × 76–205; sun or moon 250–340 × 8–66; landmark 30–226 × 96–196; map tag (map only) 0–125 × 175–210.
- `ADDITIONS` in `additions.tsx`: each finished unit adds something lasting to its place (a campfire, a lamp post, a garden). Each has words for screen readers.
- Check every chapter, bare and fully built, at three widths: `/dev-scenes`.

## Practice covers (`practice-art.tsx`)

`<PracticeArt kind cover height />`, viewBox **340 × 130**, also `xMidYMax slice`. Kinds set the colour (`wudu` blue, `salah` green, `ramadan` purple); covers draw the scene (`earth`, `bed`, `road`, `socks`).

**Lesson learnt:** cards in the Practice list are shorter than the guide header, so they crop up to about 24 units off the top. Keep anything important below y ≈ 26, and check both the list card and the guide page.

## Animated guides (`src/features/demo`)

Each guide step names a scene in `SCENES` (`demo.tsx`), built from `WUDU_SCENES`, `PRAYER_SCENES`, `HARDSHIP_SCENES` and `SOCK_SCENES`.

```ts
interface Scene {
  seconds: number; // one play-through
  loops: number; // repeats before resting (washing steps count their repeats)
  still: number; // the moment that explains the step on its own (0..1)
  counted?: number; // shows a repeat counter, e.g. three washes
  back: ReactNode; // everything that never moves, drawn once
  draw: (p: { t: number; loop: number; school: School; wear: Wear }) => ReactNode;
}
```

- Stage: **320 × 240**, floor at y 212 (`STAGE` in `scene.ts`).
- `school` is `hanafi | maliki | shafii | hanbali`; a scene may draw differently per school, as the socks guide does. `wear` is `cap | scarf` (the two figures). The figure never has a face, apart from closed eyes in one illness step.
- Building blocks: `rig.ts` (poses, `lerp`, `ease`, `clamp`, `track` keyframes, `solve` for limbs), `side-figure.tsx`, `front-figure.tsx`, `hand.tsx` (`OpenHand`, `CuppedHand`, `PointingHand`), `look.ts` (skin, water, glow and clothing colours).
- `Demo` plays a scene in a loop of frames; `DemoStill` draws the `still` moment for the step strip.
- Labels on scenes are `Tag` pills, kept clear of moving parts. The pause button covers the top-right corner of every guide picture, so keep key art out of it.

### Adding or changing a scene

1. Draw it in the right `*-scenes.tsx` file and add it to that file's export map.
2. Point the step's `scene` at it. If the step states a school rule, add the ruling to `tools/rulings.py` and run it (see [MOBILE_ARCHITECTURE.md](MOBILE_ARCHITECTURE.md)).
3. Open `/dev-guides?g=<prefix>` in a development build, and check every frame with `&school=` and `&wear=scarf`. Look for overlaps, crops, labels under moving hands, and anything that reads wrongly.
4. Run `npx jest`: one test draws every step at five moments for every school, figure and loop, and fails on `NaN`, `undefined` or a missing transform.

**Lessons learnt:** keep water strokes bright (`#5CC2FA` plus a white sheen), because a thin blue over skin reads as grey. Draw close-ups inside a clipped frame. When a moving hand passes a label, move the label, not the hand.

## Screens worth knowing

- **Journey** (`(tabs)/index.tsx`, `features/journey-path.tsx`): the scene header, the next-lesson card, then a winding path of units, lessons and chests.
- **Lesson player** (`features/player/player.tsx`, `activity-view.tsx`): `PlayerFrame` (close, progress, count), then one beat at a time. Each exercise kind has its own view. Feedback slides up with the explanation. Gap exercises keep punctuation against the blank.
- **Guide** (`practice/[slug].tsx`, `features/demo/practice-player.tsx`): the picture, the step strip, the step text, the school box with "Change", sources, the per-step caution, and "I have practised this".

## Checking visuals

- iOS simulator: point the debug app at your Metro with `xcrun simctl spawn <udid> defaults write "<app data container>/Library/Preferences/com.asjadrehman.sabilo" RCT_jsLocation localhost:8082`, then open `sabilo://dev-guides?g=sock`.
- Android emulator: `adb shell am start -a android.intent.action.VIEW -d "sabilo://practice/wiping-over-socks?step=3" com.asjadrehman.sabilo`.
- Check at least: full width, 375 and 320 points; font size 130% and 200%; reduced motion; both figures; all four schools where the art differs.
