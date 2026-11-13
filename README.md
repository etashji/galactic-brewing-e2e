# galactic-brewing-e2e

End-to-end tests for the [Galactic Brewing](https://galacticbrewing.com) storefront, written in **TypeScript** with **Playwright**.

## Ground rules

This suite runs against a live store owned by a real business, so it is deliberately polite:

- **Read-only.** Tests never complete a purchase or submit a form. Flows stop before checkout, or outgoing requests are intercepted with `page.route()`.
- **Light traffic.** CI runs on a schedule and on demand, not on every push: desktop at 06:00 UTC, mobile at 09:00 UTC. Tests run with one worker.
- **Resilient locators.** Role and label based locators (`getByRole`, `getByLabel`) over CSS selectors, so small redesigns don't break the suite.

## Getting started

```bash
npm install
npx playwright install chromium webkit
npm test
```

| Script | What it does |
| --- | --- |
| `npm test` | Run the suite headless |
| `npm run test:headed` | Run with a visible browser |
| `npm run test:ui` | Open Playwright UI mode |
| `npm run test:report` | Open the last HTML report |
| `npm run typecheck` | Type-check the project |

Set `BASE_URL` to point the suite somewhere else.

## Layout

```
config/       central configuration (base URL, timeouts)
fixtures/     extended test: storefront guard, catalog helper, page objects
pages/        page objects (pages/components/ for shared parts like the header)
tests/        specs; import `test` and `expect` from fixtures/test, not @playwright/test
.github/      nightly + manual CI workflow, Dependabot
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
- [ ] Search
- [ ] Product page
- [ ] Cart
- [ ] Accessibility
