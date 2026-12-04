#!/usr/bin/env python3
"""由整理後的 data.json 產生商品內頁、網站地圖，以及內頁用的語言切換腳本。

不寫 docs/index.html，也不清掉 docs/price-tracker、法律頁或商品圖。
"""
import html
import json
import re
import shutil
from pathlib import Path

from affiliate_links import SHOP_REL, aff_url

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "docs"
SITE = "https://toocheepfordutch.github.io/cat-food-prices"
TIP_URL = "https://donate.stripe.com/14A28q0Hk2EweXg6pc1wY00"
LANG_JS = r"""
(function () {
  var KEY = "catfood.lang.v1";
  var HTML = { zh: "zh-Hant-TW", en: "en", nl: "nl" };
  function device() {
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i] || "").toLowerCase();
      if (code.indexOf("zh") === 0) return "zh";
      if (code.indexOf("nl") === 0) return "nl";
      if (code.indexOf("en") === 0) return "en";
    }
    return "en";
  }
  function current() {
    try {
      var saved = localStorage.getItem(KEY);
      if (saved === "zh" || saved === "en" || saved === "nl") return saved;
    } catch (e) {}
    return device();
  }
  function apply(lang) {
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    document.documentElement.lang = HTML[lang] || "en";
    document.querySelectorAll("[data-zh]").forEach(function (el) {
      el.textContent = el.getAttribute("data-" + lang) || el.getAttribute("data-zh") || "";
    });
    document.querySelectorAll("[data-eur]").forEach(function (el) {
      var digits = +(el.getAttribute("data-dec") || 2);
      var text = Number(el.getAttribute("data-eur")).toFixed(digits);
      if (lang === "nl") text = text.replace(".", ",");
      el.textContent = "€" + text;
    });
    document.querySelectorAll("[data-lang-btn]").forEach(function (btn) {
      var on = btn.getAttribute("data-lang-btn") === lang;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("[data-label-zh]").forEach(function (el) {
      el.setAttribute("data-label", el.getAttribute("data-label-" + lang) || el.getAttribute("data-label-zh") || "");
    });
    document.querySelectorAll("[data-title-zh]").forEach(function (el) {
      el.setAttribute("title", el.getAttribute("data-title-" + lang) || el.getAttribute("data-title-zh") || "");
    });
    document.querySelectorAll("[data-aria-zh]").forEach(function (el) {
      el.setAttribute("aria-label", el.getAttribute("data-aria-" + lang) || el.getAttribute("data-aria-zh") || "");
    });
  }
  document.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-lang-btn]");
    if (btn) apply(btn.getAttribute("data-lang-btn"));
  });
  apply(current());
})();
"""


def esc(value):
    return html.escape("" if value is None else str(value), quote=True)


_TRANSLATOR = None
_SHIP_UNCONFIRMED = re.compile(r"運費未核實|運費未知|運費未顯示|NL運費未知|不宣稱含運|免運門檻未顯示|未顯示金額|未測結帳")


def translator():
    global _TRANSLATOR
    if _TRANSLATOR is None:
        from build import Translator
        cfg = json.loads((ROOT / "web" / "i18n.json").read_text(encoding="utf-8"))
        _TRANSLATOR = Translator(cfg)
    return _TRANSLATOR


_HAN = re.compile(r"[\u3400-\u9fff]")
_BEST_CLAIM = re.compile(r"[，,]?\s*(?:仍為|為目前|為新的|皆為新的|皆仍為)[^；;。]*最佳價[^；;。]*")
_SPEC = {
    "NL 包裹 €6.99，€89 起免運（官方 shipping 頁）": (
        "NL parcel €6.99, free shipping from €89 (official shipping page)",
        "NL-pakket €6,99, gratis verzending vanaf €89 (officiële verzendpagina)",
    ),
    "依賣家而定": ("Depends on the seller", "Afhankelijk van de verkoper"),
    "bol.com（Plaza 賣家）": ("bol.com (Plaza seller)", "bol.com (Plaza-verkoper)"),
    "Plaza 賣家": ("Plaza seller", "Plaza-verkoper"),
}


def tr(site, lang, text):
    if text is None:
        return ""
    text = str(text)
    if lang == "zh":
        return text
    spec = _SPEC.get(text)
    if spec:
        return spec[0] if lang == "en" else spec[1]
    mapped = (site.get("i18n") or {}).get(lang, {}).get(text)
    if mapped and not _HAN.search(mapped):
        return mapped
    translated = translator().translate(text, lang)
    if translated and not _HAN.search(translated):
        return translated
    return mapped or text


def scrub_detail(detail, keep_claim):
    if not detail:
        return ""
    if keep_claim:
        return detail
    return _BEST_CLAIM.sub("", detail).strip("；; ")


def adjusted_history(product):
    """Drop daily lows that are only an unverified-shipping price, and set today to the displayed winner."""
    offers = [offer for offer in (product.get("offers") or []) if offer.get("in_stock") and not offer.get("carried") and offer.get("pb") is not None]
    confirmed = [offer for offer in offers if nl_confirmed(offer)]
    blocked = set()
    if confirmed:
        floor = min(offer["pb"] for offer in confirmed)
        groups = {}
        for offer in offers:
            groups.setdefault(round(offer["pb"], 4), []).append(offer)
        for price, group in groups.items():
            if price < floor - 1e-6 and all(not nl_confirmed(offer) for offer in group):
                blocked.add(price)
    rows = []
    for row in product.get("history") or []:
        if row.get("pb") is None:
            continue
        if confirmed and round(row["pb"], 4) in blocked:
            continue
        rows.append(dict(row))
    winner = choose_best(product) or {}
    if winner.get("pb") is not None and product.get("date"):
        point = {
            "date": product.get("date"),
            "pb": winner.get("pb"),
            "unit": winner.get("unit"),
            "per100g": winner.get("per100g"),
            "one_time_unit": winner.get("one_time_unit") if winner.get("autoship") else winner.get("unit"),
        }
        for index, row in enumerate(rows):
            if row.get("date") == product.get("date"):
                rows[index] = {**row, **point}
                break
        else:
            rows.append(point)
        rows.sort(key=lambda row: row.get("date") or "")
    return rows


