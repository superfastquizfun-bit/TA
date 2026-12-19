#!/usr/bin/env python3
"""
Generates the templated pages from src/data/services.json:
  - /services/<slug>/       (6 service detail pages)
  - /locations/<slug>/      (2 local landing pages)

Outputs:
  src/pages/service-<slug>.html
  src/pages/location-<slug>.html
  src/data/pages.generated.json   (merged into the build by build.py)

Run:  python3 src/gen_extra.py
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src")
DATA = json.load(open(os.path.join(SRC, "data", "services.json"), encoding="utf-8"))
IND = json.load(open(os.path.join(SRC, "data", "industries.json"), encoding="utf-8"))
BASE = "https://dksfq.superfastquiz.in"


def faq_block(faqs, heading):
    items = []
    for f in faqs:
        items.append(
            f"""          <details class="group rounded-2xl border border-ink/10 bg-white px-4 py-3 open:shadow-sm sm:px-5 sm:py-4">
            <summary class="cursor-pointer list-none font-display text-xs font-bold text-ink sm:text-base">{f['q']}<span class="float-right text-indigo-700">⌄</span></summary>
            <p class="mt-2 text-xs leading-relaxed text-ink-muted sm:text-sm">{f['a']}</p>
          </details>"""
        )
    return f"""      <h2 class="font-display text-lg font-extrabold tracking-tight sm:text-2xl">{heading}</h2>
        <div class="mt-3 space-y-2.5">
{chr(10).join(items)}
        </div>"""


def service_page(s):
    dls = "\n".join(
        f'              <li class="flex gap-2"><span class="mt-0.5 text-cyan-700">•</span><span>{d}</span></li>'
        for d in s["deliverables"]
    )
    steps = [
        ("01", "Understand", "One call. What breaks today, who uses it, what must not change."),
        ("02", "Scope", "Screens, data and price in writing. Approved before code."),
        ("03", "Build", "Milestones with a live preview you can open on your phone."),
        ("04", "Launch", "Deploy, train your team, stay reachable afterwards."),
    ]
    steps_html = "\n".join(
        f"""            <div class="rounded-2xl border border-ink/10 bg-white p-4 sm:p-5">
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">{n}</p>
              <p class="mt-1 font-display text-sm font-bold sm:text-base">{t}</p>
              <p class="mt-1 text-xs leading-relaxed text-ink-muted">{d}</p>
            </div>"""
        for n, t, d in steps
    )

    return f"""    <section class="relative overflow-hidden bg-navy-900 py-12 text-white sm:py-16 lg:py-20">
      <img src="/library/bg/work-dark.jpg" alt="" width="900" height="494" loading="lazy" decoding="async" class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20" />
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-900/60 via-navy-900/40 to-navy-900"></div>
      <div class="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p class="text-[10px] font-bold uppercase tracking-widest text-cyan-400 sm:text-xs">{s['eyebrow']}</p>
        <h1 class="mt-2 max-w-3xl font-display text-2xl font-extrabold tracking-tight sm:mt-3 sm:text-5xl">{s['h1']}</h1>
        <p class="mt-2.5 max-w-2xl text-xs leading-relaxed text-slate-300 sm:mt-4 sm:text-base">{s['lead']}</p>
        <div class="mt-5 flex flex-wrap gap-2.5 sm:mt-7">
          <a href="/contact/" class="grad-btn rounded-full px-5 py-2.5 text-xs font-bold text-white sm:text-sm">Get a free quote</a>
          <a href="https://wa.me/917900364241" target="_blank" rel="noopener noreferrer" data-contact="whatsapp" class="rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold text-white hover:border-cyan-400 sm:text-sm">WhatsApp the studio</a>
        </div>
      </div>
    </section>

    <section class="bg-paper-100 py-10 text-ink sm:py-14 lg:py-20">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="grid gap-6 lg:grid-cols-12 lg:gap-10">
          <div class="lg:col-span-7">
            <h2 class="font-display text-lg font-extrabold tracking-tight sm:text-2xl">What you actually get</h2>
            <ul class="mt-3 space-y-2 text-xs leading-relaxed text-ink-muted sm:text-sm">
{dls}
            </ul>
          </div>
          <div class="lg:col-span-5">
            <div class="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm sm:p-6">
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">Who this is for</p>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-muted sm:text-sm">{s['audience']}</p>
              <div class="mt-4 border-t border-ink/10 pt-3">
                <p class="text-[10px] font-extrabold uppercase tracking-wider text-cyan-700">Built from</p>
                <p class="mt-1 text-xs text-ink-muted sm:text-sm">Sirauli, Bareilly, Uttar Pradesh 243303 — delivered across India.</p>
              </div>
              <a href="/contact/" class="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 sm:text-sm">Start with a scope call →</a>
            </div>
          </div>
        </div>

        <h2 class="mt-9 font-display text-lg font-extrabold tracking-tight sm:mt-12 sm:text-2xl">How the work runs</h2>
        <div class="mt-4 grid gap-3.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
{steps_html}
        </div>

        <div class="mt-9 sm:mt-12">
{faq_block(s['faqs'], 'Questions people ask first')}
        </div>

        <div class="mt-7 flex flex-col items-start justify-between gap-3 rounded-2xl border border-ink/10 bg-white p-5 sm:flex-row sm:items-center">
          <p class="text-xs text-ink-muted sm:text-sm">Tell us the requirement — you get a written scope and price, free.</p>
          <div class="flex flex-wrap gap-2">
            <a href="/contact/" class="grad-btn rounded-full px-5 py-2.5 text-xs font-bold text-white sm:text-sm">Contact DKSFQ Tech</a>
            <a href="/services/" class="rounded-full border border-ink/15 px-5 py-2.5 text-xs font-semibold text-ink transition hover:border-indigo-500 sm:text-sm">All services</a>
          </div>
        </div>
      </div>
    </section>
