import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  act,
  fireEvent,
  renderRouter,
  screen,
  testRouter,
  waitFor,
} from 'expo-router/testing-library';
import { isValidElement, type ReactNode } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import type { Activity } from '../../content/activities';
import { WRITTEN_BEATS, mobileContentAdapter } from '../../content/adapter';
import { PRAYER_STEPS, WUDU_STEPS } from '../../content/guides/practice';
import { CHAPTERS } from '../../content/world';
import { ADDITIONS } from '../../design/additions';
import { ILL_STEPS, NO_WATER_STEPS, SOCK_STEPS, TRAVEL_STEPS } from '../../content/guides/hardship';
import { SCENES } from '../../features/demo/demo';
import { GAME_STORAGE_KEY, emptyGame, type GameState } from '../../state/game';
import { PROGRESS_STORAGE_KEY, createEmptyGuestStore } from '../../state/storage';
import type { GuestProgressStore } from '../../state/storage';

const LESSON = 'lesson-believe-who-is-allah';
const WRITTEN = mobileContentAdapter
  .getCatalog({ includeDraftSandbox: true })
  .lessons.filter((l) => WRITTEN_BEATS[l.id]);

async function saveGuest(patch: Partial<GuestProgressStore> = {}) {
  const empty = createEmptyGuestStore();
  const store: GuestProgressStore = {
    ...empty,
    startingPoint: 'exploring',
    updatedAt: '2026-12-10T00:00:00.000Z',
    ...patch,
    preferences: { ...empty.preferences, reviewSandboxEnabled: true, ...patch.preferences },
  };
  await AsyncStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(store));
}

const atStepTwo = {
  records: [
    {
      lessonId: LESSON,
      lessonVersion: 1,
      status: 'in_progress' as const,
      currentStepIndex: 1,
      updatedAt: '2026-12-10T00:00:00.000Z',
    },
  ],
};

async function savedGuest(): Promise<GuestProgressStore> {
  return JSON.parse((await AsyncStorage.getItem(PROGRESS_STORAGE_KEY)) ?? 'null');
}

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('opening a lesson from a link', () => {
  it('resumes at the saved step and leaves saved progress alone', async () => {
    await saveGuest(atStepTwo);
    await open('/lesson/who-is-allah');

    expect(await screen.findByText('Mercy at the center')).toBeTruthy();
    expect((await savedGuest()).records[0]?.currentStepIndex).toBe(1);
  });

  it('writes nothing until saved progress has loaded', async () => {
    await saveGuest(atStepTwo);
    const saved = await AsyncStorage.getItem(PROGRESS_STORAGE_KEY);
    let finishLoading: (value: string | null) => void = () => {};
    jest
      .mocked(AsyncStorage.getItem)
      .mockImplementationOnce(() => new Promise((resolve) => (finishLoading = resolve)));
    jest.mocked(AsyncStorage.setItem).mockClear();

    await open('/lesson/who-is-allah');
    expect(screen.getByLabelText('Loading saved progress from this device')).toBeTruthy();
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();

    await act(async () => finishLoading(saved));
    expect(await screen.findByText('Mercy at the center')).toBeTruthy();
  });

  it('resumes at the saved step when the Sandbox is enabled from the lesson', async () => {
    await saveGuest({ ...atStepTwo, preferences: { reviewSandboxEnabled: false } as never });
    await open('/lesson/who-is-allah');

    await fireEvent.press(await screen.findByText('Enable Draft Review Sandbox'));
    expect(await screen.findByText('Mercy at the center')).toBeTruthy();
    expect((await savedGuest()).records[0]?.currentStepIndex).toBe(1);
  });

  it('can always go back to Journey', async () => {
    await saveGuest(atStepTwo);
    await open('/lesson/who-is-allah');
    await screen.findByText('Mercy at the center');

    await testRouter.back();
    expect(screen).toHavePathname('/');
    expect(await screen.findByText('Continue at Step 2')).toBeTruthy();
  });
});

