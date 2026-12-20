#!/usr/bin/env python3
"""
Generates the blog from src/data/blog.json:
  - /blog/                  index
  - /blog/<slug>/           6 long-form posts

Outputs: src/pages/blog-<slug>.html, src/pages/blog-index.html,
         src/data/pages.blog.json (merged by build.py)

Run:  python3 src/gen_blog.py
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src")
POSTS = json.load(open(os.path.join(SRC, "data", "blog.json"), encoding="utf-8"))["posts"]
_extra = os.path.join(SRC, "data", "blog-long.json")
if os.path.exists(_extra):
    POSTS = POSTS + json.load(open(_extra, encoding="utf-8"))["posts"]
BASE = "https://dksfq.superfastquiz.in"

MONTHS = ["January", "February", "March", "April", "May", "June",
          "July", "August", "September", "October", "November", "December"]


def pretty(date: str) -> str:
    y, m, d = date.split("-")
    return f"{int(d)} {MONTHS[int(m) - 1]} {y}"


def faq_block(faqs, heading="Questions this raises"):
    items = "\n".join(
        f"""          <details class="group rounded-2xl border border-ink/10 bg-white px-4 py-3 open:shadow-sm sm:px-5 sm:py-4">
            <summary class="cursor-pointer list-none font-display text-xs font-bold text-ink sm:text-base">{f['q']}<span class="float-right text-indigo-700">⌄</span></summary>
            <p class="mt-2 text-xs leading-relaxed text-ink-muted sm:text-sm">{f['a']}</p>
          </details>"""
        for f in faqs
    )
    return f"""        <h2 class="mt-8 font-display text-lg font-extrabold tracking-tight sm:text-2xl">{heading}</h2>
        <div class="mt-3 space-y-2.5">
{items}
        </div>"""


def post_page(p, others):
    body_parts = []
    for i, sec in enumerate(p["sections"]):
        cls = "mt-7" if i else "mt-5"
        block = [f'          <h2 class="{cls} font-display text-base font-extrabold tracking-tight text-ink sm:text-2xl">{sec["h2"]}</h2>']
        for para in sec.get("paras", []):
            block.append(f'          <p class="mt-2.5 text-xs leading-relaxed text-ink-muted sm:text-[15px] sm:leading-7">{para}</p>')
        if sec.get("table"):
            t = sec["table"]
            head = "".join(
                f'<th class="px-3 py-2 text-left text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 sm:text-xs">{h}</th>'
                for h in t["head"]
            )
            rows = ""
            for r in t["rows"]:
                cells = "".join(
                    f'<td class="border-t border-ink/10 px-3 py-2 align-top text-[11px] leading-relaxed text-ink-muted sm:text-sm">{c}</td>'
                    for c in r
                )
                rows += f"<tr>{cells}</tr>"
            block.append(f"""          <div class="mt-3 overflow-x-auto rounded-2xl border border-ink/10 bg-white">
            <table class="w-full min-w-[560px] border-collapse">
              <thead class="bg-paper-100"><tr>{head}</tr></thead>
              <tbody>{rows}</tbody>
            </table>
          </div>""")
        if sec.get("paras_after"):
            for para in sec["paras_after"]:
                block.append(f'          <p class="mt-3 text-xs leading-relaxed text-ink-muted sm:text-[15px] sm:leading-7">{para}</p>')
        if sec.get("list"):
            items = "\n".join(
                f'            <li class="flex gap-2"><span class="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-600"></span><span>{item}</span></li>'
                for item in sec["list"]
            )
            block.append(f"""          <ul class="mt-3 space-y-2 text-xs leading-relaxed text-ink-muted sm:text-[15px] sm:leading-7">
{items}
          </ul>""")
        body_parts.append("\n".join(block))
    body = "\n".join(body_parts)

    read_next = "\n".join(
        f"""            <a href="/blog/{o['slug']}/" class="group flex flex-col rounded-2xl border border-ink/10 bg-white p-4 transition hover:-translate-y-0.5 hover:border-indigo-400/60 hover:shadow-lg">
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">{o['category']}</p>
              <p class="mt-1 flex-1 text-xs font-bold leading-snug text-ink sm:text-sm">{o['h1']}</p>
              <span class="mt-2 text-[11px] font-semibold text-indigo-700">{o['read']} min read →</span>
            </a>"""
        for o in others[:3]
    )

    also_html = ""
    if p.get("also"):
        also_html = (
            f'<a href="/blog/{p["also"]["slug"]}/" '
            'class="mt-4 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-50 '
            'px-3.5 py-1.5 text-[11px] font-bold text-indigo-700 transition hover:border-indigo-500 sm:text-xs">'
            f'<i data-lucide="file-text" class="h-3 w-3"></i><span>{p["also"]["label"]}</span></a>'
        )

    return f"""    <section class="relative overflow-hidden bg-navy-900 py-10 text-white sm:py-14 lg:py-16">
      <picture><source srcset="/library/bg/work-dark.webp" type="image/webp" /><img src="/library/bg/work-dark.jpg" alt="" width="900" height="494" loading="eager" fetchpriority="high" decoding="async" class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20" /></picture>
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-900/60 via-navy-900/40 to-navy-900"></div>
      <div class="relative mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <p class="text-[10px] font-bold uppercase tracking-widest text-cyan-400 sm:text-xs">{p['eyebrow']}</p>
        <h1 class="mt-2 font-display text-2xl font-extrabold leading-tight tracking-tight sm:mt-3 sm:text-4xl">{p['h1']}</h1>
        <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 sm:text-xs">
          <time datetime="{p['date']}">{pretty(p['date'])}</time>
          <span aria-hidden="true">·</span>
          <span>{p['read']} min read</span>
          <span aria-hidden="true">·</span>
          <span>DKSFQ Tech, Sirauli</span>
        </div>
      </div>
    </section>

    <article class="bg-paper-100 py-8 text-ink sm:py-12 lg:py-16">
      <div class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <p class="border-l-2 border-indigo-500 pl-3 text-xs font-medium leading-relaxed text-ink sm:text-base sm:leading-7">{p['excerpt']}</p>
        {also_html}
{body}

        <div class="mt-8 rounded-2xl border border-ink/10 bg-white p-5 sm:p-6">
          <p class="font-display text-sm font-extrabold sm:text-lg">Need this built, not just read about?</p>
          <p class="mt-1.5 text-xs leading-relaxed text-ink-muted sm:text-sm">We build in Sirauli, Bareilly and work with clients across India. One WhatsApp message gets you a written scope and price — free, no advance.</p>
          <div class="mt-3 flex flex-wrap gap-2">
            <a href="/contact/" class="grad-btn rounded-full px-4 py-2 text-xs font-bold text-white sm:px-5 sm:py-2.5 sm:text-sm">Send your requirement</a>
            <a href="/pricing/" class="rounded-full border border-ink/15 px-4 py-2 text-xs font-semibold text-ink transition hover:border-indigo-500 sm:px-5 sm:py-2.5 sm:text-sm">How we price</a>
          </div>
        </div>

