# Geo & Market Targeting Plan — v1.1
**19 Dec 2026 · DKSFQ Tech · supersedes §10 of SITE-SPLIT-PLAN.md**
**Confirmed:** Base = Sirauli, Bareilly, Uttar Pradesh. Serving all India. Hosting = Cloudflare. Domain path = `dksfq.superfastquiz.in` → `dksfq.in`. Product add: **EzuQori Browser**.

---

## 1. What your answer changes

| You said | Strategy consequence |
|---|---|
| "Main area Sirauli, Bareilly" | We can win the local market in **weeks**, not months. Almost zero real competition in Sirauli/Meerganj/Shahbaad/Aonla |
| "16 nearby towns, sub-district level" | These become **NAP service areas + one page section**, *not* 16 pages (16 thin city pages = Google doorway penalty) |
| "But we work all India" | Money is **national** (a Pune school pays 5× a Sirauli school). Products must target India, services target home turf first |
| "High-tech cities, high demand, campus, high digital literacy" | Three separate funnels with three different keywords. Campus is our **only zero-budget distribution channel** |
| "Cloudflare on subdomain" | P0 build changes from `vercel.json` → Cloudflare **`_headers` + `_redirects`**. No Vercel files anywhere |
| "Upgrade to dksfq.in later" | Plan the **301 map now**, execute the move *before* Phase 3 content, not after. Migrating 38 ranked pages costs 4–8 weeks of recovery |
| "Real demo: EzuQori Browser" | It becomes **product #6** in the IA, and honestly, it may be our most national, most searchable asset. See §6 |

---

## 2. The two-layer geo model (this is the whole answer)

```
LAYER 1 — HOME TURF (trust + first revenue)          LAYER 2 — INDIA DEMAND (scale + margin)
Sirauli · Bareilly · 15 nearby towns                   Products sold nationally, no geography
Buyer: school principal, kirana owner, RWA             Buyer: school chain, retailer, privacy user,
Channel: GBP, WhatsApp, field visit, referral           campus student, NRI wedding family
Price: ₹5k–₹60k                                        Price: ₹15k–₹2,00,000
Rank difficulty: EASY (weeks)                          Rank difficulty: MEDIUM–HARD (3–6 months)
Pages: /locations/sirauli/ · /locations/bareilly/      Pages: /products/* · /services/* · /blog/*
```

**The brand line this gives us:** *"Built in Bareilly. Running across India."*
It is honest, it is memorable, it feeds both funnels, and no competitor in either market is using it.

---

## 3. Layer 1 — Home Turf (Sirauli + Bareilly)

### 3.1 Pages: exactly **2**, not 17
| Page | Keyword target | Why |
|---|---|---|
| `/locations/sirauli/` | "website design sirauli", "software company sirauli bareilly" | Home base. Near-zero competition — we rank in 2–4 weeks. Carries the real address/map |
| `/locations/bareilly/` | "website design bareilly", "school erp bareilly", "web development company bareilly" | The actual search volume sits at district level. This is the page that produces calls |

Inside both pages: one **"Areas we serve"** block listing the real towns, in text (not links):
`Sirauli · Meerganj · Shahbaad · Ramnagar · Aonla · Sona · Dhinora Gauri · Shivpuri · Ganj · Kesapur · Palthha · Gulariya · Aliganj · Milak · Dhaneeli · Bara · Bareilly · Agra`

That single paragraph does the local relevance work that 16 fake pages would try (and fail) to do. Google reads place names in body text; it does not reward pages that exist only to repeat a city name.

> **Rule I will hold you to:** no city page gets built until it has *something real* in it — a client, a photo, a visit, a case study. Empty city pages are the #1 way small agencies get their whole domain discounted.

