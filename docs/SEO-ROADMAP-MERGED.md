# Non-Branded Ranking Roadmap — merged audit

_Last updated: 2026-12-19 · Site: dksfq.superfastquiz.in · 54 pages, 52 indexable_

Two plans are merged here: the consultant's 3-phase roadmap and our own
`GEO-TARGETING-PLAN.md`. Status is verified against the built HTML, not assumed.

Legend: **DONE** = shipped and verified · **PARTIAL** = shipped but thinner than the
target · **OFF-SITE** = needs the client, cannot be done in code · **TODO** = not started.

---

## Phase 1 — Technical (consultant) vs what is actually on the site

| # | Consultant said | Status | What is actually there |
|---|---|---|---|
| 1 | Change `@type` from `Organization` to `LocalBusiness`, add address, hours, `areaServed` | **DONE — differently** | We keep **both** nodes: `Organization` (`#organization`) **and** `ProfessionalService` (`#localbusiness`), linked by `@id`. Both carry the full postal address (Sirauli, Bareilly, UP 243303), telephone, `openingHoursSpecification` (Mon–Sat 10:00–19:00), `priceRange` and an `areaServed` list of 16 cities + India. Replacing Organization with LocalBusiness alone would lose About/logo/contact semantics — that suggestion is a downgrade. |
| 2 | Add `FAQPage` schema to homepage and service pages | **DONE** | `FAQPage` on the homepage (5 Qs, added this round), `/faq/` (7), all 6 service pages (3 each), all 4 industry pages, all 15 location pages, all 8 blog posts, and the EzuQori page. |
| 3 | Move inline manifest to `/manifest.json` | **DONE (already)** | `<link rel="manifest" href="/manifest.json" />`, standalone file. No inline `data:` URI anywhere. |
| 4 | WebP, lazy-loading, <2.5 s mobile | **DONE this round** | All 3 background images converted with sharp (hero 30 KB → **8.6 KB**, work-dark 72 → 39 KB, about 22 → 9.7 KB), served via `<picture>` + WebP with JPEG fallback. First image per page is `loading="eager" fetchpriority="high"`, the rest lazy. **Google Fonts removed entirely** — 6 woff2 files self-hosted (`/assets/fonts/`, 85 KB, 2 preloaded), which kills two render-blocking third-party requests. Page weight 34–84 KB. |

**Nuance the consultant got wrong:** `FAQPage` rich results (the expandable answers under a
search result) were restricted by Google in 2023 to authoritative government and health
sites. The markup still helps machines understand the page and is not harmful, but for a
software studio the *visible* FAQ text is doing the ranking work, not the rich snippet.
Which is exactly why the homepage FAQ was moved from client-side JS to **static HTML** this
round — previously those 5 Q&As only existed inside `data.js` and did not exist in the HTML
at all for any crawler that does not execute JavaScript.

---

## Phase 2 — Content

| # | Consultant said | Status | Detail |
|---|---|---|---|
| 5 | Dedicated service/product pages, unique title + H1, 500+ words | **PARTIAL** | 6 service pages, 4 industry pages, 3 product pages, 15 location pages, 8 articles — all with unique titles, descriptions, H1 and their own schema. **But the service pages are 270–300 words, not 500+.** This is the single biggest remaining gap. |
| 6 | Case studies with problem → solution → result | **TODO — blocked** | `/work/` has the project grid, filters and modal, and the School ERP / Shop OS demos are interactive. What is missing is written case studies. We cannot publish client results we have not measured; this needs real numbers from you (see “Needs you” below). |
| 7 | Local long-tail guides | **DONE** | `/blog/` with 8 articles incl. 2 deep dives (1,496 and 1,252 words + comparison tables), plus 15 location pages carrying real distances from the studio. |

---

## Phase 3 — Off-site trust & conversion

| # | Consultant said | Status | Detail |
|---|---|---|---|
| 8 | Google Business Profile | **OFF-SITE** | Not something code can do. Highest-leverage item on the entire list for a district business — map results sit above organic results for local queries. |
| 9 | Citations on Justdial, IndiaMART, LinkedIn, GitHub, Clutch + fix `sameAs` | **PARTIAL** | `sameAs` currently holds only Telegram and WhatsApp — it is **not** self-referencing (the consultant's warning does not apply). Directory profiles cannot be created by us; once you have the URLs, they go into `pages.json` → `sameAs` and every page picks them up. |
| 10 | Sticky WhatsApp + click-to-call + form on every page | **DONE this round** | Fixed bottom bar on all 54 pages (mobile only, safe-area aware, `<div>` spacer so it never covers the footer). Forms live on `/contact/` plus the product pages; every page has CTAs into `/contact/`. |
| 11 | Speed monitoring | **PARTIAL** | Build is fast by construction; no external PageSpeed run yet (no outbound access from the build sandbox). Needs one manual run after deploy to set a baseline. |

---

## What this round changed (code)

1. **Homepage FAQ is now static HTML** — 5 `<details>` in the markup + `FAQPage` schema, generated from the same `data.js` source so it cannot drift. `app.js` no longer overwrites it.
2. **Self-hosted fonts** — Google Fonts removed from all 54 pages, 6 woff2 files, 2 preloaded.
3. **WebP** — every background image has a WebP source with JPEG fallback; heroes eager+high priority.
4. **Sticky mobile call/WhatsApp bar** on every page.
5. **Wrong geo coordinates removed** — the schema claimed 28.3670/79.4304, which is **Bareilly city, 58 km from the studio**. Publishing coordinates that do not match the Google Business Profile pin damages local trust signals. Field is now gated: `geo` only renders when real coordinates are supplied in `pages.json`.
6. **Fixed `data.js` in Node** — `window.DKSFQ_DATA` referenced bare globals, which broke any non-browser consumer (this is what blocked the static FAQ the first time).
7. **`dist/` publish step** — Cloudflare now serves only public files; `src/`, `docs/` and `tools/` are never web-reachable.

---

## Merged priority order (both plans)

**P0 — you, this week (biggest ranking effect for a district business)**
1. Claim + verify the Google Business Profile as *Software Company*, correct categories, 20 real photos, hours.
2. Google Search Console + Bing Webmaster Tools → submit `sitemap.xml`.
3. Ask 10 satisfied customers for a review; reply to every one.
4. Give us the directory URLs (Justdial, IndiaMART, LinkedIn, GitHub, Clutch) so `sameAs` can be filled.

**P1 — us, next (content depth)**
5. Take the 6 service pages from ~280 to 500+ words each with genuine depth: who it is not for, what it replaces, what a rollout looks like.
6. Write 3 case studies *if* you can supply: client type, what broke, what we built, what changed (numbers or none — no invented metrics).
7. Add the verified GBP coordinates to `pages.json`.

**P2 — maintain**
8. One article per fortnight, alternating a product topic and a local topic.
9. PageSpeed baseline on the live domain after deploy; aim < 2.5 s LCP on mobile.
10. Monthly: GBP calls/direction requests, Search Console impressions, which pages earn them.

---

## Honest scorecard

Of the 11 consultant recommendations: **7 done** (1, 2, 3, 4, 7, 10, and the `sameAs`
cleanup part of 9), **3 partial** (5, 9, 11), **1 blocked on you** (6), plus the
off-site work (8) that code cannot do.

The consultant's list is sound and mostly matches what was already built. Where it was
wrong: swapping `Organization` for `LocalBusiness` (loses semantics), and implying FAQ
rich results will appear (they will not, for this site type). Where it was right and we
were weak: **service page depth** and **the off-site layer** — those are now the top two
items, in that order.
