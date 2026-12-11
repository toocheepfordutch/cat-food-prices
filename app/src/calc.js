import { nlShipConfirmed } from "./offers.js";

/** 熱量常數：濕食 85 kcal／100 g、乾糧 380 kcal／100 g。 */
export const WET_KCAL_PER_100G = 85;
export const DRY_KCAL_PER_100G = 380;

export const STORAGE_KEY = "catfood.calc.v5";

export const DEFAULTS = Object.freeze({
  c: 1,
  kg: 4,
  r: 40,
  p: 85,
  pw: null,
  pd: null,
  s: 20,
});

export const LIMITS = Object.freeze({
  cats: { min: 1, max: 8 },
  kg: { min: 0.5, max: 12 },
  pouch: { min: 20, max: 500 },
  pouchPrice: { min: 0.05, max: 80 },
  dryPrice: { min: 0.5, max: 400 },
  save: { min: 0, max: 50 },
});

const SHARE_KEYS = ["calc", "c", "kg", "r", "p", "pw", "pd", "s", "m", "w", "d"];

export function median(values) {
  const nums = [];
  for (const value of values) {
    const n = Number(value);
    if (Number.isFinite(n)) nums.push(n);
  }
  if (!nums.length) return null;
  nums.sort((a, b) => a - b);
  const mid = Math.floor(nums.length / 2);
  if (nums.length % 2 === 1) return nums[mid];
  return (nums[mid - 1] + nums[mid]) / 2;
}

/** 一款的一般價：運費已核實的 pb。同一家店先取最低價，再取各店中位數。 */
function productMedian(product) {
  const byShop = new Map();
  for (const offer of product?.offers || []) {
    if (!nlShipConfirmed(offer) || offer.pb == null) continue;
    const price = Number(offer.pb);
    if (!Number.isFinite(price)) continue;
    const shop = String(offer.shop || "");
    if (!byShop.has(shop)) byShop.set(shop, []);
    byShop.get(shop).push(price);
  }
  const lows = [];
  for (const prices of byShop.values()) lows.push(Math.min(...prices));
  return median(lows);
}

/**
 * 一般濕食 €／100 g、一般乾糧 €／kg。
 * 含該類所有年齡，呼叫端不要先濾成成貓。
 */
export function typicalPrices(products) {
  const wet = [];
  const dry = [];
  for (const product of products || []) {
    const value = productMedian(product);
    if (value == null) continue;
    if (product.category === "wet") wet.push(value);
    else if (product.category === "dry") dry.push(value);
  }
  return {
    wet: median(wet),
    dry: median(dry),
    wetCount: wet.length,
    dryCount: dry.length,
  };
}

/**
 * 一年花費。s 是使用者設的假設比例，不接歷史價差。
 * pouchPrice／dryPrice 省略時用一般價。
 */
export function calc({
  cats = DEFAULTS.c,
  kg = DEFAULTS.kg,
  ratio = DEFAULTS.r,
  pouchG = DEFAULTS.p,
  savePct = DEFAULTS.s,
  wetPer100g,
  dryPerKg,
  pouchPrice = null,
  dryPrice = null,
}) {
  const mer = 75 * kg ** 0.67;
  const wetKcal = (mer * ratio) / 100;
  const dryKcal = (mer * (100 - ratio)) / 100;
  const wetG = wetKcal / (WET_KCAL_PER_100G / 100);
  const dryG = dryKcal / (DRY_KCAL_PER_100G / 100);
  const pouches = pouchG > 0 ? wetG / pouchG : 0;
  const wetEach = pouchPrice != null ? pouchPrice : (wetPer100g * pouchG) / 100;
  const dryEach = dryPrice != null ? dryPrice : dryPerKg;
  const yearRaw = (pouches * wetEach + (dryG * dryEach) / 1000) * 365 * cats;
  const year = Math.round(yearRaw);
  const save = Math.max(0, Math.round((yearRaw * savePct) / 100));
  return {
    mer,
    wetKcal,
    dryKcal,
    wetG,
    dryG,
    pouches,
    pouchPrice: wetEach,
    dryPerKg: dryEach,
    yearRaw,
    year,
    save,
    lowYear: year - save,
    daily: year / 365,
    monthly: Math.round(year / 12),
  };
}

/** 可省為 0 時標題改顯示一年花費，金額由呼叫端傳入。 */
export function cardTitle(t, { cats, save, amount }) {
  const one = cats === 1;
  if (!(Number(save) > 0)) return one ? t("save_year", amount) : t("save_year_many", cats, amount);
  return one ? t("save", amount) : t("save_many", cats, amount);
}

export function formatParam(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  return String(Number(n.toFixed(4)));
}

