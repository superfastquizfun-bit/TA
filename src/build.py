#!/usr/bin/env python3
"""
DKSFQ Tech — static site builder.

Source of truth : src/partials/*.html, src/pages/*.html, src/data/pages.json
Output          : repo-root html files + sitemap.xml

Why this exists: 38+ pages must share ONE header, ONE footer and ONE contact
number. We edit partials once and rebuild — no copy-paste drift.

Usage:  python3 src/build.py
"""

import json
import os
import re
import sys
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src")
PARTIALS = os.path.join(SRC, "partials")
PAGES = os.path.join(SRC, "pages")

with open(os.path.join(SRC, "data", "pages.json"), encoding="utf-8") as fh:
    DATA = json.load(fh)

SITE = DATA["site"]
BASE = SITE["url"].rstrip("/")
TODAY = date.today().isoformat()


def read(path):
    with open(path, encoding="utf-8") as fh:
        return fh.read()


HEAD = read(os.path.join(PARTIALS, "head.html"))
HEADER = read(os.path.join(PARTIALS, "header.html"))
FOOTERS = {
    "full": read(os.path.join(PARTIALS, "footer-full.html")),
    "slim": read(os.path.join(PARTIALS, "footer-slim.html")),
}


def abs_url(path):
    if path.startswith("http"):
        return path
    return BASE + path


# ---------------------------------------------------------------- schema graph
def shared_graph():
    a = SITE["address"]
    org_id = BASE + "/#organization"
    return [
        {
            "@type": "Organization",
            "@id": org_id,
            "name": "DKSFQ Tech",
            "url": BASE + "/",
            "logo": {
                "@type": "ImageObject",
                "url": BASE + "/library/icons/fbg.png",
                "width": 512,
                "height": 512,
            },
            "image": BASE + "/library/icons/dksfq_banner.png",
            "description": "Independent software studio building custom software, websites, School ERP, Shop OS and privacy-first systems. Based in Sirauli, Bareilly, Uttar Pradesh — serving clients across India.",
            "telephone": SITE["phone_e164"],
            "email": SITE["email"],
            "address": {
                "@type": "PostalAddress",
                "streetAddress": a["street"],
                "addressLocality": a["locality"],
                "addressRegion": a["region"],
                "postalCode": a["postal"],
                "addressCountry": a["country"],
            },
            "sameAs": [
                "https://t.me/dksfq",
                "https://wa.me/917900364241",
            ],
            "contactPoint": {
                "@type": "ContactPoint",
                "telephone": SITE["phone_e164"],
                "email": SITE["email"],
                "contactType": "customer support",
                "availableLanguage": ["en", "hi"],
                "areaServed": "IN",
            },
            "makesOffer": [
                {"@type": "Offer", "itemOffered": {"@type": "Service", "name": "Custom Software & Web Engineering"}},
                {"@type": "Offer", "itemOffered": {"@type": "SoftwareApplication", "name": "School ERP", "applicationCategory": "EducationalApplication"}},
                {"@type": "Offer", "itemOffered": {"@type": "SoftwareApplication", "name": "Shop OS", "applicationCategory": "BusinessApplication"}},
                {"@type": "Offer", "itemOffered": {"@type": "SoftwareApplication", "name": "EzuQori Browser", "applicationCategory": "UtilitiesApplication"}},
            ],
        },
        {
            "@type": "ProfessionalService",
            "@id": BASE + "/#localbusiness",
            "name": "DKSFQ Tech",
            "parentOrganization": {"@id": org_id},
            "url": BASE + "/",
            "image": BASE + "/library/icons/dksfq_banner.png",
            "telephone": SITE["phone_e164"],
            "email": SITE["email"],
            "priceRange": "₹₹",
            "currenciesAccepted": "INR",
            "paymentAccepted": "UPI, Bank Transfer, Cash",
            "address": {
                "@type": "PostalAddress",
                "streetAddress": a["street"],
                "addressLocality": a["locality"],
                "addressRegion": a["region"],
                "postalCode": a["postal"],
                "addressCountry": a["country"],
            },
            "geo": {"@type": "GeoCoordinates", "latitude": a["lat"], "longitude": a["lng"]},
            "areaServed": [{"@type": "City", "name": city} for city in SITE["area_served"]]
            + [{"@type": "Country", "name": "India"}],
            "openingHoursSpecification": {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                "opens": "10:00",
                "closes": "19:00",
            },
            "knowsLanguage": ["en", "hi"],
        },
        {
            "@type": "WebSite",
            "@id": BASE + "/#website",
            "url": BASE + "/",
            "name": "DKSFQ Tech",
            "inLanguage": "en-IN",
            "publisher": {"@id": org_id},
        },
    ]


