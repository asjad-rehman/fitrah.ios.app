/** Prints every Arabic passage the app quotes as JSON, for tools/qaf.py to check. */
import { BUKHARI } from '../src/content/chapters/bukhariText';
import { SCHOLARS } from '../src/content/chapters/quranText';
import { RIYAD } from '../src/content/chapters/riyadText';
import { TAHAWI } from '../src/content/chapters/tahawiText';
import { SAID } from '../src/content/guides/saidText';

const groups: Record<string, Record<string, { arabic: string; label?: string }>> = {
  tahawi: TAHAWI,
  riyad: RIYAD,
  bukhari: BUKHARI,
  scholars: SCHOLARS,
  said: SAID,
};
console.log(
  JSON.stringify(
    Object.entries(groups).flatMap(([group, passages]) =>
      Object.entries(passages).map(([key, p]) => ({
        id: `${group}/${key}`,
        group,
        label: p.label ?? '',
        arabic: p.arabic,
      })),
    ),
  ),
);
