#!/usr/bin/env python3
"""Automatic home-hero picks for Secret Builders Society. No AI tokens, nobody has to choose.

Runs daily in GitHub Actions (.github/workflows/hero.yml). Reads the catalogue snapshot
(src/data/shopify-products.json) and writes src/data/hero-slides.json + cut-out photos in
public/images/hero/auto/. The site (src/commerce/hero.server.ts) joins the picks with live
prices and drops anything closed, sold out or out of season at request time.

PRE-ORDERS  6 ranked picks; the site shows the first 3 still open, so when one closes the next
            steps in by itself. Score = popular IP + price band + closing soon + newly listed.
            One per series, at least one mecha, adult-style figures never. A pick stays at most
            MAX_DAYS so the hero keeps changing. Shopify tag `hero-pin` puts a product first,
            `hero-skip` keeps it out.
SEASON      scripts/hero/calendar.py. A "sale" event only shows products that really have a
            compare-at price in Shopify; this script never invents a discount.
PHOTOS      The whole product must be in the photo. Anything touching the photo edge (a cropped
            head or arm) is rejected and the next photo / next product is tried.
"""
import datetime as dt
import hashlib
import io
import json
import re
import sys
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
from calendar_rules import events_for  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT_JSON = ROOT / "src/data/hero-slides.json"
IMG_DIR = ROOT / "public/images/hero/auto"
CFG = json.loads((Path(__file__).parent / "config.json").read_text())
TODAY = dt.datetime.now(ZoneInfo("America/Vancouver")).date()
N_PRE, MAX_DAYS = 6, 7
MAX_W, MAX_H = 1100, 1000

_session = None


def cutout(img: Image.Image) -> Image.Image:
    global _session
    from rembg import new_session, remove

    if _session is None:
        _session = new_session(CFG["model"])
    return remove(img.convert("RGB"), session=_session)


def fetch(url: str) -> Image.Image:
    if url.startswith("/"):
        return Image.open(ROOT / "public" / url.lstrip("/"))
    if "cdn.shopify.com" in url:
        url += ("&" if "?" in url else "?") + "width=1600"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 SBS-hero"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return Image.open(io.BytesIO(r.read()))


def largest_piece(mask) -> int:
    """Size in pixels of the biggest connected area."""
    seen, best = np.zeros_like(mask), 0
    for y0, x0 in zip(*np.where(mask)):
        if seen[y0, x0]:
            continue
        stack, n = [(y0, x0)], 0
        seen[y0, x0] = True
        while stack:
            y, x = stack.pop()
            n += 1
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < mask.shape[0] and 0 <= xx < mask.shape[1] and mask[yy, xx] and not seen[yy, xx]:
                    seen[yy, xx] = True
                    stack.append((yy, xx))
        best = max(best, n)
    return best


def check(im: Image.Image):
    """Why this cut-out can't be used, or None."""
    a = np.asarray(im)[:, :, 3] > 110
    h, w = a.shape
    cover = a.mean()
    if cover < 0.05:
        return "nothing found"
    if cover > 0.82:
        return "no background removed"
    e = max(2, round(min(h, w) * 0.006))
    if a[:e].any(0).mean() > 0.015:
        return "cropped at the top"
    if a[:, :e].any(1).mean() > 0.06 or a[:, -e:].any(1).mean() > 0.06:
        return "cropped at the side"
    if a[-e:].any(0).mean() > 0.06:
        return "cropped at the bottom"
    ys, xs = np.where(a)
    if min(np.ptp(xs), np.ptp(ys)) < 260:
        return "too small"
    ratio = np.ptp(xs) / np.ptp(ys)
    if ratio > 2.4 or ratio < 0.28:
        return "awkward shape"
    # Box + loose parts, text captions, four photos in one: not one clean product
    lab = np.asarray(im.getchannel("A").resize((200, max(1, round(200 * h / w))))) > 110
    if largest_piece(lab) / max(1, lab.sum()) < 0.88:
        return "several separate pieces"
    return None


def backdrop(img: Image.Image) -> str:
    """Slide colour taken from the photo's own background (grey/white ones get a brand colour)."""
    import colorsys

    s = np.asarray(img.convert("RGB").resize((60, 60)), dtype=float) / 255
    edge = np.concatenate([s[0], s[-1], s[:, 0], s[:, -1]])
    r, g, b = np.median(edge, axis=0)
    hue, light, sat = colorsys.rgb_to_hls(r, g, b)
    if sat < 0.09 or light > 0.93 or light < 0.06:
        key = int(hashlib.md5(s.tobytes()).hexdigest(), 16)
        return CFG["backdrops"][key % len(CFG["backdrops"])]
    r, g, b = colorsys.hls_to_rgb(hue, 0.25, min(0.6, max(0.34, sat)))
    return "#%02x%02x%02x" % tuple(round(v * 255) for v in (r, g, b))


