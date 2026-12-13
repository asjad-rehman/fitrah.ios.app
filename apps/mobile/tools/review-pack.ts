/**
 * Writes every draft lesson into one printable page for a scholar to review:
 *   npm run review-pack            -> dist/review-pack.html
 * It reads the same content the app plays, so it cannot drift from it. Nothing here
 * changes a lesson's status; approval is recorded in the content itself.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { passages } from './passages';
import type { Activity } from '../src/content/activities';
import { mobileContentAdapter } from '../src/content/adapter';
import { ASK_TOPICS, DRAFT_ANSWERS, type DraftAnswer } from '../src/content/ask/answers';
import type { Lesson } from '../src/content/contracts';
import { PRACTICE_STEPS, type School } from '../src/content/guides/practice';
import { CHAPTERS } from '../src/content/world';

const DRAFTS = { includeDraftSandbox: true };
const { lessons, guides } = mobileContentAdapter.getCatalog(DRAFTS);
const lessonById = new Map(lessons.map((l) => [l.id, l]));

/** Where each passage sits in a printed edition, recorded by tools/qaf.py. */
const printed: Record<
  string,
  { vol: string; pages: number[]; url: string; oursOnly?: string[]; bookOnly?: string[] }
> = JSON.parse(readFileSync(new URL('./printed.json', import.meta.url), 'utf8'));
const idOf = new Map(passages.map((p) => [p.arabic, p.id]));
const inPrint = (arabic: string): string => {
  const found = printed[idOf.get(arabic) ?? ''];
  if (!found) return '';
  const page = `vol. ${esc(found.vol)}, ${pages(found.pages)}`;
  const ar = (words: string[]) => `<span lang="ar" dir="rtl">${esc(words.join(' '))}</span>`;
  const differs = [
    found.oursOnly ? `ours has ${ar(found.oursOnly)}` : '',
    found.bookOnly ? `the edition has ${ar(found.bookOnly)}` : '',
  ].filter(Boolean);
  return `<p class="note">In print: <a href="${esc(found.url)}">${page}</a>. ${
    differs.length ? `Please check: ${differs.join(', ')}.` : 'Same words.'
  }</p>`;
};

/** Where the exact page is not marked, the range it falls in. */
const pages = (p: number[]) => (p.length > 1 ? `pp. ${p[0]}–${p.at(-1)}` : `p. ${p[0]}`);
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const list = (items: string[], tag = 'ul') =>
  `<${tag}>${items.map((i) => `<li>${i}</li>`).join('')}</${tag}>`;
const right = (s: string) => `<b class="right">${esc(s)}</b>`;

function exercise(a: Activity): string {
  const body = {
    choose: () =>
      a.kind === 'choose' &&
      list(
        a.options.map(
          (o) =>
            `${o.id === a.answer ? right(o.label) : esc(o.label)}<br><i>${esc(o.feedback)}</i>`,
        ),
      ),
    match: () =>
      a.kind === 'match' && list(a.pairs.map((p) => `${esc(p.left)} = ${right(p.right)}`)),
    order: () => a.kind === 'order' && list(a.items.map(esc), 'ol'),
    gap: () =>
      a.kind === 'gap' &&
      `<p>${esc(a.before)} ${right(a.answer)} ${esc(a.after)}</p><p><i>Other choices: ${esc(
        a.options.filter((o) => o !== a.answer).join(', '),
      )}</i></p>`,
    sort: () =>
      a.kind === 'sort' &&
      list(a.items.map((i) => `${esc(i.label)} = ${right(a.bins[i.bin])}<br><i>${esc(i.why)}</i>`)),
    spot: () =>
      a.kind === 'spot' &&
      list(
        a.statements.map((s) => `${s.right ? right(s.text) : esc(s.text)}<br><i>${esc(s.why)}</i>`),
      ),
  }[a.kind]();
  return `<div class="exercise"><h4>Question: ${esc(a.prompt)}</h4>${body}<p>Shown afterwards: ${esc(a.takeaway)}</p></div>`;
}

