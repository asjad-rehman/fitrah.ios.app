# Sabilo design system

Brand: warm, welcoming, calm, clear. “Learn Islam, one step at a time” is the working tagline. The earlier logo idea is exploratory; create original assets.

Implement named CSS custom properties and semantic component aliases. These values are starting points; verify rendered contrast before release.

| Token | Value | Use |
|---|---|---|
| --color-canvas | #F8F5ED | Page |
| --color-surface | #FFFFFF | Cards |
| --color-forest | #173D32 | Primary text and actions |
| --color-forest-hover | #245345 | Action hover |
| --color-gold | #B17B32 | Accent, not small text on ivory |
| --color-ink | #1D2925 | Body text |
| --color-muted | #52615B | Secondary text |
| --color-border | #D8E0D9 | Dividers |
| --color-error | #A4342A | Error text |
| --color-focus | #226BBD | Focus ring |
| --radius-card | 20px | Cards |
| --radius-control | 12px | Controls |
| --space-unit | 4px | Spacing base |

Use spacing multiples of 4px, 16px mobile gutters, and 24–32px wider gutters. Body text is at least 16px with 1.5 line height. Use a readable system sans stack and verified Arabic glyphs; avoid fonts that block core content. Aim for 65–75 characters per lesson line.

Reusable components: Button, Card, Progress, LessonStep, Choice, Feedback, SourceCitation, GuideStep, Navigation, Dialog, Notice. Cover default, hover, focus, disabled, loading, error, and success states. Never use color alone for meaning. Aim for 44×44 CSS pixel targets. Honor prefers-reduced-motion.

Mobile navigation: Journey, Practice, Ask, Profile. Ask is optional and shows unavailable when unconfigured. Practice guides are directly reachable. Apply RTL to Arabic passages and layouts where appropriate while preserving logical English UI order. Test 320px width, 200% zoom, keyboard use, screen-reader names, and contrast.
