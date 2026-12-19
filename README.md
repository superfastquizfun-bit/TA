# DKSFQ Tech — Website

Multi-page, SEO-first static site for **DKSFQ Tech** (Sirauli, Bareilly, Uttar Pradesh).
Built from the original single-file `index.html` and split into crawlable pages.

## Structure

```
src/partials/     one header, one full footer, one slim footer, one <head>
src/pages/        page bodies (content only — no header/footer)
src/data/pages.json   per-page title, description, canonical, robots, schema, footer type
src/build.py      wraps bodies with partials + schema graph → writes root html + sitemap.xml
assets/css/       compiled Tailwind (no CDN shipped to users)
assets/js/        config (contact details), core (nav/reveal), icons (18 KB inline set)
library/          image library (bg/ extracted from the old base64 blobs)
```

## Build

```bash
npm install          # once
npm run build        # python3 src/build.py && tailwindcss --minify
npm run serve        # http://localhost:8080
```

Never edit generated HTML by hand — edit `src/` and rebuild.

## Pages (built)

| URL | Purpose | Footer |
|---|---|---|
| `/` | Home — hub | full |
| `/about/` | Studio, trust | full |
| `/contact/` | Brief builder + all channels | full |
| `/services/` | 6 service lines | full |
| `/products/` | Product hub | full |
| `/products/school-erp/` | School ERP + module demo | full |
| `/products/shop-os/` | Shop OS + counter billing demo | full |
| `/products/ezuqori-browser/` | EzuQori Browser (APK) + FAQ | full |
| `/work/` | Portfolio grid, filters, modal | full |
| `/privacy-policy/`, `/terms/` | Legal | slim |
| `/404.html`, `/thankyou/` | Utility (noindex) | slim |

Still to build: `/pricing/`, `/faq/`, `/process/`, `/services/*` detail pages,
`/locations/sirauli/` + `/locations/bareilly/`, `/industries/*`, `/blog/*`, refund & NDA policies.

## Tests

```bash
node tools/smoke-test.mjs   # loads every page in jsdom, checks ids + JS errors + rendering
```

## Contact details

Change phone / email / WhatsApp / Telegram in **`assets/js/config.js`** (runtime) and
`src/data/pages.json` → `site` (structured data + schema).

## Deploy

Cloudflare Pages: build command `npm run build`, output directory `/`.
`_headers` and `_redirects` are already configured.
