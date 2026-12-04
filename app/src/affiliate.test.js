import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { applyAffiliate, encodeAffiliateUrl } from "./affiliate.js";

const MEDPETS = "https://www.medpets.nl/nl/p?id=1&x=2";
const AMAZON_SEARCH = "https://www.amazon.nl/s?k=royal+canin+kitten";
const configPath = new URL("../../affiliate.config.json", import.meta.url);
const realConfig = JSON.parse(readFileSync(configPath, "utf8"));

test("awin encodes ued", () => {
  const config = { shops: { "medpets.nl": { type: "awin", mid: "100", affid: "TESTAFF" } } };
  const out = applyAffiliate(MEDPETS, config);
  const encoded = encodeAffiliateUrl(MEDPETS);
  assert.equal(out, `https://www.awin1.com/cread.php?awinmid=100&awinaffid=TESTAFF&ued=${encoded}`);
  const ued = out.split("ued=")[1];
  assert.equal(ued.includes("id=1&x=2"), false);
  assert.equal(ued.includes("%3F"), true);
  assert.equal(ued.includes("%26"), true);
});

test("query appends tag with ampersand when other params exist", () => {
  const config = { shops: { "amazon.nl": { type: "query", params: { tag: "sample-tag" } } } };
  assert.equal(applyAffiliate(AMAZON_SEARCH, config), "https://www.amazon.nl/s?k=royal+canin+kitten&tag=sample-tag");
});

test("unconfigured domain is unchanged", () => {
  const url = "https://www.bol.com/nl/p/123?x=1";
  assert.equal(applyAffiliate(url, { shops: {} }), url);
  assert.equal(applyAffiliate(url, realConfig), url);
});

test("blank affid is unchanged", () => {
  for (const affid of ["", null, "  "]) {
    const config = { shops: { "medpets.nl": { type: "awin", mid: "81519", affid } } };
    assert.equal(applyAffiliate(MEDPETS, config), MEDPETS);
  }
});

test("template inserts the encoded url", () => {
  const config = { shops: { "brekz.nl": { type: "template", template: "https://example.invalid/click?u={encoded_url}" } } };
  const url = "https://www.brekz.nl/a?b=1&c=2";
  const out = applyAffiliate(url, config);
  assert.equal(out, `https://example.invalid/click?u=${encodeAffiliateUrl(url)}`);
  assert.equal(out.split("u=")[1].includes("b=1&c=2"), false);
});

test("real config does not rewrite inactive shops", () => {
  for (const url of [
    "https://www.medpets.nl/some/item?id=1",
    "https://www.zooplus.nl/shop/cats",
    "https://www.zooplus.be/shop/cats",
    "https://www.bitiba.nl/x",
    "https://www.amazon.es/dp/B0BY8P3G1P",
  ]) {
    assert.equal(applyAffiliate(url, realConfig), url);
  }
  for (const host of ["medpets.nl", "zooplus.nl", "zooplus.be"]) {
    assert.equal(String(realConfig.shops[host].affid).trim(), "");
  }
});
