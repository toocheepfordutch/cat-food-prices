import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  displayOffer,
  nlShipConfirmed,
  offerUnitPrice,
  previewRanks,
  purchaseLine,
  rankShops,
  trendSeries,
} from "./offers.js";

function offer(partial) {
  return {
    in_stock: true,
    verified: true,
    status: "verified",
    conditions: [],
    tags: [],
    autoship: false,
    ...partial,
  };
}

function mixedProduct() {
  return {
    id: "mix",
    base: "100g",
    date: "2026-12-04",
    mixed_sizes: true,
    shop_count: 6,
    offers: [
      offer({ shop: "A", url: "https://a.example/800", variant: "1x800g", size: "800g", pb: 1.2, price: 9.6 }),
      offer({ shop: "A", url: "https://a.example/200", variant: "6x200g", size: "200g", pb: 0.4, price: 4.8 }),
      offer({ shop: "B", url: "https://b.example/800", variant: "1x800g", size: "800g", pb: 0.9, price: 20 }),
      offer({
        shop: "C",
        url: "https://c.example/cheap",
        variant: "1x800g",
        size: "800g",
        pb: 0.1,
        price: 0.8,
        verified: false,
        status: "partly_verified",
        conditions: ["運費未核實"],
      }),
      offer({ shop: "D", url: "https://d.example/blank", variant: "blank", size: "800g", pb: null, per100g: null, price: 0.01 }),
      offer({ shop: "E", url: "https://e.example/800", variant: "1x800g", size: "800g", pb: 1.4, price: 11 }),
      offer({ shop: "F", url: "https://f.example/800", variant: "1x800g", size: "800g", pb: 1.5, price: 12 }),
      offer({ shop: "G", url: "https://g.example/800", variant: "1x800g", size: "800g", pb: 1.6, price: 13 }),
    ],
  };
}

test("ranks by unit price, keeps other sizes on the same shop, and filters unverified out of first place", () => {
  const product = mixedProduct();
  const winner = displayOffer(product);
  const groups = rankShops(product);
  assert.equal(groups.some((group) => group.shop === "D"), false);
  assert.equal(groups[0].shop, winner.shop);
  assert.equal(groups[0].price, offerUnitPrice(winner));
  assert.equal(groups[0].shop, "A");
  assert.equal(groups[0].price, 0.4);
  assert.equal(groups[0].offer.size, "200g");
  assert.equal(groups[0].differentSize, false);
  assert.equal(groups[0].openable, true);
  assert.equal(groups.filter((group) => group.shop === "A").length, 1);
  assert.deepEqual(groups[0].others.map((item) => item.size), ["800g"]);
  assert.equal(groups[1].shop, "B");
  assert.equal(groups[1].price, 0.9);
  assert.equal(groups[1].differentSize, true);
  assert.ok(groups[1].price < groups[1].offer.price);
  const unverified = groups.find((group) => group.shop === "C");
  assert.ok(unverified);
  assert.equal(unverified.confirmed, false);
  assert.equal(unverified.openable, false);
  assert.equal(unverified.rank, null);
  assert.ok(groups.findIndex((group) => group.shop === "C") > 0);
  const firstUnconfirmed = groups.findIndex((group) => !group.confirmed);
  assert.ok(groups.slice(0, firstUnconfirmed).every((group) => group.confirmed));
  const confirmed = groups.filter((group) => group.confirmed);
  for (let index = 1; index < confirmed.length; index += 1) {
    assert.ok(confirmed[index].price >= confirmed[index - 1].price);
  }
  const preview = previewRanks(groups);
  assert.equal(preview.shown.length, 5);
  assert.ok(preview.hiddenOffers >= preview.hidden.length);
  assert.equal(preview.hiddenOffers, preview.hidden.reduce((sum, group) => sum + 1 + group.others.length, 0));
});

test("real products put the card price first and never rank an unverified shop first", () => {
  const data = JSON.parse(readFileSync(new URL("../../docs/data.json", import.meta.url), "utf8"));
  assert.ok(data.products.length > 0);
  for (const product of data.products) {
    const winner = displayOffer(product);
    const groups = rankShops(product);
    if (!winner || offerUnitPrice(winner) == null || !groups.length) continue;
    assert.equal(groups[0].shop, winner.shop, product.id);
    assert.equal(groups[0].price, offerUnitPrice(winner), product.id);
    if (nlShipConfirmed(winner)) {
      assert.equal(groups[0].confirmed, true, product.id);
      assert.equal(groups[0].rank, 1, product.id);
      assert.equal(groups[0].openable, true, product.id);
    }
    const firstUnconfirmed = groups.findIndex((group) => !group.confirmed);
    if (firstUnconfirmed >= 0) {
      assert.ok(groups.slice(0, firstUnconfirmed).every((group) => group.confirmed), product.id);
      assert.ok(groups.filter((group) => !group.confirmed).every((group) => group.openable === false), product.id);
    }
    const confirmed = groups.filter((group) => group.confirmed);
    for (let index = 1; index < confirmed.length; index += 1) {
      assert.ok(confirmed[index].price + 1e-9 >= confirmed[index - 1].price, product.id);
    }
  }
});

test("one history point is not enough to draw a trend, and the lowest and today are marked", () => {
  const one = { date: "2026-12-04", history: [{ date: "2026-12-04", pb: 1.2 }], offers: [] };
  assert.equal(trendSeries(one).enough, false);
  const two = {
    date: "2026-12-04",
    history: [
      { date: "2026-12-01", pb: 2 },
      { date: "2026-12-03", pb: 1 },
    ],
    offers: [offer({ shop: "A", url: "https://a.example/u", variant: "12x85g", pb: 1.5 })],
  };
  const series = trendSeries(two);
  assert.equal(series.enough, true);
  assert.equal(series.points[series.lowIndex].date, "2026-12-03");
  assert.equal(series.points[series.lowIndex].value, 1);
  assert.equal(series.points[series.todayIndex].date, "2026-12-04");
  assert.equal(series.points[series.todayIndex].value, 1.5);
});

test("plain one-time basis is not repeated, and a discount basis is kept", () => {
  assert.deepEqual(purchaseLine({ autoship: false, basis: "單次購買" }), { subscription: false, basis: "" });
  assert.deepEqual(purchaseLine({ autoship: true, basis: "定期配送 -6%" }), { subscription: true, basis: "定期配送 -6%" });
  assert.deepEqual(purchaseLine({ autoship: false, basis: "含返現" }), { subscription: false, basis: "含返現" });
});

test("compare copy exists in all three languages", () => {
  const source = readFileSync(new URL("./format.js", import.meta.url), "utf8");
  assert.match(source, /比較 \{0\} 家店與價格走勢/);
  assert.match(source, /Compare \{0\} shops & price trend/);
  assert.match(source, /Vergelijk \{0\} winkels & prijsverloop/);
  assert.match(source, /紀錄還不夠，無法畫走勢/);
  assert.match(source, /Not enough history to draw a trend/);
  assert.match(source, /Nog te weinig gegevens om een verloop te tekenen/);
  assert.match(source, /顯示其他 \{0\} 筆/);
  assert.match(source, /看完整商品頁/);
  assert.match(source, /See the full product page/);
  assert.match(source, /Bekijk de volledige productpagina/);
  assert.match(source, /前往商店/);
  assert.match(source, /Go to shop/);
  assert.match(source, /Naar winkel/);
});
