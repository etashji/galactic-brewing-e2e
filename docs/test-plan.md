# Test Plan — Galactic Brewing E2E

**Status:** v3, implemented 2026-11-13. Every test in section 4 exists (desktop-chrome 32, mobile-chrome 28, mobile-safari 5) and passes against the live store when run locally; see the PR for the exact runs. CI on GitHub Actions has not run yet. Decisions confirmed 2026-11-10.
**Target:** https://galacticbrewing.com (a demo storefront on live Shopify, theme "Ride" 15.4.0, a Dawn-family theme)
**Stack:** Playwright + TypeScript; Chromium (desktop and mobile), WebKit (Safari-specific tests)

---

## 1. Scope and ground rules

The store is a demo site, but it runs on live Shopify infrastructure, including Shopify's rate limiting and analytics. The suite treats it like a production store. Every rule below is enforced in code, not just by convention.

| Rule | How it is enforced |
|---|---|
| Never place an order | No test enters checkout. The checkout request (`POST /cart` with `checkout=`) is intercepted and aborted (see 7.3). |
| Never submit a form | The contact form and the "Sign Up For Email Transmissions" newsletter are never submitted. The storefront guard aborts any `POST /contact` and fails the test if one is attempted. |
| Light traffic | Scheduled and manual CI only, desktop and mobile in separate jobs hours apart. One worker. No JSON or AJAX endpoint calls. No load or stress testing (section 9). |
| Keep the store's analytics clean | Analytics requests are aborted on every run (7.1). |
| Survive redesigns | Role and label locators first. No hard-coded product names, counts, or prices; tests read products from the live pages at run time. |

**In scope:** navigation, search, product pages, cart, mobile (Chromium and Safari), accessibility.
**Out of scope:** checkout and payment, customer accounts and login, contact and newsletter submission, quantity limits (maximums), collection filters (not enabled on the store), performance, visual regression, color contrast (section 4.6).

---

## 2. What the site looks like (DOM discovery summary)

Discovered 2026-11-10 with read-only browsing. The full element catalog is in [`docs/dom-elements/`](dom-elements/README.md).

- **Header:** Search button, logo link, nav (Home, Coffee, Merch, About, Contact), Log in, Cart. On mobile the nav moves behind a "Menu" button.
- **Coffee and Merch are content pages,** not collections: `/pages/galactic-brewing-coffee` lists nine blend collections; `/pages/karthidron-roast` (labeled "Merch") lists nine merch collections.
- **Catalog:** 122 products, 18 collections. Coffee products have a single variant each (grind and size are separate products). Merch has real variant pickers (Size × Color, up to 50 variants).
- **No product is sold out today.** Every variant of every product is available. But apparel option grids include combinations that do not exist (e.g., Gigi Pop Art Hoodie: 8 sizes × 8 colors = 64, only 50 exist). Selecting one shows "Sold out" in the price block and an "Unavailable" disabled button. That is a stable, repeatable stand-in for the sold-out state.
- **Quantity limits are out of scope.** Typing 0 is blocked by the browser (minimum 1). Maximums behave inconsistently (a cart edit to 9999 was refused with "Only 50 items were added…", yet adding 60 from the product page worked), so no test asserts a maximum.
- **Search:** header search opens an inline combobox with predictive suggestions (Suggestions and Products groups), shown after three typed characters. Results page has a "Sort by" combobox (Relevance, Price low→high, Price high→low), a results count, and pagination at 24 results per page. No-results shows a status message.
- **Collections:** product grid plus a Sort by control (9 options, default Best selling). Filtering is not enabled.
- **Cart:** `/cart` page (not a drawer). Adding to cart opens an "Item added to your cart" dialog that stays open until closed (Close, Continue shopping, or a click outside; not Escape) and updates the header Cart link ("Cart 2 2 items"). Line quantity edits recalculate line totals and the Estimated total in about 1 s.
- **Analytics:** every page view posts to Shopify (monorail, OTLP) and Google Analytics.
- **Rate limiting:** the store's edge answers `429 local_rate_limited` to automated calls on its JSON endpoints (seen twice on `/products/<handle>.js`); ordinary page loads kept returning 200.