def nl_confirmed(offer):
    if not offer or not offer.get("in_stock") or offer.get("carried"):
        return False
    if offer.get("status") != "verified" or not offer.get("verified"):
        return False
    blob = " ".join((offer.get("conditions") or []) + [tag.get("t") or "" for tag in (offer.get("tags") or [])])
    return _SHIP_UNCONFIRMED.search(blob) is None


def choose_best(product):
    offers = product.get("offers") or []
    confirmed = [offer for offer in offers if nl_confirmed(offer) and offer.get("pb") is not None]
    if confirmed:
        return min(confirmed, key=lambda offer: offer["pb"])
    fresh = [offer for offer in offers if offer.get("in_stock") and not offer.get("carried") and offer.get("pb") is not None]
    if fresh:
        return min(fresh, key=lambda offer: offer["pb"])
    return product.get("best") or {}


def tri_attrs(site, text):
    zh = "" if text is None else str(text)
    return f'data-zh="{esc(zh)}" data-en="{esc(tr(site, "en", zh))}" data-nl="{esc(tr(site, "nl", zh))}"'


def phrase(site, text):
    return f"<span {tri_attrs(site, text)}>{esc(text)}</span>"


def fixed(zh, en, nl):
    return f'<span data-zh="{esc(zh)}" data-en="{esc(en)}" data-nl="{esc(nl)}">{esc(zh)}</span>'


_EN_MONTHS = (
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
)
_NL_MONTHS = (
    "januari", "februari", "maart", "april", "mei", "juni",
    "juli", "augustus", "september", "oktober", "november", "december",
)


def _parse_ymd(value):
    match = re.fullmatch(r"(\d{4})-(\d{2})-(\d{2})", (value or "").strip())
    if not match:
        return None
    year, month, day = (int(match.group(i)) for i in range(1, 4))
    if not (1 <= month <= 12 and 1 <= day <= 31):
        return None
    return year, month, day


def localized_data_date(site):
    """資料日期依語言顯示。中文維持「2026年12月4日」；英文「4 December 2026」；荷蘭文「4 december 2026」。"""
    parts = _parse_ymd(site.get("updated"))
    zh = (site.get("updated_zh") or "").strip()
    if parts is None:
        parsed = re.fullmatch(r"(\d{4})年(\d{1,2})月(\d{1,2})日", zh)
        if parsed:
            year, month, day = (int(parsed.group(i)) for i in range(1, 4))
            if 1 <= month <= 12 and 1 <= day <= 31:
                parts = (year, month, day)
    if parts is None:
        return esc(zh or site.get("updated") or "")
    year, month, day = parts
    zh_text = zh or f"{year}年{month}月{day}日"
    en = f"{day} {_EN_MONTHS[month - 1]} {year}"
    nl = f"{day} {_NL_MONTHS[month - 1]} {year}"
    return fixed(zh_text, en, nl)


def money(value, base):
    if value is None:
        return "—"
    digits = 3 if base == "g" else 2
    text = f"{float(value):.{digits}f}"
    return f'<span data-eur="{text}" data-dec="{digits}">€{text}</span>'


def suffix(base):
    if base == "capsule":
        return fixed("粒", "capsule", "capsule")
    label = {"100g": "100g", "g": "g", "kg": "kg", "L": "L"}.get(base, base)
    return esc(label)


def unit_phrase(base):
    return {
        "100g": ("每 100 克", "per 100g", "per 100g"),
        "g": ("每克", "per gram", "per gram"),
        "kg": ("每公斤", "per kg", "per kg"),
        "L": ("每公升", "per litre", "per liter"),
        "capsule": ("每粒", "per capsule", "per capsule"),
    }.get(base, (base, base, base))


def ranked(offer):
    return nl_confirmed(offer)


def status_phrase(offer):
    status = offer.get("status") or ""
    if not offer.get("in_stock"):
        return ("缺貨", "Out of stock", "Uitverkocht")
    if "not_nl" in status:
        return ("不寄荷蘭", "Does not ship to the Netherlands", "Geen verzending naar Nederland")
    if nl_confirmed(offer):
        return ("可寄荷蘭，運費已核實", "Shipping to the Netherlands is verified", "Verzending naar Nederland is geverifieerd")
    return ("寄往荷蘭尚未核實", "Shipping to the Netherlands is not confirmed", "Verzending naar Nederland is niet bevestigd")


def category_phrase(category):
    return {
        "wet": ("濕食", "Wet food", "Natvoer"),
        "dry": ("乾飼料", "Dry food", "Droogvoer"),
        "litter": ("貓砂", "Cat litter", "Kattenbakvulling"),
        "care": ("保健", "Health care", "Verzorging"),
    }.get(category, (category, category, category))


def sort_offers(offers):
    def key(offer):
        price = offer.get("pb")
        return (0 if nl_confirmed(offer) else 1, price if price is not None else 9e9)
    return sorted(offers or [], key=key)


