import assert from "node:assert/strict";
import test from "node:test";
import { cleanShopName, cleanSpec } from "./format.js";

test("shop names drop domain suffixes and keep seller notes", () => {
  assert.equal(cleanShopName("zooplus.nl"), "zooplus");
  assert.equal(cleanShopName("zooplus.com"), "zooplus");
  assert.equal(cleanShopName("Bitiba"), "Bitiba");
  assert.equal(cleanShopName("bol.com"), "bol");
  assert.equal(cleanShopName("Huisdieren.nl"), "Huisdieren");
  assert.equal(cleanShopName("Amazon.nl（賣家 Best Petfoods）"), "Amazon（賣家 Best Petfoods）");
  assert.equal(cleanShopName("Pharmapets.be"), "Pharmapets");
  assert.equal(cleanShopName("DingoVet.bg"), "DingoVet");
  assert.equal(cleanShopName("Futterplatz.de"), "Futterplatz");
  assert.equal(cleanShopName("Amazon.es"), "Amazon");
  assert.equal(cleanShopName("Amianimal.com"), "Amianimal");
});

test("specs drop crawler ids and keep a short pack size", () => {
  assert.equal(cleanSpec("2x18L [178051.6]"), "2×18L");
  assert.equal(cleanSpec("1x18L [178051.5]"), "1×18L");
  assert.equal(cleanSpec("2x18L [398457.7]"), "2×18L");
  assert.equal(cleanSpec("1x18L [398457.6]"), "1×18L");
  assert.equal(cleanSpec("12x85g anin Sterilised Kitten in Saus 12 x 85 g [1200123.2]"), "12×85g");
  assert.equal(cleanSpec("Dômes Pharma/TVM60caps regional package; one-time Achat unique"), "60 caps");
  assert.equal(cleanSpec("Dômes Pharma TVM France 60caps；GTIN5027314498779"), "60 caps");
  assert.equal(cleanSpec("60 Capsules（頁面編號 570117044-6593＝Dechra 標籤 EAN；製造商 AST Farma）"), "60 caps");
  assert.equal(cleanSpec("Prime Kitten70g EAN8606014102901"), "70g");
  assert.equal(cleanSpec("12x85g（JSON-LD EAN 9003579007129）"), "12×85g");
  assert.equal(cleanSpec("85g 餐包"), "85g 餐包");
  assert.equal(cleanSpec("礦物結團貓砂・吸味"), "礦物結團貓砂・吸味");
  assert.equal(cleanSpec("1.8kg"), "1.8kg");
});