---

## 3. File structure

One spec file per product area, one page object per page.

```
config/index.ts                 base URL, timeouts
playwright.config.ts            projects: desktop-chrome, mobile-chrome, mobile-safari
fixtures/
  test.ts                       extended `test`: most page objects, storefront guard, catalog helper; atPath() URL helper
  storefront-guard.ts           the guard (7.1, 7.3)
  catalog.ts                    reads product cards from collection pages; finds in-stock products, search terms and missing variant combinations
  accessibility.ts              axe scan with the 4.6 exceptions
pages/
  components/header.ts          search button, nav links, cart link, mobile menu
  home-page.ts
  money.ts                      price parsing in cents
  content-page.ts               Coffee, Merch, About, Contact pages
  search-page.ts                results page + predictive search
  product-page.ts               variant pickers, quantity, add to cart, price status
  cart-page.ts                  line items, quantity, remove, estimated total, check out
tests/
  home.spec.ts                  also the guard health check (the analytics list still recognises the store's analytics)
  navigation.spec.ts
  search.spec.ts
  product.spec.ts
  cart.spec.ts
  accessibility.spec.ts
.github/workflows/
  e2e-tests.yml                 schedules and manual choice; calls playwright-run.yml once per job (section 10)
  playwright-run.yml            one Playwright run: install, typecheck, test, upload reports
```

---

## 4. Test inventory

Test names follow the seed convention: action, target, expected outcome. Tags: `@safari` marks a test that also runs on WebKit (4.7); `@mobile-only` marks a test that runs only in mobile projects.

### 4.1 `home.spec.ts` — Home page
1. `loads successfully`

### 4.2 `navigation.spec.ts` — Navigation
1. `open Home from the header nav and see the hero heading`
2. `open Coffee from the header nav and see the blend list`
3. `open Merch from the header nav and see the merch categories`
4. `open About from the header nav and see the About Us heading`
5. `open Contact from the header nav and see the contact form`
6. `open a blend collection from the Coffee page and see its products`
7. `open a merch category from the Merch page and see its products`
8. `return home by clicking the logo`
9. `open the privacy policy from the footer`
10. `show a not-found page for an unknown URL` — verified: status 404, heading "Page not found"
11. `open the mobile menu and navigate to Coffee` — `@mobile-only` `@safari`

### 4.3 `search.spec.ts` — Search
1. `search from the header and land on matching results`
2. `show predictive product suggestions while typing`
3. `open a product from predictive suggestions`
4. `show a no-results message for a nonsense term`
5. `sort results by price low to high` — checks order on the first results page only (24 per page)

Search terms come from the live pages: a word from the title of the first in-stock product card on a collection page, not hard-coded. Verified: catalog words return results (Hoodie 32, Puzzle 9, Glurpian 11, Magnet 1).

### 4.4 `product.spec.ts` — Product page
1. `show title, price and an enabled Add to cart button for an in-stock product`
2. `switch size and color and update the selected variant in the URL` — `@safari`. Asserts `?variant=<id>` changes and equals the product form's hidden variant id, and Add to cart stays enabled.
3. `show Sold out and disable Add to cart for a combination that does not exist` — button text "Unavailable", disabled; price block contains "Sold out"
4. `increase and decrease quantity without going below 1` — `@safari`. The minus button is styled disabled at 1 but not `disabled`; assert the value stays 1 after clicking it.
5. `add a product to the cart and see the confirmation dialog` — `@safari`

### 4.5 `cart.spec.ts` — Cart
1. `show an empty-cart message when nothing has been added`
2. `list added items with their variant details and line totals`
3. `update a line quantity and recalculate the estimated total` — `@safari`
4. `remove a line and keep the remaining lines`
5. `show the empty-cart message after removing the last item`
6. `start checkout and stop before the checkout page loads`

Expected totals are computed from prices read off the page, never hard-coded.