function card(step: Lesson['steps'][number]): string {
  const x = step.excerpt;
  return `<div class="card"><h4>${esc(step.title)}</h4>${step.body.map((p) => `<p>${esc(p)}</p>`).join('')}${
    x
      ? `<figure><figcaption>${esc(x.label ?? '')}</figcaption><p class="ar" lang="ar" dir="rtl">${esc(x.arabic)}</p><p>${esc(x.translation)}</p>${inPrint(x.arabic)}</figure>`
      : ''
  }${step.schoolNote ? `<p class="note">Note shown to the learner: ${esc(step.schoolNote)}</p>` : ''}</div>`;
}

const verdict = `<div class="verdict"><p><span class="box"></span> Approve <span class="box"></span> Approve with the changes written here <span class="box"></span> Do not publish</p><p class="line">Corrections</p><p class="line"></p><p class="line"></p><p class="line">Name, role and date</p></div>`;
const citations = (ids: string[]) =>
  list(
    mobileContentAdapter.getSourcesByIds(ids, DRAFTS).map((s) => {
      const name = s.url ? `<a href="${esc(s.url)}">${esc(s.work)}</a>` : esc(s.work);
      return `${name}. ${esc(s.locator)}`;
    }),
  );

/** The words behind each rule and the page they are on, recorded by tools/rulings.py. */
const rulings: {
  step: string;
  school: School;
  who: string;
  book: string;
  author: string;
  vol: string;
  pages: number[];
  url: string;
  arabic: string;
}[] = JSON.parse(readFileSync(new URL('../../../tools/rulings.json', import.meta.url), 'utf8'));
const behind = (step: string): string => {
  const rows = rulings.filter((r) => r.step === step);
  if (!rows.length) return '';
  return `<p class="note"><b>Where the rules come from</b></p>${list(
    rows.map(
      (r) =>
        `${NAMES[r.school]}${r.who ? `, ${esc(r.who)}` : ''}: <a href="${esc(r.url)}">vol. ${esc(r.vol)}, ${pages(r.pages)}</a> of <span lang="ar" dir="rtl">${esc(r.book)}، ${esc(r.author)}</span><div class="ar small" lang="ar" dir="rtl">${esc(r.arabic)}</div>`,
    ),
  )}`;
};

const NAMES: Record<School, string> = {
  hanafi: 'Hanafi',
  maliki: 'Maliki',
  shafii: "Shafi'i",
  hanbali: 'Hanbali',
};
const words = (w: { arabic: string; transliteration?: string; translation: string }, who = '') =>
  `<figure><figcaption>Words to say${who}</figcaption><p class="ar" lang="ar" dir="rtl">${esc(w.arabic)}</p>${w.transliteration ? `<p><i>${esc(w.transliteration)}</i></p>` : ''}<p>${esc(w.translation)}</p>${inPrint(w.arabic)}</figure>`;

function guidePage(guide: (typeof guides)[number]): string {
  const hasAnimation = guide.steps.some((g) => PRACTICE_STEPS.has(g.id));
  return `<article id="${esc(guide.id)}"><h3>${esc(guide.title)}</h3>
<p class="meta">${esc(guide.id)}, version ${guide.version}, ${esc(guide.status)}. ${esc(guide.schoolScope)}</p>
<p class="ask"><b>Please check:</b> ${esc(guide.review.notes ?? '')} ${hasAnimation ? 'The steps are animated. Open Practice in the app to check each movement for each school and figure.' : 'Open Practice in the app to check how these steps are displayed.'}</p>
${guide.steps
  .map((g, i) => {
    const step = PRACTICE_STEPS.get(g.id);
    const rules = Object.entries(step?.schools ?? {}).map(
      ([k, v]) => `<b>${NAMES[k as School]}:</b> ${esc(v)}`,
    );
    const women = Object.entries({ ...step?.women, ...step?.womenInstead }).map(
      ([k, v]) => `<b>${NAMES[k as School]}, for women:</b> ${esc(v)}`,
    );
    const said = Object.entries(step?.sayBySchool ?? {})
      .map(([k, w]) => words(w, `, ${NAMES[k as School]}`))
      .join('');
    return `<div class="card long"><h4>${i + 1}. ${esc(g.title)}</h4><p>${esc(step?.instruction ?? g.instruction)}</p>${step?.say ? words(step.say) : ''}${said}${rules.length + women.length ? list([...rules, ...women]) : ''}${behind(g.id)}</div>`;
  })
  .join('')}
<details open><summary>Sources</summary>${citations(guide.sourceIds)}</details>
${verdict}</article>`;
}

