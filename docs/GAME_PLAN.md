# Sabilo game plan

Founder direction, 2026-12-11: a deeply gamified app with real characters, chapters built on named sources, and donations. This wins over `docs/DESIGN.md` where they differ. The colours, type, controls and sparks rules there still apply.

## Status on 11 December 2026

Built: written Ask answers (see below), the four characters with six moods, seven illustrated places, the map, winding unit paths, the lesson player with six exercise types, review rounds, sparks, levels, learning days, daily and weekly quests, chests, ten outfits, a lasting change to the place for every finished unit, Support Sabilo with payments off, and new Practice, Ask and Profile screens.

Written as drafts, 73 lessons in all. No lesson is published.

| Chapter            | Lessons | Sources opened                                                                                                               |
| ------------------ | ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Belief             | 17      | Al-Tahawi's creed, explained from al-Maydani's commentary                                                                    |
| Obligations        | 8       | Riyad al-Salihin, with al-Bukhari, Muslim and the Quran on illness and travel. What each pillar means, not how to perform it |
| Morals             | 11      | Riyad al-Salihin                                                                                                             |
| The Prophet's life | 13      | Sahih al-Bukhari and Riyad al-Salihin                                                                                        |
| The Quran          | 12      | The Quran (Tanzil text), al-Qurtubi's commentary, al-Ghazali's Ihya, al-Bukhari, Riyad al-Salihin                            |
| Everyday life      | 11      | Riyad al-Salihin and Sahih al-Bukhari                                                                                        |
| Base camp          | 1       | The original sample lesson                                                                                                   |

## Practice: wudu and prayer

Every step has an animated demonstration, drawn in code in `apps/mobile/src/features/demo`: 10 for wudu and 11 for a two-unit prayer. The words and rules are in `apps/mobile/src/content/guides/practice.ts`.

Three more guides sit under "When things change", with 17 animated steps in `apps/mobile/src/content/guides/hardship.ts`: no water or a bandage, praying when ill, and praying when travelling. Every step tells people to ask a doctor or a scholar about their own case. They give no modern distance for travel, because none of the books opened gives one.

- **One school at a time.** Hanafi, Maliki, Shafi'i and Hanbali. The drawing changes with the school: how high the hands go, where they rest, how the feet are placed, how much of the head is wiped. Never blend them.
- **A man or a woman.** Where women do something differently, only their rule is shown.
- **Sources:** Ibn Rushd's Bidayat al-Mujtahid, al-Sarakhsi's Mabsut, al-Ghazali's Wasit, Ibn Qudamah's Mughni, al-Hajjawi's Zad, al-Khiraqi, Nur al-Idah, al-Hidayah, the Risalah with al-Thamar al-Dani and al-Fawakih al-Dawani, the Mudawwanah, al-Nawawi's Majmu', al-Bukhari and Riyad al-Salihin. Read at least two manuals from a school before stating its rule: reading only one has led to mistakes more than once.
- **Every rule has its words and page in print**, in `tools/rulings.json`. `tools/rulings.py` cuts them from the books through Qaf, and a test fails if a rule has none. Where Qaf does not mark the exact page, the range is given.
- The figure has no face. It is nobody in particular, and never a prophet or a companion.
- The chosen school is kept only while the app is open and is never saved.
- Practice still earns nothing.
- **Lessons lead to guides.** Four Obligations lessons end with a link to the guide that shows how it is done. Set them in `GUIDES_FOR_LESSON`.

A reviewer must check the movements as well as the words, once for each school and figure.

Not built yet:

- What a Maliki says when praying behind an imam.
- Wiping over socks, a full bath replaced by tayammum, praying on a chair, on a plane or in a car, and making up missed prayers.
- Character stories.
- The new exercise types in `packages/contracts`. They live in the app for now, in `apps/mobile/src/content/activities.ts`.
- Sound.

Before any lesson can be published:

- A qualified scholar reviews it. Each lesson carries review notes in its `review.notes`. `npm run review-pack` in `apps/mobile` writes every lesson, quote, answer and source into one printable page with room for the reviewer's decision.
- The Arabic is compared with a printed edition. The Quran text agrees letter for letter between two online services. Every other passage was compared word for word with a printed edition through Qaf on 11 December 2026, and so are the words said in the guides. Four were corrected from print, and five small differences are flagged for the reviewer. `tools/qaf.py` repeats the comparison, and `apps/mobile/tools/printed.json` holds the volumes and pages.