### 4.6 `accessibility.spec.ts` — Accessibility (axe-core, desktop only)
1. `home page has no critical or serious axe violations`
2. `collection page has no critical or serious axe violations`
3. `product page has no critical or serious axe violations`
4. `search results page has no critical or serious axe violations`
5. `cart page with an item has no critical or serious axe violations`

Scans use the WCAG 2.1 A and AA rule tags, with two exceptions, both documented in the README as known findings about the store:

- **`color-contrast` is disabled.** Contrast comes from the theme's color settings, which the suite cannot change and which do not vary between runs. On 2026-11-10 every page failed it (7 to 89 elements: prices, option legends, captions). Keeping it would make every nightly red without telling us anything new.
- **The theme's quantity input is excluded** (`input[name="quantity"]`). It fails the critical `label` rule on the home and product pages: the input has no programmatic label. Every other element must pass `label`.

Everything else at critical or serious impact fails the test.

### 4.7 Mobile and Safari

| Project | Device | Engine | Runs | Job |
|---|---|---|---|---|
| `desktop-chrome` | Desktop Chrome | Chromium | every spec; skips `@mobile-only` | Desktop |
| `mobile-chrome` | Pixel 7 | Chromium | every spec except accessibility | Mobile |
| `mobile-safari` | iPhone 13 | WebKit | only tests tagged `@safari` | Mobile |

The header component hides the desktop/mobile difference: on mobile it opens the Menu before clicking a nav link.

The `@safari` tests are the five flows where the engines most plausibly differ, all verified working on WebKit on 2026-11-10: the mobile menu, variant selection through labels, the quantity stepper, the add-to-cart dialog, and cart quantity updates.

**Total per day:** desktop job 32 tests; mobile job 28 (`mobile-chrome`) + 5 (`mobile-safari`) = 33 tests.

---

## 5. Test organization and hooks

The seed's pattern (one shared logged-in browser context per file, serial blocks, pre- and post-cleanup) exists because logging in is slow and tests create persistent data. Neither applies here:

- **No login.** A fresh browser context costs milliseconds.
- **No persistent data.** A Shopify cart lives in a cookie of the test's own browser context and disappears with it. Forms are never submitted.

So this suite uses **independent tests with Playwright's default per-test fixtures**: every test gets its own context and page, can run alone, and cannot leak state into another. No `test.describe.serial`, no `beforeAll` contexts, no cleanup steps, no data prefixes.

| Hook | Use |
|---|---|
| Fixtures (`fixtures/test.ts`) | Build the shared page objects (header, home, search, product, cart; `ContentPage` is built in `navigation.spec.ts`, its only user); install the storefront guard on every page (auto fixture); provide the catalog helper. |
| `beforeEach` | Only where a whole describe block starts on the same page (e.g., navigate to a product). |
| `afterEach` / `afterAll` | None needed. Video, trace, and screenshot retention is handled by config (`retain-on-failure`). |

Cart tests that need items already in the cart add them through the product page UI in the test itself, so every test exercises the real flow and can run alone. (Setting up through `/cart/add.js` would be faster, but that endpoint family is rate-limited for automated clients; see 7.2.)

**Relationship to the seed's conventions.** The seed's planning skill itself reserves independent `beforeEach`-style tests for "tests that are truly independent and have lightweight setup (e.g., … home page verification)", which describes every test here. Of the seed's other conventions:
- **Kept:** page objects per page, the test naming pattern, an explicit timeout on every test (section 6), no hard-coded sleeps.
- **Deferred:** the seed's failure diagnostics that separate network failures from locator failures (its error classifier) are not ported yet; see section 9. Rate limiting and guard blocks already fail with their own named messages.
- **Dropped, nothing to apply to:** login and client selection, error-modal `Promise.race`, entity prefixes and cleanup steps.
- **Changed:** locator preference is roles first, IDs as fallback (section 8).
- **Overridden on evidence:** worker-per-file. The store rate-limits automated traffic and the ground rules call for light load, so `workers` stays at 1.

---

## 6. Timeouts and waiting

Following the seed convention, every test has an explicit timeout for what it does, set once per describe block with `test.describe.configure({ timeout })` (the home test calls `test.setTimeout()` directly):

