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
| `/services/` | 6 service lines + industry index | full |
| `/services/website-design/` | Service detail (generated) | full |
| `/services/custom-software-development/` | Service detail (generated) | full |
| `/services/ecommerce-store/` | Service detail (generated) | full |
| `/services/domain-hosting/` | Service detail (generated) | full |
| `/services/ai-automation/` | Service detail (generated) | full |
| `/services/privacy-security-engineering/` | Service detail (generated) | full |
| `/industries/schools/` | Industry landing (generated) | full |
| `/industries/retail-shops/` | Industry landing (generated) | full |
| `/industries/housing-societies/` | Industry landing (generated) | full |
| `/industries/pharmacies/` | Industry landing (generated) | full |
| `/locations/` | Location hub — 7 towns + "not on the list" | full |
| `/locations/sirauli/` | Local landing — PIN 243303, NAP card | full |
| `/locations/bareilly/` | Local landing — district coverage | full |
| `/locations/meerganj/` | Local landing — shop + school systems | full |
| `/locations/aonla/` | Local landing — traders, credit ledgers | full |
| `/locations/shahbaad/` | Local landing — schools, fees, receipts | full |
| `/locations/milak/` | Local landing — pharmacy/batch, billing | full |
| `/locations/ramnagar/` | Local landing — first websites, counters | full |
| `/products/` | Product hub | full |
| `/products/school-erp/` | School ERP + module demo | full |
| `/products/shop-os/` | Shop OS + counter billing demo | full |
| `/products/ezuqori-browser/` | EzuQori Browser (APK) + FAQ | full |
| `/work/` | Portfolio grid, filters, modal | full |
| `/process/` | 5-step delivery process | full |
| `/pricing/` | Pricing framework (no fake numbers) | full |
| `/faq/` | 15 grouped Q&As + FAQPage schema | full |
| `/privacy-policy/`, `/terms/` | Legal | slim |
| `/refund-cancellation-policy/` | Refund & cancellation | slim |
| `/nda-confidentiality-policy/` | Confidentiality / NDA | slim |
| `/disclaimer/` | Scope of claims | slim |
| `/404.html`, `/thankyou/` | Utility (noindex) | slim |

31 pages build from this table's sources; 29 are indexable and appear in `sitemap.xml`.

### Generated pages

`/services/*`, `/industries/*` and `/locations/*` are produced by `src/gen_extra.py` from
`src/data/services.json` and `src/data/industries.json`, then merged into the build
via `src/data/pages.generated.json`. Edit the JSON, run `python3 src/gen_extra.py && npm run build`.

Still to build: `/pricing/`, `/faq/`, `/process/`, `/services/*` detail pages,
`/locations/sirauli/` + `/locations/bareilly/`, `/industries/*`, `/blog/*`, refund & NDA policies.

## Still to build

- `/blog/` index + 6 posts (long-form SEO content — the last block in the split plan)
- Local pages for the remaining towns (Dhinora Gauri, Shivpuri, Ganj, Kesapur, Palthha, Gulariya, Aliganj, Dhaneeli, Bara)
- Real APK URL, Play Store status and demo credentials for School ERP / Shop OS (waiting on client input)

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
