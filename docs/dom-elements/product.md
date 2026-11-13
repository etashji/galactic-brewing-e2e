# Product — `/products/<handle>`

Global elements: see [global.md](global.md). DOM ready ~0.4 s, full load ~1 s.

## Always visible

| Element | Type | Locator | ID / hook | Notes |
|---|---|---|---|---|
| Product section | — | `locator('product-info')` | `data-product-id` | |
| Title | heading h1 | `getByRole('heading', { level: 1 })` | | |
| Price block | status | `main.locator('[id^="price-"]')` | role=status | Plain `getByRole('status')` is ambiguous after a variant change |
| Option groups | group (`<fieldset>`) | `main.getByRole('group', { name: 'Size' })`, `'Color'` | inside `variant-selects` | Coffee: single-value "Grind" and "Size", plus a "Share" group |
| Option radio | radio | `main.getByRole('radio', { name: /^L(\s|$)/ })` | `id` used to find its label | Radio is 1×1 px and covered by its label: never click the radio |
| Option label (click target) | label | `locator('label[for="<radio id>"]').filter({ visible: true })` | | See dynamic states for why `visible` is required |
| Selected variant id | hidden input | `main.locator('form[action$="/cart/add"] input[name="id"]')` | | Equals `?variant=` after a switch |
| Quantity | spinbutton | `main.getByRole('spinbutton', { name: 'Quantity' })` | `data-min=1` | |
| Increase / Decrease | button | `main.getByRole('button', { name: /^(Increase|Decrease) quantity for/ })` | `name=plus` / `name=minus` | Minus is styled disabled at 1 but still clickable; value stays 1 |
| Add to cart | button | `main.getByRole('button', { name: 'Add to cart' })` | `[id^="ProductSubmitButton-"]`, `name=add` | |
| Add error | text | `main.locator('.product-form__error-message')` | | Hidden; never observed with text |
| Size chart | table | `main.getByRole('table')` | | Apparel only |
| Gallery thumbnails | button | `getByRole('button', { name: /Load image \d+ in gallery view/ })` | | Not explored |
| Buy now / More payment options | — | `.shopify-payment-button`, `#more-payment-options-link` | | Express checkout. **Never click** |
| Shop Pay installments | button | `#shopify-installments-cta` | `data-testid=shopify-installments-cta` | **Never click** |

## Dynamic states

**Switching to an existing variant** (~350 ms): the URL gains `?variant=<id>` and the hidden variant id updates. Wait for the URL.

**Selecting a combination that does not exist:** the Add to cart button becomes `getByRole('button', { name: 'Unavailable' })`, disabled, and the price block contains "Sold out". The URL gets no `?variant=`, and a reload resets to the default variant.

**Finding unavailable options:** after a size is chosen, an unavailable color's radio has the class `disabled`:
`main.getByRole('group', { name: 'Color' }).locator('input.disabled')`. Verified against the product data (5XL Gigi Pop Art Hoodie: Dark Heather, White, Sand, Dark Chocolate, Light Blue). Accessible names cannot be used for this: after any variant change, every option's accessible name is rebuilt with duplicated text and the suffix "Variant sold out or unavailable", available or not. That is an accessibility defect in the theme.

**Duplicate option block:** for under 500 ms after each switch, the theme keeps the old `variant-selects` next to the new one, so every label exists twice and an unfiltered `label[for=…]` hits a strict-mode error. Click only the visible label, or wait until `locator('variant-selects')` has count 1.

**Added-to-cart dialog** (appears 0.8–1.4 s after Add to cart):

| Element | Type | Locator | ID / hook | Notes |
|---|---|---|---|---|
| Dialog | dialog | `getByRole('dialog', { name: 'Item added to your cart' })` | `#cart-notification` | **Stays open** (checked for 8 s) |
| Product name | heading h3 | `dialog.getByRole('heading', { level: 3 })` | | Plus "Size:"/"Color:" terms and values |
| Close | button | `dialog.getByRole('button', { name: 'Close' })` | | Closes in ~200 ms |
| View cart (N) | link | `dialog.getByRole('link', { name: /View cart/ })` | `#cart-notification-button` | |
| Check out | button | `dialog.getByRole('button', { name: 'Check out' })` | | Guarded checkout request |
| Continue shopping | button | `dialog.getByRole('button', { name: 'Continue shopping' })` | | Closes the dialog |

Also closes on a click outside it. **Escape does not close it.**