def one_time_next_to(product, best):
    if not best or not best.get("autoship"):
        return None
    chosen = None

    def consider(shop, url, price):
        nonlocal chosen
        if price is None or price <= (best.get("pb") or 0) + 1e-9:
            return
        if chosen is None or price < chosen["pb"]:
            chosen = {"shop": shop, "url": url, "pb": price}

    consider(best.get("shop"), best.get("url"), best.get("one_time_pb"))
    for offer in product.get("offers") or []:
        if not nl_confirmed(offer):
            continue
        consider(offer.get("shop"), offer.get("url"), offer.get("one_time_pb") if offer.get("autoship") else offer.get("pb"))
    return chosen


def level_stats(product, best):
    """90 天最低、最高、平均與水準，只用已核實可寄荷蘭的每日低點。"""
    import datetime as dt
    from build import price_level
    hist = adjusted_history(product)
    cur_date = product.get("date")
    cur = best.get("pb") if best else None
    if not cur_date or cur is None:
        return None
    level = price_level(hist, cur, cur_date)
    if not level or level.get("status") != "ok":
        return level
    start = (dt.date.fromisoformat(cur_date) - dt.timedelta(days=90)).isoformat()
    vals = [row["pb"] for row in hist if row.get("pb") is not None and start < row["date"] <= cur_date]
    level = dict(level)
    level["avg"] = round(sum(vals) / len(vals), 4) if vals else None
    return level


# 偏低線與偏高線差距在這個以內（濕食就是 €0.01/100g）時，兩端會擠成同一價。
LEVEL_FLAT_GAP = 0.01


def level_is_flat(level):
    if not isinstance(level, dict) or level.get("status") != "ok":
        return False
    try:
        p25 = float(level["p25"])
        p75 = float(level["p75"])
    except (KeyError, TypeError, ValueError):
        return False
    return p75 - p25 <= LEVEL_FLAT_GAP + 1e-9


def _band_at(pos):
    if pos < 1 / 3 - 1e-9:
        return "low"
    if pos < 2 / 3 - 1e-9:
        return "typical"
    return "high"


def level_position(level):
    """三段等寬：最低–p25、p25–p75、p75–最高。標記落在與水準文字相同的那一段。資料不足回傳 None。"""
    if not isinstance(level, dict) or level.get("status") != "ok":
        return None
    try:
        cur, p25, p75, lo, hi = (float(level[key]) for key in ("cur", "p25", "p75", "min", "max"))
    except (KeyError, TypeError, ValueError):
        return None

    def seg(value, start, end):
        if end > start:
            return min(1.0, max(0.0, (value - start) / (end - start)))
        return 0.5

    if cur <= p25:
        pos = seg(cur, lo, p25) / 3
    elif cur >= p75:
        pos = (2 + seg(cur, p75, hi)) / 3
    else:
        pos = (1 + seg(cur, p25, p75)) / 3
    pos = min(0.97, max(0.03, pos))
    named = level.get("level")
    if named in ("low", "typical", "high") and _band_at(pos) != named:
        pos = {"low": 1 / 6, "typical": 0.5, "high": 5 / 6}[named]
    return pos


def is_first_order(offer):
    return "首單" in ((offer or {}).get("basis") or "")


def drop_percent(product):
    try:
        number = float((product or {}).get("drop"))
    except (TypeError, ValueError):
        return 0
    if number <= 0:
        return 0
    return int(number + 0.5)


def first_order_html(offer, base):
    """報價本身是首單價，或另有新客首單價時，給一枚徽章。"""
    if not offer:
        return ""
    customer = offer.get("new_customer") if isinstance(offer.get("new_customer"), dict) else {}
    price = customer.get("pb")
    if price is None and not is_first_order(offer):
        return ""
    label = fixed("新客首單價", "New-customer price", "Prijs nieuwe klant")
    if price is None:
        return "<span class='badge first'>" + label + "</span>"
    return "<span class='badge first'>" + label + " " + money(price, base) + "/" + suffix(base) + "</span>"


def drop_badge_html(product):
    pct = drop_percent(product)
    if not pct:
        return ""
    zh = f"比近 30 天高點低 {pct}%"
    en = f"{pct}% below its 30-day high"
    nl = f"{pct}% lager dan hoogste prijs (30 dagen)"
    return (
        "<span class='badge drop' title=\"" + esc(zh) + "\""
        + f' data-title-zh="{esc(zh)}" data-title-en="{esc(en)}" data-title-nl="{esc(nl)}">'
        + fixed(f"降價 {pct}%", f"Down {pct}%", f"{pct}% gedaald")
        + "</span>"
    )


def gap_badge_html(site, product, best):
    note = price_vs_low(product, best)
    if note:
        kind = "above" if str(note[0]).startswith("比歷史") else "at"
        return f"<span class='badge {kind}'>{fixed(*note)}</span>"
    stored = product.get("badge") or {}
    text = stored.get("text") or ""
    if not text:
        return ""
    if stored.get("kind") == "above" or str(text).startswith("比歷史"):
        kind = "above"
    elif stored.get("kind") == "at_low":
        kind = "at"
    else:
        kind = ""
    return f"<span class='badge {kind}'>{phrase(site, text)}</span>"


def _money_text(value, base, lang):
    digits = 3 if base == "g" else 2
    text = f"{float(value):.{digits}f}"
    if lang == "nl":
        text = text.replace(".", ",")
    return "€" + text


def _unit_tail(base, lang):
    if base == "capsule":
        return "/粒" if lang == "zh" else "/capsule"
    return {"100g": "/100g", "g": "/g", "kg": "/kg", "L": "/L"}.get(base, "")