def photo_for(p, tries=4):
    """-> {'img','w','h','bg'} for the first usable photo of a product, or None. Cached by URL."""
    for url in list(dict.fromkeys(p["images"] or [p["image"]]))[:tries]:
        key = hashlib.md5(url.split("?")[0].encode()).hexdigest()[:12]
        if key in CACHE:
            hit = CACHE[key]
            if hit.get("img") and (ROOT / "public" / hit["img"].lstrip("/")).exists():
                return hit
            if hit.get("bad"):
                continue
        try:
            src = fetch(url)
            src.thumbnail((1600, 1600))
            cut = cutout(src)
        except Exception as exc:  # noqa: BLE001 - one bad photo must not stop the run
            print("   photo failed", p["sku"], type(exc).__name__, exc)
            continue
        bad = check(cut)
        if bad:
            print("   photo rejected", p["sku"], bad)
            CACHE[key] = {"bad": bad}
            continue
        cut = cut.crop(cut.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox())
        cut.thumbnail((MAX_W, MAX_H), Image.LANCZOS)
        name = re.sub(r"[^a-z0-9]+", "-", clean_title(p["title"]).lower()).strip("-")[:50].strip("-")
        path = IMG_DIR / f"{name}-{key[:6]}.webp"
        path.parent.mkdir(parents=True, exist_ok=True)
        cut.save(path, "WEBP", quality=86, method=6)
        CACHE[key] = {"img": "/" + str(path.relative_to(ROOT / "public")), "w": cut.width,
                      "h": cut.height, "bg": backdrop(src)}
        return CACHE[key]
    return None


def clean_title(t: str) -> str:
    t = re.sub(r"<[^>]*>|＜[^＞]*＞|\[[^\]]*\]|【[^】]*】", " ", t)
    t = re.sub(r"\((?:re-?release|repeat|re-?run)[^)]*\)", " ", t, flags=re.I)
    t = re.sub(r"\(([^)]*anniversary[^)]*)\)", " ", t, flags=re.I)
    t = re.sub(r"\((?![^)]*ver)[^)]*\)\s*$", " ", t, flags=re.I)  # "(One Piece -Elbaph Arc- 3)"
    t = re.sub(r"\s+-\s*(.+?)-?\s*$", r": \1", t)
    return re.sub(r"\s+", " ", t).strip(" -:") or t


def text(p):
    return f"{p['title']} {p.get('series') or ''} {p.get('franchise') or ''}"


def blocked(p):
    return bool(re.search(CFG["block"], text(p) + " " + (p.get("description") or "")[:400], re.I))


def ip_weight(p):
    t = text(p)
    return max([w for pat, w in CFG["popular"] if re.search(pat, t, re.I)] or [0])


def ip_key(p):
    t = text(p)
    for pat, _ in CFG["popular"]:
        if re.search(pat, t, re.I):
            return pat
    return p.get("series") or p["title"]


def deadline(p):
    m = re.search(r"Pre-order closes: (\d{4}-\d{2}-\d{2})", p.get("description") or "")
    v = p.get("preorderDeadline") or (m and m[1])
    try:
        return dt.date.fromisoformat(v) if v else None
    except ValueError:
        return None


def score_pre(p):
    d = deadline(p)
    left = (d - TODAY).days if d else 30
    s = ip_weight(p) * 10
    s += 14 if 60 <= p["price"] <= 320 else 0 if p["price"] < 60 else -25
    s -= 25 if re.search(CFG["weak"], p["title"], re.I) else 0
    s += 12 if 2 <= left <= 10 else 5 if left <= 21 else 0
    try:
        age = (TODAY - dt.date.fromisoformat(p["createdAt"][:10])).days
        s += 10 if age <= 4 else 5 if age <= 10 else 0
    except (TypeError, ValueError):
        pass
    return s


