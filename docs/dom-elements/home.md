# Home — `/`

Global elements: see [global.md](global.md).

| Element | Type | Locator | ID / hook | Notes |
|---|---|---|---|---|
| Main | main | `getByRole('main')` | `#MainContent` | |
| Hero heading | heading h2 | `getByRole('heading', { name: 'Interstellar Coffee for Earthbound Humans' })` | | |
| Shop All Coffee | link | `getByRole('link', { name: 'Shop All Coffee' })` | | → `/pages/galactic-brewing-coffee` |
| Blend sections | heading h2 | `main.getByRole('heading', { level: 2 })` | | Nine blends, e.g. "Karthidron Roast" |
| Blend Shop links | link | `main.getByRole('link', { name: 'Shop', exact: true })` | | 9, each → `/collections/<blend>` |
| Shop Merch | link | `getByRole('link', { name: 'Shop Merch' })` | | → `/pages/karthidron-roast` |
| Merch category cards | heading h3 + link | `main.getByRole('heading', { level: 3 }).getByRole('link')` | | e.g. "Hoodies" → `/collections/hoodies` |
| Featured product forms | form | `main.locator('form[action$="/cart/add"]')` | | 2 on the page. Their quantity input is the axe `label` violation excluded in the test plan |