def level_bar_html(product, level):
    if level_is_flat(level):
        n = level.get("n")
        return (
            "<div class='level lv-stable'><div class='lv-top'>"
            "<b class='lv-tag'>" + fixed("價格穩定", "Price stable", "Prijs stabiel") + "</b>"
            + "<span class='lv-n'>" + fixed(f"依過去 {n} 天紀錄", f"Based on the last {n} days", f"Op basis van {n} dagen") + "</span>"
            + "</div></div>"
        )
    pos = level_position(level)
    if pos is None:
        return ""
    base = product.get("base")
    words = {"low": ("偏低", "Low", "Laag"), "typical": ("一般", "Typical", "Normaal"), "high": ("偏高", "High", "Hoog")}.get(level.get("level"))
    n = level.get("n")
    tails = {lang: _unit_tail(base, lang) for lang in ("zh", "en", "nl")}
    amounts = {
        lang: (
            _money_text(level.get("cur"), base, lang),
            _money_text(level.get("p25"), base, lang),
            _money_text(level.get("p75"), base, lang),
        )
        for lang in ("zh", "en", "nl")
    }
    word = words or ("", "", "")
    aria = {
        "zh": f"今日 {amounts['zh'][0]}{tails['zh']}，價格{word[0]}；偏低 ≤ {amounts['zh'][1]}，偏高 ≥ {amounts['zh'][2]}",
        "en": f"Today {amounts['en'][0]}{tails['en']}, price is {word[1]}; low ≤ {amounts['en'][1]}, high ≥ {amounts['en'][2]}",
        "nl": f"Vandaag {amounts['nl'][0]}{tails['nl']}, prijs is {word[2]}; laag ≤ {amounts['nl'][1]}, hoog ≥ {amounts['nl'][2]}",
    }
    word_html = f"<b class='lv-tag'>{fixed(*words)}</b>" if words else ""
    return (
        f"<div class='level lv-{esc(level.get('level') or 'typical')}'>"
        "<div class='lv-top'><span class='lv-h'>" + fixed("目前價格", "Price now", "Prijs nu") + "</span>"
        + word_html
        + "<span class='lv-n'>" + fixed(f"依過去 {n} 天紀錄", f"Based on the last {n} days", f"Op basis van {n} dagen") + "</span></div>"
        + "<div class='lv-bar' role='img'"
        + f" aria-label='{esc(aria['zh'])}' data-aria-zh='{esc(aria['zh'])}' data-aria-en='{esc(aria['en'])}' data-aria-nl='{esc(aria['nl'])}'>"
        + "<span class='s1'></span><span class='s2'></span><span class='s3'></span>"
        + f"<span class='lv-mark' style='left:{pos * 100:.1f}%'></span></div>"
        + "<div class='lv-scale'><span>" + fixed("偏低 ≤", "Low ≤", "Laag ≤") + " " + money(level.get("p25"), base) + "</span>"
        + "<span>" + fixed("一般", "Typical", "Normaal") + "</span>"
        + "<span>" + fixed("偏高 ≥", "High ≥", "Hoog ≥") + " " + money(level.get("p75"), base) + "</span></div></div>"
    )


def price_vs_low(product, best):
    prev = [row["pb"] for row in adjusted_history(product) if row.get("pb") is not None and row.get("date", "") < (product.get("date") or "9999")]
    if not prev or not best or best.get("pb") is None:
        return None
    low = min(prev)
    pct = round((best["pb"] / low - 1) * 100)
    if pct <= 0:
        return ("持平歷史低價", "Matches record low", "Gelijk aan laagste prijs ooit")
    return (f"比歷史低價高 {pct}%", f"{pct}% above the record low", f"{pct}% boven de laagste prijs")


def sparkline(history, base):
    points = [(item.get("date"), item.get("pb")) for item in history or [] if item.get("pb") is not None]
    if len(points) < 2:
        return ""
    values = [value for _, value in points]
    low, high = min(values), max(values)
    span = high - low or 1
    width, height = 640, 160
    coords = []
    for index, value in enumerate(values):
        x = 16 + (width - 32) * (index / (len(values) - 1))
        y = 16 + (height - 36) * (1 - (value - low) / span)
        coords.append(f"{x:.1f},{y:.1f}")
    last = points[-1][0]
    first = points[0][0]
    return (
        f'<svg viewBox="0 0 {width} {height}" role="img" class="spark">'
        f'<polyline fill="none" stroke="#cf442e" stroke-width="3" points="{" ".join(coords)}" />'
        f'<text x="16" y="{height - 8}" font-size="12" fill="#59413c">{esc(first)}</text>'
        f'<text x="{width - 16}" y="{height - 8}" font-size="12" fill="#59413c" text-anchor="end">{esc(last)}</text>'
        "</svg>"
    )


def history_table(site, product):
    rows = []
    for item in adjusted_history(product):
        if item.get("pb") is None:
            continue
        rows.append(
            "<tr><td>" + esc(item.get("date")) + "</td><td>" + money(item.get("pb"), product.get("base")) + "</td></tr>"
        )
    if not rows:
        return ""
    head = fixed("日期", "Date", "Datum") + "</th><th>" + fixed(*unit_phrase(product.get("base")))
    return (
        "<table><thead><tr><th>" + head + "</th></tr></thead><tbody>"
        + "".join(rows) + "</tbody></table>"
    )


def invite_url(site, portal):
    """返現標籤對到 cashback_invites 的邀請連結。名稱要完全一致，沒有就不另編網址。"""
    name = (portal or "").strip()
    if not name:
        return ""
    for item in site.get("cashback_invites") or []:
        if (item.get("name") or "").strip() != name:
            continue
        url = (item.get("url") or "").strip()
        if url:
            return url
    return ""


