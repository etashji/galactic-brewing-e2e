# Global — header, search overlay, mobile menu, footer

## Header (always visible)

| Element | Type | Locator | ID / hook | Notes |
|---|---|---|---|---|
| Skip link | link | `getByRole('link', { name: 'Skip to content' })` | → `#MainContent` | |
| Search toggle | button (`<summary>`) | `getByRole('banner').getByRole('button', { name: 'Search' })` | `predictive-search` | Opens in ~50 ms |
| Logo | link | `banner.getByRole('link', { name: 'Galactic Brewing Company' })` | | Inside the level-1 heading |
| Nav links (desktop) | link | `banner.getByRole('navigation').getByRole('link', { name, exact: true })` | | Home, Coffee, Merch, About, Contact. `exact: true` is required: a loose "Coffee" also matches "Shop All Coffee" |
| Log in | link | `banner.getByRole('link', { name: 'Log in' })` | | Desktop only; inside the drawer on mobile. Out of scope |
| Cart link | link | `banner.getByRole('link', { name: /Cart/ })` | `#cart-icon-bubble` | Text "Cart N N items" with items; "Cart" when empty |

## Search overlay (after clicking Search)

| Element | Type | Locator | ID / hook | Notes |
|---|---|---|---|---|
| Search input | combobox | `getByRole('combobox', { name: 'Search' }).first()` | | On `/search` a second input exists in `main`; scope by region |
| Suggestions | listbox | `getByRole('listbox')` | `#predictive-search-results` | Appears ~1 s after typing 3 characters |
| Product suggestions | option | `listbox.getByRole('group', { name: 'Products' }).getByRole('option')` | | "mug" → 6 |
| Search-for option | option | `listbox.getByRole('option', { name: /Search for/ })` | | Goes to the results page |
| Close | key | `page.keyboard.press('Escape')` | | No close button; Escape hides the overlay immediately |

## Mobile menu (mobile viewport only)

| Element | Type | Locator | ID / hook | Notes |
|---|---|---|---|---|
| Menu toggle | button (`<summary>`) | `banner.getByRole('button', { name: 'Menu' })` | `aria-controls=menu-drawer` | Same control closes the drawer. Desktop nav is absent on mobile |
| Drawer | panel | `locator('#menu-drawer')` | `#menu-drawer` | Opens in ~110 ms |
| Drawer links | link | `locator('#menu-drawer').getByRole('link', { name, exact: true })` | | Home, Coffee, Merch, About, Contact, Log in. Navigation ~1 s. Verified on Pixel 7 (Chromium) and iPhone 13 (WebKit) |

## Footer (always visible)

| Element | Type | Locator | ID / hook | Notes |
|---|---|---|---|---|
| Footer | contentinfo | `getByRole('contentinfo')` | | |
| Privacy policy | link | `getByRole('contentinfo').getByRole('link', { name: 'Privacy policy' })` | | → `/policies/privacy-policy` |
| Newsletter email | textbox | `getByRole('textbox', { name: 'Email' })` | `name=contact[email]` | **Never submit** |
| Subscribe | button | `getByRole('button', { name: 'Subscribe' })` | `#Subscribe` | **Never click** |

No country or currency selector.

## Iframes on every page

| Iframe | Notes |
|---|---|
| Shopify web pixel sandbox (`web-pixel-sandbox-…`) | Analytics. Its network calls are aborted by the guard. Never interact |
| Shop Pay cart sync (hidden) | Never interact |

## Timing

Page loads: 0.3–0.7 s to DOM ready, at most 1.3 s to full load.
