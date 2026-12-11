import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  act,
  fireEvent,
  renderRouter,
  screen,
  testRouter,
  waitFor,
} from 'expo-router/testing-library';
import { AccessibilityInfo, Animated } from 'react-native';
import { PROGRESS_STORAGE_KEY, createEmptyGuestStore } from '../../state/storage';
import type { GuestProgressStore } from '../../state/storage';

const LESSON = 'lesson-believe-who-is-allah';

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
    await fireEvent.press(await screen.findByText('Continue'));
    await fireEvent.press(await screen.findByText('Continue'));
    await fireEvent.press(await screen.findByText('Quick check'));

    await fireEvent.press(await screen.findByText(/Memorizing all technical terms/));
    await fireEvent.press(screen.getByText('Check answer'));
    expect(await screen.findByText('Take another look')).toBeTruthy();
    expect(screen.queryByText('Complete lesson')).toBeNull();

    await fireEvent.press(screen.getByText('Compassion and mercy'));
    await fireEvent.press(screen.getByText('Check answer'));
    await fireEvent.press(await screen.findByText('Complete lesson'));
    expect(await screen.findByText('Well done.')).toBeTruthy();
    expect((await savedGuest()).records[0]?.status).toBe('completed');
  });
});

describe('practice guides', () => {
  it.each(['guided-wudu', 'two-rakah-rehearsal', 'first-ramadan'])(
    'keeps %s unpublished until the Sandbox is enabled',
    async (slug) => {
      await saveGuest({ preferences: { reviewSandboxEnabled: false } as never });
      await open(`/practice/${slug}`);

      expect(await screen.findByText('Pending qualified scholarly review')).toBeTruthy();
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0);

      await fireEvent.press(screen.getByText('Preview in Draft Review Sandbox'));
      expect((await screen.findAllByRole('checkbox')).length).toBeGreaterThan(0);
      expect(screen.getByText(/DRAFT REVIEW SANDBOX/i)).toBeTruthy();
    },
  );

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

describe('onboarding', () => {
  it('opens Journey with its own scroll position', async () => {
    await saveGuest({ startingPoint: null });
    await open('/');
    await screen.findByText('Choose your first step');
    const onboarding = scrollView();

    await fireEvent.press(screen.getByText('Exploring & curious'));
    await screen.findByText('Start lesson');
    expect(scrollView()).not.toBe(onboarding);
  });
});

describe('screen reader labels', () => {
  it('says when a practice guide is unreviewed', async () => {
    await saveGuest({ preferences: { reviewSandboxEnabled: false } as never });
    await open('/practice');
    expect(
      await screen.findAllByRole('button', { name: /^Open .*Pending scholarly review/ }),
    ).toHaveLength(3);
  });

  it('says when a practice guide is a draft, and how far along it is', async () => {
    await saveGuest({ rehearsedGuideSteps: { 'guide-wudu-basics': ['wudu-1-intention'] } });
    await open('/practice');
    expect(
      await screen.findByRole('button', {
        name: /^Open Guided Wudu\. Draft sandbox fixture\. 1 of 4 steps rehearsed/,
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

describe('Ask', () => {
  it('rejects an empty question and never invents an answer', async () => {
    await saveGuest();
    await open('/ask');

    await fireEvent.press(await screen.findByText(/^Send question/));
    expect(await screen.findByText('Please check your question')).toBeTruthy();

    await fireEvent.press(screen.getByText('What does Bismillah mean?'));
    await fireEvent.press(screen.getByText(/^Send question/));
    expect(await screen.findByText('Ask is currently unavailable (503)')).toBeTruthy();
  });
});

function scrollView() {
  return screen.container.queryAll((node) => node.type === 'RCTScrollView')[0];
}