describe('lesson', () => {
  it('needs the correct answer before it can be completed', async () => {
    await saveGuest();
    await open('/lesson/who-is-allah');
    for (let card = 0; card < 3; card += 1) {
      await fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
    }

    await fireEvent.press(await screen.findByText(/Memorizing all technical terms/));
    await fireEvent.press(screen.getByText('Check answer'));
    expect(await screen.findByText('Take another look')).toBeTruthy();
    expect(screen.queryByText('Complete lesson')).toBeNull();

    await fireEvent.press(screen.getByText('Try again'));
    await fireEvent.press(await screen.findByText('Compassion and mercy'));
    await fireEvent.press(screen.getByText('Check answer'));
    await fireEvent.press(await screen.findByText('Complete lesson'));
    expect(await screen.findByText('Well done.')).toBeTruthy();
    expect((await savedGuest()).records[0]?.status).toBe('completed');
  });

  it('leads from what something means to the guide on how it is done', async () => {
    const lesson = WRITTEN.find((l) => l.id === 'duty-travel')!;
    const last = WRITTEN_BEATS[lesson.id]!.length - 1;
    await saveGuest({
      records: [
        {
          lessonId: lesson.id,
          lessonVersion: lesson.version,
          status: 'completed',
          currentStepIndex: last,
          updatedAt: '2026-12-11T12:00:00.000Z',
        },
      ],
    });
    await open(`/lesson/${lesson.slug}`);
    await fireEvent.press(await screen.findByText('Praying When You Travel'));
    expect(screen).toHavePathname('/practice/praying-when-travelling');
    expect(await screen.findByText('Once you have left town')).toBeTruthy();
  });

  it.each(WRITTEN.map((l) => [l.title, l] as const))(
    'can be played to the end: %s',
    async (_, lesson) => {
      await saveGuest();
      await open(`/lesson/${lesson.slug}`);
      const beats = WRITTEN_BEATS[lesson.id]!;
      for (const [i, beat] of beats.entries()) {
        const next = i === beats.length - 1 ? 'Complete lesson' : 'Continue';
        if (beat.type === 'read') await screen.findByText(lesson.steps[beat.step]!.title);
        else await solve(beat.activity);
        await fireEvent.press(await screen.findByRole('button', { name: next }));
      }
      expect(await screen.findByText('Well done.')).toBeTruthy();
      expect((await savedGuest()).records[0]).toMatchObject({
        lessonId: lesson.id,
        status: 'completed',
        currentStepIndex: beats.length - 1,
      });
    },
  );
});

describe('practice guides', () => {
  it.each([
    'guided-wudu',
    'two-rakah-rehearsal',
    'first-ramadan',
    'when-you-cannot-use-water',
    'praying-when-ill',
    'praying-when-travelling',
    'wiping-over-socks',
  ])('keeps %s unpublished until the Sandbox is enabled', async (slug) => {
    await saveGuest({ preferences: { reviewSandboxEnabled: false } as never });
    await open(`/practice/${slug}`);

    expect(await screen.findByText('Pending qualified scholarly review')).toBeTruthy();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);

    await fireEvent.press(screen.getByText('Preview in Draft Review Sandbox'));
    expect((await screen.findAllByRole('checkbox')).length).toBeGreaterThan(0);
    expect(screen.getByText('Draft preview')).toBeTruthy();
  });

  it.each([false, true])(
    'opens the Practice tab from a cold-linked guide (sandbox %s)',
    async (sandbox) => {
      await saveGuest({ preferences: { reviewSandboxEnabled: sandbox } as never });
      await open('/practice/guided-wudu');
      await fireEvent.press(await screen.findByText('Back to Practice'));
      expect(screen).toHavePathname('/practice');
    },
  );

  it('saves rehearsed steps', async () => {
    await saveGuest();
    await open('/practice/guided-wudu');

    await fireEvent.press((await screen.findAllByRole('checkbox'))[0]!);
    await waitFor(() =>
      expect(screen.getAllByRole('checkbox')[0]!.props.accessibilityState.checked).toBe(true),
    );
    expect(Object.values((await savedGuest()).rehearsedGuideSteps).flat()).toHaveLength(1);
  });
});

