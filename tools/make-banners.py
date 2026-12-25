#!/usr/bin/env python3
"""Generate the DKSFQ Tech banner family (SVG -> PNG) from the traced logo paths.

Run:  /tmp/venv/bin/python tools/make-banners.py
Needs: resvg-py, fonttools (only for measuring text), converted .ttf copies of the
site fonts in /tmp/fonts, and /tmp/logo/polys2.json (the traced logo contours).
"""
import json, os, resvg_py
from fontTools.ttLib import TTFont

POLY = json.load(open('/tmp/logo/polys2.json'))
FONT_DIR = '/tmp/fonts2'
OUT = 'docs/brand'
os.makedirs(OUT, exist_ok=True)

# ---------- typography ----------
_cache = {}
def measure(ttf, size, text, track=0):
    if ttf not in _cache:
        f = TTFont(os.path.join(FONT_DIR, ttf))
        _cache[ttf] = (f.getBestCmap(), f['hmtx'], f['head'].unitsPerEm)
    cmap, hmtx, upm = _cache[ttf]
    w = 0
    for ch in text:
        g = cmap.get(ord(ch))
        if g is None: continue
        w += hmtx[g][0]
    return w / upm * size + track * max(0, len(text) - 1)

# the site fonts, re-named per weight so resvg picks the right face every time
DISPLAY = 'DKDisplayBlack'   # Manrope 800
SANS_M  = 'DKSansMedium'     # DM Sans 500
SANS_R  = 'DKSansRegular'    # DM Sans 400

# ---------- logo ----------
def d(pts): return "M " + " ".join(f"{x} {y}" for x, y in pts) + " Z"
MARK_DEFS = ('<defs>'
  '<linearGradient id="s" gradientUnits="userSpaceOnUse" x1="278" y1="180" x2="278" y2="617">'
  '<stop offset="0" stop-color="#1078fc"/><stop offset="1" stop-color="#08b2fd"/></linearGradient>'
  '<linearGradient id="w" gradientUnits="userSpaceOnUse" x1="278" y1="744" x2="278" y2="982">'
  '<stop offset="0" stop-color="#fda71a"/><stop offset="1" stop-color="#fd8e02"/></linearGradient>'
  '</defs>')
MARK_FILL = {'S0': '#0c65fc', 'S1': 'url(#s)', 'O': 'url(#w)', 'W': '#fdfdfd'}

def mark(x, y, h, opacity=1.0):
    mb = (278, 180, 1060, 1005)          # artwork bbox inside the 1254 canvas
    vw, vh = mb[2] - mb[0], mb[3] - mb[1]
    w = h * vw / vh
    paths = "".join(f'<path fill="{MARK_FILL[k]}" d="{d(POLY[k]["poly"])}"/>' for k in ('S0','S1','O','W'))
    return (f'<svg x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" '
            f'viewBox="{mb[0]} {mb[1]} {vw} {vh}" opacity="{opacity}">{MARK_DEFS}{paths}</svg>')

# ---------- content block (origin = centre) ----------
EYEBROW = "CUSTOM SOFTWARE  ·  WEBSITES  ·  SCHOOL ERP  ·  SHOP OS"
WORD    = "DKSFQ Tech"
TAG     = "Your Requirement. Your System. Your Control."
CONTACT = "Sirauli, Bareilly 243303  ·  +91 79003 64241  ·  dksfq.superfastquiz.in"

def content_metrics():
    ey = measure('dm-sans-latin-500-normal-r.ttf', 26, EYEBROW, 3.0)
    wd = measure('manrope-latin-800-normal-r.ttf', 92, WORD)
    tg = measure('dm-sans-latin-500-normal-r.ttf', 36, TAG)
    ct = measure('dm-sans-latin-400-normal-r.ttf', 25, CONTACT)
    lock = MARK_H * 782 / 824 + 26 + wd
    return max(ey, lock, tg, ct), 302.0

MARK_H = 104
def content(fg='#ffffff'):
    """Drawn in a box centred on (0,0); caller scales/translates."""
    out = []
    out.append(f'<text x="0" y="-150" text-anchor="middle" font-family="{SANS_M}" font-size="26" '
               f'letter-spacing="3" fill="#22d3ee">{EYEBROW}</text>')
    wd = measure('manrope-latin-800-normal-r.ttf', 92, WORD)
    mw = MARK_H * 782 / 824
    lock = mw + 26 + wd
    x0 = -lock / 2
    out.append(mark(x0, -52 - MARK_H / 2, MARK_H))
    out.append(f'<text x="{x0 + mw + 26:.1f}" y="-22" font-family="{DISPLAY}" font-size="92" '
               f'fill="{fg}">{WORD}</text>')
    out.append(f'<text x="0" y="58" text-anchor="middle" font-family="{SANS_M}" font-size="36" '
               f'fill="#c7d2e0">{TAG}</text>')
    out.append(f'<text x="0" y="126" text-anchor="middle" font-family="{SANS_R}" font-size="25" '
               f'fill="#8fa2bb">{CONTACT}</text>')
    return "".join(out)