def breadcrumb_html(items):
    if not items:
        return ""
    parts = []
    for i, item in enumerate(items):
        last = i == len(items) - 1
        if last:
            parts.append(
                f'<li aria-current="page" class="text-slate-300">{item["name"]}</li>'
            )
        else:
            parts.append(
                f'<li><a href="{item["url"]}" class="transition hover:text-cyan-300">{item["name"]}</a></li>'
            )
    sep = '<li aria-hidden="true" class="text-slate-600">/</li>'
    inner = sep.join(parts)
    return (
        '    <nav aria-label="Breadcrumb" class="border-b border-white/5 bg-navy-950/60">\n'
        '      <div class="mx-auto max-w-7xl px-4 py-2.5 sm:px-6 lg:px-8">\n'
        f'        <ol class="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 sm:text-xs">{inner}</ol>\n'
        "      </div>\n"
        "    </nav>\n"
    )


def breadcrumb_schema(items):
    if not items:
        return None
    return {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": i + 1,
                "name": item["name"],
                "item": abs_url(item["url"]),
            }
            for i, item in enumerate(items)
        ],
    }


def build_page(page):
    body = read(os.path.join(PAGES, page["body"]))

    graph = shared_graph() + page.get("schema", [])
    bc = breadcrumb_schema(page.get("breadcrumb"))
    if bc:
        graph.append(bc)

    schema_json = json.dumps(
        {"@context": "https://schema.org", "@graph": graph},
        ensure_ascii=False,
        indent=2,
    )

    scripts = page.get("scripts", [])
    page_scripts = "\n".join(
        f'  <script src="{s}" defer></script>' for s in scripts
    )

    html = HEAD
    html = html.replace("{{TITLE}}", page["title"])
    html = html.replace("{{DESCRIPTION}}", page["description"])
    html = html.replace("{{ROBOTS}}", page.get("robots", "index, follow"))
    html = html.replace("{{SITE_URL}}", BASE)
    html = html.replace("{{CANONICAL}}", page["canonical"])
    html = html.replace("{{OG_TYPE}}", page.get("og_type", "website"))
    html = html.replace("{{OG_TITLE}}", page.get("og_title", page["title"]))
    html = html.replace("{{OG_IMAGE}}", page.get("og_image", SITE["default_og_image"]))
    html = html.replace("{{PAGE_SCRIPTS}}", page_scripts)
    html = html.replace("{{SCHEMA_JSON}}", schema_json)
    html = html.replace("{{HEAD_EXTRA}}", page.get("head_extra", ""))

    html += HEADER
    html += breadcrumb_html(page.get("breadcrumb"))
    html += '  <main id="main">\n'
    html += body.rstrip() + "\n"
    html += "  </main>\n"
    html += FOOTERS[page.get("footer", "full")]
    html += "\n</body>\n</html>\n"

    out_path = os.path.join(ROOT, page["out"])
    os.makedirs(os.path.dirname(out_path) or ROOT, exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as fh:
        fh.write(html)

    leftover = re.findall(r"\{\{[A-Z_]+\}\}", html)
    if leftover:
        print(f"  ! unreplaced tokens in {page['out']}: {sorted(set(leftover))}")

    return page


def build_sitemap(built):
    urls = []
    for page in built:
        if "noindex" in page.get("robots", ""):
            continue
        prio = "0.3"
        if page["canonical"] == "/":
            prio = "1.0"
        elif page["canonical"].count("/") == 2:
            prio = "0.8"
        urls.append((page["canonical"], prio))

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for path, prio in urls:
        lines += [
            "  <url>",
            f"    <loc>{abs_url(path)}</loc>",
            f"    <lastmod>{TODAY}</lastmod>",
            "    <changefreq>weekly</changefreq>",
            f"    <priority>{prio}</priority>",
            "  </url>",
        ]
    lines.append("</urlset>")
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")
    return len(urls)


def main():
    built = []
    print("Building DKSFQ Tech site…")
    for page in DATA["pages"]:
        built.append(build_page(page))
        print(f"  ✓ {page['out']:<40} footer={page.get('footer','full'):<5} robots={page.get('robots','index, follow')}")
    n = build_sitemap(built)
    print(f"\n{len(built)} pages written · sitemap.xml with {n} indexable URLs")
    print("Done. Serve locally with: python3 -m http.server 8080")


if __name__ == "__main__":
    sys.exit(main())
