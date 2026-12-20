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
| `/locations/` | Location hub — 15 towns, sorted by distance | full |
| `/locations/<town>/` | 15 local landing pages (see table below) | full |
| `/products/` | Product hub | full |
| `/products/school-erp/` | School ERP + module demo | full |
| `/products/shop-os/` | Shop OS + counter billing demo | full |
| `/products/ezuqori-browser/` | EzuQori Browser (APK) + FAQ | full |
| `/work/` | Portfolio grid, filters, modal | full |
| `/process/` | 5-step delivery process | full |
| `/pricing/` | Pricing framework (no fake numbers) | full |
| `/faq/` | 15 grouped Q&As + FAQPage schema | full |
| `/blog/` | Blog index — 6 articles, Blog schema | full |
| `/blog/school-erp-cost-in-india/` | Article (Schools) | full |
| `/blog/kirana-billing-software-guide/` | Article (Retail) | full |
| `/blog/website-speed-small-business/` | Article (Web) | full |
| `/blog/whatsapp-business-automation/` | Article (Automation) | full |
| `/blog/society-gate-security-register/` | Article (Societies) | full |
| `/blog/local-seo-bareilly-business/` | Article (Local SEO) | full |
| `/blog/school-erp-full-cost-breakdown/` | **Deep dive** (1,500 words, tables) | full |
| `/blog/kirana-billing-software-full-guide/` | **Deep dive** (1,250 words, tables) | full |
| `/privacy-policy/`, `/terms/` | Legal | slim |
| `/refund-cancellation-policy/` | Refund & cancellation | slim |
| `/nda-confidentiality-policy/` | Confidentiality / NDA | slim |
| `/disclaimer/` | Scope of claims | slim |
| `/404.html`, `/thankyou/` | Utility (noindex) | slim |

31 pages build from this table's sources; 29 are indexable and appear in `sitemap.xml`.

### Local pages and distances

Distances are from the Sirauli studio, supplied by the client and used verbatim in
copy, hero badges and the location hub. `/locations/` is sorted by distance.

| Town | km | Town | km | Town | km |
|---|---|---|---|---|---|
| Sirauli | studio | Kesarpur | 6 | Milak | 23 |
| Dhinoora | 2 | Meerganj | 15 | Alinganj | 35 |
| Sona | 2 | Shahbaad | 15 | Aonla | 37 |
| Shivpuri | 4 | Ramnagar | 15 | Bareilly | 58 |
| Paltha | 5 | Gulriya | 15 | | |
| | | Dhanelli | 19 | | |

### Generated pages

`/services/*`, `/industries/*` and `/locations/*` come from `src/gen_extra.py`
(`src/data/services.json`, `src/data/industries.json` → `src/data/pages.generated.json`).

`/blog/*` comes from `src/gen_blog.py` (`src/data/blog.json` → `src/data/pages.blog.json`).

`npm run build` runs both generators, then `src/build.py`, then Tailwind. Edit the JSON —
never the generated HTML.

Still to build: `/pricing/`, `/faq/`, `/process/`, `/services/*` detail pages,
`/locations/sirauli/` + `/locations/bareilly/`, `/industries/*`, `/blog/*`, refund & NDA policies.

## Still to build

- Real APK URL, Play Store status and demo credentials for School ERP / Shop OS (waiting on client input)

## Adding a blog post

Posts come from two files: `src/data/blog.json` (short reads, 600–800 words) and
`src/data/blog-long.json` (deep dives, 1,200+ words with tables). A short post and its
deep dive cross-link through the optional `also` key.

1. Add an object to `src/data/blog.json` (or `blog-long.json` for a deep dive) (`slug, title, h1, eyebrow, category, description, date, read, excerpt, sections[], faqs[]`).
2. `npm run build`.
3. `/blog/`, the post page, `sitemap.xml` and the Blog/BlogPosting/FAQPage schema are all generated automatically.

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
