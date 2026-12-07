import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  DEFAULTS,
  STORAGE_KEY,
  calc,
  decode,
  encode,
  formatEuro,
  formatUnitPrice,
  hasShareParams,
  typicalPrices,
} from "./calc.js";

function offer(pb, shop, extra = {}) {
  return {
    shop,
    pb,
    in_stock: true,
    verified: true,
    status: "verified",
    conditions: [],
    tags: [],
    ...extra,
  };
}

function item(id, category, age, price) {
  return {
    id,
    category,
    age,
    offers: [offer(price, "shop")],
  };
}

/** 2026-12-07 各款店價中位數，一款一筆，不是整份 data.json。 */
function dec07() {
  return [
    item("rc", "wet", "kitten", 1.6667),
    item("macs", "wet", "kitten", 0.9079),
    item("mjamjam", "wet", "kitten", 1.1298),
    item("farmina", "wet", "kitten", 2.3804),
    item("ziwi-wet", "wet", "all", 2.2973),
    item("orijen-kitten", "dry", "kitten", 19.8056),
    item("orijen-original", "dry", "all", 18.3056),
    item("orijen-six", "dry", "all", 20.1389),
    item("orijen-red", "dry", "all", 21.0944),
    item("orijen-tundra", "dry", "all", 23.3167),
    item("orijen-fit", "dry", "adult", 18.52225),
    item("orijen-guardian", "dry", "adult", 20.42775),
    item("ziwi-dry", "dry", null, 37.9545),
  ];
}

function spend(overrides = {}) {
  const prices = typicalPrices(dec07());
  return calc({
    cats: 1,
    kg: 4,
    ratio: 40,
    pouchG: 85,
    savePct: 20,
    wetPer100g: prices.wet,
    dryPerKg: prices.dry,
    ...overrides,
  });
}

test("storage key is catfood.calc.v5", () => {
  assert.equal(STORAGE_KEY, "catfood.calc.v5");
});

test("typical prices use every age and are not hardcoded", () => {
  const prices = typicalPrices(dec07());
  assert.equal(prices.wetCount, 5);
  assert.equal(prices.dryCount, 8);
  assert.equal(prices.wet, 1.6667);
  assert.ok(Math.abs(prices.dry - 20.283325) < 1e-9);
  const source = readFileSync(new URL("./calc.js", import.meta.url), "utf8");
  assert.equal(source.includes("1.6667"), false);
  assert.equal(source.includes("20.283325"), false);
  assert.equal(source.includes("765"), false);

  const adultsOnly = dec07().filter((product) => !(product.category === "wet" && product.age === "kitten"));
  assert.equal(typicalPrices(adultsOnly).wet, 2.2973);
  const dryAdults = dec07().filter((product) => !(product.category === "dry" && product.age === "kitten"));
  assert.ok(Math.abs(typicalPrices(dryAdults).dry - 20.42775) < 1e-9);

  const extra = [...dec07(), item("new-wet", "wet", "kitten", 0.4)];
  assert.notEqual(typicalPrices(extra).wet, prices.wet);
});

test("shop median ignores unconfirmed offers and is not the minimum", () => {
  const product = {
    category: "wet",
    offers: [
      offer(1, "A"),
      offer(100, "A"),
      offer(10, "B"),
      offer(20, "C"),
      offer(0.01, "Cheap", { conditions: ["運費未核實"] }),
      offer(0.02, "Carried", { carried: true }),
    ],
  };
  assert.equal(typicalPrices([product]).wet, 20);
});

test("4 kg wet plus dry kcal equals MER at every 5% step", () => {
  const mer = 75 * 4 ** 0.67;
  for (let ratio = 0; ratio <= 100; ratio += 5) {
    const row = calc({
      cats: 1,
      kg: 4,
      ratio,
      pouchG: 85,
      savePct: 20,
      wetPer100g: 1,
      dryPerKg: 1,
    });
    assert.ok(Math.abs(row.wetKcal + row.dryKcal - mer) <= 1e-9, `r=${ratio}`);
  }
});