def pick_preorders(products, old):
    shown = {h["sku"]: h for h in old.get("history", [])}
    pool = [p for p in products if p["status"] == "preorder" and p.get("sku") and not p.get("heroSkip")
            and not blocked(p) and (deadline(p) or TODAY + dt.timedelta(9)) >= TODAY]
    by_sku = {p["sku"]: p for p in pool}
    out, keys = [], set()

    def add(p, why):
        if len(out) >= N_PRE or any(x["sku"] == p["sku"] for x in out) or ip_key(p) in keys:
            return
        ph = photo_for(p)
        if not ph:
            return
        first = shown.get(p["sku"], {}).get("first", TODAY.isoformat())
        keys.add(ip_key(p))
        d = deadline(p)
        out.append({"sku": p["sku"], "title": CFG["titles"].get(p["sku"]) or clean_title(p["title"]),
                    "closes": d.isoformat() if d else None, "first": first, "why": why, **ph})

    for p in pool:
        if p.get("heroPin"):
            add(p, "pinned in Shopify")
    for sku in CFG["pins"]:
        if sku in by_sku:
            add(by_sku[sku], "pinned")
    fresh = lambda p: (TODAY - dt.date.fromisoformat(shown[p["sku"]]["first"])).days < MAX_DAYS  # noqa: E731
    ranked = sorted(pool, key=score_pre, reverse=True)
    new = [p for p in ranked if p["sku"] not in shown]
    # Still inside its week on the hero -> keep its place. (Back-ups that were never in the top 3 don't age.)
    for e in old.get("preorders", [])[:3]:
        p = by_sku.get(e["sku"])
        if p and p["sku"] in shown and fresh(p):
            add(p, "this week's pick")
    mecha = lambda p: re.search(CFG["mecha"], text(p), re.I)  # noqa: E731
    if not any(mecha(by_sku[x["sku"]]) for x in out[:3]):
        for p in [p for p in new if mecha(p)][:12]:
            n = len(out)
            add(p, "mecha slot")
            if len(out) > n:
                break
    for p in new[:60]:
        add(p, f"score {score_pre(p)}")
    for p in ranked[:60]:  # everything popular was already shown: start over
        add(p, "repeat")
    # only the three on screen start their week
    for x in out[:3]:
        shown.setdefault(x["sku"], {"sku": x["sku"], "first": TODAY.isoformat()})
    old["history"] = [h for h in shown.values()
                      if (TODAY - dt.date.fromisoformat(h["first"])).days <= 60]
    return out


def pick_event(ev, products):
    cats = {"Figures", "Model Kits", "Plush", "Character Goods"}
    pool = [p for p in products if p["status"] == "available" and p.get("sku") and not p.get("heroSkip")
            and p["category"] in cats and not blocked(p)
            and not re.search(r"Pack of|Sealed Case", p["title"])
            and p.get("subcategory") != "Kit Accessories"]
    if ev["mode"] == "sale":
        pool = [p for p in pool if p.get("compareAtPrice") and p["compareAtPrice"] > p["price"]]
    if ev.get("match"):
        pool = [p for p in pool if re.search(ev["match"], text(p) + " " + (p.get("grade") or ""), re.I)]
    if ev.get("max_price"):
        pool = [p for p in pool if p["price"] <= ev["max_price"]]
    week = f"{TODAY.isocalendar().year}{TODAY.isocalendar().week}"

    def rank(p):
        off = 1 - p["price"] / p["compareAtPrice"] if p.get("compareAtPrice") else 0
        jitter = int(hashlib.md5((week + p["sku"]).encode()).hexdigest(), 16) % 12
        weak = 25 if re.search(CFG["weak"], p["title"], re.I) else 0
        return ip_weight(p) * 2 - weak + off * 60 + min(p["price"], 120) / 6 + jitter

    out, keys = [], {}
    for p in sorted(pool, key=rank, reverse=True)[:30]:
        k = ip_key(p)
        if keys.get(k, 0) >= (1 if not ev.get("match") else 3):
            continue
        ph = photo_for(p)
        if not ph:
            continue
        keys[k] = keys.get(k, 0) + 1
        out.append({"sku": p["sku"], "title": clean_title(p["title"]), **ph})
        if len(out) == 4:
            break
    return out


def main():
    global CACHE
    products = json.loads((ROOT / "src/data/shopify-products.json").read_text())["products"]
    try:
        old = json.loads(OUT_JSON.read_text())
    except FileNotFoundError:
        old = {}
    CACHE = old.get("photos", {})
    pre = pick_preorders(products, old)
    events = []
    for ev in events_for(TODAY, ahead=3):
        items = pick_event(ev, products)
        if items:
            events.append({k: ev[k] for k in ("id", "start", "end", "mode", "eyebrow", "title", "body",
                                              "cta", "query")} | {"items": items})
    if len(pre) < 3:
        print(f"::warning::only {len(pre)} pre-order slides")
    if not pre and old.get("preorders"):
        sys.exit("No pre-order picks at all - keeping the last hero, check the catalogue feed")
    used = {x["img"] for x in pre} | {i["img"] for e in events for i in e["items"]}
    photos = {k: v for k, v in CACHE.items() if v.get("bad") or v.get("img") in used}
    for f in IMG_DIR.glob("*.webp"):
        if "/" + str(f.relative_to(ROOT / "public")) not in used:
            f.unlink()
    out = {"preorders": pre, "events": events, "history": old.get("history", []), "photos": photos}
    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print("PRE-ORDERS"), [print(f"  {i + 1}. {x['title']} | closes {x['closes']} | {x['why']}") for i, x in enumerate(pre)]
    print("SEASON"), [print(f"  {e['id']} {e['start']}..{e['end']}: " + ", ".join(i["title"] for i in e["items"])) for e in events]


CACHE: dict = {}
if __name__ == "__main__":
    main()