{faq_block(p['faqs'])}

        <h2 class="mt-9 font-display text-sm font-extrabold uppercase tracking-wide text-ink-muted sm:text-base">Read next</h2>
        <div class="mt-3 grid gap-3 sm:grid-cols-3">
{read_next}
        </div>

        <p class="mt-7 text-[11px] text-ink-muted/80">
          <a href="/blog/" class="font-semibold text-indigo-700 underline">All articles</a> ·
          <a href="/services/" class="font-semibold text-indigo-700 underline">Services</a> ·
          <a href="/locations/" class="font-semibold text-indigo-700 underline">Locations</a>
        </p>
      </div>
    </article>
"""


def index_page(posts):
    cards = "\n".join(
        f"""          <a href="/blog/{p['slug']}/" class="group flex flex-col rounded-2xl border border-ink/10 bg-white p-4 transition hover:-translate-y-0.5 hover:border-indigo-400/60 hover:shadow-lg sm:p-5">
            <div class="flex items-center justify-between gap-2">
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">{p['category']}</p>
              <span class="rounded-full {'bg-indigo-600 px-2 py-0.5 text-white' if p['read']>=12 else 'text-ink-muted'} text-[10px] font-semibold">{'Deep dive · ' if p['read']>=12 else ''}{p['read']} min</span>
            </div>
            <p class="mt-1.5 font-display text-sm font-extrabold leading-snug text-ink sm:text-base">{p['h1']}</p>
            <p class="mt-1.5 flex-1 text-xs leading-relaxed text-ink-muted">{p['excerpt']}</p>
            <span class="mt-2 text-[11px] font-bold text-indigo-700">Read article →</span>
          </a>"""
        for p in posts
    )
    return f"""    <section class="relative overflow-hidden bg-navy-900 py-12 text-white sm:py-16 lg:py-20">
      <picture><source srcset="/library/bg/hero-navy.webp" type="image/webp" /><img src="/library/bg/hero-navy.jpg" alt="" width="1200" height="659" loading="lazy" decoding="async" class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25" /></picture>
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-900/60 via-navy-900/40 to-navy-900"></div>
      <div class="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p class="text-[10px] font-bold uppercase tracking-widest text-cyan-400 sm:text-xs">Notes from the studio</p>
        <h1 class="mt-2 max-w-3xl font-display text-2xl font-extrabold tracking-tight sm:mt-3 sm:text-5xl">Practical writing, no jargon.</h1>
        <p class="mt-2.5 max-w-2xl text-xs leading-relaxed text-slate-300 sm:mt-4 sm:text-base">
          What we have learned building software for schools, shops, societies and founders in Bareilly district — the numbers, the failure modes and the boring fixes that actually work.
        </p>
      </div>
    </section>

    <section class="bg-paper-100 py-10 text-ink sm:py-14 lg:py-20">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="grid gap-3.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
{cards}
        </div>
        <div class="mt-8 rounded-2xl border border-ink/10 bg-white p-5 sm:p-6">
          <h2 class="font-display text-base font-extrabold sm:text-lg">Have a question we have not written about?</h2>
          <p class="mt-1.5 text-xs leading-relaxed text-ink-muted sm:text-sm">Send it on WhatsApp. If it is a good one, it becomes the next article — and you get the answer first.</p>
          <a href="https://wa.me/917900364241?text=Hi%20DKSFQ%20Tech%2C%20I%20have%20a%20question." target="_blank" rel="noopener noreferrer" class="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 sm:text-sm">Ask on WhatsApp →</a>
        </div>
      </div>
    </section>
