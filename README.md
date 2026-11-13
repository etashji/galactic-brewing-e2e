# galactic-brewing-e2e

End-to-end tests for the [Galactic Brewing](https://galacticbrewing.com) storefront, written in **TypeScript** with **Playwright**.

## Ground rules

This suite runs against a live store owned by a real business, so it is deliberately polite:

- **Read-only.** Tests never complete a purchase or submit a form. The storefront guard (`fixtures/storefront-guard.ts`, installed on every test's browser context) aborts contact and newsletter posts and the checkout request, and fails the test unless it expected them.
- **Light traffic.** CI runs on a schedule and on demand, not on every push: desktop at 06:00 UTC, mobile at 09:00 UTC. Tests run with one worker, and `npm test` runs the desktop job only.
- **No tracking.** The guard aborts analytics (Google Analytics, Shopify telemetry) and payment-button telemetry, and aborts any third-party host not on its allowlist, so test traffic never reaches the store's reports or anyone else's. Any test that meets a third-party host not on the allowlist fails and names it (nothing is sent to it), so a newly added tracker is noticed on whichever page it loads. WebSockets are blocked the same way. Redirects are the one gap the browser leaves: they cannot be aborted, so a redirect into a blocked host fails the test instead (test plan 7.1).
- **Resilient locators.** Role and label based locators (`getByRole`, `getByLabel`) over CSS selectors, so small redesigns don't break the suite.

## Getting started

```bash
npm install
npx playwright install chromium webkit
npm test
```

| Script | What it does |
| --- | --- |
| `npm test` | Run the desktop job (`desktop-chrome`) headless |
| `npm run test:mobile` | Run the mobile job (`mobile-chrome` and `mobile-safari`) |
| `npm run test:all` | Run every project in one go (more traffic; avoid repeating) |
| `npm run test:headed` | Run the desktop job with a visible browser |
| `npm run test:ui` | Open Playwright UI mode |
| `npm run test:debug` | Run the desktop job in the Playwright inspector |
| `npm run test:report` | Open the last HTML report |
| `npm run typecheck` | Type-check the project |

Set `BASE_URL` to point the suite somewhere else.

## Layout

```
config/       central configuration (base URL, timeouts)
fixtures/     extended test: storefront guard, catalog helper, axe helper, page objects
pages/        page objects (pages/components/ for shared parts like the header)
tests/        specs; import `test` and `expect` from fixtures/test, not @playwright/test
.github/      scheduled + manual CI (e2e-tests.yml calls playwright-run.yml per job), Dependabot
```

## Projects

| Project | Device | Runs |
|---|---|---|
| `desktop-chrome` | Desktop Chrome | every spec except `@mobile-only` tests |
| `mobile-chrome` | Pixel 7 | every spec except accessibility |
| `mobile-safari` | iPhone 13 (WebKit) | only tests tagged `@safari` |

Run one with `npx playwright test --project=desktop-chrome`. WebKit needs `npx playwright install webkit` locally.

## Coverage

The full plan is in [docs/test-plan.md](docs/test-plan.md).

- [x] Home page loads
- [x] Navigation (header nav, content pages, collections, logo, footer, 404, mobile menu)
- [x] Search (header search, predictive suggestions, no results, sort by price)
- [x] Product page (variants, sold-out state, quantity, add to cart)
- [x] Cart (lines, quantity, remove, empty state, checkout stopped by the guard)
- [x] Accessibility (axe, WCAG 2.1 A/AA, critical and serious only)

### Known accessibility findings

These are theme issues the suite cannot fix, so the accessibility tests exempt them narrowly (test plan 4.6):

- **`color-contrast` is disabled.** Every page fails it (47 elements on the home page, 2026-11-13).
- **The product-form quantity input is exempt from the `label` rule.** It has no programmatic label (critical). Every other element must pass `label`.
