"""聯盟連結改寫的單元測試。執行：python3 -m unittest tests/test_affiliate_links.py -v"""
import json
import subprocess
import unittest
from pathlib import Path
from urllib.parse import parse_qsl, quote, urlencode, urlsplit, urlunsplit

from affiliate_links import SHOP_REL, apply_affiliate, load_config

ROOT = Path(__file__).resolve().parents[1]
MEDPETS = "https://www.medpets.nl/nl/p?id=1&x=2"
AMAZON_SEARCH = "https://www.amazon.nl/s?k=royal+canin+kitten"


def legacy_aff(url, config):
    """合併前的改寫：只對設定裡的 query tag 加參數，其餘原樣。用來對目前資料做前後比對。"""
    if not url:
        return ""
    tags = {}
    for host, rule in (config.get("shops") or {}).items():
        if not isinstance(rule, dict) or str(rule.get("type") or "").lower() != "query":
            continue
        tag = (rule.get("params") or {}).get("tag")
        if tag:
            tags[(host or "").lower().removeprefix("www.")] = str(tag)
    try:
        parts = urlsplit(url)
        host = (parts.hostname or "").lower().removeprefix("www.")
        tag = tags.get(host)
        if not tag:
            return url
        query = dict(parse_qsl(parts.query, keep_blank_values=True))
        query["tag"] = tag
        return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment))
    except Exception:
        return url


def collect_shop_urls(site):
    rows = []
    for product in site.get("products") or []:
        for offer in product.get("offers") or []:
            if offer.get("url"):
                rows.append(("offer", offer["url"]))
        for key in ("best", "one_time_best"):
            url = (product.get(key) or {}).get("url")
            if url:
                rows.append((key, url))
    return rows


def is_amazon(url):
    host = (urlsplit(url).hostname or "").lower().removeprefix("www.")
    return host.startswith("amazon.")