"""


def location_page(l):
    paras = "\n".join(
        f'        <p class="mt-2 text-xs leading-relaxed text-ink-muted sm:text-sm">{p}</p>' for p in l["body"]
    )
    chips = "\n".join(
        f'            <li class="rounded-full border border-ink/10 bg-white px-2.5 py-1 text-[11px] text-ink-muted sm:text-xs">{a}</li>'
        for a in l["areas"]
    )
    cards = [
        ("/products/school-erp/", "School ERP", "Fees, attendance, parent alerts, exam practice", "indigo"),
        ("/products/shop-os/", "Shop OS", "10-second billing, stock alerts, udhaar ledger", "lime"),
        ("/services/website-design/", "Website design", "Fast, mobile-first, SEO-ready websites", "cyan"),
        ("/services/custom-software-development/", "Custom software", "Dashboards, portals and internal tools", "indigo"),
    ]
    cards_html = "\n".join(
        f"""            <a href="{url}" class="group rounded-2xl border border-ink/10 bg-white p-4 transition hover:-translate-y-0.5 hover:border-{color}-500/60 hover:shadow-lg sm:p-5">
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-{color}-700">{name}</p>
              <p class="mt-1 text-xs text-ink-muted sm:text-sm">{desc}</p>
            </a>"""
        for url, name, desc, color in cards
    )

    return f"""    <section class="relative overflow-hidden bg-navy-900 py-12 text-white sm:py-16 lg:py-20">
      <img src="/library/bg/hero-navy.jpg" alt="" width="1200" height="659" loading="lazy" decoding="async" class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25" />
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-900/60 via-navy-900/40 to-navy-900"></div>
      <div class="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="grid items-start gap-8 lg:grid-cols-12">
          <div class="lg:col-span-7">
            <p class="text-[10px] font-bold uppercase tracking-widest text-cyan-400 sm:text-xs">{l['eyebrow']}</p>
            <h1 class="mt-2 font-display text-2xl font-extrabold tracking-tight sm:mt-3 sm:text-5xl">{l['h1']}</h1>
            <p class="mt-2.5 max-w-2xl text-xs leading-relaxed text-slate-300 sm:mt-4 sm:text-base">{l['lead']}</p>
            <div class="mt-5 flex flex-wrap gap-2.5 sm:mt-7">
              <a href="tel:+917900364241" data-contact="tel" class="grad-btn rounded-full px-5 py-2.5 text-xs font-bold text-white sm:text-sm">Call +91 79003 64241</a>
              <a href="https://wa.me/917900364241" target="_blank" rel="noopener noreferrer" data-contact="whatsapp" class="rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold text-white hover:border-cyan-400 sm:text-sm">WhatsApp us</a>
            </div>
          </div>

          <div class="lg:col-span-5">
            <div class="rounded-2xl border border-white/15 bg-navy-800 p-5">
              <p class="text-[10px] font-bold uppercase tracking-wider text-cyan-300">Studio details</p>
              <address class="mt-2 not-italic text-xs leading-relaxed text-slate-200 sm:text-sm">
                <strong class="text-white">DKSFQ Tech</strong><br />
                Sirauli, Bareilly<br />
                Uttar Pradesh 243303, India
              </address>
              <p class="mt-2 text-xs text-slate-300 sm:text-sm">
                <a href="tel:+917900364241" data-contact="tel" class="hover:text-cyan-300">+91 79003 64241</a><br />
                <a href="mailto:admin@superfastquiz.in" data-contact="email" class="hover:text-cyan-300">admin@superfastquiz.in</a>
              </p>
              <p class="mt-2 text-[11px] text-slate-400">Mon–Sat · 10:00–19:00 IST</p>
              <a href="https://www.google.com/maps/search/?api=1&amp;query=DKSFQ+Tech+Sirauli+Bareilly+Uttar+Pradesh+243303" target="_blank" rel="noopener noreferrer" class="mt-3 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-1.5 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-400/20 sm:text-xs">
                Open in Google Maps
                <i data-lucide="external-link" class="h-3 w-3"></i>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="bg-paper-100 py-10 text-ink sm:py-14 lg:py-20">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="max-w-3xl">
          <h2 class="font-display text-lg font-extrabold tracking-tight sm:text-2xl">Working with businesses here</h2>
{paras}
        </div>

        <h2 class="mt-8 font-display text-sm font-extrabold uppercase tracking-wide text-ink-muted sm:text-base">Areas we serve</h2>
        <ul class="mt-3 flex flex-wrap gap-2">
{chips}
        </ul>

        <h2 class="mt-8 font-display text-lg font-extrabold tracking-tight sm:text-2xl">What we build most here</h2>
        <div class="mt-3 grid gap-3.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
{cards_html}
        </div>

        <div class="mt-9">
{faq_block(l['faqs'], 'Local questions')}
        </div>

        <div class="mt-7 flex flex-col items-start justify-between gap-3 rounded-2xl border border-ink/10 bg-white p-5 sm:flex-row sm:items-center">
          <p class="text-xs text-ink-muted sm:text-sm">Free consultation, in person or on WhatsApp. No advance to get a quote.</p>
          <a href="/contact/" class="grad-btn shrink-0 rounded-full px-5 py-2.5 text-xs font-bold text-white sm:text-sm">Send your requirement</a>
        </div>
      </div>
    </section>