| Operation | Timeout |
|---|---|
| Single page load and assertions (navigation, 404, content pages) | 15 s |
| Search, product page interactions | 30 s |
| Cart flows (add through the UI, then edit on `/cart`) | 45 s |
| Accessibility scans | 60 s |

| Layer | Value | Set in |
|---|---|---|
| Action timeout | 15 s | `playwright.config.ts` (exists) |
| Expect timeout | 10 s | `config/index.ts` (exists) |

No `page.waitForTimeout`. Wait on visible state: the cart dialog, the header cart count, the Estimated total text, the price status block, the `?variant=` URL. Every observed operation finished in under 1.5 s (catalog timing notes), well inside these limits.

---

## 7. Shared fixtures

### 7.1 Storefront guard (auto fixture, every test)
- Aborts requests to analytics endpoints (Google Analytics, Shopify monorail and OTLP telemetry) on every run, so test traffic never appears in the store's reports.
- Aborts `POST` to `/contact` (contact and newsletter forms), the checkout `POST /cart` (body contains `checkout=`), and checkout page loads or non-GET requests to `/checkout` or `/checkouts/` on the store host, records the attempt, and fails the test unless the test explicitly expected it (`guard.expect(kind)`).
- Aborts every third-party host that is neither analytics nor on the allowlist (`cdn.shopify.com`, `*.shopifycdn.com`, `shop.app`, `pay.google.com`, `www.gstatic.com`, `www.paypal.com`, `www.paypalobjects.com`), so a tracking pixel added to the store later cannot receive test traffic. Any test that meets such a host fails at teardown with a message naming it, on whichever page the host loads, so the host gets classified (analytics list or allowlist) before the suite goes green again. The guard assumes the store serves everything from the exact `BASE_URL` host; a `www.` or `checkout.` subdomain would fail the same way.
- Service workers are blocked in `playwright.config.ts`: their requests bypass `context.route()` and would bypass the guard.
- WebSockets also bypass `context.route()`; the guard routes them separately, never connects them to the server, and fails the test naming the host. None were seen on the store.
- **Redirects cannot be aborted.** Route handlers see only the first URL of a redirect chain; the browser follows the rest. The guard watches every redirected request and fails the test, naming the chain, if a redirect reaches an analytics host, an unlisted host or a checkout path. That request was sent, so treat such a failure as something to investigate before the next run. The proxy audit below found no such redirect.
- A `POST /cart` whose body cannot be read (null or not URL-encoded) is treated as checkout too; tests never submit the cart form for any other reason.
- Blocking analytics was verified safe: pages, variant switching, and add to cart work with all 72 analytics calls aborted. The analytics scripts then log two uncaught "Failed to fetch" page errors, so tests must not treat every page error as a failure.
- Blocked hosts (observed 2026-11-13): `*.google-analytics.com`, `analytics.google.com`, `googletagmanager.com`, `www.google.com/g/collect`, `monorail-edge.shopifysvc.com`, `otlp-http-production.shopifysvc.com`, `error-analytics-sessions-production.shopifysvc.com`, `csp.withgoogle.com` (security-policy violation reports, seen when checkout is aborted), and on the store host `/.well-known/shopify/monorail` and `/api/collect`. Also the express-checkout buttons' own telemetry: `play.google.com/log` (Google Pay) and `www.paypal.com/xoplatform/logger` (PayPal); their functional calls stay allowed. Implemented in `fixtures/storefront-guard.ts`.
- Third-party audit 2026-11-13 (home → collection → product → add to cart → cart): every remaining outbound request goes to Shopify, shop.app, Google Pay or PayPal assets. No agency or other third-party tracking host is contacted, and the store's pixels (GA4 app pixel, Shopify app pixel, an empty custom pixel) only send through the blocked endpoints above. Confirmed out of band the same day by running tests through a logging proxy on Chromium and WebKit: the browsers opened connections only to the store host and the allowlisted hosts, including from workers and iframes. The store-host analytics paths share a connection with page loads, so for those the in-band count is the evidence.
- The checkout rule covers only checkout page loads and non-GET requests on the store host: every page fetches the static script `/checkouts/internal/preloads.js`, which is harmless and must not trip the guard.

