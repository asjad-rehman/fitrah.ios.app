import { parseAndValidateCatalog } from '../publicationGate';

/**
 * Clearly labeled unreviewed draft fixtures aligned with docs/CURRICULUM.md and
 * the repository's reference draft fixtures.
 *
 * IMPORTANT: All lessons and guides here have status "draft" and decision "pending".
 * They are strictly excluded from getPublishedCatalog() and only reachable inside
 * the opt-in Draft Review Sandbox. No Quran verse numbers, hadith numbers, or
 * scholarly approvals are fabricated.
 */
export const rawDraftCatalog = {
  stages: [
    {
      id: 'stage-believe',
      slug: 'believe',
      order: 1,
      title: 'Believe',
      summary: 'Core questions on God, purpose, revelation, and faith—explained calmly.',
      moduleTitles: [
        'Who is Allah',
        'Purpose of life',
        'Tawheed (Oneness of God)',
        'Prophets and revelation',
        'Six articles of faith',
        'Shahadah',
      ],
    },
    {
      id: 'stage-understand',
      slug: 'understand',
      order: 2,
      title: 'Understand',
      summary: 'The Quran, Prophet Muhammad (peace be upon him), Sunnah, and the five pillars.',
      moduleTitles: [
        'Quran',
        'Prophet Muhammad',
        'Sunnah',
        'Five pillars',
        'Mercy and repentance',
        'Life as a Muslim',
      ],
    },
    {
      id: 'stage-prepare',
      slug: 'prepare',
      order: 3,
      title: 'Prepare',
      summary: 'Cleanliness, wudu concepts, guided wudu, clothing, qiblah, and prayer times.',
      moduleTitles: [
        'Cleanliness',
        'Wudu concepts',
        'Guided wudu',
        'Ghusl',
        'Prayer clothing',
        'Qiblah and prayer times',
      ],
    },
    {
      id: 'stage-pray',
      slug: 'pray',
      order: 4,
      title: 'Pray',
      summary: 'Daily prayers, movements, Al-Fatihah, and calm two-rakah practice.',
      moduleTitles: [
        'Five daily prayers',
        'Movements',
        'Al-Fatihah',
        'Pronunciation',
        'Guided two-rakah practice',
        'Independent prayer rehearsal',
      ],
    },
    {
      id: 'stage-practice',
      slug: 'practice',
      order: 5,
      title: 'Practice in Daily Life',
      summary: 'First Ramadan, fasting, suhoor and iftar, charity, halal and haram, daily duas.',
      moduleTitles: [
        'First Ramadan',
        'Fasting',
        'Suhoor and iftar',
        'Zakat and charity',
        'Halal and haram',
        'Daily duas',
      ],
    },
    {
      id: 'stage-live',
      slug: 'live',
      order: 6,
      title: 'Live',
      summary: 'Character, relationships, finding a mosque, community, and steady habits.',
      moduleTitles: [
        'Character',
        'Relationships',
        'Finding a mosque',
        'Community',
        'Sustainable habits',
        'Continuing education',
      ],
    },
  ],
  sources: [
    {
      id: 'src-draft-believe-01',
      type: 'editorial_placeholder' as const,
      work: 'Stage 1 Module 1 Draft Citation Slot',
      locator: 'Pending human scholarly verification of Quranic and classical creed references',
      translationAttribution: 'Pending verified translation attribution and license check',
      license: 'Draft fixture — not licensed for public religious publication',
      verificationStatus: 'pending_verification' as const,
    },
    {
      id: 'src-draft-practice-wudu',
      type: 'editorial_placeholder' as const,
      work: 'Guided Wudu Draft Citation Slot',
      locator: 'Pending human scholarly verification of purification steps and madhhab scope',
      translationAttribution: 'Pending verified translation attribution',
      license: 'Draft fixture — not licensed for public religious publication',
      verificationStatus: 'pending_verification' as const,
    },
    {
      id: 'src-draft-practice-salah',
      type: 'editorial_placeholder' as const,
      work: 'Guided Two-Rakah Salah Draft Citation Slot',
      locator: 'Pending human scholarly verification of prayer steps and recitation attribution',
      translationAttribution: 'Pending verified translation attribution',
      license: 'Draft fixture — not licensed for public religious publication',
      verificationStatus: 'pending_verification' as const,
    },
    {
      id: 'src-draft-ramadan-01',
      type: 'editorial_placeholder' as const,
      work: 'First Ramadan Draft Citation Slot',
      locator: 'Pending human scholarly verification of fasting basics and exemptions',
      translationAttribution: 'Pending verified translation attribution',
      license: 'Draft fixture — not licensed for public religious publication',
      verificationStatus: 'pending_verification' as const,
    },
  ],
  lessons: [
    {
      id: 'lesson-believe-who-is-allah',
      stageId: 'stage-believe',
      slug: 'who-is-allah',
      version: 1,
      status: 'draft' as const,
      title: 'Who is Allah? Beginning with clarity',
      objective:
        'Understand how Islam introduces God as one, merciful, and accessible without needing specialized terminology first.',
      audience: ['explorer' as const, 'new_muslim' as const, 'returning' as const],
      locale: 'en',
      author: 'Sabilo Draft Editorial Fixture',
      durationMinutes: 4,
      schoolScope:
        'Introductory consensus overview; primary Quranic and scholarly citations remain pending human review.',
      steps: [
        {
          id: 'step-1-welcome',
          title: 'Starting without assumptions',
          body: [
            'Learning about Islam does not require memorizing long lists on day one. Whether you are curious, newly practicing, or returning after time away, every concept can be taken one clear step at a time.',
            'In Arabic, "Allah" is simply the word for the one Creator and Sustainer of all existence—the same God recognized across the Abrahamic tradition.',
          ],
          excerpt: {
            label: 'Common Arabic opening phrase (draft fixture)',
            arabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
            transliteration: 'Bismillahir-Rahmanir-Rahim',
            translation: 'In the name of God, the Most Compassionate, the Most Merciful.',
          },
        },
        {
          id: 'step-2-mercy',
          title: 'Mercy at the center',
          body: [
            'Notice that the opening phrase Muslims say before reading, beginning a task, or praying foregrounds two qualities of God: deep compassion and ongoing mercy.',
            'Rather than viewing faith as an impossible test, Islamic teaching frames learning and returning to God as an ongoing, supported path.',
          ],
          schoolNote:
            'This introductory framing applies broadly across Sunni and other mainstream traditions; exact textual citations will be attached during scholarly review.',
        },
        {
          id: 'step-3-relationship',
          title: 'Direct connection without intermediaries',
          body: [
            'A central idea in Islamic belief is that any person can speak to God directly in quiet reflection or supplication, wherever they are and in any language.',
            'Ritual prayer (Salah) builds a structured rhythm around that direct connection, and practical guides for wudu and prayer are always open to you in the Practice tab.',
          ],
        },
      ],
      exerciseIds: ['ex-believe-who-is-allah-1'],
      sourceIds: ['src-draft-believe-01'],
      review: {
        decision: 'pending' as const,
        notes: 'Awaiting qualified scholarly review and verified source locators.',
      },
    },
  ],
  exercises: [
    {
      id: 'ex-believe-who-is-allah-1',
      lessonId: 'lesson-believe-who-is-allah',
      type: 'single_choice' as const,
      prompt:
        'In this introductory lesson, which two qualities are emphasized right at the start of the common opening phrase (Bismillah)?',
      options: [
        {
          id: 'opt-compassion-mercy',
          label: 'Compassion and mercy',
          hint: 'Reflected in Ar-Rahman and Ar-Rahim',
          feedback:
            'That is right. The opening phrase highlights compassion and mercy right at the beginning of daily actions and prayer.',
        },
        {
          id: 'opt-memorization-first',
          label: 'Memorizing all technical terms before starting',
          feedback:
            'Not quite—there is no requirement to master technical vocabulary before exploring or starting. The opening phrase centers on compassion and mercy.',
        },
        {
          id: 'opt-intermediary-required',
          label: 'Requiring an intermediary to address God',
          feedback:
            'Good to double-check: Islam teaches direct connection with God without intermediaries, and the opening phrase emphasizes compassion and mercy.',
        },
      ],
      correctOptionId: 'opt-compassion-mercy',
      takeaway:
        'Islam introduces God through compassion and mercy, and invites direct, unhurried learning.',
      sourceIds: ['src-draft-believe-01'],
    },
  ],
  guides: [
    {
      id: 'guide-wudu-basics',
      slug: 'guided-wudu',
      category: 'wudu' as const,
      version: 1,
      status: 'draft' as const,
      title: 'Guided Wudu (Washing Before Prayer)',
      objective:
        'Walk calmly through the core sequence of wudu while clearly noting where schools of thought differ.',
      directAccess: true as const,
      schoolScope:
        'Draft fixture noting shared essentials (face, arms, head, feet) and flagging school-specific differences (such as how much of the head is wiped or whether intention is spoken silently).',
      steps: [
        {
          id: 'wudu-1-intention',
          title: 'Make a quiet intention & begin with Bismillah',
          instruction:
            'Approach clean running water calmly. Set a sincere internal intention in your heart to wash for prayer.',
          arabic: 'بِسْمِ اللَّهِ',
          transliteration: 'Bismillah',
          translation: 'In the name of God',
          schoolScope:
            'Saying Bismillah at the start is recommended across schools and considered obligatory when remembered by some jurists.',
        },
        {
          id: 'wudu-2-hands-mouth-nose',
          title: 'Wash hands, rinse mouth and nose',
          instruction:
            'Wash both hands up to the wrists, then gently rinse the mouth and sniff water lightly into the nostrils and blow it out.',
          schoolScope:
            'Most schools treat rinsing the mouth and nose as strongly emphasized Sunnah; the Hanbali school views them as obligatory.',
        },
        {
          id: 'wudu-3-face-arms',
          title: 'Wash the face and forearms',
          instruction:
            'Wash the entire face gently, then wash both arms from the fingertips up to and including the elbows.',
          schoolScope:
            'Washing the face and arms including the elbows is an agreed-upon essential across major Sunni schools.',
        },
        {
          id: 'wudu-4-head-feet',
          title: 'Wipe the head and wash the feet',
          instruction:
            'With wet hands, wipe over the head once, then wash both feet up to and including the ankles.',
          schoolScope:
            'Schools differ on whether wiping part of the head suffices (e.g., Shafi’i/Hanafi) or the full head is wiped (e.g., Maliki/Hanbali). Do not blend rules silently—confirm with a trusted teacher if following a specific school.',
        },
      ],
      sourceIds: ['src-draft-practice-wudu'],
      review: {
        decision: 'pending' as const,
        notes: 'Draft fixture awaiting qualified human scholarly review.',
      },
    },
    {
      id: 'guide-salah-two-rakah',
      slug: 'two-rakah-rehearsal',
      category: 'salah' as const,
      version: 1,
      status: 'draft' as const,
      title: 'Two-Rakah Prayer Rehearsal',
      objective:
        'Rehearse the posture flow of a calm two-unit (two-rakah) prayer without feeling rushed.',
      directAccess: true as const,
      schoolScope:
        'Draft rehearsal outline highlighting common postures and flagging hand-placement and recitation differences across schools.',
      steps: [
        {
          id: 'salah-1-stand-takbir',
          title: 'Stand facing the Qiblah & begin',
          instruction:
            'Stand steadily in a clean place facing the Qiblah, set your intention, and raise your hands to begin.',
          arabic: 'اللَّهُ أَكْبَرُ',
          transliteration: 'Allahu Akbar',
          translation: 'God is the Greatest',
          schoolScope:
            'Where hands rest while standing differs by school (folded over chest/navel or relaxed at the sides in the Maliki tradition).',
        },
        {
          id: 'salah-2-recitation',
          title: 'Recite Al-Fatihah calmly',
          instruction:
            'Recite Surah Al-Fatihah at a measured pace (detailed recitation support and licensed audio are scheduled for P1 after scholarly review).',
          schoolScope:
            'Reciting Al-Fatihah silently behind an imam vs. listening differs across schools.',
        },
        {
          id: 'salah-3-ruku-sujood',
          title: 'Bow (Ruku) and Prostrate (Sujud)',
          instruction:
            'Bow gently with hands on knees, return upright briefly, then perform two calm prostrations with a short seated pause between them.',
        },
        {
          id: 'salah-4-tashahhud-salam',
          title: 'Complete the second unit & conclude with Salam',
          instruction:
            'After the second unit, remain seated for the final supplication (Tashahhud) and turn your head right and left saying the greeting of peace.',
          arabic: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ',
          transliteration: 'As-salamu alaykum wa rahmatullah',
          translation: 'Peace and mercy of God be upon you',
        },
      ],
      sourceIds: ['src-draft-practice-salah'],
      review: {
        decision: 'pending' as const,
        notes: 'Draft fixture awaiting qualified human scholarly review.',
      },
    },
    {
      id: 'guide-first-ramadan',
      slug: 'first-ramadan',
      category: 'ramadan' as const,
      version: 1,
      status: 'draft' as const,
      title: 'Your First Ramadan Pathway',
      objective:
        'Understand the rhythm of Suhoor, daytime fasting, Iftar, and compassion-centered exemptions without overwhelm.',
      directAccess: true as const,
      schoolScope:
        'Draft overview; consult a qualified scholar and healthcare professional for personal fasting exemptions (illness, pregnancy, medication, or travel).',
      steps: [
        {
          id: 'ramadan-1-rhythm',
          title: 'What Ramadan centers on',
          instruction:
            'Ramadan is the ninth month of the Islamic lunar calendar, focused on mindfulness, gratitude, generosity, and fasting from dawn until sunset for those able.',
        },
        {
          id: 'ramadan-2-suhoor-iftar',
          title: 'Suhoor (pre-dawn meal) & Iftar (sunset meal)',
          instruction:
            'Eat a nourishing, hydrating meal before dawn (Suhoor) and break your fast calmly at sunset (Iftar), often starting with dates and water if available.',
        },
        {
          id: 'ramadan-3-health-compassion',
          title: 'Health & personal circumstances',
          instruction:
            'Islam explicitly provides exemptions and adjustments for illness, travel, pregnancy, nursing, or medical needs. Never risk your health—seek guidance from both a clinician and a qualified scholar.',
        },
      ],
      sourceIds: ['src-draft-ramadan-01'],
      review: {
        decision: 'pending' as const,
        notes: 'Draft fixture awaiting qualified human scholarly review.',
      },
    },
  ],
};

export const draftCatalog = parseAndValidateCatalog(rawDraftCatalog);