class AffiliateLinkTests(unittest.TestCase):
    def test_awin_encodes_ued(self):
        config = {"shops": {"medpets.nl": {"type": "awin", "mid": "100", "affid": "TESTAFF"}}}
        out = apply_affiliate(MEDPETS, config)
        encoded = quote(MEDPETS, safe="")
        self.assertEqual(
            out,
            f"https://www.awin1.com/cread.php?awinmid=100&awinaffid=TESTAFF&ued={encoded}",
        )
        ued = out.split("ued=", 1)[1]
        self.assertNotIn("id=1&x=2", ued)
        self.assertIn("%3F", ued)
        self.assertIn("%26", ued)

    def test_query_appends_tag_with_ampersand(self):
        config = {"shops": {"amazon.nl": {"type": "query", "params": {"tag": "sample-tag"}}}}
        self.assertEqual(
            apply_affiliate(AMAZON_SEARCH, config),
            "https://www.amazon.nl/s?k=royal+canin+kitten&tag=sample-tag",
        )

    def test_query_replaces_existing_tag_in_place(self):
        config = {"shops": {"amazon.nl": {"type": "query", "params": {"tag": "sample-tag"}}}}
        url = "https://www.amazon.nl/dp/B0?tag=old&ref=nav#reviews"
        self.assertEqual(
            apply_affiliate(url, config),
            "https://www.amazon.nl/dp/B0?tag=sample-tag&ref=nav#reviews",
        )

    def test_unconfigured_domain_is_unchanged(self):
        url = "https://www.bol.com/nl/p/123?x=1"
        self.assertEqual(apply_affiliate(url, {"shops": {}}), url)
        self.assertEqual(apply_affiliate(url, load_config()), url)

    def test_blank_affid_is_unchanged(self):
        for affid in ("", None, "  "):
            config = {"shops": {"medpets.nl": {"type": "awin", "mid": "81519", "affid": affid}}}
            self.assertEqual(apply_affiliate(MEDPETS, config), MEDPETS)

    def test_blank_mid_is_unchanged(self):
        config = {"shops": {"medpets.nl": {"type": "awin", "mid": "", "affid": "TESTAFF"}}}
        self.assertEqual(apply_affiliate(MEDPETS, config), MEDPETS)

    def test_template_uses_encoded_url(self):
        config = {"shops": {"brekz.nl": {"type": "template", "template": "https://example.invalid/click?u={encoded_url}"}}}
        url = "https://www.brekz.nl/a?b=1&c=2"
        out = apply_affiliate(url, config)
        self.assertEqual(out, "https://example.invalid/click?u=" + quote(url, safe=""))
        self.assertNotIn("b=1&c=2", out.split("u=", 1)[1])

    def test_template_can_insert_raw_url(self):
        config = {"shops": {"bol.com": {"type": "template", "template": "https://example.invalid/go?dest={url}"}}}
        url = "https://www.bol.com/nl/p/1"
        self.assertEqual(apply_affiliate(url, config), "https://example.invalid/go?dest=" + url)

    def test_template_without_placeholder_is_unchanged(self):
        url = "https://www.brekz.nl/a"
        config = {"shops": {"brekz.nl": {"type": "template", "template": "https://example.invalid/click"}}}
        self.assertEqual(apply_affiliate(url, config), url)

    def test_real_config_leaves_inactive_shops_and_untagged_amazon(self):
        config = load_config()
        for url in (
            "https://www.medpets.nl/some/item?id=1",
            "https://www.zooplus.nl/shop/cats",
            "https://www.zooplus.be/shop/cats",
            "https://www.bitiba.nl/x",
            "https://www.amazon.es/dp/B0BY8P3G1P",
            "https://www.amazon.fr/dp/B01DX6GT9S",
            "https://www.amazon.it/dp/B0FZBSXG4P",
        ):
            self.assertEqual(apply_affiliate(url, config), url)
        for host in ("medpets.nl", "zooplus.nl", "zooplus.be"):
            self.assertTrue(is_blank_affid(config["shops"][host]))

    def test_real_config_matches_legacy_on_data_json(self):
        config = load_config()
        site = json.loads((ROOT / "docs" / "data.json").read_text(encoding="utf-8"))
        rows = collect_shop_urls(site)
        diffs = [url for _, url in rows if apply_affiliate(url, config) != legacy_aff(url, config)]
        self.assertEqual(diffs, [])
        amazon = [url for _, url in rows if is_amazon(url)]
        others = [url for _, url in rows if not is_amazon(url)]
        self.assertGreater(len(amazon), 0)
        self.assertGreater(len(others), 0)
        self.assertTrue(all("tag=" in apply_affiliate(url, config) for url in amazon if shop_is_tagged(url, config)))

    def test_python_matches_javascript_on_data_json(self):
        config = load_config()
        site = json.loads((ROOT / "docs" / "data.json").read_text(encoding="utf-8"))
        urls = [url for _, url in collect_shop_urls(site)]
        completed = subprocess.run(
            ["node", str(ROOT / "tests" / "js_apply_urls.mjs")],
            input=json.dumps(urls),
            text=True,
            capture_output=True,
            check=False,
            cwd=ROOT,
        )
        self.assertEqual(completed.returncode, 0, completed.stderr)
        js_urls = json.loads(completed.stdout)
        diffs = [(py, js) for py, js in zip((apply_affiliate(url, config) for url in urls), js_urls) if py != js]
        self.assertEqual(diffs, [])

    def test_offer_row_uses_sponsored_rel(self):
        from product_pages import offer_rows

        site = {"i18n": {"en": {}, "nl": {}}}
        product = {
            "base": "100g",
            "offers": [{
                "shop": "Bol",
                "url": "https://www.bol.com/nl/p/123?x=1",
                "in_stock": True,
                "verified": True,
                "status": "verified",
                "variant": "1x85g",
                "basis": "單次購買",
                "price": 1,
                "pb": 1,
                "tags": [],
                "conditions": ["運費已核實"],
            }],
        }
        html = offer_rows(site, product)
        self.assertIn(f"rel='{SHOP_REL}'", html)
        self.assertIn("https://www.bol.com/nl/p/123?x=1", html)
        self.assertNotIn("noopener nofollow'", html)

    def test_cashback_tag_uses_invite_and_sponsored_rel(self):
        import re

        from product_pages import offer_rows

        woolsocks = "https://woolsocks.page.link/qs53"
        cashbackxl = "https://www.cashbackxl.nl?share=yhes-62a4a407"
        site = json.loads((ROOT / "docs" / "data.json").read_text(encoding="utf-8"))
        invites = {
            (item.get("name") or "").strip(): (item.get("url") or "").strip()
            for item in site.get("cashback_invites") or []
        }
        self.assertEqual(invites.get("Woolsocks"), woolsocks)
        self.assertEqual(invites.get("CashbackXL"), cashbackxl)
        linked = 0
        for product in site.get("products") or []:
            html = offer_rows(site, product)
            anchors = re.findall(r"<a class='cash' href='([^']*)' target='_blank' rel='([^']*)'", html)
            for href, rel in anchors:
                self.assertIn(href, invites.values())
                self.assertIn("sponsored", rel)
                self.assertIn("noopener", rel)
                self.assertNotIn("awin1.com", href)
            for offer in product.get("offers") or []:
                for tag in offer.get("tags") or []:
                    if tag.get("k") != "cash" or not tag.get("t"):
                        continue
                    url = invites.get((tag.get("p") or "").strip())
                    if url:
                        linked += 1
                        self.assertIn(f"href='{url}'", html)
                        self.assertIn(tag["t"], html)
                    else:
                        self.assertNotIn(f">{tag['t']}</span></a>", html)
        self.assertGreater(linked, 0)
        sample = {
            "i18n": {"en": {}, "nl": {}},
            "cashback_invites": [{"name": "Woolsocks", "url": woolsocks, "note": ""}],
        }
        product = {
            "base": "100g",
            "offers": [{
                "shop": "Zooplus",
                "url": "https://www.zooplus.nl/shop/cats",
                "in_stock": True,
                "verified": True,
                "status": "verified",
                "variant": "1x85g",
                "basis": "含返現",
                "price": 1,
                "pb": 1,
                "tags": [
                    {"k": "cash", "p": "Woolsocks", "t": "Woolsocks 返現 €0.12"},
                    {"k": "cash", "p": "YesCashback", "t": "YesCashback 返現 €1.00"},
                ],
                "conditions": [],
            }],
        }
        html = offer_rows(sample, product)
        cash_links = re.findall(r"<a class='cash'[\s\S]*?</a>", html)
        self.assertEqual(len(cash_links), 1)
        self.assertIn(woolsocks, cash_links[0])
        self.assertIn("target='_blank'", cash_links[0])
        self.assertIn("sponsored", cash_links[0])
        self.assertIn("YesCashback 返現 €1.00", html)
        self.assertNotIn("YesCashback", cash_links[0])

    def test_product_page_source_has_no_hardcoded_shop_rel(self):
        text = (ROOT / "product_pages.py").read_text(encoding="utf-8")
        self.assertNotIn("noopener nofollow", text)
        self.assertGreaterEqual(text.count("SHOP_REL"), 3)