function lessonPage(lesson: Lesson): string {
  const beats = mobileContentAdapter.getBeats(lesson, DRAFTS);
  return `<article id="${esc(lesson.id)}"><h3>${esc(lesson.title)}</h3>
<p class="meta">${esc(lesson.id)}, version ${lesson.version}, ${esc(lesson.status)}. ${esc(lesson.schoolScope ?? '')}</p>
<p><b>Aim:</b> ${esc(lesson.objective)}</p>
${lesson.review.notes ? `<p class="ask"><b>Please check:</b> ${esc(lesson.review.notes)}</p>` : ''}
${beats.map((b) => (b.type === 'read' ? card(lesson.steps[b.step]!) : exercise(b.activity))).join('\n')}
<details open><summary>Sources</summary>${citations(lesson.sourceIds)}</details>
${verdict}</article>`;
}

function answerPage(answer: DraftAnswer): string {
  const quoted = answer.passages
    .map(
      (p) =>
        `<figure><figcaption>${esc(p.label)}</figcaption><p class="ar" lang="ar" dir="rtl">${esc(p.arabic)}</p><p>${esc(p.english)}</p>${inPrint(p.arabic) || (p.label.startsWith('Quran') ? '<p class="note">The Quran text agrees letter for letter between Tanzil and Quran.com.</p>' : '')}</figure>`,
    )
    .join('');
  const rules = Object.entries(answer.schools ?? {}).map(
    ([k, v]) => `<b>${NAMES[k as School]}:</b> ${esc(v)}`,
  );
  const links = [
    ...(answer.lessonIds ?? []).map((id) => `lesson ${esc(lessonById.get(id)?.title ?? id)}`),
    ...(answer.guideSlugs ?? []).map((slug) => `Practice guide ${esc(slug)}`),
  ];
  return `<article id="${esc(answer.id)}"><h3>${esc(answer.question)}</h3>
<p class="meta">${esc(answer.id)}, version ${answer.version}, ${esc(answer.status)}. Also found by: ${esc(answer.phrasings.join(' / '))}</p>
${answer.review.notes ? `<p class="ask"><b>Please check:</b> ${esc(answer.review.notes)}</p>` : ''}
<p><b>${esc(answer.short)}</b></p>${answer.more.map((m) => `<p>${esc(m)}</p>`).join('')}
${rules.length ? list(rules) : ''}${answer.caution ? `<p><i>Caution shown:</i> ${esc(answer.caution)}</p>` : ''}
${quoted}${behind(answer.id)}
${links.length ? `<p class="note">Links to: ${links.join(', ')}.</p>` : ''}
<details open><summary>Sources</summary>${citations(answer.sourceIds)}</details>
${verdict}</article>`;
}

const chapters = CHAPTERS.map((c) => ({
  ...c,
  units: c.units
    .map((u) => ({
      ...u,
      lessons: u.lessonIds.flatMap((id) => lessonById.get(id) ?? []),
    }))
    .filter((u) => u.lessons.length),
})).filter((c) => c.units.length);
const count = chapters.flatMap((c) => c.units.flatMap((u) => u.lessons)).length;
if (count !== lessons.length) throw new Error(`${lessons.length - count} lessons are in no unit`);

