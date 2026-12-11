/** Every Arabic passage the app quotes. Run directly, it prints them for tools/qaf.py. */
import { BUKHARI } from '../src/content/chapters/bukhariText';
import { MUSLIM } from '../src/content/chapters/muslimText';
import { SCHOLARS } from '../src/content/chapters/quranText';
import { RIYAD } from '../src/content/chapters/riyadText';
import { TAHAWI } from '../src/content/chapters/tahawiText';
import { SAID } from '../src/content/guides/saidText';

const groups: Record<string, Record<string, { arabic: string; label?: string }>> = {
  tahawi: TAHAWI,
  riyad: RIYAD,
  bukhari: BUKHARI,
  muslim: MUSLIM,
  scholars: SCHOLARS,
  said: SAID,
};
/** Passages that come from a different book than the rest of their group. */
const BOOK: Record<string, string> = {
  'scholars/ayah': 'qurtubi',
  'scholars/surah': 'qurtubi',
  'scholars/order': 'qurtubi',
  'scholars/halves': 'qurtubi',
  'scholars/reflect': 'ihya',
  'scholars/slow': 'ihya',
  'scholars/reached': 'ihya',
  'said/bow': 'riyad',
  'said/rise': 'riyad',
  'said/prostrate': 'riyad',
  'said/shahadah': 'riyad',
  'said/between': 'wasit',
  'said/riseMaliki': 'risalah',
  'said/forgive': 'zad',
  'said/tashahhudMasud': 'ibn-rushd',
  'said/tashahhudUmar': 'ibn-rushd',
  'said/tashahhudAbbas': 'ibn-rushd',
};
/** Too common to place by its words alone. Its page is in tools/rulings.json. */
const SKIP = new Set(['said/salamMaliki']);

export const passages = Object.entries(groups)
  .flatMap(([group, texts]) =>
    Object.entries(texts).map(([key, p]) => ({
      id: `${group}/${key}`,
      group,
      book: BOOK[`${group}/${key}`] ?? group,
      label: p.label ?? '',
      arabic: p.arabic,
    })),
  )
  .filter((p) => !SKIP.has(p.id));

if (process.argv[1]?.endsWith('passages.ts')) console.log(JSON.stringify(passages));
