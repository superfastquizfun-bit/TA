# Upload list — what to put into `dksfq_hosting` (main)

Generated from the current build. **61 files**, 2.10 MB.

Every path below is identical in `dist/` and in the hosting repo — no renaming.


## 1. Pages — all 54 (footer changed on every one)

| # | Path in hosting repo | Why |
|---|---|---|
| 1 | `404.html` | new footer (SEO 100) + og:image |
| 2 | `about/index.html` | new footer (SEO 100) + og:image |
| 3 | `blog/index.html` | new footer (SEO 100) + og:image |
| 4 | `blog/kirana-billing-software-full-guide/index.html` | new footer (SEO 100) + og:image |
| 5 | `blog/kirana-billing-software-guide/index.html` | new footer (SEO 100) + og:image |
| 6 | `blog/local-seo-bareilly-business/index.html` | new footer (SEO 100) + og:image |
| 7 | `blog/school-erp-cost-in-india/index.html` | new footer (SEO 100) + og:image |
| 8 | `blog/school-erp-full-cost-breakdown/index.html` | new footer (SEO 100) + og:image |
| 9 | `blog/society-gate-security-register/index.html` | new footer (SEO 100) + og:image |
| 10 | `blog/website-speed-small-business/index.html` | new footer (SEO 100) + og:image |
| 11 | `blog/whatsapp-business-automation/index.html` | new footer (SEO 100) + og:image |
| 12 | `contact/index.html` | new footer (SEO 100) + og:image |
| 13 | `disclaimer/index.html` | new footer (SEO 100) + og:image |
| 14 | `faq/index.html` | new footer (SEO 100) + og:image |
| 15 | `index.html` | home — hero shield + og:image |
| 16 | `industries/housing-societies/index.html` | new footer (SEO 100) + og:image |
| 17 | `industries/pharmacies/index.html` | new footer (SEO 100) + og:image |
| 18 | `industries/retail-shops/index.html` | new footer (SEO 100) + og:image |
| 19 | `industries/schools/index.html` | new footer (SEO 100) + og:image |
| 20 | `locations/alinganj/index.html` | missing on host (create) |
| 21 | `locations/aonla/index.html` | missing on host (create) |
| 22 | `locations/bareilly/index.html` | missing on host (create) |
| 23 | `locations/dhanelli/index.html` | missing on host (create) |
| 24 | `locations/dhinoora/index.html` | missing on host (create) |
| 25 | `locations/gulriya/index.html` | missing on host (create) |
| 26 | `locations/index.html` | new footer (SEO 100) + og:image |
| 27 | `locations/kesarpur/index.html` | missing on host (create) |
| 28 | `locations/meerganj/index.html` | missing on host (create) |
| 29 | `locations/milak/index.html` | missing on host (create) |
| 30 | `locations/paltha/index.html` | missing on host (create) |
| 31 | `locations/ramnagar/index.html` | missing on host (create) |
| 32 | `locations/shahbaad/index.html` | missing on host (create) |
| 33 | `locations/shivpuri/index.html` | missing on host (create) |
| 34 | `locations/sirauli/index.html` | missing on host (create) |
| 35 | `locations/sona/index.html` | missing on host (create) |
| 36 | `nda-confidentiality-policy/index.html` | new footer (SEO 100) + og:image |
| 37 | `pricing/index.html` | new footer (SEO 100) + og:image |
| 38 | `privacy-policy/index.html` | new footer (SEO 100) + og:image |
| 39 | `process/index.html` | new footer (SEO 100) + og:image |
| 40 | `products/ezuqori-browser/index.html` | new footer (SEO 100) + og:image |
| 41 | `products/index.html` | new footer (SEO 100) + og:image |
| 42 | `products/school-erp/index.html` | new footer (SEO 100) + og:image |
| 43 | `products/shop-os/index.html` | new footer (SEO 100) + og:image |
| 44 | `refund-cancellation-policy/index.html` | new footer (SEO 100) + og:image |
| 45 | `services/ai-automation/index.html` | new footer (SEO 100) + og:image |
| 46 | `services/custom-software-development/index.html` | new footer (SEO 100) + og:image |
| 47 | `services/domain-hosting/index.html` | new footer (SEO 100) + og:image |
| 48 | `services/ecommerce-store/index.html` | new footer (SEO 100) + og:image |
| 49 | `services/index.html` | new footer (SEO 100) + og:image |
| 50 | `services/privacy-security-engineering/index.html` | new footer (SEO 100) + og:image |
| 51 | `services/website-design/index.html` | new footer (SEO 100) + og:image |
| 52 | `terms/index.html` | new footer (SEO 100) + og:image |
| 53 | `thankyou/index.html` | new footer (SEO 100) + og:image |
| 54 | `work/index.html` | new footer (SEO 100) + og:image |

## 2. Stylesheet (must ship with the HTML)

| Path | Why |
|---|---|
| `assets/css/site.css` | 48px touch targets + footer contrast — the HTML only works with this file |

## 3. Images

| Path | Why |
|---|---|
| `library/bg/shield.jpg` | hero shield (new) |
| `library/bg/shield.webp` | hero shield (new) |
| `library/bg/about-workspace.jpg` | About photo — replaces the mislabelled shield file |
| `library/bg/about-workspace.webp` | About photo — replaces the mislabelled shield file |
| `library/og/dksfq-og.jpg` | social share banner (new) |

## 4. Host config

| Path | Why |
|---|---|
| `_headers` | caching rules — CSS was cached for a year, hiding every fix |

## Do NOT upload

`src/`, `docs/`, `tools/`, `dist/`, `package.json`, `package-lock.json`, `node_modules/`, `README.md`, `DEPLOY.md`, `.gitignore`, `*.zip`
