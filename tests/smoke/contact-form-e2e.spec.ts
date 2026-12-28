import { test, expect, type Page } from "@playwright/test";
import { attemptMarker, capturedWith } from "./ingest-capture";

// The fleet's nightly form-e2e probe enters at /contact, needs a <form> in the
// DOM at domcontentloaded, waits for html[data-hydrated], injects a hidden
// `testMode=true` input into the first <form>, fills it, clicks the first
// button[type="submit"], and waits for [role="status"]. Central ingest drops a
// payload carrying top-level boolean `testMode: true` instead of emailing anyone.
// The form here is the suggestion modal on `/`, so /contact → /#contact must open
// it, and the marker must survive the client's JSON (built from bound state) and
// /api/forms. The ingest body lands on the local capture server
// (playwright.config.ts), so nothing leaves the machine.

// The first navigation can meet a cold dev server that compiles for well over
// the default 30 s before it hydrates.
test.describe.configure({ timeout: 90_000 });

async function fillAndSubmit(page: Page, marker: string, { probe }: { probe: boolean }) {
  await page.goto("/contact");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await fillAndSubmitHere(page, marker, { probe });
}

async function fillAndSubmitHere(page: Page, marker: string, { probe } = { probe: false }) {
  const form = page.locator("form").first();
  if (probe) {
    await form.evaluate((f) => {
      const el = document.createElement("input");
      el.type = "hidden";
      el.name = "testMode";
      el.value = "true";
      f.appendChild(el);
    });
  }
  await form.locator('[name="name"]').fill("Reddoor Monitor");
  await form.locator('[name="email"]').fill("monitor+e2e@reddoorla.com");
  await form.locator('[name="subject"]').fill("Smoke test");
  await form.locator('[name="message"]').fill(marker);
  await page.locator('button[type="submit"], input[type="submit"]').first().click();
}

test("the contact form is in the server-rendered DOM, closed", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("form").first().locator('input[name="email"]')).toBeAttached();
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await expect(page.locator("form").first()).toBeHidden();
});

test("/contact 301s to /#contact, which opens the suggestion modal", async ({ page, request }) => {
  const res = await request.get("/contact?utm_source=x", { maxRedirects: 0 });
  expect(res.status()).toBe(301);
  expect(res.headers().location).toBe("/?utm_source=x#contact");
  await page.goto("/contact");
  await expect(page.locator("form").first()).toBeVisible();
  // The opener drops the hash once it has done its job, so a reload stays closed.
  await expect.poll(() => new URL(page.url()).hash).toBe("");
});

test("a probe submission reaches ingest marked testMode, and shows role=status", async ({
  page,
}, info) => {
  const marker = attemptMarker("probe", info);
  await fillAndSubmit(page, marker, { probe: true });
  await expect(page.locator('[role="status"]').first()).toBeVisible();
  const bodies = await capturedWith(marker);
  expect(bodies).toHaveLength(1);
  expect(bodies[0].testMode).toBe(true);
});

test("a visitor submission reaches ingest without testMode", async ({ page }, info) => {
  const marker = attemptMarker("visitor", info);
  await fillAndSubmit(page, marker, { probe: false });
  await expect(page.locator('[role="status"]').first()).toBeVisible();
  const bodies = await capturedWith(marker);
  expect(bodies).toHaveLength(1);
  expect(bodies[0]).not.toHaveProperty("testMode");
});

// Accessible names. The fields show placeholders only, which a screen reader or
// voice control cannot rely on, and the menu button is an icon with no text
// (axe: button-name, critical). `aria-label` names them without changing what
// anyone sees.
test("the four contact fields and the menu button have accessible names", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
  await page.goto("/contact");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await expect(page.getByLabel("Your name")).toBeVisible();
  await expect(page.getByLabel("Your email address")).toBeVisible();
  await expect(page.getByLabel("Subject", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Your message")).toBeVisible();
  await expect(page.getByLabel("Your name")).toHaveAttribute("autocomplete", "name");
  await expect(page.getByLabel("Your email address")).toHaveAttribute("autocomplete", "email");
});

// A failed submission shows an overlay; without role="alert" a screen reader is
// told nothing. The 502 is answered by the test, so no request leaves the page.
// This checks the role in the DOM, which is what Playwright computes; it does
// not run a screen reader.
test("a failed submission shows its error in a role=alert", async ({ page }) => {
  let answered = 0;
  await page.route("**/api/forms", (route) => {
    answered += 1;
    return route.fulfill({ status: 502, contentType: "application/json", body: '{"ok":false}' });
  });
  await page.goto("/contact");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await page.locator('button[type="submit"]').first().click();
  await expect(page.getByRole("alert")).toContainText("Something went wrong");
  expect(answered).toBe(1);
});

// A live region that arrives already filled is often not read out, so the page
// carries an empty one from the start and fills it on success (THANK YOU, #38).
test("the thank-you is announced by a live region that was there before it", async ({
  page,
}, info) => {
  await page.goto("/contact");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  const region = page.getByTestId("sent-announcement");
  await expect(region).toHaveAttribute("aria-live", "polite");
  await expect(region).toHaveText("");
  // The fleet probe waits for the first role=status, so none may exist yet.
  await expect(page.locator('[role="status"]')).toHaveCount(0);
  await region.evaluate((el) => el.setAttribute("data-same-node", ""));
  await fillAndSubmitHere(page, attemptMarker("announce", info));
  await expect(region).toContainText("Thank you!");
  await expect(region).toHaveAttribute("data-same-node", "");
});

// A second failure inside the overlay's 400 ms fade must insert a new alert:
// reusing the node changes nothing a screen reader can announce.
test("a second quick failure shows a new role=alert node", async ({ page }) => {
  await page.route("**/api/forms", (route) =>
    route.fulfill({ status: 502, contentType: "application/json", body: '{"ok":false}' }),
  );
  await page.goto("/contact");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  const alert = page.getByRole("alert");
  // Submitted from the page, not by a click: the overlay covers part of the form.
  const submit = () =>
    page.locator("#contact-form").evaluate((f) => (f as HTMLFormElement).requestSubmit());
  await submit();
  await expect(alert).toContainText("Something went wrong");
  await alert.evaluate((el) => el.setAttribute("data-first-failure", ""));
  await submit();
  await expect(alert).toHaveCount(1);
  await expect(alert).toContainText("Something went wrong");
  await expect(alert).not.toHaveAttribute("data-first-failure", "");
});

test("/health declares forms.testMode, which lets the fleet probe submit", async ({ request }) => {
  const res = await request.get("/health");
  expect(res.ok()).toBe(true);
  expect((await res.json()).forms.testMode).toBe(true);
});