const font = readFileSync(
  new URL(
    '../node_modules/@expo-google-fonts/amiri/400Regular/Amiri_400Regular.ttf',
    import.meta.url,
  ),
).toString('base64');
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sabilo lessons for review</title><style>
@font-face{font-family:Amiri;src:url(data:font/ttf;base64,${font})}
body{font:16px/1.55 system-ui,sans-serif;color:#17342e;max-width:46rem;margin:0 auto;padding:2rem 1.25rem}
h1{font-size:2rem;line-height:1.2}h2{font-size:1.6rem;margin-top:3.5rem;border-bottom:3px solid #0b7a63;padding-bottom:.4rem}
h3{font-size:1.3rem;margin:0}h4{font-size:1rem;margin:0 0 .35rem}p{margin:.4rem 0}a{color:#075445}
article{margin:2rem 0;padding-top:1.25rem;border-top:1px solid #a9c4bc}.meta{color:#4b635c;font-size:.875rem}
.card,.exercise{margin:1.1rem 0;break-inside:avoid}.card.long{break-inside:auto}h3,h4,.long>.note{break-after:avoid}li{break-inside:avoid}.exercise{padding-left:1rem;border-left:3px solid #ffc233}
figure{margin:.75rem 0;padding:.75rem 1rem;background:#f0f8f6}figcaption{font-size:.875rem;color:#4b635c}
.ar{font:1.75rem/2.1 Amiri,serif;text-align:right}[lang=ar]{font-family:Amiri,serif}li>[lang=ar]{font-size:1.1rem}.ar.small{font-size:1.2rem;line-height:1.8}.right{color:#075445}.ask{background:#fff3d1;padding:.6rem .8rem}.note{font-size:.94rem}
.verdict{break-inside:avoid;margin-top:1.25rem}.line{border-bottom:1px solid #7d948d;min-height:1.9rem;color:#4b635c;font-size:.875rem}
.box{display:inline-block;width:.9rem;height:.9rem;border:1.5px solid #17342e;margin:0 .3rem 0 1rem;vertical-align:-.1rem}.box:first-child{margin-left:0}
ul,ol{margin:.3rem 0;padding-left:1.3rem}li{margin:.3rem 0}summary{font-weight:600}
@media print{body{padding:0;font-size:11pt}h2{break-before:page}a{color:inherit}}
</style></head><body>
<h1>Sabilo lessons for review</h1>
<p>${count} lessons, ${guides.length} practice guides and ${DRAFT_ANSWERS.length} written answers for Ask, all drafts. None of them can appear as guidance in the app until a qualified reviewer approves it.</p>
<p>The wording was drafted with AI help from the sources listed under each lesson. The Arabic was copied by script from online texts. Apart from the Quran and three everyday phrases (Bismillah, Allahu Akbar and the closing greeting), each passage was then compared word for word with a printed edition through Qaf (qaf.ai). Page numbers belong to the edition at the link, and where the exact page was not marked the range is given. That comparison is evidence for you, not a review. The English translations are our own drafts. Please correct anything: the Arabic, the translation, the explanation, the answers marked right, and anything missing that a learner needs to know.</p>
<p>The right answers are shown in <b class="right">bold green</b>.</p>
${chapters
  .map(
    (c) =>
      `<h4>${esc(c.title)}</h4>${list(c.units.flatMap((u) => u.lessons.map((l) => `<a href="#${esc(l.id)}">${esc(l.title)}</a>, in ${esc(u.title)}`)))}`,
  )
  .join('')}
${chapters
  .map(
    (c) =>
      `<h2>${esc(c.title)}</h2>${c.units.map((u) => u.lessons.map(lessonPage).join('')).join('')}`,
  )
  .join('')}
<h2>Practice guides</h2>${guides.map(guidePage).join('')}
<h2>Ask: answers written in advance</h2>
<p>When someone types a question in Ask, the phone finds which of these questions fit and lets them choose one. Nothing is written at the time of asking. Where the schools differ, the person chooses a school and sees only its rule.</p>
${ASK_TOPICS.map(
  (t) =>
    `<h4>${esc(t.title)}</h4>${DRAFT_ANSWERS.filter((a) => a.topic === t.id)
      .map(answerPage)
      .join('')}`,
).join('')}
</body></html>`;

const out = process.argv[2] ?? 'dist/review-pack.html';
mkdirSync(out.includes('/') ? out.slice(0, out.lastIndexOf('/')) : '.', { recursive: true });
writeFileSync(out, html);
console.log(
  `${count} lessons, ${guides.length} guides and ${DRAFT_ANSWERS.length} answers written to ${out}`,
);