def backdrop(W, H, grid=True):
    g = []
    g.append(f'<rect width="{W}" height="{H}" fill="#050b1a"/>')
    g.append('<defs>'
      f'<radialGradient id="g1" cx="{W*0.80:.0f}" cy="{H*0.12:.0f}" r="{max(W,H)*0.62:.0f}" gradientUnits="userSpaceOnUse">'
      '<stop offset="0" stop-color="#0c65fc" stop-opacity="0.30"/><stop offset="0.55" stop-color="#0c65fc" stop-opacity="0.07"/>'
      '<stop offset="1" stop-color="#0c65fc" stop-opacity="0"/></radialGradient>'
      f'<radialGradient id="g2" cx="{W*0.10:.0f}" cy="{H*1.02:.0f}" r="{max(W,H)*0.55:.0f}" gradientUnits="userSpaceOnUse">'
      '<stop offset="0" stop-color="#22d3ee" stop-opacity="0.18"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>'
      '</defs>')
    g.append(f'<rect width="{W}" height="{H}" fill="url(#g1)"/>')
    g.append(f'<rect width="{W}" height="{H}" fill="url(#g2)"/>')
    if grid:
        lines = [f'<path stroke="#ffffff" stroke-opacity="0.035" stroke-width="1" d="']
        step = max(48, W // 40)
        for x in range(0, W + step, step): lines.append(f'M{x}.5 0V{H}')
        for y in range(0, H + step, step): lines.append(f'M0 {y}.5H{W}')
        lines.append('"/>')
        g.append("".join(lines))
    return "".join(g)

def banner(W, H, safe=None, scale_hint=None):
    cw, ch = content_metrics()
    sw, sh = safe or (W * 0.86, H * 0.80)
    s = min(sw / cw, sh / ch) * 0.94
    if scale_hint: s = min(s, scale_hint)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
            + backdrop(W, H)
            + f'<rect x="0" y="0" width="{W}" height="6" fill="#a3e635" opacity="0.9"/>'
            + f'<g transform="translate({W/2:.1f},{H/2:.1f}) scale({s:.4f})">' + content() + '</g>'
            + '</svg>')

def watermark(x, y, h, opacity):
    mb=(278,180,1060,1005); vw,vh=mb[2]-mb[0],mb[3]-mb[1]
    w=h*vw/vh
    paths="".join(f'<path fill="#ffffff" d="{d(POLY[k]["poly"])}"/>' for k in ('S0','S1','O','W'))
    return (f'<svg x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" '
            f'viewBox="{mb[0]} {mb[1]} {vw} {vh}" opacity="{opacity}">{paths}</svg>')

def hero_bg(W, H):
    # text-free website background: same language, calmer, big watermark mark
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
            + backdrop(W, H)
            + watermark(W * 0.62, -H * 0.14, H * 1.28, 0.05)
            + f'<rect width="{W}" height="{H}" fill="url(#g2)" opacity="0.55"/>'
            + '</svg>')

TARGETS = {
  'youtube-2560x1440':   (2560, 1440, (1546, 423)),   # YouTube channel art safe area
  'linkedin-1584x396':   (1584, 396,  (1440, 300)),
  'x-header-1500x500':   (1500, 500,  (1360, 420)),
  'facebook-1640x624':   (1640, 624,  ( 640, 360)),   # mobile crop is the binding constraint
}
if __name__ == '__main__':
    files = []
    for name, (W, H, safe) in TARGETS.items():
        svg = banner(W, H, safe)
        png = bytes(resvg_py.svg_to_bytes(svg_string=svg, width=W, height=H, font_dirs=[FONT_DIR]))
        p = f'{OUT}/{name}.png'; open(p, 'wb').write(png)
        print('wrote', p, len(png), 'bytes'); files.append(p)
    cw, ch = content_metrics()
    print('\nfit check (content must stay inside the safe area):')
    for name, (W, H, safe) in TARGETS.items():
        sc = min(safe[0] / cw, safe[1] / ch) * 0.94
        ok = 'OK' if cw * sc <= safe[0] and ch * sc <= safe[1] else 'OVERFLOW'
        print(f'  {name:22s} scale {sc:.3f}  {cw*sc:5.0f}x{ch*sc:3.0f} in {safe[0]}x{safe[1]}  {ok}')

    for name, (W, H) in {'hero-bg-1920x900': (1920, 900)}.items():
        svg = hero_bg(W, H)
        png = bytes(resvg_py.svg_to_bytes(svg_string=svg, width=W, height=H))
        p = f'{OUT}/{name}.png'; open(p, 'wb').write(png)
        print('wrote', p, len(png), 'bytes'); files.append(p)