describe('animated demonstrations', () => {
  const schools = ['hanafi', 'maliki', 'shafii', 'hanbali'] as const;

  /** Every shape in a drawing. Its parts are plain functions, so they can just be called. */
  function shapes(node: ReactNode): Record<string, unknown>[] {
    if (Array.isArray(node)) return node.flatMap(shapes);
    if (!isValidElement<Record<string, unknown>>(node)) return [];
    const { type, props } = node;
    if (typeof type === 'function' && !type.prototype?.isReactComponent)
      return shapes((type as (p: unknown) => ReactNode)(props));
    return [props, ...shapes(props.children as ReactNode)];
  }

  it('draw every step, for every school and figure, from start to finish', () => {
    const steps = [
      ...WUDU_STEPS,
      ...PRAYER_STEPS,
      ...NO_WATER_STEPS,
      ...ILL_STEPS,
      ...TRAVEL_STEPS,
      ...SOCK_STEPS,
    ];
    expect(steps).toHaveLength(43);
    for (const { scene } of steps) {
      const { back, draw, loops } = SCENES[scene]!;
      const behind = shapes(back).length;
      expect(behind).toBeGreaterThan(0);
      for (const school of schools)
        for (const wear of ['cap', 'scarf'] as const)
          for (const loop of [0, loops - 1])
            for (const t of [0, 0.25, 0.5, 0.75, 0.99]) {
              const drawn = shapes(draw({ t, loop, school, wear }));
              expect(behind + drawn.length).toBeGreaterThan(10);
              for (const shape of drawn) {
                const props = Object.fromEntries(
                  Object.entries(shape).filter(([name]) => name !== 'children'),
                );
                expect(Object.values(props).join()).not.toMatch(/NaN|undefined|Infinity/);
                // The phone keeps an old transform when a new one is left out.
                if ('transform' in props) expect(props.transform).toBeTruthy();
              }
            }
    }
  });

  it('move through the steps and show one school at a time', async () => {
    await saveGuest();
    await open('/practice/two-rakah-rehearsal?step=3');
    expect(await screen.findByText('Stand and recite')).toBeTruthy();
    expect(screen.getByText(/below the navel/)).toBeTruthy();

    await fireEvent.press(screen.getByRole('radio', { name: 'Maliki' }));
    expect(await screen.findByText(/Arms at your sides/)).toBeTruthy();
    expect(screen.queryByText(/below the navel/)).toBeNull();

    await fireEvent.press(screen.getByText('Next step'));
    expect(await screen.findByText('Bow')).toBeTruthy();
    expect(screen.getByText(/Malik set no fixed words and no number/)).toBeTruthy();

    await fireEvent.press(screen.getByRole('radio', { name: 'Hanbali' }));
    expect(await screen.findByText(/Raise your hands to your shoulders as you bow/)).toBeTruthy();
  });

  it('show only the rule for women where it differs, and never the one it replaces', async () => {
    await saveGuest();
    await open('/practice/two-rakah-rehearsal?step=3');
    await fireEvent.press(await screen.findByRole('radio', { name: 'Hanafi' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Show a woman' }));
    expect(await screen.findByText(/on the chest/)).toBeTruthy();
    expect(screen.queryByText(/below the navel/)).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'Show a man' }));
    expect(await screen.findByText(/below the navel/)).toBeTruthy();
  });

  it('show the time limit for socks one school at a time', async () => {
    await saveGuest();
    await open('/practice/wiping-over-socks?step=4');
    await fireEvent.press(await screen.findByRole('radio', { name: 'Maliki' }));
    expect(await screen.findByText(/No time limit/)).toBeTruthy();
    expect(screen.queryByText(/Three days and nights when travelling/)).toBeNull();
    expect(
      screen.getByText(/Ask a scholar or your local mosque about your own socks/),
    ).toBeTruthy();

    await fireEvent.press(screen.getByRole('radio', { name: 'Hanbali' }));
    expect(await screen.findByText(/Three days and nights when travelling/)).toBeTruthy();
    expect(screen.queryByText(/No time limit/)).toBeNull();
  });

  it('say in every step for illness or travel to ask about your own case', async () => {
    await saveGuest();
    await open('/practice/praying-when-ill?step=5');
    await fireEvent.press(await screen.findByRole('radio', { name: "Shafi'i" }));
    expect(await screen.findByText(/On your right side, with your whole front/)).toBeTruthy();
    expect(screen.getByText(/Ask your doctor what is safe for you/)).toBeTruthy();

    await fireEvent.press(screen.getByRole('radio', { name: 'Hanafi' }));
    expect(await screen.findByText(/On your back is preferred/)).toBeTruthy();
    expect(screen.queryByText(/On your right side/)).toBeNull();

    await fireEvent.press(screen.getByText('Next step'));
    expect(await screen.findByText(/the prayer is put off until you can/)).toBeTruthy();
    expect(screen.getByText(/Ask your doctor what is safe for you/)).toBeTruthy();
  });

  it('never save which school was chosen', async () => {
    await saveGuest();
    await open('/practice/guided-wudu?step=7');
    await fireEvent.press(await screen.findByRole('radio', { name: 'Hanbali' }));
    await fireEvent.press((await screen.findAllByRole('checkbox'))[0]!);
    await waitFor(() =>
      expect(screen.getAllByRole('checkbox')[0]!.props.accessibilityState.checked).toBe(true),
    );
    expect(Object.values((await savedGuest()).rehearsedGuideSteps).flat()).toEqual(['wudu-head']);
    const saved = await Promise.all(
      (await AsyncStorage.getAllKeys()).map((key) => AsyncStorage.getItem(key)),
    );
    expect(saved.join()).not.toMatch(/hanbali/i);
  });

  it('wait to be played when motion is reduced', async () => {
    await saveGuest({ preferences: { reduceMotion: true } as never });
    await open('/practice/guided-wudu');
    expect(await screen.findByRole('button', { name: 'Play' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Pause' })).toBeNull();
  });
});

describe('onboarding', () => {
  it('opens Journey with its own scroll position', async () => {
    await saveGuest({
      startingPoint: null,
      preferences: { reviewSandboxEnabled: false } as never,
    });
    await open('/');
    expect(await screen.findByText('Welcome to Sabilo')).toBeTruthy();
    const onboarding = scrollView();
    await fireEvent.press(screen.getByRole('button', { name: 'Get started' }));
    await screen.findByText('Where would you like to start?');
    await fireEvent.press(screen.getByText('Exploring & curious'));
    await screen.findByText('Ready to begin?');
    await fireEvent.press(screen.getByRole('button', { name: 'Start with draft previews' }));
    await screen.findByText('Start lesson');
    expect((await savedGuest()).preferences.reviewSandboxEnabled).toBe(true);
    expect(scrollView()).not.toBe(onboarding);
  });

  it('opens the selected practice path while keeping drafts gated when skipped', async () => {
    await saveGuest({
      startingPoint: null,
      preferences: { reviewSandboxEnabled: false } as never,
    });
    await open('/');
    await fireEvent.press(await screen.findByRole('button', { name: 'Get started' }));
    await fireEvent.press(await screen.findByText('Preparing for Ramadan'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Continue without previews' }));
    expect(await screen.findByText('Pending qualified scholarly review')).toBeTruthy();
    expect((await savedGuest()).startingPoint).toBe('ramadan');
    expect((await savedGuest()).preferences.reviewSandboxEnabled).toBe(false);
  });
});

describe('screen reader labels', () => {
  it('says when a practice guide is unreviewed', async () => {
    await saveGuest({ preferences: { reviewSandboxEnabled: false } as never });
    await open('/practice');
    expect(
      await screen.findAllByRole('button', { name: /^Open .*Pending scholarly review/ }),
    ).toHaveLength(7);
  });

  it('says when a practice guide is a draft, and how far along it is', async () => {
    await saveGuest({ rehearsedGuideSteps: { 'guide-wudu-basics': ['wudu-1-intention'] } });
    await open('/practice');
    expect(
      await screen.findByRole('button', {
        name: /^Open Guided Wudu\. Draft, not reviewed by a scholar\. 1 of 10 steps rehearsed/,
      }),
    ).toBeTruthy();
  });

  it('says when a lesson is a draft, and its progress', async () => {
    await saveGuest(atStepTwo);
    await open('/');
    expect(
      await screen.findByRole('button', { name: /^Open lesson .*Draft\. Resume · Step 2$/ }),
    ).toBeTruthy();
  });
});

describe('reduced motion', () => {
  async function animationsWhenContinuing() {
    await open('/lesson/who-is-allah');
    const next = await screen.findByRole('button', { name: 'Continue' });
    const timing = jest.spyOn(Animated, 'timing');
    const spring = jest.spyOn(Animated, 'spring');
    await fireEvent(next, 'pressIn');
    await fireEvent.press(next);
    await screen.findByText('Mercy at the center');
    const count = timing.mock.calls.length + spring.mock.calls.length;
    timing.mockRestore();
    spring.mockRestore();
    return count;
  }

  it('animates by default', async () => {
    await saveGuest();
    expect(await animationsWhenContinuing()).toBeGreaterThan(0);
  });

  it('stops animations when turned on in the app', async () => {
    await saveGuest({ preferences: { reduceMotion: true } as never });
    expect(await animationsWhenContinuing()).toBe(0);
  });

  it('stops animations when turned on for the whole device', async () => {
    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValueOnce(true);
    await saveGuest();
    expect(await animationsWhenContinuing()).toBe(0);
  });
});

describe('rewards', () => {
  const finished = (lessonId: string) => ({
    ...atStepTwo.records[0]!,
    lessonId,
    status: 'completed' as const,
    currentStepIndex: 3,
  });

  it('open a chest once, when its unit is finished', async () => {
    await saveGuest({ records: [finished(LESSON)] });
    await open('/?chapter=camp');
    await fireEvent.press(await screen.findByText('Open your chest'));
    expect(await screen.findByText('A campfire by the tent')).toBeTruthy();
    expect(screen.getByText('Also in the chest: Sunset cap.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Wear it now'));
    await waitFor(() => expect(screen.queryByText('Open your chest')).toBeNull());
    expect(await savedGame()).toMatchObject({
      openedChests: ['camp-1'],
      outfits: { fanoos: 'fanoos-coral' },
      ledger: { 'chest:camp-1': 20 },
    });
  });

  it('leave something in the place even when there is no outfit', async () => {
    const unit = CHAPTERS.flatMap((c) => c.units).find((u) => u.id === 'prophet-4')!;
    await saveGuest({ records: unit.lessonIds.map(finished) });
    await open('/?chapter=prophet');
    await fireEvent.press(await screen.findByText('Open your chest'));
    expect(await screen.findByText('Doves on the rooftops')).toBeTruthy();
    expect(screen.queryByText('Wear it now')).toBeNull();
    await fireEvent.press(screen.getByText('Back to the path'));
    await waitFor(() => expect(screen.queryByText('Doves on the rooftops')).toBeNull());
    expect((await savedGame()).openedChests).toEqual(['prophet-4']);
  });

  it('are waiting in the chapter of the lesson just finished', async () => {
    const unit = CHAPTERS.flatMap((c) => c.units).find((u) => u.id === 'prophet-4')!;
    await saveGuest({ records: unit.lessonIds.map(finished) });
    await open(`/lesson/${unit.lessonIds[0]}`);
    await fireEvent.press(await screen.findByText('Go to your chest'));
    expect(await screen.findByText("The Prophet's life")).toBeTruthy();
    expect(screen.getByText('Open your chest')).toBeTruthy();
  });

  it('are not offered again once opened', async () => {
    const unit = CHAPTERS.flatMap((c) => c.units).find((u) => u.id === 'prophet-4')!;
    await saveGuest({ records: unit.lessonIds.map(finished) });
    await AsyncStorage.setItem(
      GAME_STORAGE_KEY,
      JSON.stringify({ ...emptyGame(new Date()), openedChests: [unit.id] }),
    );
    await open(`/lesson/${unit.lessonIds[0]}`);
    expect(await screen.findByText('Back to Journey')).toBeTruthy();
    expect(screen.queryByText('Go to your chest')).toBeNull();
  });

  it('have a drawing for everything a chest says it adds', () => {
    const chests = CHAPTERS.flatMap((c) => c.units).filter((u) => u.chest);
    expect(Object.keys(ADDITIONS).sort()).toEqual(chests.map((u) => u.id).sort());
  });

  it('never come from Practice', async () => {
    await saveGuest();
    await open('/practice/guided-wudu');
    await fireEvent.press((await screen.findAllByRole('checkbox'))[0]!);
    await waitFor(() =>
      expect(screen.getAllByRole('checkbox')[0]!.props.accessibilityState.checked).toBe(true),
    );
    expect(Object.keys((await savedGuest()).rehearsedGuideSteps)).toHaveLength(1);
    expect(await savedGame()).toBeNull();
  });

  it('come from review rounds of finished lessons', async () => {
    await saveGuest({ records: [finished(LESSON)] });
    await open('/review');
    await fireEvent.press(await screen.findByText('Compassion and mercy'));
    await fireEvent.press(screen.getByText('Check answer'));
    await fireEvent.press(await screen.findByText('Finish round'));
    expect(await screen.findByText('Round finished')).toBeTruthy();
    expect((await savedGame()).reviewedOn).toHaveProperty(LESSON);
  });
});

describe('settings', () => {
  it('starts with Hanafi practice and carries a session choice into a guide without saving it', async () => {
    await saveGuest();
    await open('/profile');
    expect(
      (await screen.findByRole('radio', { name: 'Hanafi' })).props.accessibilityState.checked,
    ).toBe(true);
    await fireEvent.press(screen.getByRole('radio', { name: 'Maliki' }));
    expect(screen.getByRole('radio', { name: 'Maliki' }).props.accessibilityState.checked).toBe(
      true,
    );
    expect(JSON.stringify(await savedGuest())).not.toMatch(/maliki/i);

    await testRouter.navigate('/practice/guided-wudu');
    expect(
      (await screen.findByRole('radio', { name: 'Maliki' })).props.accessibilityState.checked,
    ).toBe(true);
    await testRouter.navigate('/answer/ask-bleeding');
    expect(
      (await screen.findByRole('radio', { name: 'Maliki' })).props.accessibilityState.checked,
    ).toBe(true);
    expect(
      await screen.findByText('No. Only what leaves the body by the usual way breaks wudu.'),
    ).toBeTruthy();
  });

  it('toggle from anywhere on the row', async () => {
    await saveGuest();
    await open('/profile');
    await fireEvent.press(await screen.findByRole('switch', { name: /^Larger reading text/ }));
    await waitFor(() =>
      expect(screen.getByRole('switch', { name: /^Larger reading text/ })).toBeChecked(),
    );
    expect((await savedGuest()).preferences.textScale).toBe('large');
  });
});

describe('Support Sabilo', () => {
  it('cannot take money yet', async () => {
    await saveGuest();
    await open('/support');
    await fireEvent.press(await screen.findByRole('radio', { name: '25' }));
    expect(screen.getByRole('button', { name: 'Donations are not open yet' })).toBeDisabled();
  });
});

describe('Ask', () => {
  it('opens tester setup from the main search and renders validated results', async () => {
    await saveGuest({ preferences: { reviewSandboxEnabled: false } as never });
    const previousOrigin = process.env.EXPO_PUBLIC_ASK_ORIGIN;
    const origin = 'https://sabilo-ask-beta.example.workers.dev';
    process.env.EXPO_PUBLIC_ASK_ORIGIN = origin;
    const fetch = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        links: [
          {
            title: 'An example reading link',
            url: 'https://qaf.ai/passages/00000000-0000-0000-0000-000000000000',
          },
        ],
      }),
    } as Response);
    try {
      await open('/ask');
      await fireEvent.press(await screen.findByRole('button', { name: 'Search Qaf sources' }));
      expect(await screen.findByText('Enter a question or choose an example.')).toBeTruthy();
      await fireEvent.press(screen.getByText('What does Bismillah mean?'));
      await fireEvent.press(screen.getByRole('button', { name: 'Search Qaf sources' }));
      expect(screen.queryByLabelText('Sabilo Worker address')).toBeNull();
      expect(fetch).not.toHaveBeenCalled();
      await fireEvent.changeText(await screen.findByLabelText('Private tester code'), 'test-code');
      await fireEvent.press(screen.getByRole('button', { name: 'Search Qaf sources' }));
      expect(await screen.findByRole('button', { name: 'An example reading link' })).toBeTruthy();
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(fetch).toHaveBeenCalledWith(
        `${origin}/api/ask/sources`,
        expect.objectContaining({
          body: JSON.stringify({ question: 'What does Bismillah mean?', consent: true }),
        }),
      );
    } finally {
      if (previousOrigin === undefined) delete process.env.EXPO_PUBLIC_ASK_ORIGIN;
      else process.env.EXPO_PUBLIC_ASK_ORIGIN = previousOrigin;
      fetch.mockRestore();
    }
  });

  it('offers written questions to choose from, and opens one school at a time', async () => {
    await saveGuest();
    await open('/ask');
    const field = await screen.findByLabelText('Question for Ask');

    await fireEvent.changeText(field, 'how do i bake bread');
    expect(await screen.findByText('No written answer matches this yet')).toBeTruthy();

    await fireEvent.changeText(field, 'I want to kill myself');
    expect(await screen.findByText('Are you safe right now?')).toBeTruthy();

    await fireEvent.changeText(field, 'does bleeding break wudu');
    expect(await screen.findByText('Did you mean one of these?')).toBeTruthy();
    expect(screen.queryByText('Are you safe right now?')).toBeNull();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Open the written answer to: Does bleeding break wudu?' }),
    );

    expect(await screen.findByText(/^The schools differ\./)).toBeTruthy();
    expect(screen.getByText(/Draft, not reviewed by a scholar/)).toBeTruthy();
    expect(
      screen.getByText(
        'Yes, if the blood flows from where it appears. A spot that stays in place does not.',
      ),
    ).toBeTruthy();
    expect(
      screen.queryByText('No. Only what leaves the body by the usual way breaks wudu.'),
    ).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'Maliki' }));
    expect(
      await screen.findByText('No. Only what leaves the body by the usual way breaks wudu.'),
    ).toBeTruthy();
    expect(screen.queryByText('A large amount does. A small amount does not.')).toBeNull();
  });

  it('keeps written answers hidden while the Sandbox is off', async () => {
    await saveGuest({ preferences: { reviewSandboxEnabled: false } as never });
    await open('/answer/ask-bleeding');
    expect(await screen.findByText('This answer is not available yet')).toBeTruthy();
    expect(screen.queryByText(/^The schools differ/)).toBeNull();
  });
});

