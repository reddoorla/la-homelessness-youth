# Hearts and Minds — Work Journal

Running log of build work: what was done, why, and where it landed.
Chronological — newest entry at the bottom. The code says what the site does
now; this is the history of getting it there.

The convention is in [CLAUDE.md](../CLAUDE.md) under "The work journal". In
short: every working session appends a dated entry, prose over bullets, why
over what, and history is never edited to be right — a later entry corrects an
earlier one and says so.

---

## 2026-09-05 — Journal opened, 81 commits summarised rather than reconstructed (`chore/work-journal`)

The journal starts today, so this first entry is a **backfill**: a deliberately
coarse summary written from the commit log, not from memory. Detail below this
line is trustworthy; detail above it is not, and nothing here should be cited
as though someone wrote it down at the time. The commit log remains the record
for anything before 2026-09-05.

**What this repo is.** _Hearts and Minds_ — a single-page scrollytelling
awareness site about unhoused youth and their mental health in Los Angeles,
built on SvelteKit 2 / Svelte 5 / Tailwind v4 and deployed to Netlify. There is
no CMS: the whole site, copy and animation alike, is one 2,592-line
`src/routes/+page.svelte`, driven by two stores (`activeFrame`, `bgColor`) that
slide full-viewport `Panel`s in and out.

