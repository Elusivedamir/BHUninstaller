const { test, expect } = require('@playwright/test');

test('страница интересов открывается', async ({ page }) => {
  await page.goto('/interests.html');
  await expect(page.locator('body')).not.toBeEmpty();
  await expect(page.locator('input[type="checkbox"]').first()).toBeVisible();
});