### 7.2 Catalog: products come from the pages, not the JSON API
No test or fixture calls `/products.json`, `/products/*.js`, or `/cart/*.js`; those endpoints are rate-limited for automated clients (section 2). Product data is read from pages the tests load anyway:

- **An in-stock product** is the first product card on a collection page (e.g., `/collections/hoodies` for a product with Size and Color pickers, `/collections/coffee-mugs-tumblers` for a single-variant product), confirmed on its product page by a submit button that is enabled and labelled "Add to cart". The button's state is read as soon as it is in the DOM, without waiting for it to become enabled, so a sold-out candidate costs one page load and the helper moves to the next card (first 5 cards). The choice is deterministic, so a failure replays the same way.
- **A missing combination** is found on the product page itself: after a size is selected, any color radio with the class `disabled` is a combination that does not exist (verified against the product data). Accessible names cannot be used: after any variant change the theme rebuilds every option's name with the suffix "Variant sold out or unavailable", available or not. Only some products have gaps (2026-11-10: all 10 hoodies, all 12 sweatshirts, 1 of 13 t-shirts; no phone cases), so the test starts from the Hoodies collection and tries sizes from largest down. If no gap exists, the test fails with a clear message rather than skipping silently. Limit: the theme also marks a real variant that is sold out as `disabled`, and selecting it shows "Sold out" rather than "Unavailable". No variant was sold out on 2026-11-10; if one is, the test can pick it and fail on the button label.
- The selected variant's id is read from the product form's hidden `id` input and compared with the `?variant=` URL parameter.

### 7.3 Checkout stop
The Check out button submits the cart form: `POST /cart` with body `updates[]=…&checkout=`. Shopify creates the checkout session while handling that POST and then redirects, so intercepting `/checkouts/` would be too late. `cart.spec.ts` test 6 therefore aborts the `POST /cart` whose body contains `checkout=`, and asserts that exactly that request was attempted (`guard.attemptsOf('checkout')`, after `guard.expect('checkout')`). Nothing reaches the server. (Verified 2026-11-10 and again through the guard 2026-11-13.) Because the aborted request is a navigation, Chromium then shows its own error page (`chrome-error://chromewebdata/`), so the test asserts on the recorded attempt, not on the URL.

The guard aborts the same request in every other test as a safety net, and fails the test if it was not expected.

---

## 8. Page object methods

| Page object | Methods |
|---|---|
| `Header` | `openSearch()`, `navTo(name)` (opens mobile menu if needed), `cartCount()`, `goHomeViaLogo()` |
| `ContentPage` | `goto(name)`, `heading(name)`, `listLinks()` (collection cards: name and path), `openLink(path)` |
| `SearchPage` | `goto(term)`, `typeInHeader(term)`, `suggestions()`, `results()`, `resultsCount()`, `sortBy(option)`, `resultPrices()` |
| `ProductPage` | `goto(handle)`, `title` / `titleText()`, `priceStatus`, `optionValues(group)`, `selectOption(group, value)`, `unavailableOptions(group)`, `selectedVariantId()`, `addToCartButton`, `unavailableButton`, `quantity`, `setQuantity(n)`, `increaseQuantity()`, `decreaseQuantity()`, `addToCart()`, `confirmationDialog`, `closeConfirmation()` |
| `CartPage` | `goto()`, `rows`, `lines()`, `lineByName(name)`, `lineTotalCents(name)`, `setLineQuantity(name, n)`, `removeLine(name)`, `estimatedTotalValue` / `estimatedTotalCents()`, `checkOut()`, `emptyMessage` |

Properties (no parentheses) are Playwright locators; methods return values or perform actions.

**Locator policy: roles first, IDs as fallback** (details and rationale in [`docs/dom-elements/README.md`](dom-elements/README.md)). This differs from the seed's skill, which ranks IDs first: role locators survive theme redesigns and double as an accessibility check, while many theme IDs embed generated section numbers that change on theme edits. IDs are used where no clean role exists (price block, cart rows and totals, menu drawer, product grid), matched by stable prefix.

