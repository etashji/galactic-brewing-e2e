# Search results — `/search?q=<term>`

Global elements, including the header search overlay: see [global.md](global.md). Load 0.3–0.7 s.

| Element | Type | Locator | ID / hook | Notes |
|---|---|---|---|---|
| Heading | heading h1 | `getByRole('heading', { name: 'Search results' })` | | |
| Search input | combobox | `main.getByRole('combobox', { name: 'Search' })` | `#Search-In-Template` | Prefilled with the term |
| Clear | button | `getByRole('button', { name: 'Clear search term' })` | | |
| Results count | status + heading | `getByRole('status').getByRole('heading')` | | e.g. "32 results". Page title also carries the count |
| Results grid | — | `locator('#product-grid')` | `#product-grid` | **A `<div>` wrapping a `<ul>`, unlike collections** |
| Result card | listitem | `locator('#product-grid').getByRole('listitem')` | | |
| Result link | link | `locator('#product-grid a[id^="CardLink-"]')` | `CardLink-…` | Products only; no pages or articles appear |
| Sort | combobox (native select) | `getByRole('combobox', { name: 'Sort by:' })` | `#SortBy` | Relevance, Price low→high, Price high→low (labels "Price, low to high", "Price, high to low"). Reloads with `sort_by=` (~0.8 s). Hidden on mobile |
| Filter and sort (mobile) | `<summary>` (no button role) | `locator('summary.mobile-facets__open-wrapper')` | | Mobile only. Opens a drawer with its own Sort by select |
| Sort (mobile drawer) | combobox (native select) | `locator('#SortBy-mobile')` | `#SortBy-mobile` | Same options; then click the drawer's `getByRole('button', { name: 'Apply' })`. Verified 2026-11-13 on Pixel 7 |
| Pagination | navigation | `getByRole('navigation', { name: 'Pagination' })` | | 24 results per page. Links "Page N" and "Next page"; current page is a disabled link. "hoodie": 24 + 8 |
| No results | status | `getByRole('status').filter({ hasText: 'No results found' })` | | "No results found for “…”. Check the spelling or use a different word or phrase." |