export function formatEuro(value, lang, digits = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  const sign = n < 0 ? "-" : "";
  const [intRaw, dec] = Math.abs(n).toFixed(digits).split(".");
  const grouped = intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, lang === "nl" ? "." : ",");
  const suffix = dec ? `${lang === "nl" ? "," : "."}${dec}` : "";
  return `${sign}€${grouped}${suffix}`;
}

export function formatUnitPrice(value, lang) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  const trimmed = n.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  const [intRaw, dec = ""] = trimmed.split(".");
  const padded = dec.padEnd(2, "0");
  return formatEuro(Number(`${intRaw}.${padded}`), lang, padded.length);
}

export function formatAmount(value, digits, lang) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  const text = String(Number(n.toFixed(digits)));
  return lang === "nl" ? text.replace(".", ",") : text;
}

function readParams(input) {
  let text = String(input ?? "").trim();
  const hash = text.indexOf("#");
  if (hash >= 0) text = text.slice(0, hash);
  const query = text.indexOf("?");
  if (query >= 0) text = text.slice(query + 1);
  return new URLSearchParams(text);
}

function parseNum(raw) {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function inRange(n, { min, max }) {
  return n != null && n >= min && n <= max;
}

function snapRatio(value) {
  const snapped = Math.round(value / 5) * 5;
  return Math.min(100, Math.max(0, snapped));
}

/** 舊連結的 m／w／d。w 是每天幾包，d 是乾糧克數，p 是每包克數。 */
function legacyRatio(params) {
  const mode = params.get("m");
  if (mode === "d") return 0;
  if (mode === "w") return 100;
  if (mode !== "x" && !params.has("w") && !params.has("d")) return null;
  const pouch = parseNum(params.get("p"));
  const grams = inRange(pouch, LIMITS.pouch) && Number.isInteger(pouch) ? pouch : DEFAULTS.p;
  const wetPacks = parseNum(params.get("w"));
  const dryGrams = parseNum(params.get("d"));
  const wetKcal = (wetPacks != null && wetPacks >= 0 ? wetPacks : 0) * grams * (WET_KCAL_PER_100G / 100);
  const dryKcal = (dryGrams != null && dryGrams >= 0 ? dryGrams : 0) * (DRY_KCAL_PER_100G / 100);
  if (wetKcal + dryKcal <= 0) return DEFAULTS.r;
  return snapRatio((wetKcal / (wetKcal + dryKcal)) * 100);
}

export function hasShareParams(search) {
  const params = readParams(search);
  return SHARE_KEYS.some((key) => params.has(key));
}

/** 壞掉的欄位各自回預設。wp／dp 不讀。沒有 s 時當 20。有 r 時不再看舊的 m／w／d。 */
export function decode(search) {
  const params = readParams(search);
  const state = { ...DEFAULTS };
  const cats = parseNum(params.get("c"));
  state.c = Number.isInteger(cats) && inRange(cats, LIMITS.cats) ? cats : DEFAULTS.c;
  const kg = parseNum(params.get("kg"));
  state.kg = inRange(kg, LIMITS.kg) ? Number(kg.toFixed(1)) : DEFAULTS.kg;
  if (params.has("r")) {
    const ratio = parseNum(params.get("r"));
    state.r = Number.isInteger(ratio) && ratio >= 0 && ratio <= 100 && ratio % 5 === 0 ? ratio : DEFAULTS.r;
  } else {
    const legacy = legacyRatio(params);
    state.r = legacy == null ? DEFAULTS.r : legacy;
  }
  const pouch = parseNum(params.get("p"));
  state.p = Number.isInteger(pouch) && inRange(pouch, LIMITS.pouch) ? pouch : DEFAULTS.p;
  if (params.has("pw")) {
    const price = parseNum(params.get("pw"));
    state.pw = inRange(price, LIMITS.pouchPrice) ? Number(price.toFixed(4)) : null;
  }
  if (params.has("pd")) {
    const price = parseNum(params.get("pd"));
    state.pd = inRange(price, LIMITS.dryPrice) ? Number(price.toFixed(4)) : null;
  }
  if (params.has("s")) {
    const save = parseNum(params.get("s"));
    state.s = Number.isInteger(save) && inRange(save, LIMITS.save) ? save : DEFAULTS.s;
  }
  return state;
}

/** 分享網址。s 不是 20 才帶。不帶 wp／dp，也不改目前的網址列。 */
export function encode(state) {
  const params = new URLSearchParams();
  params.set("calc", "1");
  params.set("c", String(state.c));
  params.set("kg", formatParam(state.kg));
  params.set("r", String(state.r));
  params.set("p", String(state.p));
  if (state.pw != null) params.set("pw", formatParam(state.pw));
  if (state.pd != null) params.set("pd", formatParam(state.pd));
  if (state.s !== DEFAULTS.s) params.set("s", String(state.s));
  return params.toString();
}