"""


def industry_page(x):
    pains = "\n".join(
        f'              <li class="flex gap-2"><span class="mt-0.5 text-rose-500">•</span><span>{p}</span></li>'
        for p in x["pains"]
    )
    outcomes = "\n".join(
        f'                <li class="flex gap-2"><span class="mt-0.5 text-limebrand-dark">•</span><span>{o}</span></li>'
        for o in x["outcomes"]
    )
    return f"""    <section class="relative overflow-hidden bg-navy-900 py-12 text-white sm:py-16 lg:py-20">
      <img src="/library/bg/work-dark.jpg" alt="" width="900" height="494" loading="lazy" decoding="async" class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20" />
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-900/60 via-navy-900/40 to-navy-900"></div>
      <div class="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p class="text-[10px] font-bold uppercase tracking-widest text-cyan-400 sm:text-xs">{x['eyebrow']}</p>
        <h1 class="mt-2 max-w-3xl font-display text-2xl font-extrabold tracking-tight sm:mt-3 sm:text-5xl">{x['h1']}</h1>
        <p class="mt-2.5 max-w-2xl text-xs leading-relaxed text-slate-300 sm:mt-4 sm:text-base">{x['lead']}</p>
        <div class="mt-5 flex flex-wrap gap-2.5 sm:mt-7">
          <a href="{x['solution']['url']}" class="grad-btn rounded-full px-5 py-2.5 text-xs font-bold text-white sm:text-sm">See {x['solution']['name']}</a>
          <a href="/contact/" class="rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold text-white hover:border-cyan-400 sm:text-sm">Book a walkthrough</a>
        </div>
      </div>
    </section>

    <section class="bg-paper-100 py-10 text-ink sm:py-14 lg:py-20">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="grid gap-6 lg:grid-cols-12 lg:gap-10">
          <div class="lg:col-span-6">
            <h2 class="font-display text-lg font-extrabold tracking-tight sm:text-2xl">What usually goes wrong</h2>
            <ul class="mt-3 space-y-2 text-xs leading-relaxed text-ink-muted sm:text-sm">
{pains}
            </ul>
          </div>
          <div class="lg:col-span-6">
            <div class="rounded-2xl border border-indigo-500/25 bg-white p-5 shadow-sm sm:p-6">
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">Recommended system</p>
              <p class="mt-1 font-display text-base font-extrabold sm:text-xl">{x['solution']['name']}</p>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-muted sm:text-sm">{x['solution']['desc']}</p>
              <a href="{x['solution']['url']}" class="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 sm:text-sm">Open the product page →</a>
            </div>
            <div class="mt-4 rounded-2xl border border-ink/10 bg-white p-5 sm:p-6">
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-limebrand-dark">What changes after rollout</p>
              <ul class="mt-2 space-y-1.5 text-xs leading-relaxed text-ink-muted sm:text-sm">
{outcomes}
              </ul>
            </div>
          </div>
        </div>

        <div class="mt-9 sm:mt-12">
{faq_block(x['faqs'], 'Industry questions')}
        </div>

        <div class="mt-7 flex flex-col items-start justify-between gap-3 rounded-2xl border border-ink/10 bg-white p-5 sm:flex-row sm:items-center">
          <p class="text-xs text-ink-muted sm:text-sm">Want to see it working on your own data? Book a 15-minute walkthrough.</p>
          <a href="/contact/" class="grad-btn shrink-0 rounded-full px-5 py-2.5 text-xs font-bold text-white sm:text-sm">Book a walkthrough</a>
        </div>
      </div>
    </section>