def cash_tag_html(site, tag):
    text = tag.get("t")
    if not text:
        return ""
    body = phrase(site, text)
    url = invite_url(site, tag.get("p")) if tag.get("k") == "cash" else ""
    if not url:
        return body
    portal = (tag.get("p") or "").strip()
    zh = f"經由站長邀請連結註冊 {portal}（另開新視窗）"
    en = f"Sign up for {portal} with the site owner's invite link (opens in a new window)"
    nl = f"Meld je aan bij {portal} via de uitnodigingslink van de beheerder (opent in nieuw venster)"
    return (
        "<a class='cash' href='" + esc(url) + "' target='_blank' rel='" + SHOP_REL + "'"
        + f' title="{esc(zh)}" data-title-zh="{esc(zh)}" data-title-en="{esc(en)}" data-title-nl="{esc(nl)}">'
        + body + "</a>"
    )


def offer_rows(site, product):
    base = product.get("base")
    rows = []
    rank = 0
    for offer in sort_offers(product.get("offers")):
        ok = ranked(offer)
        if ok:
            rank += 1
        mark = str(rank) if ok else "–"
        status = fixed(*status_phrase(offer))
        if offer.get("carried") and offer.get("date"):
            status += " · " + esc(offer.get("date"))
        bits = []
        for tag in offer.get("tags") or []:
            bit = cash_tag_html(site, tag)
            if bit:
                bits.append(bit)
        if offer.get("autoship"):
            bits.insert(0, fixed("定期配送價", "Subscription price", "Abonnementsprijs"))
        if offer.get("one_time_pb") is not None:
            bits.append(
                fixed("單次購買", "One-time", "Eenmalig") + " " + money(offer.get("one_time_pb"), base) + "/" + suffix(base)
            )
        first = first_order_html(offer, base)
        if first:
            bits.append(first)
        winner = choose_best(product) or {}
        keep_claim = offer.get("shop") == winner.get("shop") and offer.get("pb") == winner.get("pb")
        detail = scrub_detail(offer.get("detail") or "", keep_claim)
        note = ""
        if detail:
            note = "<details><summary>" + fixed("查價備註", "Price note", "Prijsnotitie") + "</summary><p>" + phrase(site, detail) + "</p></details>"
        href = aff_url(offer.get("url"))
        def cell(zh, en, nl, inner):
            return (
                f'<td data-label="{esc(zh)}" data-label-zh="{esc(zh)}" data-label-en="{esc(en)}" data-label-nl="{esc(nl)}">{inner}</td>'
            )
        unit_zh, unit_en, unit_nl = unit_phrase(base)
        rows.append(
            "<tr class='" + ("win" if ok and rank == 1 else "ok" if ok else "dim") + "'>"
            + cell("#", "#", "#", mark)
            + cell("店家", "Shop", "Winkel", "<b>" + phrase(site, offer.get("shop")) + "</b><div class='sub'>" + status + "</div>")
            + cell("規格", "Pack", "Verpakking", phrase(site, offer.get("variant")))
            + cell("計價", "Basis", "Basis", phrase(site, offer.get("basis")))
            + cell("總價", "Total", "Totaal", money(offer.get("price"), "kg"))
            + cell(unit_zh, unit_en, unit_nl, "<b>" + money(offer.get("pb"), base) + "</b>/" + suffix(base))
            + cell("條件", "Conditions", "Voorwaarden", "<br>".join(bits) + note)
            + cell("購買", "Buy", "Kopen", "<a class='go' href='" + esc(href) + "' target='_blank' rel='" + SHOP_REL + "'>"
            + fixed("前往商店", "Go to shop", "Naar winkel") + "</a>")
            + "</tr>"
        )
    return "".join(rows)


