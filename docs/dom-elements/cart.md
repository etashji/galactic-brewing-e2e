# Cart — `/cart`

Global elements: see [global.md](global.md). DOM ready ~0.4 s, full load ~1.3 s (express-checkout iframes).

## With items

| Element | Type | Locator | ID / hook | Notes |
|---|---|---|---|---|
| Heading | heading h1 | `getByRole('heading', { name: 'Your cart' })` | | |
| Cart form | form | `locator('#cart')` | `#cart` | |
| Table | table | `getByRole('table', { name: 'Your cart' })` | inside `cart-items` | First row is the column header |
| Line row | row | `locator('tr[id^="CartItem-"]')` | `#CartItem-1`, `#CartItem-2`, … | |
| Line product link | link | `row.getByRole('link', { name: '<product title>' })` | | Variant shown as "Size:"/"Color:" terms |
| Line quantity | spinbutton | `getByRole('spinbutton', { name: 'Quantity for <product title>' })` | `#Quantity-N`, `data-quantity-variant-id` | |
| Line increase / decrease | button | `getByRole('button', { name: /^(Increase|Decrease) quantity for <product title>/ })` | | |
| Remove | link | `getByRole('link', { name: /^Remove <product title>/ })` | | Link, not button. Name includes the variant, e.g. "Remove Gigi Pop Art - Hoodie - M / Dark Heather" |
| Line error | alert | `locator('#Line-item-error-N')` | | Empty unless an update is rejected |
| Line total | cell | last cell of the row | | e.g. "$93.06" |
| Estimated total | heading + text | `getByRole('heading', { name: 'Estimated total' })`, value `locator('.totals__total-value')` | | "$115.05 USD" format |
| Live status | text | `locator('#cart-live-region-text')` | | e.g. "New estimated total: $186.12 USD" |
| Check out | button | `getByRole('button', { name: 'Check out' })` | `#checkout`, `name=checkout` | Submits `POST /cart` with `checkout=`. Only click with the request intercepted |
| Continue shopping | link | `getByRole('link', { name: 'Continue shopping' })` | | |
| Express checkout | iframes | PayPal (2), Google Pay | | **Never interact** |

## Empty

| Element | Type | Locator | Notes |
|---|---|---|---|
| Heading | heading h1 | `getByRole('heading', { name: 'Your cart is empty' })` | |
| Continue shopping | link | `getByRole('link', { name: 'Continue shopping' })` | |
| Log in prompt | link | `main.getByRole('link', { name: 'Log in' })` | Out of scope |

## Dynamic states

| Action | Result | Time | Wait on |
|---|---|---|---|
| Type a quantity + Tab, or click + / − | Line total and estimated total recalculate | 0.85–1.1 s | `.totals__total-value` text change |
| Remove a line | Row disappears; live status announces the new total | ~0.65 s | row count |
| Remove the last line | Empty state replaces the table without a reload; header shows "Cart" | ~0.8 s | "Your cart is empty" heading |
| Type 0 | Blocked by browser validation ("This item has a minimum of 1"); nothing sent | — | — |

Quantity limits (maximums) are out of scope. Observed but unexplained on 2026-11-10: typing 9999 on the cart page showed "Only 50 items were added to your cart due to availability." without updating the line, while adding 60 from the product page succeeded.
