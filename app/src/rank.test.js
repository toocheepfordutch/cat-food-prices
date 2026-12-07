import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  displayHistory,
  displayOffer,
  historyGap,
  nlShipConfirmed,
  offerLink,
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
    if (winner.url) assert.equal(groups[0].openable, true, product.id);
    assert.notEqual(groups[0].offer.verified, false, product.id);
    if (nlShipConfirmed(winner)) {
      assert.equal(groups[0].confirmed, true, product.id);
      assert.equal(groups[0].rank, 1, product.id);
    }
    for (const group of groups) {
      if (group.offer.verified === false) {
        assert.ok(groups.indexOf(group) > 0, product.id);
        assert.equal(group.openable, false, product.id);
        assert.equal(group.rank, null, product.id);
      } else if (!group.confirmed && group !== groups[0]) {
        assert.equal(group.openable, false, product.id);
      }
    }
    const rest = groups.slice(1);
    const firstLoose = rest.findIndex((group) => !group.confirmed);
    if (firstLoose >= 0) {
      assert.ok(rest.slice(0, firstLoose).every((group) => group.confirmed), product.id);
      assert.ok(rest.slice(firstLoose).every((group) => !group.confirmed), product.id);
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
  assert.match(source, /新低價/);
  assert.match(source, /New low/);
  assert.match(source, /Nieuwe laagste prijs/);
  assert.match(source, /gap\.kind === "new_low"/);
  assert.match(source, /運費尚未核實會加註，但仍可成為最低價/);
  assert.match(source, /If shipping is not yet verified, the offer is labeled but can still be the lowest price/);
  assert.match(source, /Als de verzending nog niet is geverifieerd, wordt dat vermeld, maar de aanbieding kan nog steeds de laagste prijs zijn/);
});

test("cheaper verified in-stock offer wins even when shipping is not confirmed", () => {
  const product = {
    date: "2026-12-07",
    offers: [
      offer({ shop: "A", url: "https://a.example/a", variant: "1", size: "1", pb: 1, price: 10, conditions: ["運費未核實"] }),
      offer({ shop: "B", url: "https://b.example/b", variant: "1", size: "1", pb: 2, price: 20 }),
    ],
  };
  const winner = displayOffer(product);
  assert.equal(winner.shop, "A");
  assert.equal(winner.pb, 1);
  assert.equal(nlShipConfirmed(winner), false);
  assert.equal(offerLink(winner), "https://a.example/a");
  const groups = rankShops(product);
  assert.equal(groups[0].shop, "A");
  assert.equal(groups[0].shop, winner.shop);
  assert.equal(groups[0].confirmed, false);
  assert.equal(groups[0].openable, true);
  assert.equal(groups[0].rank, 1);
  assert.equal(groups[1].shop, "B");
  assert.equal(groups[1].rank, 2);
});

test("an unverified offer cannot be the best price even when it is cheaper", () => {
  const product = {
    offers: [
      offer({
        shop: "Part",
        url: "https://p.example/p",
        variant: "1",
        pb: 0.1,
        price: 1,
        verified: false,
        status: "partly_verified",
        conditions: ["運費未核實"],
      }),
      offer({ shop: "Ok", url: "https://o.example/o", variant: "1", pb: 1, price: 10 }),
    ],
  };
  assert.equal(displayOffer(product).shop, "Ok");
  const groups = rankShops(product);
  assert.equal(groups[0].shop, "Ok");
  const unverified = groups.find((group) => group.shop === "Part");
  assert.ok(unverified);
  assert.equal(unverified.openable, false);
  assert.equal(unverified.rank, null);
  assert.ok(groups.findIndex((group) => group.shop === "Part") > 0);
});

test("displayOffer falls back to product.best when nothing qualifies", () => {
  const fallback = { shop: "Fallback", pb: 3, price: 3, url: "https://f.example/f", verified: false };
  const product = {
    best: fallback,
    offers: [
      offer({ shop: "Out", pb: 1, in_stock: false }),
      offer({ shop: "Carried", pb: 1, carried: true }),
      offer({ shop: "Part", pb: 0.5, verified: false, status: "partly_verified" }),
      offer({ shop: "Blank", pb: null, price: 0.01 }),
    ],
  };
  assert.equal(displayOffer(product), fallback);
});

test("history keeps a cheaper shipping-unconfirmed point and pins today to the card price", () => {
  const product = {
    id: "hist",
    date: "2026-12-07",
    offers: [
      offer({ shop: "A", url: "https://a.example/a", variant: "1", pb: 1, price: 1, conditions: ["運費未核實"] }),
      offer({ shop: "B", url: "https://b.example/b", variant: "1", pb: 2, price: 2 }),
    ],
    history: [
      { date: "2026-12-01", pb: 1, shop: "A", shops: { A: { unit: 1, pb: 1, per100g: null, one_time_unit: 1 } } },
      { date: "2026-12-07", pb: 9, shop: "B", shops: { B: { unit: 2, pb: 2, per100g: null, one_time_unit: 2 } } },
    ],
  };
  const rows = displayHistory(product);
  assert.equal(rows.some((row) => row.date === "2026-12-01" && row.pb === 1), true);
  const today = rows.find((row) => row.date === "2026-12-07");
  assert.equal(today.pb, displayOffer(product).pb);
  assert.equal(today.pb, 1);
  assert.equal(today.shops.B.pb, 2);
  const series = trendSeries(product);
  assert.equal(series.enough, true);
  assert.equal(series.points.length, 2);
  assert.equal(series.points[series.todayIndex].value, 1);
});

