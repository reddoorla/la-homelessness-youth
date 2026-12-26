import { test, expect } from "@playwright/test";

// The frames nobody can see are translated off-screen, not removed. Without
// `inert` they stay in the tab order (Panel.svelte).
test("only the frame on screen can take focus", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  const panels = page.locator(".panel");
  await expect(panels).toHaveCount(6);
  const inert = () => panels.evaluateAll((els) => els.map((el) => (el as HTMLElement).inert));
  expect(await inert()).toEqual([false, true, true, true, true, true]);

  // A link in frame 6 cannot be focused from frame 1.
  const link = page.locator('.panel a[href="https://www.safeplaceforyouth.org/"]').first();
  await link.evaluate((el) => (el as HTMLElement).focus());
  await expect(link).not.toBeFocused();

  // Going to frame 6 hands focus over to it.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole("button", { name: "I WANT TO HELP" }).click();
  await expect.poll(inert).toEqual([true, true, true, true, true, false]);
  await link.evaluate((el) => (el as HTMLElement).focus());
  await expect(link).toBeFocused();
});