"""


def main():
    generated = []

    for s in DATA["services"]:
        body = f"service-{s['slug']}.html"
        open(os.path.join(SRC, "pages", body), "w", encoding="utf-8").write(service_page(s))
        generated.append({
            "out": f"services/{s['slug']}/index.html",
            "body": body,
            "title": s["title"],
            "description": s["description"],
            "canonical": f"/services/{s['slug']}/",
            "footer": "full",
            "robots": "index, follow, max-image-preview:large",
            "breadcrumb": [
                {"name": "Home", "url": "/"},
                {"name": "Services", "url": "/services/"},
                {"name": s["h1"].replace("&", "and"), "url": f"/services/{s['slug']}/"},
            ],
            "schema": [
                {
                    "@type": "Service",
                    "name": s["h1"],
                    "serviceType": s["eyebrow"].split("· ")[-1],
                    "provider": {"@id": "#organization"},
                    "areaServed": [{"@type": "Country", "name": "India"}],
                    "url": BASE + f"/services/{s['slug']}/",
                    "description": s["description"],
                },
                {
                    "@type": "FAQPage",
                    "@id": f"/services/{s['slug']}/#faq",
                    "mainEntity": [
                        {"@type": "Question", "name": f["q"],
                         "acceptedAnswer": {"@type": "Answer", "text": f["a"]}}
                        for f in s["faqs"]
                    ],
                },
                {
                    "@type": "WebPage",
                    "@id": f"/services/{s['slug']}/#webpage",
                    "url": f"/services/{s['slug']}/",
                    "name": s["title"],
                    "isPartOf": {"@id": "#website"},
                    "inLanguage": "en-IN",
                },
            ],
        })

    for l in DATA["locations"]:
        body = f"location-{l['slug']}.html"
        open(os.path.join(SRC, "pages", body), "w", encoding="utf-8").write(location_page(l))
        generated.append({
            "out": f"locations/{l['slug']}/index.html",
            "body": body,
            "title": l["title"],
            "description": l["description"],
            "canonical": f"/locations/{l['slug']}/",
            "footer": "full",
            "robots": "index, follow, max-image-preview:large",
            "breadcrumb": [
                {"name": "Home", "url": "/"},
                {"name": "Locations", "url": "/locations/" + l["slug"] + "/"},
                {"name": l["eyebrow"].split("· ")[-1], "url": f"/locations/{l['slug']}/"},
            ],
            "schema": [
                {
                    "@type": "Service",
                    "name": l["h1"],
                    "provider": {"@id": "#localbusiness"},
                    "areaServed": [{"@type": "City", "name": a} for a in l["areas"]],
                    "url": BASE + f"/locations/{l['slug']}/",
                    "description": l["description"],
                },
                {
                    "@type": "FAQPage",
                    "@id": f"/locations/{l['slug']}/#faq",
                    "mainEntity": [
                        {"@type": "Question", "name": f["q"],
                         "acceptedAnswer": {"@type": "Answer", "text": f["a"]}}
                        for f in l["faqs"]
                    ],
                },
                {
                    "@type": "WebPage",
                    "@id": f"/locations/{l['slug']}/#webpage",
                    "url": f"/locations/{l['slug']}/",
                    "name": l["title"],
                    "isPartOf": {"@id": "#website"},
                    "inLanguage": "en-IN",
                },
            ],
        })

    for x in IND["industries"]:
        body = f"industry-{x['slug']}.html"
        open(os.path.join(SRC, "pages", body), "w", encoding="utf-8").write(industry_page(x))
        generated.append({
            "out": f"industries/{x['slug']}/index.html",
            "body": body,
            "title": x["title"],
            "description": x["description"],
            "canonical": f"/industries/{x['slug']}/",
            "footer": "full",
            "robots": "index, follow, max-image-preview:large",
            "breadcrumb": [
                {"name": "Home", "url": "/"},
                {"name": "Industries", "url": f"/industries/{x['slug']}/"},
                {"name": x["eyebrow"].split("· ")[-1], "url": f"/industries/{x['slug']}/"},
            ],
            "schema": [
                {
                    "@type": "Service",
                    "name": x["h1"],
                    "provider": {"@id": "#organization"},
                    "audience": {"@type": "Audience", "audienceType": x["eyebrow"].split("· ")[-1]},
                    "areaServed": [{"@type": "Country", "name": "India"}],
                    "url": BASE + f"/industries/{x['slug']}/",
                    "description": x["description"],
                },
                {
                    "@type": "FAQPage",
                    "@id": f"/industries/{x['slug']}/#faq",
                    "mainEntity": [
                        {"@type": "Question", "name": f["q"],
                         "acceptedAnswer": {"@type": "Answer", "text": f["a"]}}
                        for f in x["faqs"]
                    ],
                },
                {
                    "@type": "WebPage",
                    "@id": f"/industries/{x['slug']}/#webpage",
                    "url": f"/industries/{x['slug']}/",
                    "name": x["title"],
                    "isPartOf": {"@id": "#website"},
                    "inLanguage": "en-IN",
                },
            ],
        })

    out = os.path.join(SRC, "data", "pages.generated.json")
    json.dump({"pages": generated}, open(out, "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    print(f"generated {len(generated)} pages → src/data/pages.generated.json")


if __name__ == "__main__":
    main()
