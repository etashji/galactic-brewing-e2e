# Collection — `/collections/<handle>`

Global elements: see [global.md](global.md). Load 0.6–0.7 s.

| Element | Type | Locator | ID / hook | Notes |
|---|---|---|---|---|
| Heading | heading h1 | `getByRole('heading', { level: 1 })` | | Text "Collection: Hoodies" (visually hidden prefix) |
| Product grid | list | `locator('#product-grid')` | `#product-grid` (`<ul>`) | |
| Product card | listitem | `locator('#product-grid > li')` | | Hoodies: 10. Card text e.g. "Zagthian Fire Roast - Hoodie Regular price From $46.53 USD" |
| Card link | link | `card.locator('a[id^="CardLink-"]')` | `CardLink-…` | → `/products/<handle>` |
| Product count | text | `locator('#ProductCount')` | | "10 products" |
| Sort | combobox (native select) | `getByRole('combobox', { name: /Sort by/ })` | `#SortBy` | Options: Featured, Most relevant, Best selling (default), Alphabetically A-Z / Z-A, Price low→high / high→low, Date old→new / new→old. Changing it reloads with `?sort_by=…` (~0.8 s) |
| Sold-out badge | text | `card.getByText('Sold out')` | | None on 2026-11-10 |

**No filters.** Filtering is not enabled for this store: the "Availability" and "Price" text in the page is hidden theme markup with no controls. Pagination was not checked on collections. The largest collection has 20 products (Coffee Mugs & Tumblers), which may exceed the theme's page size, so do not assume every product is on page 1.