"""


def main():
    generated = []

    for i, p in enumerate(POSTS):
        others = POSTS[i + 1:] + POSTS[:i]
        open(os.path.join(SRC, "pages", f"blog-{p['slug']}.html"), "w", encoding="utf-8").write(post_page(p, others))
        generated.append({
            "out": f"blog/{p['slug']}/index.html",
            "body": f"blog-{p['slug']}.html",
            "title": p["title"] + " | DKSFQ Tech",
            "description": p["description"],
            "canonical": f"/blog/{p['slug']}/",
            "og_type": "article",
            "footer": "full",
            "robots": "index, follow, max-image-preview:large",
            "breadcrumb": [
                {"name": "Home", "url": "/"},
                {"name": "Blog", "url": "/blog/"},
                {"name": p["title"], "url": f"/blog/{p['slug']}/"},
            ],
            "schema": [
                {
                    "@type": "BlogPosting",
                    "@id": f"/blog/{p['slug']}/#article",
                    "headline": p["title"][:110],
                    "description": p["description"],
                    "datePublished": p["date"],
                    "dateModified": p["date"],
                    "articleSection": p["category"],
                    "wordCount": len(" ".join(
                        [x for s in p["sections"] for x in (s.get("paras", []) + s.get("list", []))]
                    ).split()),
                    "author": {"@id": "#organization"},
                    "publisher": {"@id": "#organization"},
                    "isPartOf": {"@id": "#website"},
                    "mainEntityOfPage": {"@id": f"/blog/{p['slug']}/#webpage"},
                    "inLanguage": "en-IN",
                    "url": BASE + f"/blog/{p['slug']}/",
                },
                {
                    "@type": "FAQPage",
                    "@id": f"/blog/{p['slug']}/#faq",
                    "mainEntity": [
                        {"@type": "Question", "name": f["q"],
                         "acceptedAnswer": {"@type": "Answer", "text": f["a"]}}
                        for f in p["faqs"]
                    ],
                },
                {
                    "@type": "WebPage",
                    "@id": f"/blog/{p['slug']}/#webpage",
                    "url": f"/blog/{p['slug']}/",
                    "name": p["title"],
                    "isPartOf": {"@id": "#website"},
                    "inLanguage": "en-IN",
                },
            ],
        })

    open(os.path.join(SRC, "pages", "blog-index.html"), "w", encoding="utf-8").write(index_page(POSTS))
    generated.append({
        "out": "blog/index.html",
        "body": "blog-index.html",
        "title": "Blog — Software, Websites & Local SEO for Indian Business | DKSFQ",
        "description": "Practical articles on school ERP costs, kirana billing software, website speed, WhatsApp automation, society gate security and local SEO — written by the team at DKSFQ Tech, Sirauli.",
        "canonical": "/blog/",
        "footer": "full",
        "robots": "index, follow, max-image-preview:large",
        "breadcrumb": [{"name": "Home", "url": "/"}, {"name": "Blog", "url": "/blog/"}],
        "schema": [
            {"@type": "Blog", "@id": "/blog/#blog", "name": "DKSFQ Tech blog",
             "url": BASE + "/blog/", "publisher": {"@id": "#organization"},
             "inLanguage": "en-IN",
             "blogPost": [
                 {"@type": "BlogPosting", "headline": p["title"], "url": BASE + f"/blog/{p['slug']}/",
                  "datePublished": p["date"], "description": p["description"]}
                 for p in POSTS
             ]},
            {"@type": "CollectionPage", "@id": "/blog/#webpage", "url": "/blog/",
             "name": "DKSFQ Tech blog", "isPartOf": {"@id": "#website"}, "inLanguage": "en-IN"},
        ],
    })

    out = os.path.join(SRC, "data", "pages.blog.json")
    json.dump({"pages": generated}, open(out, "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    print(f"generated {len(generated)} blog pages → src/data/pages.blog.json")


if __name__ == "__main__":
    main()
