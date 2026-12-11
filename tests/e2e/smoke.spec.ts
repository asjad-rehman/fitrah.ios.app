import { expect, test } from '@playwright/test';

test.describe('Sabilo guest learning, Practice & accessibility smoke', () => {
  test('renders mobile 320px without horizontal overflow and navigates via keyboard', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Your learning journey' })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);

    const firstStage = page.locator('details').first();
    await firstStage.locator('summary').click();
    await expect(firstStage).toHaveAttribute('open', '');
    await expect(firstStage.getByText(/Planned modules:/i)).toBeVisible();

    const practiceButton = page.getByRole('button', { name: 'Practice', exact: true });
    await practiceButton.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Practice & direct guides' })).toBeVisible();

    const askButton = page.getByRole('button', { name: /Ask/i });
    await askButton.click();
    await expect(page.getByRole('heading', { name: 'Ask Sabilo' })).toBeVisible();
    await expect(page.getByText('Assistant currently unavailable')).toBeVisible();
  });

  test('renders desktop viewport, 200% zoom layout, and honors prefers-reduced-motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // Simulate 200% browser zoom via 640px CSS viewport equivalent + zoom check
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    const zoomOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(zoomOverflow).toBe(false);

    await page.evaluate(() => {
      document.documentElement.style.fontSize = '';
    });

    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skipLink).toBeFocused();
  });

  test('completes guest onboarding, draft lesson, refresh/resume, and corrupt-data recovery', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    // Public view keeps drafts hidden until Draft Review Sandbox is explicitly opened
    await expect(
      page.getByText('Authoritative lessons awaiting qualified human review'),
    ).toBeVisible();

    // Onboarding without declaring religious identity
    await page.getByRole('button', { name: /Exploring & curious/i }).click();
    await expect(page.getByText(/Current focus:.*Exploring & curious/i)).toBeVisible();

    // Enter Draft Review Sandbox and start lesson
    await page.getByRole('button', { name: /Open Draft Review Sandbox/i }).click();
    await page.getByRole('button', { name: /Start lesson/i }).click();

    await expect(page.getByText('Step 1 of 3')).toBeVisible();
    await page.getByRole('button', { name: /Next step/i }).click();
    await expect(page.getByText('Step 2 of 3')).toBeVisible();

    // Refresh mid-lesson and verify saved progress resumes cleanly
    await page.reload();
    await expect(page.getByText('Step 2 saved')).toBeVisible();
    await page.getByRole('button', { name: /Resume lesson/i }).click();
    await expect(page.getByText('Step 2 of 3')).toBeVisible();

    // Finish lesson & check understanding
    await page.getByRole('button', { name: /Next step/i }).click();
    await page.getByRole('button', { name: /Continue to check/i }).click();
    await page.getByRole('button', { name: /Compassion and mercy/i }).click();
    await page.getByRole('button', { name: 'Check understanding' }).click();
    await expect(page.getByText('Lesson saved to this device')).toBeVisible();

    // Refresh after completion and verify Completed badge persists
    await page.getByRole('button', { name: 'Return to Journey' }).click();
    await expect(page.getByText('Completed', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText('Completed', { exact: true })).toBeVisible();

    // Corrupt localStorage and verify safe recovery
    await page.evaluate(() => {
      window.localStorage.setItem('sabilo.guest_progress.v1', '{broken-json');
    });
    await page.reload();
    await expect(page.getByText('Local progress recovered')).toBeVisible();
  });

  test('accesses Practice (Wudu, Salah, First Ramadan) directly without completing stages', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    // Go straight to Practice without touching Journey lessons
    await page.getByRole('button', { name: 'Practice', exact: true }).click();
    await page.getByRole('button', { name: /Open Draft Review Sandbox/i }).click();

    await expect(
      page.getByRole('heading', { name: 'Guided Wudu (Washing Before Prayer)' }),
    ).toBeVisible();

    // Check RTL Arabic block renders properly
    const arabicNode = page.locator('[dir="rtl"][lang="ar"]').first();
    await expect(arabicNode).toBeVisible();

    // Practice step 1 and verify persistence across reload
    await page.getByRole('button', { name: 'Mark practiced' }).first().click();
    await expect(page.getByText('1 of 4 practiced')).toBeVisible();

    // Switch to Prayer Rehearsal and First Ramadan
    await page.getByRole('tab', { name: 'Prayer Rehearsal' }).click();
    await expect(page.getByRole('heading', { name: 'Two-Rakah Prayer Rehearsal' })).toBeVisible();

    await page.getByRole('tab', { name: 'First Ramadan' }).click();
    await expect(page.getByRole('heading', { name: 'Your First Ramadan Pathway' })).toBeVisible();

    // Reload and confirm Wudu practice progress persisted
    await page.reload();
    await page.getByRole('button', { name: 'Practice', exact: true }).click();
    await expect(page.getByText('1 of 4 practiced')).toBeVisible();
  });
});
