# DKSFQ Tech — Index Split & Visibility Plan
**Version 1.0 · 19 Dec 2026 · Prepared by: Growth Partner (SEO + Product + Dev)**
**Domain:** https://dksfq.superfastquiz.in/
**Source file audited:** index.html (435,920 characters / 2,179 lines)

---

## 0. Executive Summary

Today the whole company lives on **one URL**. Home, School ERP, Shop OS, Privacy Policy and Terms are five `<section id="view-*">` blocks hidden with `class="hidden"` and switched by JavaScript. Google indexes **one page** with **one title**, and the sitemap lists **one URL**.

That is the entire reason visibility is stuck. We do not have a marketing problem first — we have an **indexing** problem.

| Reality today | Consequence |
|---|---|
| 1 indexable page | 1 chance to rank. Schools searching "school ERP software" can never find our ERP page |
| 1 title tag for 5 different businesses | Google cannot tell what we are best at |
| `sitemap.xml` has 1 URL, `changefreq` invalid (`Daily` ≠ `daily`) | Poor crawl signal |
| 286 KB of base64 JPEG padding the HTML (only **3 unique images**) | Slow LCP on mobile = ranking + conversion loss |
| `tailwindcss.com` CDN in production (~400 KB render-blocking JS) | Core Web Vitals penalty on every visit |
| 34 `data-route` buttons + 15 `data-scroll` buttons, 0 real links to product pages | No crawlable internal links at all — Googlebot sees one page of buttons |
| Manifest inline as `data:` URI; `theme-color` mismatch (#0F4C81 vs #050b1a) | PWA install + brand inconsistency |
| `www`? `superfastquiz.in` vs subdomain | Brand authority split (see §11, Decision D1) |

**Target:** 1 page → **~38 crawlable pages**, each with a unique title, one keyword intent, one H1, schema, and real `<a href>` links. Zero broken buttons. Zero lost functionality.

---

## 1. What Must Not Break (the non-negotiable list)

The split is only a success if **everything below still works exactly as now**. This list is my acceptance contract.

1. **Header** — logo, What We Do, Selected Work, Products dropdown (School ERP / Shop OS), About, Process, Get a Free Consultation, mobile menu.
2. **Interactive modules** — (a) SECURE/PRIVATE/RELIABLE shield readout, (b) 8-project filter grid + project modal, (c) 5-step process pipeline with next/prev, (d) School ERP module tabs (Fees / Attendance / Parent Portal), (e) Shop OS counter-billing demo (add items, udhaar toggle, total, save bill), (f) FAQ accordion, (g) scroll-reveal animations.
3. **Lead capture** — project brief builder (service select + name + contact + details → Email / WhatsApp / Telegram / Copy Brief). Same 4 outputs, same prefilled text.
4. **Contact truth** — `+91 79003 64241`, `admin@superfastquiz.in`, `wa.me/917900364241`, `t.me/dksfq`, all driven from **one config block** so a number change is edited once.
5. **Hash links** — any old link like `/#contact`, `/#capabilities`, `/#work` must still land correctly.
6. **Visual identity** — navy/paper/lime palette, DM Sans + Manrope, Lucide icons, same spacing rhythm. We are splitting files, **not redesigning**.

---

## 2. Audit Numbers (measured, not estimated)

| Metric | Today | Target after split |
|---|---|---|
| Indexable HTML pages | 1 | 38 (Phase 1–4) |
| Avg. HTML weight | 436 KB | ≤ 45 KB |
| Unique images inline | 3 files, duplicated 6× | 3 external files, deduped (−57% bytes) |
| CSS | Tailwind Play CDN (~400 KB JS) | 1 compiled file, ≤ 40 KB |
| JS per page | 42 KB inline, loaded always | 8–20 KB, page-specific only |
| LCP (mobile 4G, est.) | 4.5–6.5 s | ≤ 2.5 s |
| Internal crawlable links | 0 to product pages | 25+ per page (header/footer/body) |
| Schema types | 1 (Organization) | 9 (Organization, LocalBusiness, WebSite, Service, SoftwareApplication, Product, FAQPage, BreadcrumbList, Article) |

---

## 3. Target File & Folder Structure

Decision: **folder + index.html** (clean URLs, no `.html` in the address bar). Works on Vercel, Apache, cPanel, Hostinger — no server config needed, no redirect rules.

```
/
├── index.html                      → /                      Home
├── 404.html                        → /404.html              Not found
├── robots.txt                      ~ rewritten
├── sitemap.xml                     ~ rewritten (all pages)
├── manifest.json                   ~ linked properly
├── BingSiteAuth.xml                = keep as-is
├── vercel.json                     + cleanUrls, headers, cache
│
├── about/          index.html      → /about/
├── contact/        index.html      → /contact/
├── products/       index.html      → /products/
├── services/       index.html      → /services/
├── work/           index.html      → /work/
├── pricing/        index.html      → /pricing/
├── process/        index.html      → /process/
├── faq/            index.html      → /faq/
│
├── products/school-erp/                index.html
├── products/shop-os/                   index.html
├── products/superfast-quiz/            index.html
├── products/society-security-system/   index.html
├── products/digital-wedding-cards/     index.html
│
├── services/custom-software-development/   index.html
├── services/website-design/                index.html
├── services/ecommerce-store/               index.html
├── services/domain-hosting/                index.html
├── services/ui-ux-design/                  index.html
├── services/mobile-app-development/        index.html
├── services/ai-automation/                 index.html
├── services/privacy-security-engineering/  index.html
├── services/software-maintenance-support/  index.html
│
├── industries/schools/             index.html
├── industries/retail-shops/        index.html
├── industries/housing-societies/   index.html
├── industries/pharmacies/          index.html
│
├── locations/firozabad/            index.html   (Phase 4)
├── locations/agra/                 index.html   (Phase 5)
│
├── privacy-policy/      index.html
├── terms/               index.html
├── refund-cancellation-policy/   index.html
├── nda-confidentiality-policy/   index.html
├── disclaimer/          index.html
├── sitemap/             index.html   (human sitemap)
├── thankyou/            index.html   (noindex)
│
├── blog/                index.html   (Phase 5)
├── blog/<post-slug>/    index.html   (Phase 5)
│
├── assets/
│   ├── css/site.css                 ← compiled Tailwind + custom CSS
│   ├── js/config.js                 ← phone/email/WA/TG (single source)
│   ├── js/core.js                   ← header, mobile menu, reveal, active nav, year
│   ├── js/data.js                   ← PROJECTS, PROCESS_STEPS, FAQS, SHIELD_PILLARS
│   ├── js/home.js                   ← shield + process preview + faq
│   ├── js/work.js                   ← filters + project modal
│   ├── js/school-erp.js             ← ERP tabs + demo form
│   ├── js/shop-os.js                ← counter billing demo + early access form
│   └── js/contact.js                ← brief builder + copy + send
│
├── library/                         ← EXISTING image library (unchanged paths)
│   ├── icons/…                      (dksfq.svg, fbg.png, dksfq_192/512, banner…)
│   ├── bg/hero-navy.jpg             ← NEW: exported from base64 #e7797c73
│   ├── bg/work-dark.jpg             ← NEW: exported from base64 #641dfa38
│   ├── bg/section-warm.jpg          ← NEW: exported from base64 #5ac74b1f
│   └── screens/…                    ← NEW: ERP / Shop OS demo screenshots
│
└── src/                              ← SOURCE OF TRUTH (not deployed)
    ├── partials/head.html            tokens: {{TITLE}} {{DESC}} {{CANONICAL}} {{SCHEMA}} {{OG_IMAGE}}
    ├── partials/header.html
    ├── partials/footer-full.html
    ├── partials/footer-slim.html
    ├── partials/breadcrumbs.html
    ├── pages/*.html                  body content only
    ├── data/pages.json               title, desc, canonical, schema, footer type per page
    └── build.py                      zero-dependency generator (python3)
```

**Why `src/` + `build.py`:** 38 pages × duplicated header/footer = 38 places to fix a phone number. With partials we edit once and rebuild in 2 seconds. Output stays pure static HTML, so SEO and hosting are unaffected.

---

## 4. Page-by-Page Plan (the actual answer to "what will be created")

`F` = footer type. **Full** = 5-column footer (brand, explore, services, products, connect + legal strip). **Slim** = brand + back-home + legal links only.

### Phase 1 — Foundation (9 pages + infrastructure)

| # | URL | Purpose | Primary keyword | Title (≤60 ch) | H1 | Schema | F |
|---|---|---|---|---|---|---|---|
| 1 | `/` | Company hub — convert visitors | software company firozabad | Software & Website Company in Firozabad \| DKSFQ Tech | Your Requirement. Your System. Your Control. | Organization + WebSite + LocalBusiness | Full |
| 2 | `/about/` | Trust: who, why, how | custom software studio india | About DKSFQ Tech — Independent Software Studio in India | Independent engineering, direct accountability. | AboutPage + Organization | Full |
| 3 | `/contact/` | All lead paths in one place | contact software developer | Contact DKSFQ Tech — Free Project Consultation & Quote | Have a requirement? Let's engineer it. | ContactPage + LocalBusiness | Full |
| 4 | `/products/` | Product hub (School ERP, Shop OS, Quiz the Choose-your-need router) | software products for schools & shops | Products — School ERP, Shop OS & Quiz Software \| DKSFQ | Systems we've engineered. | CollectionPage + ItemList | Full |
| 5 | `/services/` | Service hub | software development services | Software & Web Development Services in India \| DKSFQ | What we can do for you. | CollectionPage + ItemList | Full |
| 6 | `/work/` | Portfolio + the full interactive 8-project grid & modal | software portfolio india | Portfolio — Software & Website Projects \| DKSFQ Tech | Systems we've engineered. | CollectionPage + ItemList | Full |
| 7 | `/pricing/` | Transparency page (ranges, not fake exacts) | website development cost india | Website & Software Development Pricing in India \| DKSFQ | Clear starting points, no surprise invoices. | WebPage + Offer | Full |
| 8 | `/privacy-policy/` | Existing privacy content, now indexable | — | Privacy Policy \| DKSFQ Tech | Privacy Policy | WebPage | Slim |
| 9 | `/terms/` | Existing terms content | — | Terms & Conditions \| DKSFQ Tech | Terms & Conditions | WebPage | Slim |
| + | `/404.html` | Catch broken URLs, send back to nav | — | Page Not Found \| DKSFQ Tech | (noindex) | WebPage | Slim |
| + | `/thankyou/` | Post-submit confirmation (GA4 goal) | — | Thank You \| DKSFQ Tech | (noindex) | WebPage | Slim |

**Plus infrastructure in Phase 1:** robots.txt, sitemap.xml (all Phase-1 URLs), manifest.json linked + fixed, vercel.json, extracted images, compiled CSS, split JS, breadcrumbs, Google Search Console + Bing Webmaster verification placeholders, IndexNow key file.

### Phase 2 — Product money pages (5)

| # | URL | Primary keyword | Title | H1 | Schema | F |
|---|---|---|---|---|---|---|
| 10 | `/products/school-erp/` | school erp software india | School ERP Software for Small Schools in India \| DKSFQ | School ERP built for calm, paperless administration. | SoftwareApplication + Offer + FAQPage | Full |
| 11 | `/products/shop-os/` | shop billing software | Shop Billing & Udhaar App for Retail Stores \| Shop OS | Shop OS — Fast billing, stock & udhaar in one place. | SoftwareApplication + Offer + FAQPage | Full |
| 12 | `/products/superfast-quiz/` | online test practice platform | Online Test & Quiz Practice Platform \| Superfast Quiz | Practice that feels like the real exam. | SoftwareApplication | Full |
| 13 | `/products/society-security-system/` | society visitor management system | Society Visitor & Gate Security System \| DKSFQ Tech | Gate passes and visitor logs, without the register. | SoftwareApplication + Service | Full |
| 14 | `/products/digital-wedding-cards/` | digital wedding card | Digital Wedding Card & Invitation Maker \| DKSFQ Tech | Invitations people actually open. | Product + Service | Full |

### Phase 3 — Service pages (9)

| # | URL | Primary keyword | Title | F |
|---|---|---|---|---|
| 15 | `/services/custom-software-development/` | custom software development company | Custom Software Development Company in India \| DKSFQ | Full |
| 16 | `/services/website-design/` | website design in firozabad | Website Design Company in Firozabad \| DKSFQ Tech | Full |
| 17 | `/services/ecommerce-store/` | ecommerce website development | E-Commerce Website Development for Small Business \| DKSFQ | Full |
| 18 | `/services/domain-hosting/` | domain and hosting services | Domain Registration & Web Hosting Services \| DKSFQ | Full |
| 19 | `/services/ui-ux-design/` | ui ux design services | UI/UX Design Services for Web & Mobile Apps \| DKSFQ | Full |
| 20 | `/services/mobile-app-development/` | mobile app development company | Mobile App Development Company in India \| DKSFQ Tech | Full |
| 21 | `/services/ai-automation/` | ai chatbot for business | AI Chatbot & Business Automation Services \| DKSFQ Tech | Full |
| 22 | `/services/privacy-security-engineering/` | privacy security engineering | Privacy & Security Engineering Services \| DKSFQ Tech | Full |
| 23 | `/services/software-maintenance-support/` | software maintenance services | Software Maintenance & Support Plans \| DKSFQ Tech | Full |

Each service page = definition + who it's for + 4–6 deliverables + 3-step process + 3 FAQs + 2 related product links + CTA. Minimum 700 words of real, non-spun content.

### Phase 4 — Industry pages (4) + local (1)

| # | URL | Why it exists |
|---|---|---|
| 24 | `/industries/schools/` | Schools search by industry, not by service. Feeds School ERP |
| 25 | `/industries/retail-shops/` | Kirana / pharmacy / hardware. Feeds Shop OS |
| 26 | `/industries/housing-societies/` | RWA committees + builders. Feeds security product |
| 27 | `/industries/pharmacies/` | High-intent: billing + stock expiry |
| 28 | `/locations/firozabad/` | The real local SEO page (NAP, map, service area, local proof) |

> `/locations/agra/`, `/mathura/`, `/aligarh/`, `/tundla/` are created **only after** Firozabad ranks on page 1 for 2+ queries. Building 10 empty city pages now = thin-content penalty. This is a deliberate sequencing decision, not laziness.

### Phase 5 — Trust, legal & content engine

| # | URL | Why |
|---|---|---|
| 29 | `/refund-cancellation-policy/` | Required by payment gateways; buyers look for it before paying |
| 30 | `/nda-confidentiality-policy/` | We sell "NDA from message one" — prove it |
| 31 | `/disclaimer/` | Standard trust floor |
| 32 | `/sitemap/` | Human sitemap = crawl path + UX + double internal links |
| 33 | `/faq/` | Aggregate FAQPage schema; ranks for long-tail questions |
| 34 | `/process/` | The 5-step pipeline, expanded; ranks for "how software project works" |
| 35 | `/blog/` | Content hub, feeds every money page |
| 36–41 | 6 starter posts (see §9) | Non-branded informational traffic |

---

## 5. Header, Footer & Breadcrumb Policy (your footer question, answered)

**Header** — identical markup on all pages, with real `<a href>`:
- Logo → `/`
- What We Do → `/services/`
- Selected Work → `/work/`
- Products ▾ → `/products/` + dropdown links to `school-erp/`, `shop-os/`
- About → `/about/`
- Process → `/process/`
- CTA → `/contact/`
- Mobile menu: the same links + Products + CTA
- Active page highlighted (cyan underline) so users always know where they are

**Footer — 2 variants only (keep it simple, keep it consistent):**

| Variant | Used on | Contains |
|---|---|---|
| **Full** | Home, About, Contact, Products, Services, Work, Pricing, Process, FAQ, all product pages, all service pages, all industry pages, blog | Brand + tagline, Explore (4), Services (5 top), Products (4), Connect (phone/email/WA/TG), legal strip (Privacy · Terms · Refund · NDA · Sitemap), copyright |
| **Slim** | Privacy, Terms, Refund, NDA, Disclaimer, 404, Thank-you | Logo, "Back to DKSFQ Tech", short legal line, cross-links to the other legal pages, copyright |

Why slim on legal pages: legal pages exist to be read once and exited. A 5-column footer tempts users away mid-reading and dilutes the page's links. Full footer on 25+ commercial pages is what builds the internal link graph.

**Breadcrumbs** — on every page except home: `Home / Services / Website Design`. Doubles as `BreadcrumbList` schema (shows the path in Google results instead of a raw URL). This is a free CTR upgrade.

**Home page after split:** becomes a **lean hub** — hero, 6 capability cards, 2 flagship cards, 3 proof stats, process summary, 4 FAQs, CTA. Everything heavy moves to its own page. Home should route, not explain.

---

## 6. Interaction → URL Map (every current button accounted for)

| Current | New destination |
|---|---|
| `data-route="home"` (logo, 8 places) | `/` |
| `data-scroll="capabilities"` | `/#capabilities` |
| `data-scroll="work"` | `/work/` |
| `data-scroll="about"` | `/about/` |
| `data-scroll="approach"` | `/process/` |
| `data-scroll="contact"` (nav + 6 CTAs) | `/contact/` |
| `data-route="school-erp"` (nav, dropdown, capability card, footer, flagship card) | `/products/school-erp/` |
| `data-route="shop-os"` (nav, dropdown, capability card, footer, flagship card) | `/products/shop-os/` |
| `data-route="privacy"` | `/privacy-policy/` |
| `data-route="terms"` | `/terms/` |
| "Book a School Demo" | `/products/school-erp/#demo-form` |
| "Get Shop OS for Your Store" | `/products/shop-os/#early-access` |
| "Try Interactive Shop OS" | `/products/shop-os/#demo` |
| Project card / filter buttons | `/work/` (filters + modal stay client-side, no reload) |
| Footer "Superfast Quiz" | `https://superfastquiz.in` — **currently points to our own page, that's a live bug, fixed** |
| "Visit Superfast Quiz" (ERP page) | `https://superfastquiz.in` |
| `#c-r1…`, `#c-l3` shield anchors | stay as in-page `#` |
| Project modal "Enquire" | `/contact/?service=custom-software` (prefills the service select) |

**Rule:** zero `data-route` attributes may survive. Every navigation becomes an `<a href>`; only in-page interactivity (shield, tabs, demo, filters, accordion, modal) stays JavaScript.

---

## 7. JS & CSS Split (weight control)

| File | Loaded on | Size target |
|---|---|---|
| `assets/js/config.js` | every page | 2 KB |
| `assets/js/core.js` | every page | 6 KB |
| `assets/js/data.js` | home, work, faq | 8 KB |
| `assets/js/home.js` | home | 5 KB |
| `assets/js/work.js` | work | 5 KB |
| `assets/js/school-erp.js` | school-erp | 4 KB |
| `assets/js/shop-os.js` | shop-os | 5 KB |
| `assets/js/contact.js` | contact | 4 KB |

- **Tailwind CDN is removed.** We compile once to `assets/css/site.css` (≈25–40 KB) and commit it. If you want to keep editing classes live, we keep a `src/tailwind.config.js` and rebuild on demand — but the CDN never ships to users again. This is the single biggest speed improvement available for free.
- Lucide stays (already cached, small), but we pin + self-host `lucide.min.js` from `assets/js/` to remove a third-party DNS lookup.
- Google Fonts: keep `preconnect`, add `font-display: swap` (already in URL), self-host later if needed.
- All 3 base64 images exported to `/library/bg/`, deduped (286 KB → ~123 KB total, and only on the pages that use them), each with `width`/`height`, `loading="lazy"`, `decoding="async"`; the hero gets `fetchpriority="high"`.

---

## 8. SEO Infrastructure Files (exact changes)

**robots.txt**
```
User-agent: *
Allow: /
Disallow: /thankyou/
Disallow: /*?utm_

Sitemap: https://dksfq.superfastquiz.in/sitemap.xml
```
(ends with newline; `Disallow` only on non-content)

**sitemap.xml** — every Phase-1→4 URL, `lastmod` per page, lowercase `changefreq` (current `Daily` is invalid per protocol), priorities: home 1.0, product/service 0.8, industry 0.7, legal 0.3. At 40+ URLs we move to `sitemap-index.xml` + `sitemap-pages.xml` + `sitemap-blog.xml`.

**manifest.json** — link the real file instead of the `data:` URI, fix `purpose: "any maskable"` → `"any"`, `"maskable"` in separate entries, align `theme_color` with `#050b1a`, add `screenshots`, add `shortcuts` for School ERP / Shop OS.

**Per-page head block** (all generated from `src/data/pages.json`):
`charset`, `viewport`, unique **title**, unique **description (140–155 ch)**, `robots`, `canonical` (self, absolute), `theme-color`, `og:type/title/description/url/image/width/height/alt/site_name/locale=en_IN`, `twitter:card/title/description/image`, favicon set, `manifest`, `preconnect` ×3, JSON-LD (page-specific + shared `@graph` with Organization + WebSite), `hreflang="en-in"` + `x-default`.

**Schema graph (shared `@graph`, referenced by `@id`):**
- `Organization` (`#organization`) — name, url, logo, sameAs (WA, TG, GBP, social), `contactPoint`, `foundingDate`
- `LocalBusiness`/`ProfessionalService` (`#localbusiness`) — `address` (PostalAddress, IN-UP), `geo` (lat/long), `areaServed` [Firozabad, Agra, Mathura, Aligarh, Tundla, Mainpuri], `openingHoursSpecification`, `priceRange`, `telephone`, `image`
- `WebSite` (`#website`) — `potentialAction: SearchAction`
- Per page: `Service` / `SoftwareApplication` (with `offers`, `aggregateRating` only if real) / `Product` / `FAQPage` / `BreadcrumbList` / `Article` / `AboutPage` / `ContactPage` / `CollectionPage`

**Other zero-cost wins**
- **IndexNow key file** (`/<32-char-key>.txt`) — instant Bing/Yandex indexing on every publish. Free.
- **Google Search Console** property + verification `<meta>`; submit sitemap; then Request Indexing for the 9 Phase-1 URLs.
- **Bing Webmaster Tools** (BingSiteAuth.xml already there) + import from GSC.
- **GA4** (free) with events: `brief_whatsapp`, `brief_email`, `brief_telegram`, `demo_request`, `phone_click`. Without this we cannot prove SEO worked.
- **404 page** with the 6 main links — recovers lost visitors and stops crawl dead-ends.
- **`vercel.json`**: `cleanUrls`, `trailingSlash:false`, `Cache-Control: public, max-age=31536000, immutable` for `/assets/*` and `/library/*`, `X-Content-Type-Options`, `Referrer-Policy`, `Strict-Transport-Security`.
- Legacy hash compatibility: home keeps `id="contact"`, `id="capabilities"` etc. so old shared links still scroll correctly.

---

## 9. Non-Branded Search Strategy (searching without knowing our name)

This is the heart of the request: users who search **what they need**, not us. Keyword → page ownership. One page owns one primary intent.

| Buyer's real query | Page that must rank | Intent |
|---|---|---|
| "school erp software for small schools" | `/products/school-erp/` | Commercial |
| "school fees management software price" | `/products/school-erp/` + `/pricing/` | Commercial |
| "school attendance app india" | `/industries/schools/` | Commercial |
| "shop billing software" | `/products/shop-os/` | Commercial |
| "kirana shop billing app" / "dukaan billing app" | `/industries/retail-shops/` | Commercial |
| "udhaar khata app" | `/products/shop-os/` | Commercial |
| "pos billing software for pharmacy" | `/industries/pharmacies/` | Commercial |
| "website design in firozabad" | `/services/website-design/` | Local commercial |
| "website banwane ka kharcha" | `/pricing/` | Price research |
| "website development company near me" | `/locations/firozabad/` + GBP | Local |
| "custom software development company india" | `/services/custom-software-development/` | Commercial |
| "erp development company india" | `/services/custom-software-development/` | Commercial |
| "society visitor management system" | `/products/society-security-system/` | Commercial |
| "gate security token system for apartment" | `/industries/housing-societies/` | Commercial |
| "digital wedding card" / "online shaadi card" | `/products/digital-wedding-cards/` | Transactional |
| "domain and hosting price india" | `/services/domain-hosting/` | Price research |
| "ai chatbot for whatsapp business" | `/services/ai-automation/` | Commercial |
| "mobile app development cost india" | `/services/mobile-app-development/` + `/pricing/` | Price research |

**Blog posts (Phase 5) written to capture question traffic and funnel into money pages:**
1. "School ERP software kitna hota hai? Real cost breakdown for Indian schools (2027)"
2. "Kirana shop ko digital kaise karein: 7-day billing setup guide"
3. "Society gate security: register vs token system — what actually works"
4. "Website vs WhatsApp Business: what a small business in UP actually needs"
5. "Custom software vs ready-made SaaS: 6-point decision checklist"
6. "Digital wedding card: what to send, what to avoid, and real examples"

Every post: 1,200+ words, one table, one image, 2 internal links up to a money page, FAQ schema, author = DKSFQ Tech.

**Hinglish is a strategy, not a compromise.** A kirana owner in Firozabad types "dukaan billing app", not "retail point-of-sale solution". Hindi/Hinglish titles and FAQs on the retail + school pages will outrank English-only competitors for the buyers we actually want.

---

## 10. Geo / Local Plan (your "geo tags" step — with the honest truth)

**Meta geo tags go on every page:**
```html
<meta name="geo.region" content="IN-UP">
<meta name="geo.placename" content="Firozabad, Uttar Pradesh">
<meta name="geo.position" content="27.1507;78.3978">
<meta name="ICBM" content="27.1507, 78.3978">
```
**But be clear:** Google has **not used** meta geo tags for years. They help a few other engines, directories and local scrapers only. Ranking locally comes from the four things below — the tags are 5% of it.

1. **LocalBusiness schema** with real `PostalAddress`, `geo` (lat/long), `areaServed`, `openingHours`, `telephone`, `priceRange`. (Biggest machine-readable win.)
2. **Google Business Profile** — free, and the #1 driver of "near me" visibility. Category: Software Company + Web Designer. Add 10 photos, services list, weekly post. **This is the highest-ROI action available to us at ₹0.**
3. **NAP consistency** — same Name, Address, Phone on the site, GBP, Justdial, IndiaMART, Sulekha, Bing Places, Facebook, LinkedIn.
4. **`/locations/firozabad/`** — real local page: map embed, service area list, local proof ("serving schools in Firozabad & Agra"), directions, local phone. One strong page beats ten thin ones.

**Blocked on you:** exact business address + pin location + service-area cities. I will not invent an address — Google penalises mismatched NAP, and a fake address is a permanent trust problem. Give me the real one and geo work starts the same day.

---

## 11. Build Phases, Effort, Order

| Phase | Scope | My time | Yields |
|---|---|---|---|
| **P0** | Source setup: `src/` partials, `build.py`, design tokens, compiled CSS, extracted images, split JS, config.js | 1–1.5 days | The machine that makes the other 37 pages cheap |
| **P1** | 9 core pages + 3 utility pages + robots/sitemap/manifest/vercel.json + schema graph + GSC/Bing/GA4 setup | 2–3 days | Site becomes multi-page and indexable |
| **P2** | 5 product pages with demos + forms ported | 2 days | Product pages can rank for product queries |
| **P3** | 9 service pages (700+ words each) | 2.5–3 days | Non-branded commercial coverage |
| **P4** | 4 industry pages + Firozabad local page + GBP + citations | 1.5 days | Local + industry visibility |
| **P5** | Legal set, FAQ, process, HTML sitemap, blog hub + 6 posts | 2–3 days | Long-tail engine + trust floor |
| **Continuous** | Weekly: 1 post, 1 GBP post, rank check, GSC review, internal-link cleanup | 2–3 h/week | Compounding traffic |

**Sequencing rule:** P0 → P1 must be finished and *deployed* before P2. Splitting into 38 pages without the shared partials system is how people end up with 38 inconsistent pages that never get updated again.

### Acceptance checklist (every phase must pass)
- [ ] No `data-route` remains anywhere (grep = 0)
- [ ] Every page: unique `<title>`, unique description, self-canonical, exactly one `<h1>`
- [ ] Every internal link returns 200 (crawl the built site)
- [ ] Header/footer/CTA identical everywhere
- [ ] All 7 interactive modules still work after JS split
- [ ] Brief builder still opens Email / WhatsApp / Telegram with prefilled text
- [ ] Mobile menu + products dropdown work at 360 px width
- [ ] `< 500 KB` transferred per page on first load; LCP ≤ 2.5 s
- [ ] JSON-LD validates (Rich Results Test), sitemap validates, no 404s in sitemap
- [ ] Lighthouse: Performance ≥ 85, SEO = 100, Accessibility ≥ 90
- [ ] `sitemap.xml`, `robots.txt`, `BingSiteAuth.xml`, `manifest.json` all reachable

---

## 12. Strategic Decisions I Need From You

**D1 — Domain.** Today's primary site is a **subdomain** (`dksfq.superfastquiz.in`). Subdomains inherit far less authority than a root domain, and every backlink you earn stays trapped under `dksfq.`. Recommendation: buy **dksfqtech.com** / **dksfq.in** (~₹800–1,200/yr), make it primary, 301 the subdomain. **Do it before Phase 3, not after** — moving 38 pages later costs rankings temporarily. If budget is zero this month, we build on the subdomain now and migrate in one clean sweep later. Your call.

**D2 — Real NAP.** Full business address, city pin, service-area cities, working hours. Needed for LocalBusiness schema, `/locations/firozabad/`, and GBP.

**D3 — Hosting.** Is `dksfq.superfastquiz.in` on Vercel, cPanel/Hostinger, or something else? Folder-based URLs work everywhere, but headers/caching/redirects differ. (You have Vercel connected — if it's there, I set `vercel.json` and it's done.)

**D4 — Do School ERP / Shop OS have real working demos or logins?** If yes, those pages get a live "Try it" button — a huge trust and conversion upgrade. If not, the current interactive mock stays as the demo.

**D5 — Is Superfast Quiz a separate product/domain?** Footer links point to our own domain (bug). Confirm the canonical URL so all links point to the right place.

**D6 — Pricing transparency.** Do we publish real starting prices on `/pricing/`? This page will rank for the highest-intent queries ("website ka kharcha"), but it commits us publicly. I recommend ranges ("websites from ₹X", "School ERP setup from ₹Y").

---

## 13. What Happens The Moment You Say Go

1. I build **P0** in this repo: `src/` partials + `build.py` + compiled CSS + extracted images + split JS + `config.js`.
2. I generate **P1**'s 12 pages, wire every button, and verify the checklist.
3. I hand you a **preview URL** (Vercel) — you click through on your phone, we fix, then we deploy to the real domain.
4. Same week: GSC + Bing + GA4 + IndexNow + GBP, then request indexing for all Phase-1 URLs.
5. Month 2–6 roadmap (SEO + content + sales + product) gets written on top of this foundation — with real numbers from GSC, not theory.

**Nothing gets deleted.** The current `index.html` stays as `index-legacy.html` (noindex) until the new site has run clean for 14 days. If anything is missing after 2 weeks, we have the original to pull from. No risk of losing work.

---

*Prepared for DKSFQ Tech. All numbers above measured from the supplied index.html, robots.txt, sitemap.xml, manifest.json and BingSiteAuth.xml.*
