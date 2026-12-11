/**
 * Quran text: Tanzil Project (tanzil.net), copyright 2007-2021, Creative Commons
 * Attribution 3.0. Copied by script, unchanged apart from verse-number marks, and
 * compared by script with Quran.com on 2026-12-11: every letter agrees, and four vowel
 * marks follow a different spelling convention. Never retype or edit it by hand. The English is Sabilo's own draft of the meaning and has not been reviewed.
 */
export const QURAN = {
  fatihah: {
    label: 'Quran 1:1-7',
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴿١﴾ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ﴿٢﴾ الرَّحْمَٰنِ الرَّحِيمِ ﴿٣﴾ مَالِكِ يَوْمِ الدِّينِ ﴿٤﴾ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ﴿٥﴾ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ﴿٦﴾ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ ﴿٧﴾',
    english:
      'In the name of God, the Most Merciful, the Giver of Mercy. Praise belongs to God, Lord of the worlds, the Most Merciful, the Giver of Mercy, Master of the Day of Judgement. You alone we worship, and You alone we ask for help. Guide us along the straight path, the path of those You have blessed, not of those who earned anger, nor of those who went astray.',
  },
  iqra: {
    label: 'Quran 96:1-3',
    arabic: 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ ﴿١﴾ خَلَقَ الْإِنْسَانَ مِنْ عَلَقٍ ﴿٢﴾ اقْرَأْ وَرَبُّكَ الْأَكْرَمُ ﴿٣﴾',
    english:
      'Read in the name of your Lord who created. He created man from a clinging form. Read, and your Lord is the Most Generous.',
  },
  asr: {
    label: 'Quran 103:1-3',
    arabic:
      'وَالْعَصْرِ ﴿١﴾ إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ ﴿٢﴾ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ ﴿٣﴾',
    english:
      'By time. Humankind is in loss, except those who believe, do good, urge each other to the truth, and urge each other to patience.',
  },
  ikhlas: {
    label: 'Quran 112:1-4',
    arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ ﴿١﴾ اللَّهُ الصَّمَدُ ﴿٢﴾ لَمْ يَلِدْ وَلَمْ يُولَدْ ﴿٣﴾ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ ﴿٤﴾',
    english:
      'Say, "He is God, One. God, the One everyone turns to. He did not give birth, and He was not born. And no one is equal to Him."',
  },
  sharh: {
    label: 'Quran 94:5-6',
    arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ﴿٥﴾ إِنَّ مَعَ الْعُسْرِ يُسْرًا ﴿٦﴾',
    english: 'With hardship there is ease. With hardship there is ease.',
  },
  duha: {
    label: 'Quran 93:1-5',
    arabic:
      'وَالضُّحَىٰ ﴿١﴾ وَاللَّيْلِ إِذَا سَجَىٰ ﴿٢﴾ مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ ﴿٣﴾ وَلَلْآخِرَةُ خَيْرٌ لَكَ مِنَ الْأُولَىٰ ﴿٤﴾ وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ ﴿٥﴾',
    english:
      'By the morning light. By the night when it is still. Your Lord has not left you, and He does not hate you. What comes later is better for you than what came first. Your Lord will give to you, and you will be content.',
  },
  duhaTwo: {
    label: 'Quran 93:6-11',
    arabic:
      'أَلَمْ يَجِدْكَ يَتِيمًا فَآوَىٰ ﴿٦﴾ وَوَجَدَكَ ضَالًّا فَهَدَىٰ ﴿٧﴾ وَوَجَدَكَ عَائِلًا فَأَغْنَىٰ ﴿٨﴾ فَأَمَّا الْيَتِيمَ فَلَا تَقْهَرْ ﴿٩﴾ وَأَمَّا السَّائِلَ فَلَا تَنْهَرْ ﴿١٠﴾ وَأَمَّا بِنِعْمَةِ رَبِّكَ فَحَدِّثْ ﴿١١﴾',
    english:
      'Did He not find you an orphan, and give you shelter? He found you unaware, and guided you. He found you in need, and gave you enough. So do not crush the orphan. Do not push away the one who asks. And speak about the blessing of your Lord.',
  },
} as const;

/** Short quotes from al-Qurtubi's commentary and al-Ghazali's Ihya, copied by script. */
export const SCHOLARS = {
  ayah: {
    label: "Al-Qurtubi's introduction, on surah and ayah",
    arabic: 'وأما الآية فهي العلامة بمعنى أنها علامة لانقطاع الكلام الذي قبلها من الذي بعدها',
    english:
      'As for an ayah, it is a sign, meaning that it is a sign of where the words before it are cut off from the words after it.',
  },
  surah: {
    label: "Al-Qurtubi's introduction, on surah and ayah",
    arabic: 'لأن قارئها يشرف على ما لم يكن عنده كسور البناء',
    english:
      'Because whoever reads it looks out over what he did not have before, like the wall around a building.',
  },
  order: {
    label: "Al-Qurtubi's introduction, on the order of the surahs",
    arabic: 'أن ترتيب الآيات في السور ووضع البسملة في الأوائل هو من النبي صلى الله عليه وسلم',
    english:
      'The order of the verses within the surahs, and placing "In the name of God" at their openings, is from the Prophet (peace be upon him).',
  },
  reflect: {
    label: "Al-Ghazali's Ihya, on reciting the Quran",
    arabic: 'والمقصود من القراءة التدبر',
    english: 'The purpose of reading is to reflect.',
  },
  slow: {
    label: "Ibn Abbas, quoted in al-Ghazali's Ihya",
    arabic: 'لأن أقرأ إذا زلزلت والقارعة أتدبرهما أحب إلي من أن أقرأ البقرة وآل عمران تهذيراً',
    english:
      'I would rather recite "When the earth is shaken" and "The striking blow", reflecting on both, than recite al-Baqarah and Al Imran in a rush.',
  },
  reached: {
    label: "Muhammad ibn Ka'b, quoted in al-Ghazali's Ihya",
    arabic: 'من بلغه القرآن فكأنما كلمه الله',
    english: 'Whoever the Quran has reached, it is as though God has spoken to him.',
  },
  halves: {
    label: "Narrated by Muslim, quoted in al-Qurtubi's commentary",
    arabic: 'قسمت الصلاة بيني وبين عبدي نصفين ولعبدي ما سأل',
    english:
      'I have divided the prayer between Me and My servant into two halves, and My servant shall have what he asks for.',
  },
} as const;
