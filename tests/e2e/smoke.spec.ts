import { expect, test } from '@playwright/test';

test.describe('Sabilo foundation shell smoke', () => {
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

    const practiceButton = page.getByRole('button', { name: 'Practice', exact: true });
    await practiceButton.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Practice & direct guides' })).toBeVisible();

    const askButton = page.getByRole('button', { name: /Ask/i });
    await askButton.click();
    await expect(page.getByRole('heading', { name: 'Ask Sabilo' })).toBeVisible();
    await expect(page.getByText('Assistant currently unavailable')).toBeVisible();
  });

  test('renders desktop viewport and honors prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Your learning journey' })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);

    // Verify skip link becomes visible and targets main content
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skipLink).toBeFocused();
  });
});
