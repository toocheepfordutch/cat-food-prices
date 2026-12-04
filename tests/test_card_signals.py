"""首頁卡片帶回來的價格水準、徽章，在商品頁也要有，而且沒資料不能炸。"""
import unittest

from product_pages import (
    drop_percent,
    first_order_html,
    level_bar_html,
    level_position,
    offer_rows,
    page_html,
)


def sample_level():
    return {
        "status": "ok",
        "n": 30,
        "level": "high",
        "cur": 1.56,
        "min": 1.1,
        "p25": 1.2,
        "p75": 1.4,
        "max": 1.9,
    }


def product(**extra):
    base = {
        "id": "sample",
        "brand": "Royal Canin",
        "name": "Kitten",
        "desc": "結紮幼貓・肉汁餐包",
        "pack": "85g 餐包",
        "base": "100g",
        "category": "wet",
        "date": "2026-12-04",
        "drop": 0,
        "offers": [{
            "shop": "Diebo",
            "url": "https://www.diebo.nl/sample",
            "in_stock": True,
            "verified": True,
            "status": "verified",
            "variant": "12x85g",
            "basis": "單次購買",
            "price": 15.95,
            "pb": 1.56,
            "tags": [{"k": "ship", "t": "免運門檻見商店"}],
            "conditions": ["運費已核實"],
        }],
        "history": [],
    }
    base.update(extra)
    return base


class LevelBarTests(unittest.TestCase):
    def test_marker_sits_in_the_high_third(self):
        pos = level_position(sample_level())
        self.assertIsNotNone(pos)
        self.assertGreater(pos, 2 / 3)
        self.assertLessEqual(pos, 0.97)

    def test_missing_level_is_silent(self):
        self.assertIsNone(level_position(None))
        self.assertIsNone(level_position({"status": "collecting", "n": 3, "need": 7}))
        self.assertIsNone(level_position({"status": "ok", "cur": 1}))
        self.assertEqual(level_bar_html(product(), None), "")
        self.assertEqual(level_bar_html(product(), {"status": "collecting", "n": 2}), "")

    def test_bar_has_three_segments_and_marker(self):
        html = level_bar_html(product(), sample_level())
        self.assertIn("lv-bar", html)
        self.assertIn("class='s1'", html)
        self.assertIn("class='s2'", html)
        self.assertIn("class='s3'", html)
        self.assertIn("lv-mark", html)
        self.assertIn("依過去 30 天紀錄", html)
        self.assertIn("Based on the last 30 days", html)
        self.assertIn("Op basis van 30 dagen", html)

    def test_page_uses_stored_level_and_hides_when_absent(self):
        site = {"i18n": {"en": {}, "nl": {}}, "title": "幼貓飼料比價", "updated": "2026-12-04"}
        shown = page_html(site, product(
            level=sample_level(),
            drop=14.9,
            badge={"kind": "above", "text": "比歷史低價高 35%"},
        ), None, None)
        self.assertIn("class='lv-bar'", shown)
        self.assertIn("badge above", shown)
        self.assertIn("降價 15%", shown)
        self.assertNotIn("近 90 天價格水準", shown)
        hidden = page_html(site, product(), None, None)
        self.assertNotIn("class='lv-bar'", hidden)


class BadgeTests(unittest.TestCase):
    def test_drop_rounds_half_up_and_hides_zero(self):
        self.assertEqual(drop_percent({"drop": 14.9}), 15)
        self.assertEqual(drop_percent({"drop": 0}), 0)
        self.assertEqual(drop_percent({"drop": None}), 0)
        self.assertEqual(drop_percent({}), 0)

    def test_first_order_badge_for_basis_and_new_customer_price(self):
        plain = {"basis": "單次購買"}
        self.assertEqual(first_order_html(plain, "100g"), "")
        basis = first_order_html({"basis": "定期配送首單價"}, "L")
        self.assertIn("新客首單價", basis)
        self.assertIn("New-customer price", basis)
        self.assertIn("Prijs nieuwe klant", basis)
        self.assertNotIn("data-eur", basis)
        priced = first_order_html({"basis": "含返現", "new_customer": {"pb": 1.882}}, "100g")
        self.assertIn("新客首單價", priced)
        self.assertIn('data-eur="1.88"', priced)

    def test_offer_row_shows_first_order_without_breaking_cash_anchor(self):
        site = {"i18n": {"en": {}, "nl": {}}, "cashback_invites": [{"name": "Woolsocks", "url": "https://woolsocks.example/invite"}]}
        html = offer_rows(site, product(offers=[{
            "shop": "Zooplus",
            "url": "https://www.zooplus.nl/shop/cats",
            "in_stock": True,
            "verified": True,
            "status": "verified",
            "variant": "1x85g",
            "basis": "定期配送首單價",
            "price": 10,
            "pb": 1.2,
            "new_customer": {"pb": 1.5},
            "tags": [{"k": "cash", "p": "Woolsocks", "t": "Woolsocks 返現 €0.12"}],
            "conditions": [],
        }]))
        self.assertIn("新客首單價", html)
        self.assertIn("<a class='cash' href='https://woolsocks.example/invite'", html)


if __name__ == "__main__":
    unittest.main()
