# Sabilo design system

Brand: warm, welcoming, calm, clear. “Learn Islam, one step at a time” is the working tagline. The earlier logo idea is exploratory; create original assets.

Implement named CSS custom properties and semantic component aliases. These values are starting points; verify rendered contrast before release.

| Token                | Value   | Use                             |
| -------------------- | ------- | ------------------------------- |
| --color-canvas       | #F8F5ED | Page                            |
| --color-surface      | #FFFFFF | Cards                           |
| --color-forest       | #173D32 | Primary text and actions        |
| --color-forest-hover | #245345 | Action hover                    |
| --color-gold         | #B17B32 | Accent, not small text on ivory |
| --color-ink          | #1D2925 | Body text                       |
| --color-muted        | #52615B | Secondary text                  |
| --color-border       | #D8E0D9 | Dividers                        |
| --color-error        | #A4342A | Error text                      |
| --color-focus        | #226BBD | Focus ring                      |
| --radius-card        | 20px    | Cards                           |
| --radius-control     | 12px    | Controls                        |
| --space-unit         | 4px     | Spacing base                    |

Use spacing multiples of 4px, 16px mobile gutters, and 24–32px wider gutters. Body text is at least 16px with 1.5 line height. Use a readable system sans stack and verified Arabic glyphs; avoid fonts that block core content. Aim for 65–75 characters per lesson line.

Reusable components: Button, Card, Progress, LessonStep, Choice, Feedback, SourceCitation, GuideStep, Navigation, Dialog, Notice. Cover default, hover, focus, disabled, loading, error, and success states. Never use color alone for meaning. Aim for 44×44 CSS pixel targets. Honor prefers-reduced-motion.

Mobile navigation: Journey, Practice, Ask, Profile. Ask is optional and shows unavailable when unconfigured. Practice guides are directly reachable. Apply RTL to Arabic passages and layouts where appropriate while preserving logical English UI order. Test 320px width, 200% zoom, keyboard use, screen-reader names, and contrast.

## Mobile: Lantern Path

> `docs/GAME_PLAN.md` is newer and wins where the two differ, including on characters, chapters and rewards.

The look and feel for `apps/mobile`. It replaces the earlier ivory, serif and gold styling on mobile only. The web prototype keeps the tokens above.

**Idea.** Learning is a walk along a path at dusk, and each finished lesson lights a lantern. The app should feel like a friendly game: bright, rounded, quick to respond, and generous with encouragement. It takes the energy of learning games without borrowing any product's art, screens, wording or characters.

### Rules that outrank style

1. Reward learning only. Sparks come from lessons. Practice rehearsal is tracked but never earns sparks, so that worship is never scored.
2. Nothing is lost. No streaks, hearts, timers, leaderboards or reminders that imply guilt. A wrong answer costs nothing.
3. Keep reverence separate from play. No mascot, confetti, bounce or haptics on or beside Arabic and source passages.
4. Draft status stays loud. The Sandbox banner is on every draft screen, and published counts are always real.
5. Practice is never locked. Planned topics look planned, not locked behind progress.
6. Every animation has a still version for reduced motion.

### The lantern

The guide character is a lantern. It has no face, eyes or limbs, and it never speaks religious content. It shows mood through its flame and its swing:

| State | Where                         | Motion                            | Still version    |
| ----- | ----------------------------- | --------------------------------- | ---------------- |
| Idle  | Journey, onboarding           | Flame breathes slowly             | Steady flame     |
| Cheer | Right answer, lesson complete | One hop, flame grows              | Larger flame     |
| Think | Wrong answer                  | One gentle swing, flame stays lit | Tilted 6 degrees |
| Rest  | Ask while offline             | None, flame low                   | Same             |

Draw it with `react-native-svg` from simple shapes. The flame never goes out, including after mistakes.

### Colour

Each colour means something. Use the darker edge as the bottom lip of raised controls.

