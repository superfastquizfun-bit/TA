# WhatsApp enquiry links

Every link below opens WhatsApp with a message **already typed in**, and the message names
the source — so when it arrives you know instantly whether it came from YouTube, Google,
Instagram, a printed card, or the site itself.

Base: `https://dksfq.superfastquiz.in`

| Short path | Where to use it | Full link |
|---|---|---|
| `/wa` | Anywhere (QR, print, card) | https://dksfq.superfastquiz.in/wa |
| `/go/yt` | YouTube (general) | https://dksfq.superfastquiz.in/go/yt |
| `/go/yt-shopos` | YouTube Shop OS video | https://dksfq.superfastquiz.in/go/yt-shopos |
| `/go/yt-erp` | YouTube School ERP video | https://dksfq.superfastquiz.in/go/yt-erp |
| `/go/ig` | Instagram bio | https://dksfq.superfastquiz.in/go/ig |
| `/go/gbp` | Google Business Profile | https://dksfq.superfastquiz.in/go/gbp |
| `/go/fb` | Facebook page | https://dksfq.superfastquiz.in/go/fb |
| `/go/li` | LinkedIn | https://dksfq.superfastquiz.in/go/li |
| `/go/site` | Website buttons | https://dksfq.superfastquiz.in/go/site |
| `/go/card` | Visiting card / QR | https://dksfq.superfastquiz.in/go/card |
| `/go/erp` | School ERP page | https://dksfq.superfastquiz.in/go/erp |
| `/go/shopos` | Shop OS page | https://dksfq.superfastquiz.in/go/shopos |
| `/go/price` | Pricing page | https://dksfq.superfastquiz.in/go/price |
| `/go/blog` | Blog readers | https://dksfq.superfastquiz.in/go/blog |

## Deploy

Append these rules to `_redirects` at the repo root (they are already in this repo's file).
Cloudflare runs redirects before static assets, so `/go/*` never hits the 404 page.

## How the source is captured

WhatsApp does not pass a referrer, so the source is carried **inside the message**:

```
Hi DKSFQ Tech, I found you on YouTube. I would like to discuss:
```

The customer can type after the colon. You read the first line and know the channel.
No cookies, no tracking pixels, no privacy disclosure needed.

## Where each link goes

| Channel | Link |
|---|---|
| YouTube channel About + every video description | `/go/yt` |
| Shop OS video description | `/go/yt-shopos` |
| School ERP video description | `/go/yt-erp` |
| Instagram bio | `/go/ig` |
| Google Business Profile "website" + posts | `/go/gbp` |
| Facebook page CTA | `/go/fb` |
| LinkedIn page | `/go/li` |
| Printed card / shop-board QR | `/go/card` |
| Invoices, letterhead, quotations | `/wa` |
| Pricing page CTA | `/go/price` |

## Why a redirect instead of a raw wa.me link

- One memorable domain path instead of a 150-character URL
- Change the number or the wording once, and every existing QR code and printed card
  still works (that is why these are 302, not 301)
- The pre-filled message improves reply rate — the customer only types the details

## QR codes

Point any QR generator at `https://dksfq.superfastquiz.in/go/card` and print it on the
card, the studio door and the invoice footer. Error-correction level M, 2 cm minimum.