def page_html(site, product, previous, nxt):
    base = product.get("base")
    best = choose_best(product) or {}
    title_zh = f"{product.get('brand', '')} {product.get('name', '')}".strip()
    site_title = site.get("title") or "幼貓飼料比價"
    price_text = ""
    if best.get("pb") is not None:
        digits = 3 if base == "g" else 2
        price_text = f" €{best['pb']:.{digits}f}/{ {'100g':'100g','g':'g','kg':'kg','L':'L','capsule':'粒'}.get(base, base) }"
    page_title = f"{title_zh}{price_text}｜{site_title}"
    cat = category_phrase(product.get("category"))
    stored_level = product.get("level") if isinstance(product.get("level"), dict) else {}
    level = stored_level if stored_level.get("status") == "ok" else (level_stats(product, best) or {})
    image = product.get("image") or ""
    image_url = f"../../{image}" if image else ""
    canonical = f"{SITE}/product/{product['id']}/"
    offers = product.get("offers") or []
    ranked_offers = [offer for offer in offers if nl_confirmed(offer)]
    low_pack = best.get("price")
    high_pack = max((offer.get("price") or 0) for offer in ranked_offers) if ranked_offers else low_pack
    ld = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": title_zh,
        "brand": {"@type": "Brand", "name": product.get("brand") or ""},
        "description": " ".join(x for x in (product.get("desc"), product.get("pack")) if x),
        "image": f"{SITE}/{image}" if image else None,
        "offers": {
            "@type": "AggregateOffer",
            "priceCurrency": "EUR",
            "lowPrice": low_pack,
            "highPrice": high_pack,
            "offerCount": len(ranked_offers),
        },
    }
    ld = {key: value for key, value in ld.items() if value is not None}
    hero = ""
    if best:
        hero = (
            "<p class='lbl'>" + fixed(*unit_phrase(base)) + " · " + fixed("荷蘭最低價", "Lowest price for the Netherlands", "Laagste prijs voor Nederland") + "</p>"
            "<p class='val'>" + money(best.get("pb"), base) + "<small>/" + suffix(base) + "</small></p>"
            "<p>" + esc(best.get("shop")) + " · " + phrase(site, best.get("variant")) + " · " + phrase(site, best.get("basis"))
            + " · " + fixed("總價", "Total", "Totaal") + " " + money(best.get("price"), "kg") + "</p>"
            "<p>" + fixed(*status_phrase(best)) + "</p>"
        )
        if best.get("autoship"):
            hero += "<p class='tag'>" + fixed("這是定期配送價，不是單次買斷價。", "This is a subscription price, not a one-time price.", "Dit is een abonnementsprijs, geen eenmalige prijs.") + "</p>"
        once = one_time_next_to(product, best)
        if once:
            hero += (
                "<p>" + fixed("單次買斷最低", "Lowest one-time price", "Laagste eenmalige prijs") + " "
                + money(once.get("pb"), base) + "/" + suffix(base) + " · <a href='" + esc(aff_url(once.get("url")))
                + "' target='_blank' rel='" + SHOP_REL + "'>" + esc(once.get("shop")) + "</a></p>"
            )
        badges = []
        gap = gap_badge_html(site, product, best)
        if gap:
            badges.append(gap)
        dropped = drop_badge_html(product)
        if dropped:
            badges.append(dropped)
        first = first_order_html(best, base)
        if first:
            badges.append(first)
        for tag in best.get("tags") or []:
            if tag.get("k") != "cash" or not tag.get("t"):
                continue
            bit = cash_tag_html(site, tag)
            if not bit:
                continue
            badges.append(bit if bit.startswith("<a ") else "<span class='badge cash'>" + bit + "</span>")
        if badges:
            hero += "<p class='badges'>" + "".join(badges) + "</p>"
        bar = level_bar_html(product, level)
        if bar:
            hero += bar
        ship_bits = [phrase(site, tag["t"]) for tag in (best.get("tags") or []) if tag.get("t") and tag.get("k") != "cash"]
        if ship_bits:
            hero += "<p>" + " · ".join(ship_bits) + "</p>"
        hero += (
            "<p><a class='buy' href='" + esc(aff_url(best.get("url"))) + "' target='_blank' rel='" + SHOP_REL + "'>"
            + fixed("前往商店", "Go to shop", "Naar winkel") + "</a></p>"
        )
    else:
        hero = "<p>" + fixed("目前沒有已核實、可寄荷蘭且有庫存的報價。", "No verified, in-stock offer that can ship to the Netherlands.", "Geen geverifieerde aanbieding op voorraad die naar Nederland kan.") + "</p>"
        bar = level_bar_html(product, level)
        if bar:
            hero += bar

    prev_link = ""
    next_link = ""
    if previous:
        prev_link = f"<a href='../{esc(previous['id'])}/'>← {esc(previous.get('brand', ''))} {esc(previous.get('name', ''))}</a>"
    if nxt:
        next_link = f"<a href='../{esc(nxt['id'])}/'>{esc(nxt.get('brand', ''))} {esc(nxt.get('name', ''))} →</a>"
    updated = localized_data_date(site)
    return f"""<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title {tri_attrs(site, page_title)}>{esc(page_title)}</title>
<meta name="description" content="{esc(title_zh + price_text)}">
<link rel="canonical" href="{esc(canonical)}">
<link rel="icon" href="../../favicon-32.png">
<style>
@font-face {{ font-family: "Plus Jakarta Sans"; src: url("../../assets/fonts/plus-jakarta-sans-latin.woff2") format("woff2"); font-display: swap; }}
body {{ margin: 0; background: #eaeaea; color: #1d2b44; font-family: "Plus Jakarta Sans", "PingFang TC", "Noto Sans TC", sans-serif; }}
.shell {{ background: #282828; color: #fffdf9; padding: 16px 16px 28px; }}
.wrap {{ max-width: 980px; margin: 0 auto; }}
.top {{ display: flex; justify-content: space-between; gap: 12px; align-items: center; background: #fffdf9; color: #1d2b44; border-radius: 16px; padding: 12px 16px; }}
.brand {{ font-weight: 700; text-decoration: none; color: inherit; }}
.langs button {{ border: 0; background: #faf6ee; border-radius: 999px; padding: 6px 10px; margin-left: 4px; }}
.langs button[aria-pressed="true"] {{ background: #cf442e; color: white; }}
.card, table {{ background: #fffdf9; color: #1d2b44; border-radius: 16px; }}
.card {{ margin-top: 12px; padding: 16px; }}
.head {{ display: grid; grid-template-columns: 96px 1fr; gap: 14px; align-items: center; }}
.head img {{ width: 96px; height: 96px; object-fit: contain; background: #faf6ee; border-radius: 12px; }}
h1 {{ font-size: 1.45rem; margin: 0; }}
.val {{ font-size: 2rem; font-weight: 800; margin: 4px 0; }}
.val small {{ font-size: 1rem; font-weight: 600; color: #59413c; }}
.buy, .go {{ display: inline-flex; background: #cf442e; color: white; text-decoration: none; border-radius: 999px; padding: 8px 14px; font-weight: 700; }}
.go {{ white-space: nowrap; width: max-content; min-width: 5.5rem; flex: none; justify-content: center; }}
.tag {{ display: inline-block; background: #f2e39f; color: #211b00; border-radius: 999px; padding: 2px 8px; }}
.badges {{ display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 8px 0; }}
.badge {{ display: inline-flex; align-items: center; max-width: 100%; border-radius: 999px; padding: 2px 8px; font-size: 12px; font-weight: 700; line-height: 1.45; }}
.badge.above {{ background: #cf442e; color: #fff; }}
.badge.at {{ background: #faf6ee; color: #695f28; }}
.badge.drop {{ background: #e5f5ee; color: #0f7a55; }}
.badge.first {{ background: #f2e39f; color: #211b00; }}
.badge.cash, a.cash {{ display: inline-flex; align-items: center; max-width: 100%; border-radius: 999px; padding: 2px 8px; font-size: 12px; font-weight: 700; line-height: 1.45; background: #d7e2ff; color: #1d2b44; text-decoration: underline; text-decoration-color: #cf442e; text-underline-offset: 2px; }}
a.cash:hover {{ background: #c9d7fb; color: #1d2b44; }}
.level {{ margin-top: 10px; font-size: 12px; color: #59413c; }}
.lv-top {{ display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }}
.lv-h {{ font-weight: 700; }}
.lv-tag {{ font-size: 12px; padding: 0 8px; border-radius: 999px; }}
.lv-stable .lv-tag {{ background: #faf6ee; color: #59413c; }}
.lv-low .lv-tag {{ background: #e5f5ee; color: #0f7a55; }}
.lv-typical .lv-tag {{ background: #faf6ee; color: #59413c; }}
.lv-high .lv-tag {{ background: #fff1e2; color: #cf442e; }}
.lv-n {{ margin-left: auto; font-size: 11px; }}
.lv-bar {{ position: relative; display: flex; gap: 2px; height: 8px; margin: 8px 0 4px; }}
.lv-bar .s1, .lv-bar .s2, .lv-bar .s3 {{ flex: 1; }}
.lv-bar .s1 {{ background: #bfe3d2; border-radius: 99px 2px 2px 99px; }}
.lv-bar .s2 {{ background: #e7e0d6; }}
.lv-bar .s3 {{ background: #f6d2b8; border-radius: 2px 99px 99px 2px; }}
.lv-mark {{ position: absolute; top: 50%; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #fffdf9; border: 3px solid #1d2b44; }}
.lv-scale {{ display: flex; justify-content: space-between; gap: 8px; font-size: 11px; line-height: 1.35; }}
.lv-scale > span {{ flex: 1; min-width: 0; }}
.lv-scale > span:nth-child(2) {{ text-align: center; }}
.lv-scale > span:last-child {{ text-align: right; }}
@media (max-width: 420px) {{
  .lv-n {{ margin-left: 0; }}
}}
.crumbs {{ color: #fffdf9; font-size: .92rem; }}
.sub {{ color: #59413c; font-size: .92rem; }}
.wrap table {{ width: 100%; border-collapse: collapse; margin-top: 12px; }}
th, td {{ text-align: left; vertical-align: top; padding: 10px 12px; border-bottom: 1px solid #efe7df; font-size: .92rem; }}
th {{ font-size: .78rem; color: #59413c; }}
tr.dim {{ color: #515f7a; }}
tr.win td:first-child {{ font-weight: 800; }}
.spark {{ width: 100%; height: auto; }}
.foot {{ margin-top: 18px; color: white; font-size: .85rem; line-height: 1.6; }}
.foot a {{ color: white; }}
.nav {{ display: flex; justify-content: space-between; gap: 12px; margin-top: 16px; }}
.nav a {{ color: white; }}
.shop-scroll {{ overflow-x: auto; }}
@media (min-width: 721px) {{
  table.shops td:last-child {{ width: 1%; white-space: nowrap; }}
}}
@media (max-width: 720px) {{
  .head {{ grid-template-columns: 72px 1fr; }}
  table.shops {{ display: block; width: 100%; }}
  table.shops thead {{ display: none; }}
  table.shops tbody, table.shops tr, table.shops td {{ display: block; width: auto; }}
  table.shops tr {{ margin: 0 12px 12px; padding: 10px 12px 6px; border: 1px solid #efe7df; border-radius: 12px; }}
  table.shops td {{ border: 0; padding: 6px 0; }}
  table.shops td::before {{ content: attr(data-label); display: block; font-size: 11px; font-weight: 700; color: #59413c; margin-bottom: 2px; }}
  table.shops tr.win {{ border-color: #cf442e; }}
}}
</style>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False).replace("<", "\\u003c")}</script>
</head>
<body>
<div class="shell"><div class="wrap">
<header class="top">
  <a class="brand" href="../../">Cat Prices</a>
  <div class="langs">
    <button type="button" data-lang-btn="zh">中文</button>
    <button type="button" data-lang-btn="en">English</button>
    <button type="button" data-lang-btn="nl">Nederlands</button>
  </div>
</header>
<nav class="crumbs" style="margin-top:12px"><a href="../../" style="color:white">{fixed("首頁", "Home", "Home")}</a> / {fixed(*cat)} / {esc(title_zh)}</nav>
<article class="card">
  <div class="head">
    {"<img src='" + esc(image_url) + "' alt='" + esc(title_zh) + "'>" if image_url else "<div></div>"}
    <div>
      <div class="sub">{esc(product.get("brand") or "")}</div>
      <h1>{esc(product.get("name") or "")}</h1>
      <p class="sub">{phrase(site, product.get("desc"))} · {phrase(site, product.get("pack"))}</p>
    </div>
  </div>
  <div class="hero">{hero}</div>
  <p class="sub">{fixed("查價日期", "Checked", "Gecontroleerd")} {esc(product.get("date") or site.get("updated") or "")} · {fixed("資料日期", "Data date", "Datum")} {updated}</p>
</article>
<section class="card">
  <h2>{fixed("價格歷史", "Price history", "Prijsverloop")}</h2>
  <p class="sub">{fixed("走勢只計已核實可寄荷蘭的每日最低價。若這項完全沒有這種報價，才會改列尚未核實的價格。", "The trend counts only the daily low among offers with verified Netherlands shipping. Unverified prices are used only when a product has none.", "Het verloop telt alleen de dagelijkse laagste prijs met geverifieerde verzending naar Nederland. Niet-geverifieerde prijzen alleen als er geen andere zijn.")}</p>
  {sparkline(adjusted_history(product), base)}
  {history_table(site, product)}
</section>
<section class="card" style="padding:0">
  <h2 style="padding:16px 16px 0">{fixed("店家（已核實可寄荷蘭的排前面，其餘標明原因）", "Shops (verified Netherlands offers first; others say why they are not)", "Winkels (geverifieerd voor Nederland eerst; de rest zegt waarom niet)")}</h2>
  <div class="shop-scroll"><table class="shops">
    <thead><tr>
      <th>#</th><th>{fixed("店家", "Shop", "Winkel")}</th><th>{fixed("規格", "Pack", "Verpakking")}</th>
      <th>{fixed("計價", "Basis", "Basis")}</th><th>{fixed("總價", "Total", "Totaal")}</th>
      <th>{fixed(*unit_phrase(base))}</th><th>{fixed("條件", "Conditions", "Voorwaarden")}</th><th></th>
    </tr></thead>
    <tbody>{offer_rows(site, product)}</tbody>
  </table></div>
</section>
<nav class="nav">{prev_link}{next_link}</nav>
<footer class="foot">
  <p>{fixed("最低價只算已核實、可寄荷蘭、而且有庫存的報價。", "The lowest price counts only verified, in-stock offers that can ship to the Netherlands.", "De laagste prijs telt alleen geverifieerde aanbiedingen op voorraad die naar Nederland kunnen.")}</p>
  <p>
    <a href="../../privacy.html">Privacy</a> ·
    <a href="../../affiliate-disclosure.html">Affiliate disclosure</a> ·
    <a href="../../over-ons.html">{fixed("關於我們", "About", "Over ons")}</a> ·
    <a href="{TIP_URL}" target="_blank" rel="noopener">{fixed("贊助一個罐罐", "Sponsor a can", "Trakteer op een blikje")}</a>
  </p>
</footer>
</div></div>
<script src="../../assets/product-lang.js"></script>
</body>
</html>
"""