## Ask: answers written in advance

Ask answers only from answers written beforehand. Nothing is generated when someone asks, nothing typed is sent or kept, and it works offline with no server.

- **20 draft answers** in `apps/mobile/src/content/ask/answers.ts`, in six topics: starting out, belief, prayer, wudu, fasting, other. Each has a one or two sentence answer, a little more, at least one quoted passage, and links to a lesson or Practice guide where there is one.
- **Sources.** Eleven new hadith from al-Bukhari and Muslim, cut by script and matching print word for word through Qaf, and five verse parts that agree letter for letter between Tanzil and Quran.com. Eight answers give a rule for each of the four schools, 71 rows in `tools/rulings.json` with the answer's id as the step, from two manuals per school. Two rules rest on one Shafi'i book so far: prayers from before Islam and fasting when ill. Al-Hidayah reports the Shafi'i rule on fasting when ill differently from the Shafi'i books, so the Shafi'i book is followed.
- **Swapped:** "praying before knowing the Arabic" became "How do I do wudu?". The Shafi'i rule is in al-Wasit and al-Majmu', but no clear Hanafi or Maliki statement was found in two manuals yet.
- **Finding.** The phone matches what is typed against each question, its other phrasings and keywords, handles spellings such as salah, salat and namaz, and one-letter typos in longer words. It offers at most three questions for the person to choose from, and never picks one. When nothing fits it says so and points to lessons, Practice or a scholar. Words that suggest danger bring a short message to contact local emergency services or someone they trust, before anything else.
- **Browse.** Every question can also be found by topic.
- **Draft only.** Answers show only in the Draft Review Sandbox, with its banner. With the Sandbox off, Ask keeps its honest unavailable state, and an answer link shows that it is not available yet.
- **One school at a time.** The person chooses a school, and only its rule is shown. The choice is kept while the app is open and never saved.
- **Review.** `npm run review-pack` adds every answer, its rules, quotes and pages to the scholar's document.

## Characters

Original characters with faces, moods and habits. They set the tone, react to the learner and carry the story between lessons. They never recite Quran, state a ruling or voice doctrine: teaching text stands alone, with its source. Never depict prophets, companions, angels or anything unseen. No owl, and no green bird.

| Character | Who                                     | Where                   | Habit                                      |
| --------- | --------------------------------------- | ----------------------- | ------------------------------------------ |
| Fanoos    | A small brass lantern, curious and warm | Everywhere, the lead    | Glows brighter when you work something out |
| Jamal     | A camel, dry and patient                | Obligations, long units | Packs one more thing than needed           |
| Mishmish  | An apricot cat, nosy and kind           | Morals, Everyday life   | Falls asleep on the map                    |
| Nahla     | A bee, exact and busy                   | Practice, review rounds | Counts everything                          |
| Nuqta     | A ladybug, small and brave              | Any learner's guide     | Lands on the hard questions and stays      |

Fanoos is the default guide. In Profile the learner can pick any of the five as their guide, and the guide then stands in for Fanoos wherever he leads (welcome, Base camp, Belief, Ask, his daily quest). The choice is kept on the device only.

Each needs: idle, happy, thinking, encouraging, celebrating, resting. Draw them in `react-native-svg` from shared parts so moods can animate. They must be recognisable as a 24 point silhouette.

## World

Each chapter is a place on one map, with its own colours, landmarks and path. Every scene keeps the same zones so text and characters never overlap: the title top left, the host bottom right, the sun or moon top right above the host, and the landmark in the middle below the title. Scenes are never shorter than their drawing, so nothing is cropped off the top. `dev-scenes` (development builds only) shows every chapter, bare and fully built, at three widths. Finishing a unit adds something lasting to the place, such as a lit street or a planted garden, so progress is visible in the world and not only in numbers.

