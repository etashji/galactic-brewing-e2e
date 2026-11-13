# Content pages — Coffee, Merch, About, Contact, 404, privacy policy

Global elements: see [global.md](global.md). All load in 0.3–0.7 s.

## Coffee — `/pages/galactic-brewing-coffee`

| Element | Type | Locator | Notes |
|---|---|---|---|
| Heading | heading h2 | `main.getByRole('heading', { name: 'Coffee', exact: true })` | |
| Blend cards | listitem | `main.getByRole('listitem')` | 9, in two lists |
| Card link | link | `card.getByRole('link')` | → `/collections/<blend>`, e.g. `/collections/karthidron-roast` |

## Merch — `/pages/karthidron-roast` (the URL handle is misleading; the page is titled "Merch")

| Element | Type | Locator | Notes |
|---|---|---|---|
| Heading | heading h2 | `main.getByRole('heading', { name: 'Merch', exact: true })` | |
| Category cards | listitem | `main.getByRole('listitem')` | 9; first is Coffee Mugs & Tumblers → `/collections/coffee-mugs-tumblers` |

## About — `/pages/about`

| Element | Type | Locator | Notes |
|---|---|---|---|
| Heading | heading h2 | `getByRole('heading', { name: 'About Us' })` | No links in main |

## Contact — `/pages/contact`

| Element | Type | Locator | ID / hook | Notes |
|---|---|---|---|---|
| Heading | heading h1 | `getByRole('heading', { name: 'Contact', level: 1 })` | | |
| Name | textbox | `main.getByRole('textbox', { name: 'Name' })` | `#ContactForm-name` | |
| Email | textbox | `main.getByRole('textbox', { name: 'Email' })` | `#ContactForm-email` | Scope to `main`: the footer newsletter also has "Email" |
| Phone number | textbox | `main.getByRole('textbox', { name: 'Phone number' })` | `#ContactForm-phone` | |
| Comment | textbox | `main.getByRole('textbox', { name: 'Comment' })` | `#ContactForm-body` | `<textarea>` |
| Send | button | `getByRole('button', { name: 'Send' })` | inside `#ContactForm` | **Never click** |

## Not found — any unknown URL

| Element | Type | Locator | Notes |
|---|---|---|---|
| Response | — | `response.status()` | 404 |
| Heading | heading h1 | `getByRole('heading', { name: 'Page not found' })` | Title "404 Not Found – Galactic Brewing Company" |
| Continue shopping | link | `getByRole('link', { name: /Continue shopping/ })` | |

## Privacy policy — `/policies/privacy-policy`

| Element | Type | Locator | Notes |
|---|---|---|---|
| Heading | heading h1 | `getByRole('heading', { name: 'Privacy policy', level: 1 })` | |