Locator lessons from DOM discovery:
- Variant options are clicked through their **visible** `<label>`: for under 500 ms after each switch the theme keeps the old option block beside the new one.
- Unavailable options are found by the `disabled` class, not by accessible name.
- After a variant click, wait for the theme to *replace* the `variant-selects` block before reading option state (`ProductPage.selectOption` tags the old block and waits for it to go). Waiting only for a single block passes before the re-render starts and reads the previous selection's availability (found 2026-11-13).
- The added-to-cart dialog stays open; close it with Close or Continue shopping (Escape does nothing).
- Cart Remove is a link, not a button.
- Nav links need `exact: true` (a loose `name: 'Coffee'` also matches the hidden "Shop All Coffee" link and times out on mobile).
- Search results use a different grid structure than collections; see the catalog.
- On mobile the search Sort by select is hidden; sorting goes through the "Filter and sort" drawer (`#SortBy-mobile`, then Apply). See `docs/dom-elements/search.md`.

---

## 9. Traffic and rate limits

- One worker, no parallelism.
- In CI a run stops after 5 failed tests (`maxFailures`), so a failure that hits every test (throttling, a new tracker) is not retried across the whole suite at triple the traffic.
- Locally, `npm test` runs only `desktop-chrome`; `npm run test:mobile` runs the mobile job and `npm run test:all` runs everything in one burst.
- Desktop and mobile run as separate scheduled jobs, hours apart, so each burst is the size of one job (about 32 tests).
- No calls to JSON or AJAX endpoints from test code (7.2).
- Analytics requests are aborted, which also cuts each page view's request count.
- A `429` response or a `local_rate_limited` body fails the test with a message naming the rate limit, so a red run from throttling is never mistaken for a site defect. The seed's error classifier already separates network failures (status ≥ 400) from locator failures; when it is ported, requests the guard aborted on purpose (status `null`) are excluded.
- If throttling shows up in practice, the first fallback is to cut `mobile-chrome` to a tagged subset.
- No user-agent changes or other attempts to get around the store's bot protection.

## 10. CI

- One workflow, two schedules:
  - **Desktop job,** 06:00 UTC: `--project=desktop-chrome`
  - **Mobile job,** 09:00 UTC: `--project=mobile-chrome --project=mobile-safari`
- Manual runs choose desktop, mobile, or both.
- Playwright container (already includes Chromium and WebKit), typecheck, and an HTML report artifact per job.
- `@axe-core/playwright` is a dev dependency (accessibility scans, 4.6).
- Retries 2 in CI so one slow page load does not fail a run.

---

## 11. Decisions

Confirmed 2026-11-10:

| # | Decision |
|---|---|
| 1 | Accessibility: `color-contrast` disabled; the theme quantity input excluded from `label`; zero critical or serious violations otherwise (4.6). |
| 2 | Mobile coverage: full `mobile-chrome` suite (except accessibility) in its own scheduled job, hours after desktop (4.7, 10). |
| 3 | Engines: Chromium for desktop and mobile, plus a `mobile-safari` WebKit project for tests tagged `@safari` (4.7). |
| 4 | Product choice: first in-stock card on a collection page, deterministic (7.2). |
| 5 | Analytics: blocked on every run (7.1). |
| 6 | Quantity limits (maximums): out of scope (section 2). |
| 7 | Locators: roles first, IDs as fallback (section 8). |

Resolved by investigation during the readiness check:

- **Checkout stop point:** intercept `POST /cart` with `checkout=`.
- **Cart setup:** through the UI.
- **Search terms:** taken from product card titles.
- **Test organization versus the seed's conventions:** section 5.
- **404 behavior.**
- **Variant URL.**
- **Quantity floor.**
- **Catalog source:** pages, not JSON.

## Appendix A — Element catalog

Moved to [`docs/dom-elements/`](dom-elements/README.md), one file per page, so locators live in one place.