| Chapter               | Place                    | Units                                                   |
| --------------------- | ------------------------ | ------------------------------------------------------- |
| 1. Belief             | The observatory at night | Follows al-Tahawi's creed, see below                    |
| 2. Obligations        | The caravan road         | Purification, prayer, zakah, fasting, hajj              |
| 3. Morals             | The walled garden        | Truthfulness, parents, neighbours, anger, mercy, trust  |
| 4. The Prophet's life | The old city             | Makkah, migration, Madinah, his character               |
| 5. The Quran          | The library              | What it is, how it is arranged, short chapters, manners |
| 6. Everyday life      | The market               | Food, money, family, mosque, community                  |

Every chapter can be opened at any time. Units suggest an order and never lock Practice or Ramadan help.

## Belief: sources

- **Text:** al-Aqidah al-Tahawiyyah by Abu Ja'far al-Tahawi, and nothing else, in its own order. Every lesson cites the passage it teaches.
- **Explanation:** a Maturidi or Ash'ari commentary only. Candidates to locate and verify: al-Ghunaymi al-Maydani, al-Babarti, al-Ghaznawi. The widely printed commentary by Ibn Abi al-Izz takes a different theological approach, so do not use it as the explanation.
- **Scope label:** "Sunni creed, explained in the Maturidi and Ash'ari tradition". Where the two schools differ, say so plainly.
- **Arabic:** copied from an opened edition with a locator and compared against a second. Never typed from memory.
- **English:** our own plain draft rendering, marked as a draft. Published translations are usually under copyright.

Working outline, to be checked against the edition before any lesson is written: God's oneness and uniqueness; His attributes and transcendence; His will and decree; prophethood; the Quran as God's speech; the vision of God; the night journey; intercession and the covenant; the Tablet and the Pen; angels, books and messengers; what faith is; sin and mercy; the Companions; the signs of the Hour; unity and balance.

All lessons are `draft` and stay in the Sandbox until a qualified scholar approves them.

## Game system

Rewards are for learning. Nothing is ever taken away.

- **Sparks** for finished lessons and reviews. **Levels** named after stages of a journey, not of piety.
- **Learning days:** a running count that never resets, with a "welcome back" and no penalty for gaps.
- **Quests:** three small daily choices and one weekly, such as "finish a review round". Skipping is free.
- **Chests** at the end of each unit, with fixed and visible contents. No random paid or timed rewards.
- **Collection:** outfits, places and character stories earned by learning.
- **Review rounds:** short mixed questions on older lessons, chosen by when they are due.
- **Exercise types:** choose, match pairs, put in order, fill the gap, sort true from false, spot the difference between two ideas. Each explains why an answer is right. Extend the shared contract with a version bump and tests.
- **Mastery:** each unit shows what you can now explain, in words.
- **Never:** hearts, timers on religious content, leaderboards, points for prayer, fasting or giving, or guilt in any message.

## Donations

Build the full experience with no live payment.

- A "Support Sabilo" place: what it costs to run, what a gift pays for, one-time or monthly, and amounts with no preselected upsell.
- A progress bar only for real, dated figures. Until there are any, show none.
- Sadaqah and zakat are separate. Do not accept or calculate zakat until a scholar and the receiving organisation approve it.
- Giving earns no sparks, badges or rank, and is never prompted during a lesson or after a mistake.
- The pay button says donations are not open yet.

The founder must decide: who receives the money, whether it is a registered charity, and which payment provider. Check Apple's and Google's current donation rules before choosing how to pay.

## Quality bar

No filler copy, stock layouts, emoji as art or identical rounded cards. Each screen has one clear focus and one moment of delight. Read every line aloud; if a character would not say it, cut it.

## Build order

1. View the restyled screens on both platforms and fix them.
2. Fanoos, then the other three, with moods and a preview screen for development.
3. The map, chapter places and unit paths, with onboarding led by Fanoos.
4. The lesson player: fixed bottom bar, all exercise types, reactions, completion.
5. Sparks, levels, learning days, quests, chests and the collection, saved with a tested migration.
6. Belief, units 1 to 3: verify sources first, then write, then build. Then the remaining units.
7. Support Sabilo.
8. Obligations, Morals and the other chapters, each with its own source list first.
9. Full device, accessibility and offline pass.
