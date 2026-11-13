# DOM element catalog

Element catalog for https://galacticbrewing.com, gathered 2026-11-10 with the Gather DOM Elements process (live browsing, analytics blocked) and confirmed by the project owner. Page objects take their locators from these files.

## Locator policy

**Roles first, IDs as fallback.** This deliberately differs from the seed's skill, which ranks stable IDs first:

- Role locators find elements the way a shopper does, so they survive theme redesigns, and a role locator that stops matching is also an accessibility signal.
- Many theme IDs embed generated section numbers (`template--2092…__main`) that change when the theme is edited. Where an ID is used, match only its stable prefix (`[id^="price-"]`).
- IDs fill the gaps where no clean role exists or a role is ambiguous: price block, cart rows and totals, menu drawer, product grid.

The **Locator** column is the one to use; **ID / hook** is the fallback.

## Files

| File | Covers |
|---|---|
| [global.md](global.md) | Header, search overlay, mobile menu, footer, iframes on every page |
| [home.md](home.md) | `/` |
| [content-pages.md](content-pages.md) | Coffee, Merch, About, Contact, 404, privacy policy |
| [collection.md](collection.md) | `/collections/<handle>` |
| [search.md](search.md) | `/search?q=` |
| [product.md](product.md) | `/products/<handle>` |
| [cart.md](cart.md) | `/cart` |

## Never interact

The newsletter form (Subscribe), the contact form (Send), express checkout (Buy now, More payment options, PayPal, Google Pay), and Shop Pay installments. The storefront guard in the test plan blocks the form and checkout requests regardless.

## Not explored

Product gallery and zoom (no planned test), Shop Pay installments and Log in (both hand off to Shopify's own payment and account services; out of scope).
