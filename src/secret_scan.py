#!/usr/bin/env python3
"""
Pre-publish secret gate.

Scans a directory for anything that must never reach a public repo or a live
site, and exits non-zero on a hit so the build fails instead of leaking.

    python3 src/secret_scan.py            # scan the repo (tracked files only)
    python3 src/secret_scan.py dist       # scan a build output directory
    npm run scan

What it blocks:
  * credential-looking strings (cloud keys, payment keys, tokens, private keys)
  * credential files (.env, *.pem, *.key, service-account*.json, .netrc)
  * source/tooling directories inside a publish directory (dist/)
"""
import os
import re
import subprocess
import sys

SKIP_DIRS = {".git", "node_modules", "__pycache__", ".venv", ".tmpnpm", ".arena"}

PATTERNS = {
    "AWS access key": r"AKIA[0-9A-Z]{16}",
    "Google API key": r"AIza[0-9A-Za-z\-_]{35}",
    "Stripe live key": r"(sk|rk)_live_[0-9a-zA-Z]{20,}",
    "Razorpay live key": r"rzp_live_[0-9a-zA-Z]{10,}",
    "GitHub token": r"gh[pousr]_[A-Za-z0-9]{36,}",
    "Slack token": r"xox[baprs]-[0-9A-Za-z-]{10,}",
    "Private key block": r"-----BEGIN (RSA |EC |OPENSSH |PGP |DSA )?PRIVATE KEY",
    "JWT": r"eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}",
    "Cloudflare token": r"(?i)cloudflare[_ -]?(api[_ -]?)?(token|key)\s*[:=]\s*[\"']?[A-Za-z0-9_\-]{30,}",
    "Hardcoded credential": r"(?i)\b(api[_-]?key|secret[_-]?key|access[_-]?token|auth[_-]?token|password|passwd)\b\s*[:=]\s*[\"'][^\"'\s]{8,}[\"']",
}

FORBIDDEN_NAME = re.compile(
    r"(^|/)(\.env(\..*)?|\.netrc|\.git-credentials|id_rsa|id_ed25519|"
    r"[^/]*\.pem|[^/]*\.key|[^/]*\.p12|[^/]*\.pfx|"
    r"credentials\.json|service-account[^/]*\.json|[^/]*secret[^/]*\.(json|ya?ml|txt))$",
    re.I,
)

PUBLISH_FORBIDDEN_DIRS = {"src", "docs", "tools", ".git", "node_modules", "__pycache__"}

BINARY_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".ico", ".woff2", ".woff",
              ".ttf", ".eot", ".mp4", ".pdf", ".zip"}


def repo_files():
    out = subprocess.run(["git", "ls-files"], capture_output=True, text=True).stdout
    return [f for f in out.split("\n") if f]


def walk_files(root):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            yield os.path.join(dirpath, name)


def scan(root=None):
    """Return a list of (path, kind, detail). Empty list == clean."""
    findings = []
    files = walk_files(root) if root else (f for f in repo_files())

    for f in files:
        rel = os.path.relpath(f, root).replace(os.sep, "/") if root else f.replace(os.sep, "/")

        if FORBIDDEN_NAME.search(rel):
            findings.append((rel, "forbidden file", "credential-like filename"))
            continue

        if root:
            head = rel.split("/")[0]
            if head in PUBLISH_FORBIDDEN_DIRS:
                findings.append((rel, "forbidden dir", f"'{head}/' must never be published"))
                continue

        if os.path.splitext(rel)[1].lower() in BINARY_EXT:
            continue

        try:
            with open(f, encoding="utf-8", errors="ignore") as fh:
                text = fh.read()
        except (OSError, UnicodeError):
            continue

        for label, pat in PATTERNS.items():
            for m in re.finditer(pat, text):
                snippet = m.group(0)
                masked = snippet[:6] + "…" + snippet[-4:] if len(snippet) > 12 else "…"
                findings.append((rel, label, masked))
                break  # one report per pattern per file is enough

    return findings


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else None
    scope = root or "repository (tracked files)"
    findings = scan(root)

    if not findings:
        print(f"secret scan: clean — {scope}")
        return 0

    print(f"secret scan: {len(findings)} problem(s) in {scope}\n", file=sys.stderr)
    for path, kind, detail in findings:
        print(f"  {kind:<16} {path}  ({detail})", file=sys.stderr)
    print("\nRefusing to continue. Remove or move the file, or add it to .gitignore.",
          file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