def is_blank_affid(rule):
    affid = rule.get("affid")
    return affid is None or str(affid).strip() == ""


def shop_is_tagged(url, config):
    host = (urlsplit(url).hostname or "").lower().removeprefix("www.")
    rule = (config.get("shops") or {}).get(host) or {}
    tag = (rule.get("params") or {}).get("tag")
    return bool(tag)


def report():
    config = load_config()
    site = json.loads((ROOT / "docs" / "data.json").read_text(encoding="utf-8"))
    groups = {}
    for kind, url in collect_shop_urls(site):
        groups.setdefault(kind, []).append(url)
    print("與合併前的改寫結果比對（legacy 只加設定檔裡的 query tag）")
    for kind, urls in groups.items():
        same = sum(apply_affiliate(url, config) == legacy_aff(url, config) for url in urls)
        amazon = [url for url in urls if is_amazon(url)]
        amazon_same = sum(apply_affiliate(url, config) == legacy_aff(url, config) for url in amazon)
        other = len(urls) - len(amazon)
        other_same = same - amazon_same
        print(f"{kind}：共 {len(urls)} 條，相同 {same}。Amazon {len(amazon)} 條相同 {amazon_same}。其他商店 {other} 條相同 {other_same}。")


if __name__ == "__main__":
    report()
    unittest.main()