test("default year, save, and the ratio edges", () => {
  const base = spend();
  assert.equal(base.year, 765);
  assert.equal(base.save, 153);
  assert.equal(base.lowYear, 612);
  assert.equal(base.daily.toFixed(2), "2.10");
  assert.equal(base.monthly, 64);

  const dryOnly = spend({ ratio: 0 });
  assert.equal(dryOnly.year, 370);
  assert.equal(dryOnly.save, 74);

  const wetOnly = spend({ ratio: 100 });
  assert.equal(wetOnly.year, 1359);
  assert.equal(wetOnly.save, 272);

  const two = spend({ cats: 2 });
  assert.equal(two.year, 1531);
  assert.equal(two.save, 306);

  assert.equal(spend({ savePct: 10 }).save, 77);
  assert.equal(spend({ savePct: 0 }).save, 0);
  assert.equal(spend({ savePct: 0 }).lowYear, 765);
});

test("money formatting", () => {
  assert.equal(formatEuro(1359, "zh"), "€1,359");
  assert.equal(formatEuro(1359, "nl"), "€1.359");
  assert.equal(formatEuro(2.09589, "en", 2), "€2.10");
  assert.equal(formatEuro(2.09589, "nl", 2), "€2,10");
  assert.equal(formatUnitPrice(1.6667, "zh"), "€1.6667");
  assert.equal(formatUnitPrice(20.283325, "nl"), "€20,2833");
});

test("share url roundtrip, legacy params, and bad values", () => {
  assert.equal(encode(DEFAULTS), "calc=1&c=1&kg=4&r=40&p=85");
  assert.equal(encode(DEFAULTS).includes("s="), false);
  assert.equal(encode(DEFAULTS).includes("wp="), false);
  assert.equal(encode(DEFAULTS).includes("dp="), false);

  const custom = { ...DEFAULTS, c: 2, kg: 3.5, r: 0, p: 100, pw: 1.5, pd: 18, s: 0 };
  assert.equal(encode(custom), "calc=1&c=2&kg=3.5&r=0&p=100&pw=1.5&pd=18&s=0");
  assert.deepEqual(decode(encode(custom)), custom);
  assert.deepEqual(decode(encode(DEFAULTS)), { ...DEFAULTS });
  assert.doesNotMatch(encode(custom), /(^|&)(wp|dp)=/);

  const ignored = decode("?calc=1&c=1&kg=4&r=40&p=85&wp=0.2&dp=5");
  assert.deepEqual(ignored, { ...DEFAULTS });
  assert.equal(hasShareParams("?wp=1&dp=2"), false);
  assert.equal(hasShareParams("?calc=1"), true);
  assert.equal(hasShareParams("https://example.test/cat/?m=d#top"), true);

  assert.equal(decode("m=d").r, 0);
  assert.equal(decode("m=w").r, 100);
  assert.equal(decode("m=x&w=1&p=85&d=31").r, 40);
  assert.equal(decode("?m=x&w=1&p=85&d=31").p, 85);
  assert.equal(decode("r=10&m=w").r, 10);
  assert.equal(decode("calc=1&c=1&kg=4&r=40&p=85").s, 20);

  const broken = decode("calc=1&c=no&kg=-1&r=101&p=0&s=80&pw=abc&pd=-5");
  assert.deepEqual(broken, { ...DEFAULTS });
  const mixed = decode("calc=1&c=0&kg=6&r=13&p=90&s=10");
  assert.equal(mixed.c, 1);
  assert.equal(mixed.kg, 6);
  assert.equal(mixed.r, 40);
  assert.equal(mixed.p, 90);
  assert.equal(mixed.s, 10);
  assert.equal(decode("r=15").r, 15);
  assert.equal(decode("r=13&m=d").r, 40);
});
