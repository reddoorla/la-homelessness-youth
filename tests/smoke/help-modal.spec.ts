import { test, expect, type Locator } from "@playwright/test";

// CALL 988 and CALL 211 are the most important links on the site. They were
// light pink on pale pink, 1.72:1. WCAG AA for text this size is 4.5:1, and it
// has to hold while the pointer is on them too.
const luminance = (rgb: string) => {
  const [r, g, b] = (rgb.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
    const c = Number(v) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

async function contrast(label: Locator, modal: Locator) {
  // Wait out `transition-colors`, so the settled colour is read.
  await label.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  const color = await label.evaluate((el) => getComputedStyle(el).color);
  const background = await modal.evaluate((el) => getComputedStyle(el).backgroundColor);
  const [hi, lo] = [luminance(color), luminance(background)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

test("the contrast maths is right (the instrument's own control)", () => {
  const ratio = (luminance("rgb(255, 255, 255)") + 0.05) / (luminance("rgb(0, 0, 0)") + 0.05);
  expect(ratio).toBeCloseTo(21, 5);
});

for (const number of ["988", "211"]) {
  test(`CALL ${number} is readable, at rest and under the pointer`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto("/");
    await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
    await page.getByRole("button", { name: "SOS, I NEED HELP" }).click();
    const link = page.locator(`a[href="tel:${number}"]`);
    const label = link.getByText(`CALL ${number}`);
    const modal = page.locator("div.fixed", { has: link }).last();
    await expect(label).toBeVisible();
    expect(await contrast(label, modal)).toBeGreaterThanOrEqual(4.5);
    await label.hover();
    expect(await contrast(label, modal)).toBeGreaterThanOrEqual(4.5);
  });
}