**The eras.** 81 commits, 2024-05-22 to 2026-07-06. **67 of them are 2024** —
the original build, in terse imperative messages ("first panel", "shattering
first pass", "accordians", "changes with nicole!"): panels and their SVG
scenes through May, myth-shattering and navigation through June, then a single
day, 2024-06-20, carrying seventeen commits of phone polish. July 2024 closes
it out with Apple-toolbar spacing fixes, reCAPTCHA Enterprise and the 211
referral. Then quiet: **one commit in all of 2025** (`robots.txt`,
2025-09-16). **June 2026 is the fleet onboarding** — twelve commits that
migrated the site onto the Svelte 5 stack (#1), the shared CI shim and org
Renovate preset (#3), Node 24 + pnpm 11 (#5), the shared Typekit kit `noj4tji`
loaded async (#6, #7), the contact modal onto central forms ingest, dropping
reCAPTCHA and SendGrid (#8), plus icon-button labels and heading order (#9).

**The split, and what it means for this repo.** Everything above is shared
history with `la-homelessness-initiative`. The only commit unique to here is
HEAD: `dc068b2` (2026-07-06), which renames the package and bumps
`@reddoorla/maintenance` to `^0.69.0`. Nothing has been built on this fork
since. The sibling has moved on — it is at 89 commits with a `/health`
endpoint and a smoke suite this repo does not have — so a fix that exists there
does not exist here. Also unreconciled: `.env.example` still names the fleet
slug `youth-mental-health`, which matches neither repo's name.

**State as of this entry.** Branch `chore/work-journal` off `main` at
`dc068b2`, tree clean, no other branches, nothing in flight. Today's change is
this file and a new `CLAUDE.md`.

## 2026-10-12 — SvelteKit 3 and adapter-netlify 7 on `staging`, and the staging flow (#31, #32; promotion #33)

This repo is the first factory-shaped site in the fleet's kit 3 migration. It is one of the repos the operator moved onto the feature → staging → main flow (reddoor-maintenance Operator decisions 113, #545).

- `staging` was cut from `main` at `dddb216`, and Netlify now builds `staging--la-homelessness-youth.netlify.app`.
- `main-gate` (#31) and the migration (#32) landed on `staging`.
- Only the operator merges the promotion, #33.

**The port was small:**

- `svelte.config.js`'s `createSvelteConfig({ kit: { adapter } })` became `sveltekit.config.js`'s `createKitConfig({ adapter })` from `@reddoorla/maintenance` 0.107.0. The review loaded both in node and found the adapter, aliases and warning filter carried over, with `$lib` added.
- The forms endpoint, `/health` and the dev layout read through `$app/env`, against the starter's `src/env.ts`.

**The gate had to be ported, and its first run proved nothing.** This repo has no unit runner, and adding vitest for one file would have widened the change. So the starter's `kit-config` gate became `scripts/kit-config.test.mjs` on `node:test`, with `pnpm test` running it, which CI's "Test (if present)" step picks up.

- The first `node --test scripts/` treated the directory as a module, so nothing ran.
- With a glob it runs 8 checks. Four mutations each turn one red: the forms endpoint back on `$env/dynamic/private`, `FORMS_INGEST_TOKEN` undeclared, `paths.origin` set, and a `svelte.config.js` restored.
- CI's log on #32 shows `node --test 'scripts/**/*.test.mjs'` running with every case passing.

**The env change, checked where it matters.** Kit 3 turns an undeclared env read into a silent `undefined`. Staging's `/health` reads `ingestUrl: true, ingestToken: true, turnstile: false`, identical to production on kit 2, so the declared variables reach the deployed function. The smoke suite (2 tests) passed on both.

**Left as it was.** This file's `CLAUDE.md` still says the sibling repo has the `/health` endpoint and smoke suite this one lacks. Both exist here now. That predates this change, and the review noted it.

## 2026-10-20 — The suggestion form is covered by the fleet's form-e2e probe (#37, into `staging`)

The same change as la-homelessness-initiative's on the same day, whose journal carries the full story; the code diff is identical. In short: the fleet's form-e2e probe refuses to submit unless `/health` declares `forms.testMode`, and needs a `<form>` in the DOM on `/contact` or `/`. The suggestion modal now stays in the DOM while closed (invisible and `inert`, a CSS transition replacing `fly`), `/contact` 301s to `/#contact`, which opens it, the client reads the probe's hidden `testMode` input from the form element, `/api/forms` forwards it, `/health` declares it, and "THANK YOU!" carries `role="status"`.

**Beliefs corrected on contact.** This repo's CLAUDE.md said the sibling had a `/health` endpoint and a smoke suite this repo lacks. It has had both since #4 (`3338b1d`); the CLAUDE.md now says so. And here `/health` reports `turnstile: false` (no sitekey), so once the probe covers the site it writes `turnstileWidget: "fail"` where it wrote null; `require_turnstile` is 0 for this site, so no digest alarm follows.

**The probe cannot see a broken forward**, so the smoke suite submits the real form to a local capture ingest and asserts on the body. Each brief mutation turns it red: the server dropping `testMode` (1 of 5), reading it from bound state (1 of 5), no `role="status"` (2 of 5), a broken hash opener (3 of 5).

## 2026-11-03 — main brought into staging, lockfile merged by pnpm (this PR)

`main` (`cd11203`) and `staging` (`028c84a`) conflicted in `pnpm-lock.yaml` and nowhere else, by `git merge-tree --write-tree --name-only`: Renovate's non-major group lands on `main` while lock-file maintenance and majors land on `staging`, and git merges a lockfile as text. That left the promotion #51 dirty. The branch was made with maintenance's `scripts/staging-bring-main.mjs` (reddoorla/reddoor-maintenance#1912): `main` merged into a branch cut from `staging`, `package.json` as git merged it, and the pinned pnpm 12.5.1 merging its own lockfile conflict. `pnpm install --frozen-lockfile` is clean on the result. It lands as a merge commit, never a squash, so `main` is a parent and the promotion has nothing left to merge; the promotion stays the operator's.

## 2026-11-05 — `@types/node` back to the runtime's major, 24 (P1-100, `claude/p1-100-types-node-24`)

`.nvmrc` is 24.22.2, but `@types/node` was `^25`, set in the 2026-06-07 onboarding (`4ed4d9b`, before the split). Types for a newer Node describe APIs production does not have: code that uses one passes `svelte-check` and then fails at runtime. The operator's rule is that `@types/node` follows the runtime (workspace `decisions/2026-11-04-1736-erp-majors-base-and-node26.md` 2(a)). The nightly deps audit holds `@types/node` only at the runtime major (maintenance P1-98), so at 10:15pm PT 11-04 it recorded `@types/node@25` as this site's one major behind, and the cockpit put the site in Watch. The fix is the pin `^24.19.2`. The lockfile change is only `@types/node` 25.9.9 → 24.19.2, plus the peer-dependency suffixes of the lockfile keys for every package that peers on it (kit, vite and the plugins built on vite, among others).

No Renovate change was needed. Renovate gives `@types/node` node versioning, which counts only majors with an LTS date as stable, so it never offers 25, an odd major with no LTS date. It does offer 26, in the same branch as the runtime, `renovate/staging-node-26.x`. That is not a group rule: Renovate strips `@types/` when it names a branch, so `node` and `@types/node` land on the same branch name while both target 26 (both from a review's reading of Renovate's source; the Dependency Dashboard shows the pair). That PR may open in Monday's window. Node 26 is maintenance P1-99, which the operator holds; nothing in Renovate holds it, so the hold is that no one merges that PR until AWS `nodejs26.x` is GA.

**How I know the site uses no Node 25-only type.** I first tried a probe using `QuotaExceededError` (from the ERP recipe), and it could not tell 24 from 25: that name only arrives in types 26, so it failed on both. `node:quic` is in types 25 and not in 24. A file importing it passes `svelte-check` on 25.9.9 and fails on 24.19.2 with `Cannot find name 'node:quic'` (run on CalTex). So a clean check on 24 is evidence. Here: lint, `svelte-check` (0 errors, 0 warnings), build and `pnpm test` (8 of 8) pass on `staging` and on the branch. The site is server-rendered and prerenders nothing, so I compared the whole `.svelte-kit/output` (134 files) instead. After normalising the pnpm store directory names (kit's directory hash includes `@types/node` through vite), the build version, `__sveltekit_<id>` and Rolldown's per-build asset placeholder, all 134 are identical. The same normaliser fails on a one-character change (proved on LA Homelessness Initiative).

**The audit, run locally through its production path** (`loadHoldRules` + `scanOutdated`): on CalTex's `staging` it lists `behind: ["@types/node@25"]` (the 10:15pm PT nightly recorded the same here); on this branch, `behind` no longer names `@types/node`, and `held` lists `@types/node@24` ("runtime Node 24"). Mutation 2 (CalTex): with `.nvmrc` set to 25 and types 24, the audit lists `@types/node@24` as behind.

## 2026-12-03 — The smoke config passes `--bypass-lock` to vite 8.4+ (reddoorla/reddoor-maintenance#2317)

vite 8.4.0 refuses a second `vite dev` for the same project, whatever the port: "Found another Vite dev process for this project ... Pass --bypass-lock". This site's `playwright.config.ts` replaces the shared base's `webServer` whenever `REDDOOR_SMOKE_PORT` is set. That is the central smoke audit's path, and since reddoorla/reddoor-maintenance#613 also any run on a base new enough to set the port itself. So maintenance's fix (reddoorla/reddoor-maintenance#2315, reddoorla/reddoor-maintenance#2316) never reached it. The config now carries the smoke-suite recipe template's inline `viteHasCommandLock()` and appends ` --bypass-lock` only when the site's own `node_modules/vite` is 8.4 or later. vite 8.3 rejects the flag (`CACError: Unknown option --bypassLock`).

Measured here on vite 8.4.0 with the site's own unflagged `vite dev` running: `reddoor-maint audit --only smoke` (maintenance 0.122.0 from source) failed in 4 s before the change and passed after it (30 s). The audit's summary truncates the error, but the 4-to-5-second failure is the lock's signature: on reddoorla/1836dig#76 the same before-run printed the lock message. That PR also carries the mutations: removing `${lockBypass}`, forcing the check false on 8.4, and forcing it true on 8.3.8 each went red. `reuseExistingServer` is left as it was.

## 2026-12-10 — `main` merged into `staging` so the `cross-spawn` fix can be promoted (branch `claude/bring-main-cross-spawn-2026-12-10`)

The 12-10 cockpit flagged this site with one critical and two high advisories, all three in `cross-spawn` (GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f; Windows-only command and argument injection), reached only through `eslint` in dev tooling. The card asked for a pnpm override. Measured first, it was not needed: `staging`'s lockfile already resolved `cross-spawn` 7.1.2 (Renovate's 12-01 lock-file maintenance), which clears all three (fixed `>=7.1.1`), and only `main` still had 7.0.6. The staging-flow preset sends lock-file maintenance to `staging`, so a transitive fix reaches `main`, which the nightly audits, only through a promotion. The belief corrected: "still present after the lockfile window" did not mean Renovate had failed. It meant the window's output was waiting on `staging`. The operator chose promotion over an override (reddoor-workspace `decisions/2026-12-10-1817-cross-spawn-fixed-on-staging-awaits-promotion.md`).

This merge is the bring-main step before that promotion: `main` b7a982c into `staging` dee1f71 by maintenance's `scripts/staging-bring-main.mjs` (it checks that no dependency went back a version on either side, and found none). Re-resolving the lockfile also took 38 package versions that neither branch had, newer in-range releases from the registry, among them `@sveltejs/kit@3.5.2`, `rolldown@1.5.0`, `typescript-eslint@8.75.0`, `vite@8.4.2`. They reach production with the promotion, and this PR's CI and the staging deploy are where they are first exercised. From `main` the merge brings `.github/workflows/renovate.yml`, `.nvmrc`, `pnpm-lock.yaml`. On the merged tree `cross-spawn` is 7.1.2 only, and neither `pnpm audit` nor `pnpm audit --prod` reports any `cross-spawn` advisory. Three moderates remain in the full audit and are out of this card's scope. The promotion PR to `main` is the operator's to merge.

## 2026-12-22 — Rendered pages now carry the security headers `netlify.toml` declares (`claude/f05-security-headers`, into `staging`)

The same change as reddoorla/la-homelessness-initiative#117, found by the Reddoor-wide review (reddoor-workspace `audits/2026-12-22-reddoor-wide-review/F05/findings.md`, finding F05-03). `netlify.toml` declares six security headers for `/*`, but Netlify applies `[[headers]]` only to files its CDN serves, and every route here is rendered by the SvelteKit function. Measured on production at 11:17am PT: `/` and `/health` carried only `strict-transport-security` and `x-content-type-options`. So any origin could frame the page.

`src/hooks.server.ts` is new, byte-identical to the other site's, and sets five of the six on every rendered response (X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, Cross-Origin-Opener-Policy), each only when the response does not already have it. Strict-Transport-Security is left out on purpose: Netlify adds its own to function responses, and a second one risked a doubled header. A Content-Security-Policy is separate work.

`tests/smoke/pages.spec.ts` gains a header test for `/`, `/health` and `/does-not-exist`. This repo's smoke manifest holds only `/`, so `/health` is named in the test itself: it is an endpoint, and the hook must cover it too. Measured locally: the spec is 5 of 5 green (3 new); with `src/hooks.server.ts` removed, the 3 new tests go red and the 2 old ones stay green; with only the X-Frame-Options line deleted, the same 3 go red. `pnpm lint`, `pnpm check` (0 errors) and `pnpm test` pass.

## 2026-12-22 — The menu button, the four contact fields and the form's error now have accessible names (`claude/f05-accessible-names`, into `staging`)

From the Reddoor-wide review (reddoor-workspace `audits/2026-12-22-reddoor-wide-review/F05/findings.md`, finding F05-07). Axe on the live home page reported `button-name`, critical, at 900 and 390 wide: the mobile menu button is an icon with no text. From the code, the four contact fields had placeholders and no label, so a screen reader or voice control had only the placeholder to go on, which is a weak name that some tools drop once the field has text, and the failure overlay had no live role, so a failed submission told a screen-reader user nothing.

The change is names only, and nothing a sighted visitor sees moves. The menu button gets `aria-label="Open menu"` (the three close buttons already say "Close"). The fields get `aria-label`s that say what their placeholders say (in sentence case), and name and email get `autocomplete`. The error overlay now sits in a `role="alert"`. What was checked is the role: the test reads it from the DOM, and a one-off read of Chromium's accessibility tree during review showed the wrapper as `alert`, `live=assertive`, with the button inside keeping its role. No screen reader was run, and Firefox and Safari were not checked (older Safari dropped `display: contents` elements from its tree). One gap is known and filed (#81): a second failure that answers inside the 400 ms fade reuses the same node, so it is probably not announced again.

The review's diff put `role="alert"` on the overlay's `<button>` itself. ARIA does not allow that role on a button, and it would have replaced the button role, so the alert sits on a new wrapper `<div class="contents">` instead. `contents` matters: the parent is a flex column with `gap-20`, and a plain wrapper becomes a flex item and pushes the form down by the gap. Measured: with `class="contents"` removed, all three error screenshots differ from before; with it, they are identical.

Proof of no visible change: screenshots of the header strip, the open form and the error overlay at 1280, 900 and 390, before and after, 9 of 9 byte-identical (reddoor-workspace `audits/2026-12-22-reddoor-wide-review/F05/evidence/accessible-names/`). The header strip needed a settle loop first: the first frame's background colour animates in, and two runs of the same code differed until the script waited for two matching shots.

`tests/smoke/contact-form-e2e.spec.ts` gains two tests: the names (the menu button by role and name at 390 wide, the fields by label, the two `autocomplete` values), and a submission answered with a 502 by the test that expects `role="alert"` to hold "Something went wrong". Mutations, run on la-homelessness-youth, whose `+page.svelte` diff is identical line for line: one field's `aria-label` removed, the names test goes red; the menu button's removed, the same test goes red; `role="alert"` removed, the alert test goes red. Axe on the deploy preview at 900 and 390 (raw output in the same evidence folder): `button-name` 0 violations; `nested-interactive` still 14 nodes, untouched here.

Left alone on purpose, because each is visible or not settled: `required` on the fields, the error sentence (it says "fill all fields" for every failure, including our own), placeholder contrast (1.72:1), and the THANK YOU announcement (#38).

## 2026-12-26 — Hidden from search, CALL 988 and CALL 211 are readable, form results are announced (`claude/issue-cleanup-16`, into `staging`; closes #38, #81)

The operator's answer Q25 (reddoor-workspace `decisions/2026-12-23-1643-reddoor-wide-review-answers.md`) keeps this site hidden until someone names a launch date. `X-Robots-Tag: noindex` now goes out on every response: from `src/hooks.server.ts` for rendered pages and from `netlify.toml` for files the CDN serves, because neither reaches the other's responses. `robots.txt` still allows the crawl on purpose, since a page a crawler may not fetch is one whose noindex it never reads. To launch, delete both lines and their test in `tests/smoke/pages.spec.ts`.

The CALL 988 and CALL 211 labels in the help modal were `light-pink` #dc90b8 on `masthead-pink` #ead4df. Re-measured before the edit: 1.72:1, and 2.92:1 under the pointer. They are now `dark-pink` #76062e, 8.16:1, and `night` #001855 on hover, 11.87:1, both from the existing palette. The modal's own headings use #A82D7D, which would have matched better, but it measures 4.49:1 and so misses the 4.5 target by a hair. The operator approved these two buttons only (reddoor-workspace `decisions/2026-12-26-1721-four-hard-to-read-headlines.md`). The links beside them, "text or chat 988" and "Go to 211LA.org", are the same colour at the same 1.72:1 and were left alone for that reason.

Two screen-reader gaps in the contact form. The thank-you's `role="status"` block arrives together with its text, which screen readers often skip, so the modal now also holds an empty `aria-live="polite"` region from the start and fills it on success. It is not `role="status"`, because the fleet's form-e2e probe waits for the first visible one and Playwright counts an `sr-only` box as visible. And a second failure inside the overlay's 400 ms fade reused the same alert node; the overlay is now keyed on the submit, so each attempt that fails inserts a new one. The one visible difference is that on a resubmit the old overlay goes at once instead of fading. No screen reader was run.

Mutations, each put back and seen red: 988's old resting colour and 211's old hover colour; the key removed; the live region mounted together with its text; the noindex header removed from the hook.

## 2026-12-26 — The frames nobody can see no longer take keyboard focus (`claude/issue-cleanup-16-focus`, into `staging`)

All six home-page frames are in the page at once, five of them moved off-screen by a transform, and a moved element keeps its place in the tab order. So Tab on frame 1 went through every link and button of the other five, with nothing to show where focus was. `Panel.svelte` now sets `inert` on every frame but the current one: the change reddoorla/la-homelessness-initiative#124 made for its #75, which this copy of the component had not had. Nothing moves or changes colour.

`tests/smoke/panels.spec.ts` is new and comes from that site. It is red without `inert`, and it also goes to frame 6 and focuses a link there, so a frame left inert for good would fail too.

## 2026-12-28 — The links beside CALL 988 and CALL 211 are readable too (`claude/issue-cleanup-16-links`, into `staging`)

"text or chat 988" and "Go to 211LA.org" had the colours the CALL labels had before 12-26: `light-pink` on `masthead-pink`, 1.72:1, and 2.92:1 under the pointer. They now take the same pair, `dark-pink` #76062e (8.16:1) and `night` #001855 on hover (11.87:1). They were left alone on 12-26 because the operator's answer, "Only the crisis buttons", was to a question that did not name them. Asked about them by name, he said "Darken them too" (reddoor-workspace `decisions/2026-12-26-2014-la-sites-links-beside-crisis-buttons.md`). The same change is on reddoorla/la-homelessness-initiative.

`tests/smoke/help-modal.spec.ts` now checks all four links. The fade on these two runs on the link and not on the label inside it, so the test's wait covers the whole link; waiting on the label alone could have read the colour before a hover had changed it.

## 2027-01-01 — The fleet's current tools, configs and gate (`chore/tools-0127-and-gate`, into `staging`)

`@reddoorla/maintenance` goes from 0.107.0 to 0.127.0, held by Renovate for a person because the contact form runs on it. What the form sends and answers is covered by `contact-form-e2e.spec.ts`, which passes unchanged. No page changes: the site uses the package for its form endpoint and its build, lint and test settings.

`main-gate.yml` is the current shared template, which no longer retries a failure that waiting cannot fix, such as a missing sign-in (reddoorla/reddoor-maintenance#1897). `.prettierrc.json`, `.gitignore` and a new `lighthouserc.json` match the shared versions, so the weekly drift sweep finds nothing here (reddoorla/reddoor-maintenance#1007). Dropping the old `*.svelte` override from the Prettier file reformats nothing.

Two majors stay behind by earlier decisions: TypeScript 7, which the toolchain rejected when it was tried in November, and `@types/node` 26, which follows the Node version the site runs on.