### 3.2 Google Business Profile — our highest-ROI free asset
- **Primary category:** Software Company · **Secondary:** Website Designer, Computer Support and Services
- **Service areas (max 20 allowed — you have 16, this fits perfectly):** all towns in §3.1
- **Address:** real Sirauli address, verified (needed from you — §11 D2)
- **Description:** 750 chars, same wording as home H1 promise, include "Sirauli", "Bareilly", "School ERP", "Shop OS", "custom software"
- **Photos:** 10 minimum (office/signboard, you at work, screen with School ERP, Shop OS billing demo, team). Re-upload monthly — GBP ranks active profiles
- **Products:** add School ERP, Shop OS, Website Design, EzuQori Browser as GBP Products (free ad space)
- **Posts:** 1/week, 150 words + photo + "Call" button. I will write these.
- **Reviews:** ask every delivered client for a Google review with the words "School ERP" or "website" in it. Reviews are the local ranking lever. Target 10 reviews in 90 days.

### 3.3 Free citations (NAP consistency — same name, address, phone everywhere)
Justdial · IndiaMART · Sulekha · Bing Places · Apple Business Connect · Facebook Page · LinkedIn Company · Google Maps · MapMyIndia · Yellow Pages India · 99acres-nearby business listings · local Bareilly Facebook groups (post, don't spam) · Bareilly & Sirauli WhatsApp business groups.

Every one of those must show: **DKSFQ Tech, Sirauli, Bareilly, Uttar Pradesh, +91 79003 64241**.

### 3.4 Reality check on the home turf
In Sirauli/Meerganj/Shahbaad the buyer does **not** search much — they ask a neighbour. So Layer 1 is 60% offline (visits, demos on a laptop at the school gate, WhatsApp catalogue) and 40% Google. I will build the digital half; the physical half needs one visit per week from you. **Sell the system, never sell a ₹5,000 website** — a ₹5k website buyer becomes a support cost, not a client.

---

## 4. Layer 2 — India Demand (where the margin is)

Product pages are **location-neutral** and target national commercial intent. This is the funnel that scales without you travelling.

### 4.1 City gating rule (no exceptions)
A city page is built only when **one** of these is true:
1. We have a real client there, or
2. We are running a real campus/partner programme there, or
3. The page contains genuinely local data (local school count, local fees benchmark, local case study)

**Wave 1 (build when proof exists):** Lucknow · Kanpur · Noida · Agra · Delhi NCR
**Wave 2 (Phase 5+):** Bengaluru · Hyderabad · Pune · Indore · Jaipur · Ahmedabad · Mumbai
**Never:** auto-generated "web design in <city>" × 500. That is a doorway site and it will get the domain discounted.

### 4.2 Product keyword sets (national)
| Product | Head terms | Long-tail / Hinglish | Intent |
|---|---|---|---|
| School ERP | school erp software, school management software india, school erp for small schools | school fees app, school attendance app, school software ki keemat | Commercial |
| Shop OS | shop billing software, kirana billing app, pos billing software, udhaar khata app | dukaan billing app, udhaar app, dukan ka hisaab app | Commercial |
| Superfast Quiz | online test series platform, quiz practice app for competitive exams | sarkari exam mock test, free test series | High volume, campus |
| EzuQori Browser | private browser no tracking, ad blocker browser android, privacy browser india | browser without ads, tracking se bachne wala browser | Very high volume |
| Wedding cards | digital wedding card, online invitation card maker | shaadi card online, digital invite whatsapp | Transactional, seasonal |
| Services | custom software development company, website design company india | website banwane ka kharcha, website kitne ka banta hai | Commercial / price |

**Hinglish is not lower quality — it is the language our buyers type.** Every product page gets one Hinglish FAQ pair. That is how we beat English-only agencies for Tier-2 buyers.

---

## 5. Layer 3 — Campus engine (zero budget, your smartest instinct)

You named "campus area, high digital literacy" — that is the cheapest distribution we own.

| Asset | Campus play | Cost |
|---|---|---|
| Superfast Quiz | Free test series for one college/school; watermark + Telegram channel; 10 student ambassadors per campus | ₹0 |
| EzuQori Browser | "Install this, browse without ads" — students are the perfect first users and the loudest sharers | ₹0 |
| Website packages | ₹3,000 student portfolio/college-fest sites — not for profit, for **proof + referrals + reviews** | ₹0 |
| Content | 30-sec screen recordings from your phone, no editing team, posted as Reels/Shorts | ₹0 |

Campus mechanics that actually work: college fest sponsorship (barter, not cash), notice-board QR, Telegram/WhatsApp exam groups, one "free workshop on building your first app" per month at a Bareilly/Agra college. One workshop = ~40 warm leads = 3–5 clients at our size.

---

## 6. EzuQori Browser — positioning & page spec

### 6.1 Why this product matters more than it looks
"Private browser, no tracking, ad blocking" is a **national, high-volume, evergreen** search category. Brave, DuckDuckGo and Firefox Focus have proven the demand; nobody owns the *Indian* angle (cheap phones, ad-heavy pages, data-theft fear, Hindi-first users). If EzuQori is real and installable, it can become our biggest organic traffic source — bigger than ERP.

### 6.2 Page plan — `/products/ezuqori-browser/`
- **Title:** `EzuQori Browser — Private, No-Tracking, Ad-Block Browser`
- **H1:** `A browser that does not follow you.`
- **Sections:** what it blocks (trackers, ads, fingerprinting) · what it never collects · speed on low-end phones · how to install (Android/desktop steps) · vs Chrome/Brave comparison table · FAQ (6) · download CTA
- **Schema:** `SoftwareApplication` + `Offer` (price 0) + `FAQPage` + `aggregateRating` only when real
- **Keywords:** private browser no tracking · ad blocker browser · browser without ads · privacy browser india · EzuQori browser download
- **Typos to own:** `Ezuqori`, `Ezucori`, `Ezu Qori`, `Ezucory` — all in `alternateName`, H1-adjacent text, and the download page. People misspell invented names; we capture every variant.

### 6.3 Distribution reality (be honest with ourselves)
A browser is not a website — it needs Play Store signing, an update pipeline, and privacy-policy + data-safety declarations that must match actual behaviour exactly, or Google removes the listing. Before we market it hard:
1. Is it a real installable build (APK / desktop build), or a concept/demo?
2. Is it on Play Store, or sideload only?
3. Is it Chromium-based (Gecko/WebView)? Determines what ad-blocking claims we can legally make.

Answer those and I write the page, the store listing text, the privacy policy addendum, and the comparison table — all claiming **only** what the build actually does. One over-claim on a privacy product destroys the brand permanently. This is the one product where marketing must never run ahead of the code.

---

## 7. Cloudflare deployment (replacing the Vercel plan)

Cloudflare Pages is actually **better** for us than Vercel here: free unlimited bandwidth, global edge, no cold starts, and it's where the domain already lives.

| Vercel file (old plan) | Cloudflare equivalent (now) |
|---|---|
| `vercel.json` → cleanUrls | Folder + `index.html` already gives clean URLs. Nothing needed |
| redirects | `_redirects` (301 map, see §8) |
| headers | `_headers` (cache, security headers, immutable assets) |
| build command | none — pure static, output = repo root |
| sitemap/robots | served as-is from root |

**Cloudflare settings I will use:** Always Use HTTPS ON · Brotli ON · Early Hints ON · Auto Minify (CSS/JS) ON · Rocket Loader OFF (breaks inline scripts) · caching: `/library/*` and `/assets/*` = 1 year immutable, HTML = no-cache.

**DNS note:** `dksfq.superfastquiz.in` is a subdomain of the Superfast Quiz zone. When we move to `dksfq.in`, Cloudflare gives us a clean zone of our own — better caching control and no shared reputation risk with the quiz product.

---

## 8. Migration to `dksfq.in` — do it **before** Phase 3

Order matters. Moving after 38 pages are ranked costs us 4–8 weeks of traffic. Moving now costs nothing.

1. Buy `dksfq.in` (+ `dksfqtech.com` if budget allows — defensive).
2. Add to Cloudflare, point to the same Pages project.
3. `_redirects` file (permanent 301, one line per path):
```
/#contact                     /contact/                301
/privacy                      /privacy-policy/         301
/terms                        /terms/                  301
```
4. Keep `dksfq.superfastquiz.in` live with a **301 to the same path** on `dksfq.in` — for at least 12 months. Never delete it.
5. Google Search Console: add `dksfq.in` as a **new property**, keep the old one, use **Change of Address** tool.
6. Update every absolute URL: canonical, OG, schema `@id`, sitemap, robots, manifest, GBP website field, all citations, WhatsApp/Telegram bios, email signature.
7. Re-submit sitemap, request indexing, monitor GSC Coverage daily for 2 weeks.

**One decision I need:** if `dksfq.in` is not bought within 30 days, I build Phase 2–3 on the subdomain anyway with relative URLs, so the later move is a 20-minute DNS + canonical swap. Either way, no rework.

---

## 9. 30 / 60 / 90 days (local + market)

| Window | Actions | Cost | Expected |
|---|---|---|---|
| **Days 1–30** | P0+P1 site live · GBP verified with 16 service areas · 8 citations · GSC+Bing+GA4 · IndexNow · 10 photos · 3 GBP posts · 3 Google reviews requested | ₹0 (₹800 if we buy dksfq.in) | Indexed, appears for "dksfq", "software sirauli", "website design bareilly" |
| **Days 31–60** | 5 product pages live · 2 location pages · 1 campus workshop · 1 blog post/week · WhatsApp catalogue PDF | ₹0 | First non-branded impressions; 3–6 inbound leads |
| **Days 61–90** | 9 service pages · 4 industry pages · 12+ reviews · 1 case study with numbers · EzuQori page (if build confirmed) | ₹0 | Page-1 for 2–3 Bareilly terms; national long-tail starts moving |

**What will NOT work (so we don't waste a rupee):**
- Meta geo tags alone → Google ignores them. They're a 5% signal, not a ranking trick.
- 16 doorway city pages → penalty risk, zero traffic.
- Buying Justdial/IndiaMART paid leads before we have 5 reviews → we'd pay for tyre-kickers.
- Ads before SEO baseline → we'd burn money on a page that can't convert.

---

## 10. Keyword → geography map (one line each)

| Query | Where it should land | Layer |
|---|---|---|
| software company in sirauli / bareilly | `/locations/sirauli/` · `/locations/bareilly/` | 1 |
| website design bareilly / website banwana bareilly | `/locations/bareilly/` + GBP | 1 |
| school erp bareilly / school software bareilly | `/locations/bareilly/` → School ERP page | 1→2 |
| school erp software india | `/products/school-erp/` | 2 |
| dukaan billing app / udhaar khata app | `/products/shop-os/` | 2 |
| free mock test sarkari exam | `/products/superfast-quiz/` | 2 + 3 |
| private browser no tracking | `/products/ezuqori-browser/` | 2 |
| web design company in pune / noida | city wave 1 (only with proof) | 2 |
| digital wedding card online | `/products/digital-wedding-cards/` | 2 |
| website kitne ka banta hai | `/pricing/` | 2 |

---

## 11. What I still need (blocking, but only 3 items)

- **D2 — Real address:** full postal address in Sirauli (village/mohalla, post office, tehsil, PIN). Needed for GBP verification + LocalBusiness schema + `/locations/sirauli/`. Everything else in Layer 1 can start without it, but the local page cannot be published with a fake address.
- **D4 — EzuQori build status:** installable APK / Play Store / desktop build / concept? And is it Chromium/WebView based? (Decides what we can legally claim — §6.3.)
- **D6 — Real demo links:** School ERP demo URL, Shop OS demo URL, Superfast Quiz URL. If they exist, every product page gets a "Try it live" button, which is worth more than any ad.

Non-blocking but useful: working hours, whether you have GST/Udyam (adds B2B trust), and 2 client names we're allowed to name as proof.
