import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { lowChipKind, makeT } from "./format.js";

const home = readFileSync(new URL("./Home.jsx", import.meta.url), "utf8");
const lowCard = home.slice(home.indexOf("function LowCard"), home.indexOf("function CatButtons"));

test("lowChipKind uses the yellow chip only under 0.05", () => {
  assert.equal(lowChipKind(0), "low");
  assert.equal(lowChipKind(0.049), "low");
  assert.equal(lowChipKind(0.05), "near");
  assert.equal(lowChipKind(1.2), "near");
  assert.equal(lowChipKind(2), "near");
  assert.equal(lowChipKind(5), "near");
});

test("record low chip copy in zh, en, and nl", () => {
  const expectChip = {
    zh: ["歷史新低", "接近歷史低價"],
    en: ["Lowest so far", "Near the low"],
    nl: ["Laagste tot nu toe", "Bijna laagste prijs"],
  };
  for (const lang of ["zh", "en", "nl"]) {
    const t = makeT(null, lang);
    assert.equal(t("low_chip"), expectChip[lang][0]);
    assert.equal(t("low_near"), expectChip[lang][1]);
    assert.equal(lowChipKind(0) === "low" ? t("low_chip") : t("low_near"), expectChip[lang][0]);
    assert.equal(lowChipKind(1) === "low" ? t("low_chip") : t("low_near"), expectChip[lang][1]);
  }
});

test("section title and note stay the same", () => {
  const titles = {
    zh: ["歷史新低", "今天的單價等於歷史最低，或只高出 2% 以內"],
    en: ["Record lows", "Today's price equals the record low, or is within 2% of it"],
    nl: ["Laagste prijzen ooit", "Prijs van vandaag is gelijk aan of binnen 2% van de laagste prijs ooit"],
  };
  for (const lang of ["zh", "en", "nl"]) {
    const t = makeT(null, lang);
    assert.equal(t("low_h"), titles[lang][0]);
    assert.equal(t("low_note"), titles[lang][1]);
  }
});

test("LowCard drops the gap sentence and the one-time purchase line", () => {
  assert.equal(lowCard.includes("low_eq"), false);
  assert.equal(lowCard.includes("low_gap"), false);
  assert.equal(lowCard.includes("StatusLine"), false);
  assert.equal(lowCard.includes("low_near"), true);
  assert.equal(lowCard.includes("lowChipKind"), true);
  assert.equal(lowCard.includes("autoship_badge"), true);
});

test("recordLow admission is unchanged", () => {
  const rule = home.slice(home.indexOf("function recordLow"), home.indexOf("function recordLows"));
  assert.match(rule, /size < 7/);
  assert.match(rule, /gap <= 2 \+ 1e-9/);
  assert.equal(rule.includes("lowChipKind"), false);
});