/** Answers an exercise the way a learner would, by pressing what is on screen. */
async function solve(a: Activity) {
  const press = async (label: string) => fireEvent.press(await screen.findByText(label));
  await screen.findByText(a.prompt);
  if (a.kind === 'choose') await press(a.options.find((o) => o.id === a.answer)!.label);
  if (a.kind === 'spot') await press(a.statements.find((s) => s.right)!.text);
  if (a.kind === 'gap') await fireEvent.press(await screen.findByRole('radio', { name: a.answer }));
  if (a.kind === 'order') for (const item of a.items) await press(item);
  if (a.kind === 'match') {
    for (const pair of a.pairs) {
      await press(pair.left);
      await press(pair.right);
    }
    return;
  }
  if (a.kind === 'sort') {
    for (let left = a.items.length; left > 0; left -= 1) {
      const shown = a.items.find((item) => screen.queryByText(item.label));
      await fireEvent.press(screen.getByRole('button', { name: a.bins[shown!.bin] }));
    }
    return;
  }
  await press('Check answer');
}

async function savedGame(): Promise<GameState> {
  return JSON.parse((await AsyncStorage.getItem(GAME_STORAGE_KEY)) ?? 'null');
}

function scrollView() {
  return screen.container.queryAll((node) => node.type === 'RCTScrollView')[0];
}
