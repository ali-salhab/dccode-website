import { expect, test } from "@playwright/test";

test("mobile navigation drawer is accessible and navigates", async ({ page }) => {
  await page.goto("/ar");
  const toggle = page.locator("header button[aria-controls]");
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAccessibleName("فتح القائمة");
  await toggle.click();
  const drawer = page.getByRole("dialog", { name: "القائمة" });
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await drawer.getByRole("link", { name: "تواصل معنا" }).first().click();
  await expect(page).toHaveURL(/\/ar\/contact$/);
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(page.viewportSize()!.width + 1);
});