test("a 0.4% new low stays new_low instead of rounding into a tie", () => {
  const low = 10;
  const pb = low * 0.996;
  const product = {
    date: "2026-12-07",
    history: [
      { date: "2026-12-01", pb: low },
      { date: "2026-12-07", pb },
    ],
    offers: [offer({ shop: "A", url: "https://a.example/a", variant: "1", pb, price: pb })],
  };
  const winner = displayOffer(product);
  const gap = historyGap(product, winner);
  assert.ok(Math.round((pb / low - 1) * 100) === 0);
  assert.ok(pb < low - 1e-6);
  assert.equal(gap.kind, "new_low");

  const tied = {
    date: "2026-12-07",
    history: [
      { date: "2026-12-01", pb: low },
      { date: "2026-12-07", pb: low },
    ],
    offers: [offer({ shop: "A", url: "https://a.example/a", variant: "1", pb: low, price: low })],
  };
  assert.equal(historyGap(tied, displayOffer(tied)).kind, "at_low");

  const within = low - 5e-7;
  const tiny = {
    date: "2026-12-07",
    history: [
      { date: "2026-12-01", pb: low },
      { date: "2026-12-07", pb: within },
    ],
    offers: [offer({ shop: "A", url: "https://a.example/a", variant: "1", pb: within, price: within })],
  };
  assert.equal(historyGap(tiny, displayOffer(tiny)).kind, "at_low");

  const higher = {
    date: "2026-12-07",
    history: [
      { date: "2026-12-01", pb: 1.159 },
      { date: "2026-12-07", pb: 1.35 },
    ],
    offers: [offer({ shop: "A", url: "https://a.example/a", variant: "1", pb: 1.35, price: 13.77 })],
  };
  const above = historyGap(higher, displayOffer(higher));
  assert.equal(above.kind, "above");
  assert.equal(above.pct, 16);
});

test("2026-12-07 cards match the verified best price, badge, and trend", () => {
  const data = JSON.parse(readFileSync(new URL("../../docs/data.json", import.meta.url), "utf8"));
  const byId = Object.fromEntries(data.products.map((product) => [product.id, product]));

  const kitten = byId.orijen_cat_dry_kitten;
  const kittenBest = displayOffer(kitten);
  assert.equal(kittenBest.shop, "Pets Place");
  assert.equal(kittenBest.unit, 29.99);

  const mes = byId.l_mesitran_vet_soft;
  const mesBest = displayOffer(mes);
  assert.equal(mesBest.shop, "Agriservicebouwhuis.nl");
  assert.equal(mesBest.unit, 42.5);
  assert.equal(nlShipConfirmed(mesBest), false);
  const mesGroups = rankShops(mes);
  assert.equal(mesGroups[0].shop, mesBest.shop);
  assert.equal(mesGroups[0].openable, true);
  assert.equal(offerLink(mesBest).length > 0, true);

  const gravy = byId.rc_kitten_sterilised_gravy;
  const gravyBest = displayOffer(gravy);
  assert.equal(gravyBest.shop, "zooplus.nl");
  assert.equal(gravyBest.price, 13.77);
  assert.equal(nlShipConfirmed(gravyBest), false);
  const gravyGroups = rankShops(gravy);
  assert.equal(gravyGroups[0].shop, gravyBest.shop);
  assert.equal(gravyGroups[0].openable, true);

  const newLows = [
    "orijen_cat_dry_kitten",
    "orijen_cat_dry_six_fish",
    "orijen_cat_dry_regional_red",
    "orijen_cat_dry_fit_trim",
    "orijen_cat_dry_guardian8",
  ];
  for (const id of newLows) {
    const product = byId[id];
    const best = displayOffer(product);
    assert.equal(historyGap(product, best).kind, "new_low", id);
  }
  assert.equal(historyGap(mes, mesBest).kind, "at_low");
  const gravyGap = historyGap(gravy, gravyBest);
  assert.equal(gravyGap.kind, "above");
  assert.equal(gravyGap.pct, 16);

  const six = byId.orijen_cat_dry_six_fish;
  const sixBest = displayOffer(six);
  const sixRows = displayHistory(six);
  const sixToday = sixRows.find((row) => row.date === six.date);
  assert.equal(sixToday.pb, 14.9981);
  assert.equal(sixToday.pb, sixBest.pb);
  const shopPbs = Object.values(sixToday.shops).map((entry) => entry.pb);
  assert.ok(shopPbs.length > 0);
  assert.ok(Math.min(...shopPbs) > sixToday.pb);
  const series = trendSeries(six);
  assert.equal(series.enough, true);
  assert.equal(series.points[series.todayIndex].value, sixBest.pb);
});