| Name    | Fill    | Edge    | Soft    | Use                                                 |
| ------- | ------- | ------- | ------- | --------------------------------------------------- |
| Path    | #0B7A63 | #075445 | #D9F2EB | Main actions, Journey, right answers                |
| Lantern | #FFC233 | #C98A00 | #FFF3D1 | Rewards, sparks, lit lessons. Text on it is #3D2A00 |
| Water   | #1670B0 | #0E4F7E | #DDF0FC | Wudu                                                |
| Night   | #6544C4 | #472D92 | #EBE5FC | Ramadan                                             |
| Coral   | #C8442E | #932E1E | #FFE6E0 | Try again, reset                                    |

Canvas #F1F9F8, surface #FFFFFF, line #CFE3DF, ink #12332D, muted #4C6761. White on each fill, edge text on each soft tint, and ink and muted on canvas all measure at least 4.5:1.

### Type

- **Baloo Bhaijaan 2** (OFL) for headings, buttons and numbers. It is rounded and was drawn for Latin and Arabic together. Weights 600 and 700.
- **System font** for body text at 17/26, so reading stays comfortable.
- **Amiri** (OFL) for Arabic passages, at 30/66 with vowel marks and 28/52 without. Never leave them to the system face: an iPhone with Urdu in its language list sets them in Nastaliq. Never set them in the display font.
- Sentence case everywhere. No uppercase labels with wide tracking, and no small label above every heading.

### Shape and motion

- Buttons are 56 high, radius 18, with a 4 point edge that flattens when pressed.
- Choices are 64 high with a 2 point outline and the same edge.
- Cards hold content only when it needs grouping. Do not wrap every section in one.
- Springs last under 300 ms. One celebration per lesson, at the end.
- Haptics: a light tap on selection, success on a right answer and on completion. Nothing for a wrong answer.

### Screens

```text
Journey                     Lesson                     Right answer
+------------------------+  +------------------------+  +------------------------+
| (lantern) 45 sparks    |  | x  [=====>      ]  2/4 |  | x  [==========> ]  4/4 |
| Draft Sandbox     Exit |  | Draft Sandbox     Exit |  | Draft Sandbox     Exit |
|                        |  |                        |  | Which two qualities... |
| Believe                |  | Mercy at the center    |  | [ Compassion, mercy ]  |
|        ( lit )         |  |                        |  | [ Memorizing terms  ]  |
|     ( START )          |  | Body text, one idea    |  |------------------------|
|        ( planned )     |  | per screen             |  | (lantern) That's it.   |
|     ( planned )        |  |                        |  | Why, in one sentence   |
| Understand             |  | [ Back ] [ Continue ]  |  | [      Continue      ] |
+------------------------+  +------------------------+  +------------------------+
```

- **Onboarding:** lantern, one question ("Where would you like to start?"), five large choices.
- **Journey:** a winding path. Each stage is a coloured sign followed by round lesson stops. The next lesson is the largest stop and carries its action as a label. Planned topics are outlined stops marked "Planned". Sparks and badges sit in the top bar.
- **Lesson:** close button, progress bar and a fixed bottom bar, with one idea per screen. Sources stay one tap away.
- **Check:** large choices. The result slides up in the bottom bar with the reason. "Try again" returns to the choices.
- **Complete:** the lantern lights, eight-point stars scatter once, then sparks and any new badge are listed.
- **Practice:** three large picture cards in Water, Path and Night, each with its review status. Guide steps are big check rows with a filling bar.
- **Ask:** resting lantern, and an honest offline message before the field.
- **Profile:** sparks, a badge wall showing earned and unearned, then settings.

### Sparks

Derived from saved lesson records, never stored separately, so they cannot drift or be double counted: 5 for each reading step and 15 for finishing, added when the lesson is finished. Nothing is added part-way, because going back a step would then take sparks away.

### Build order

1. Add `react-native-svg`, `expo-haptics`, `expo-font` and the font package with `npx expo install`. Rebuild both native apps.
2. Tokens, type and the shared controls: button, choice, progress, sheet, banner.
3. Lantern and sparks, with unit tests for the sparks rules.
4. Journey and onboarding.
5. Lesson, check and completion.
6. Practice and guides, then Ask and Profile.
7. Full pass on both platforms: large text, reduced motion, screen reader labels, 48dp targets, offline.
