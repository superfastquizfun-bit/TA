#!/usr/bin/env python3
"""
Builds dist/ — the ONLY directory Cloudflare Pages should serve.

Everything that is public goes in; everything that is source, tooling or
internal strategy stays out. Run after `npm run build`.

    npm run deploy      # build + publish
    python3 src/publish.py

Why this exists: if Pages serves the repo root, then /src/, /docs/ and
/tools/ become publicly fetchable URLs. They contain the build system,
the content sources and our commercial plans — none of that belongs on
the open web.
"""
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, "dist")

# never copied into dist/
EXCLUDE = {
    "functions",  # Cloudflare Pages Functions live at the repo root, not in the served tree
    "src", "docs", "tools", "node_modules", "dist", ".git", ".github",
    ".tmpnpm", ".venv", "__pycache__", ".arena", ".vscode", ".idea",
    "package.json", "package-lock.json", "README.md", "DEPLOY.md",
    ".gitignore", ".gitattributes", "yarn.lock", "pnpm-lock.yaml",
}

# long-cache fingerprint dirs are handled by _headers, not here
def include(name: str) -> bool:
    if name in EXCLUDE:
        return False
    if name.endswith((".md", ".pyc", ".log", ".zip", ".mjs", ".sh", ".bak", ".tmp")):
        # hand-off bundles and tooling must never reach the public site
        return False
        return False
    if name.startswith("."):
        # keep Cloudflare control files, drop editor/git cruft
        return name in {"_headers", "_redirects"}
    return True


def main():
    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(DIST)

    copied, skipped = [], []
    for name in sorted(os.listdir(ROOT)):
        src = os.path.join(ROOT, name)
        if not include(name):
            skipped.append(name)
            continue
        dst = os.path.join(DIST, name)
        if os.path.isdir(src):
            shutil.copytree(src, dst)
        else:
            shutil.copy2(src, dst)
        copied.append(name)

    # sanity gates — fail loudly instead of shipping a broken site
    required = ["index.html", "sitemap.xml", "robots.txt", "_headers", "_redirects", "manifest.json"]
    missing = [f for f in required if not os.path.exists(os.path.join(DIST, f))]
    if missing:
        raise SystemExit(f"publish aborted — missing from dist: {missing}")

    if os.path.isdir(os.path.join(DIST, "src")) or os.path.isdir(os.path.join(DIST, "docs")):
        raise SystemExit("publish aborted — source or docs leaked into dist")

    # secret gate — fail the deploy rather than publish anything sensitive
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import secret_scan
    findings = secret_scan.scan(DIST)
    if findings:
        for path, kind, detail in findings:
            print(f"  {kind:<16} {path}  ({detail})", file=sys.stderr)
        raise SystemExit("publish aborted — secret scan failed on dist/")

    total = sum(
        os.path.getsize(os.path.join(dp, f))
        for dp, _, fs in os.walk(DIST) for f in fs
    )
    print(f"dist/ ready — {len(copied)} entries, {total / 1024 / 1024:.2f} MB")
    print(f"  included: {', '.join(copied)}")
    print(f"  excluded: {', '.join(skipped)}")


if __name__ == "__main__":
    main()