def copy_fonts():
    source = ROOT / "app" / "assets" / "fonts"
    if not source.is_dir():
        return
    dest = OUT / "assets" / "fonts"
    dest.mkdir(parents=True, exist_ok=True)
    for font in source.glob("*.woff2"):
        shutil.copy2(font, dest / font.name)


def write_lang_script():
    path = OUT / "assets" / "product-lang.js"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(LANG_JS.strip() + "\n", encoding="utf-8")


def write_sitemap(site):
    updated = site.get("updated") or ""
    urls = [
        (f"{SITE}/", "daily", "1.0"),
        (f"{SITE}/price-tracker/", "daily", "0.8"),
        (f"{SITE}/over-ons.html", "monthly", "0.5"),
        (f"{SITE}/privacy.html", "monthly", "0.3"),
        (f"{SITE}/affiliate-disclosure.html", "monthly", "0.3"),
    ]
    for product in site.get("products") or []:
        urls.append((f"{SITE}/product/{product['id']}/", "daily", "0.7"))
    body = ["<?xml version=\"1.0\" encoding=\"UTF-8\"?>", "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">"]
    for loc, freq, priority in urls:
        body.append("  <url>")
        body.append(f"    <loc>{esc(loc)}</loc>")
        if updated:
            body.append(f"    <lastmod>{esc(updated)}</lastmod>")
        body.append(f"    <changefreq>{freq}</changefreq>")
        body.append(f"    <priority>{priority}</priority>")
        body.append("  </url>")
    body.append("</urlset>\n")
    (OUT / "sitemap.xml").write_text("\n".join(body), encoding="utf-8")


def refresh_derived(site):
    """把 data.json 裡的最低價、走勢、90 天水準改成跟頁面同一套已核實運費規則。"""
    for product in site.get("products") or []:
        best = choose_best(product)
        product["history"] = adjusted_history(product)
        if best:
            product["best"] = best
        note = price_vs_low(product, best or {})
        if note:
            product["badge"] = {"kind": "above" if str(note[0]).startswith("比歷史") else "at_low", "text": note[0]}
        level = level_stats(product, best or {})
        if level:
            product["level"] = level


def emit_site(site):
    refresh_derived(site)
    (OUT / "data.json").write_text(json.dumps(site, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    products = list(site.get("products") or [])
    copy_fonts()
    write_lang_script()
    for index, product in enumerate(products):
        previous = products[index - 1] if index else None
        nxt = products[index + 1] if index + 1 < len(products) else None
        folder = OUT / "product" / product["id"]
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "index.html").write_text(page_html(site, product, previous, nxt), encoding="utf-8")
    write_sitemap(site)
    print(f"商品內頁：{len(products)} 頁，網站地圖已更新（未改首頁、未動 price-tracker）")


def emit_from_data_json(path: Path):
    site = json.loads(path.read_text(encoding="utf-8"))
    emit_site(site)
