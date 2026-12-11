/**
 * Words said during wudu and prayer. The Arabic is copied by script from the books named
 * in practice.ts (opened 2026-12-11). Do not retype or edit it by hand. Transliteration
 * and English are Sabilo's own drafts and have not been reviewed.
 */
export const SAID = {
  bow: {
    arabic: 'سبحان ربي العظيم',
    transliteration: 'Subhana rabbiyal-azim',
    translation: 'Glory to my Lord, the Magnificent',
  },
  rise: {
    arabic: 'سمع اللَّه لمن حمده ربنا لك الحمد',
    transliteration: 'Sami Allahu liman hamidah. Rabbana lakal-hamd',
    translation: 'God hears whoever praises Him. Our Lord, praise is Yours',
  },
  prostrate: {
    arabic: 'سبحان ربي الأعلى',
    transliteration: "Subhana rabbiyal-a'la",
    translation: 'Glory to my Lord, the Most High',
  },
  between: {
    arabic: 'اللَّهُمَّ اغْفِر لي واجبرني وَعَافنِي وارزقني واهدني',
    transliteration: "Allahumma ighfir li, wajburni, wa 'afini, warzuqni, wahdini",
    translation: 'O God, forgive me, mend me, keep me well, provide for me and guide me',
  },
  tashahhudMasud: {
    arabic:
      'التحيات لله والصلوات والطيبات، السلام عليك أيها النبي ورحمة الله وبركاته، السلام علينا وعلى عباد الله الصالحين، أشهد أن لا إله إلا الله، وأشهد أن محمدا عبده ورسوله',
    transliteration:
      'At-tahiyyatu lillahi was-salawatu wat-tayyibat. As-salamu alayka ayyuhan-nabiyyu wa rahmatullahi wa barakatuh. As-salamu alayna wa ala ibadillahis-salihin. Ash-hadu an la ilaha illa Allah, wa ash-hadu anna Muhammadan abduhu wa rasuluh',
    translation:
      'Greetings are for God, and prayers, and all good things. Peace be upon you, Prophet, and the mercy and blessings of God. Peace be upon us and upon the righteous servants of God. I testify that there is no god but God, and I testify that Muhammad is His servant and Messenger.',
  },
  shahadah: {
    arabic: 'أشهد أن لا إله إلا اللَّه وحده لا شريك له، وأشهد أن محمداً عبده ورسوله',
    transliteration:
      "Ash-hadu an la ilaha illa Allah, wahdahu la sharika lah, wa ash-hadu anna Muhammadan 'abduhu wa rasuluh",
    translation:
      'I testify that there is no god but God alone, with no partner, and I testify that Muhammad is His servant and Messenger',
  },
  tashahhudUmar: {
    arabic:
      'التحيات لله الزاكيات لله الطيبات الصلوات لله، السلام عليك أيها النبي، ورحمة الله وبركاته، السلام علينا وعلى عباد الله الصالحين أشهد أن لا إله إلا الله وحده لا شريك له، وأشهد أن محمدا عبده ورسوله',
    transliteration:
      'At-tahiyyatu lillah, az-zakiyatu lillah, at-tayyibatus-salawatu lillah. As-salamu alayka ayyuhan-nabiyyu wa rahmatullahi wa barakatuh. As-salamu alayna wa ala ibadillahis-salihin. Ash-hadu an la ilaha illa Allahu wahdahu la sharika lah, wa ash-hadu anna Muhammadan abduhu wa rasuluh',
    translation:
      'Greetings are for God, pure deeds are for God, good words and prayers are for God. Peace be upon you, Prophet, and the mercy and blessings of God. Peace be upon us and upon the righteous servants of God. I testify that there is no god but God alone, with no partner, and I testify that Muhammad is His servant and Messenger.',
  },
  tashahhudAbbas: {
    arabic:
      'التحيات المباركات الصلوات الطيبات لله، سلام عليك أيها النبي ورحمة الله وبركاته سلام علينا وعلى عباد الله الصالحين، أشهد أن لا إله إلا الله وأن محمدا رسول الله',
    transliteration:
      'At-tahiyyatul-mubarakatus-salawatut-tayyibatu lillah. Salamun alayka ayyuhan-nabiyyu wa rahmatullahi wa barakatuh. Salamun alayna wa ala ibadillahis-salihin. Ash-hadu an la ilaha illa Allah, wa anna Muhammadan rasulullah',
    translation:
      'Blessed greetings, prayers and good things are for God. Peace be upon you, Prophet, and the mercy and blessings of God. Peace be upon us and upon the righteous servants of God. I testify that there is no god but God, and that Muhammad is the Messenger of God.',
  },
  riseMaliki: {
    arabic: 'سمع الله لمن حمده اللهم ربنا ولك الحمد',
    transliteration: 'Sami Allahu liman hamidah. Allahumma rabbana wa lakal-hamd',
    translation: 'God hears whoever praises Him. O God, our Lord, praise is Yours',
  },
  forgive: {
    arabic: 'رب اغفر لي',
    transliteration: 'Rabbi ighfir li',
    translation: 'My Lord, forgive me',
  },
  salamMaliki: {
    arabic: 'السلام عليكم',
    transliteration: 'As-salamu alaykum',
    translation: 'Peace be upon you',
  },
} as const;
