import affiliateConfig from "../../affiliate.config.json";
import { applyAffiliate, shopRel } from "./affiliate.js";

const LANGS = ["zh", "en", "nl"];
const HTML_LANG = { zh: "zh-Hant-TW", en: "en", nl: "nl" };
const LANG_KEY = "catfood.lang.v1";
const TAB_KEY = "catfood.tab.v1";
const VIEW_KEY = "catfood.view.v1";

const MON = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  nl: ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],
};

const EXTRA = {
  brand: ["Cat Prices", "Cat Prices", "Cat Prices"],
  lang_label: ["語言", "Language", "Taal"],
  nav_aria: ["商品分類", "Product categories", "Productcategorieën"],
  nav_wet: ["濕食", "Wet food", "Natvoer"],
  nav_dry: ["乾飼料", "Dry food", "Droogvoer"],
  nav_litter: ["貓砂", "Cat litter", "Kattenbakvulling"],
  nav_care: ["保健", "Health care", "Verzorging"],
  sort_label: ["排序", "Sort", "Sorteren"],
  sort_cheap: ["每單位最便宜", "Cheapest per unit", "Goedkoopst per eenheid"],
  sort_drop: ["降價最多", "Biggest price drop", "Grootste prijsdaling"],
  sort_recent: ["最近更新", "Recently updated", "Recent bijgewerkt"],
  title_suffix: ["｜每兩天更新", " · updated every 2 days", " · elke 2 dagen bijgewerkt"],
  tip_link: ["🥫 贊助罐罐", "🥫 Sponsor a can", "🥫 Trakteer op een blikje"],
  foot1: [
    "價格取「優惠價（定期配送、折扣）」與「返現後價格」中較低者，兩者不疊加。返現以既有客戶費率計算。",
    "Prices use the lower of the deal price (autoship, discounts) and the price after cashback; the two are not combined. Cashback uses existing-customer rates.",
    "Prijzen zijn de laagste van de actieprijs (abonnement, korting) en de prijs na cashback; die twee worden niet gecombineerd. Cashback volgens tarief voor bestaande klanten.",
  ],
  hero_line: [
    "比較可寄到荷蘭的貓用品單價",
    "Compare cat-supply prices that can ship to the Netherlands",
    "Vergelijk prijzen van kattenproducten die naar Nederland kunnen",
  ],
  updated_on: ["更新於 {0}", "Updated {0}", "Bijgewerkt {0}"],
  next_on: ["下次約 {0}", "Next around {0}", "Volgende rond {0}"],
  country_nl: ["荷蘭", "Netherlands", "Nederland"],
  country_be: ["比利時", "Belgium", "België"],
  country_lu: ["盧森堡", "Luxembourg", "Luxemburg"],
  country_de: ["德國", "Germany", "Duitsland"],
  country_soon: ["尚未開放", "Not open yet", "Nog niet beschikbaar"],
  country_note: [
    "比利時、盧森堡、德國的運費還沒核實，這一版不能當成可買。",
    "Belgium, Luxembourg and Germany do not have verified shipping yet, so they are not for sale here.",
    "België, Luxemburg en Duitsland hebben nog geen geverifieerde verzending en zijn hier niet te koop.",
  ],
  ship_ok: [
    "可寄荷蘭，運費已核實",
    "Shipping to the Netherlands is verified",
    "Verzending naar Nederland is geverifieerd",
  ],
  ship_unconfirmed: [
    "寄往荷蘭尚未核實",
    "Shipping to the Netherlands is not confirmed",
    "Verzending naar Nederland is niet bevestigd",
  ],
  ship_not_nl: [
    "不寄荷蘭",
    "Does not ship to the Netherlands",
    "Geen verzending naar Nederland",
  ],
  unit_mixed_care: ["每克或每粒", "per gram or capsule", "per gram of capsule"],
  autoship_badge: ["定期配送價", "Subscription price", "Abonnementsprijs"],
  open_product: ["各店與走勢", "Shops and history", "Winkels en verloop"],
  privacy: ["隱私權", "Privacy", "Privacy"],
  affiliate: ["聯盟揭露", "Affiliate disclosure", "Affiliatevermelding"],
  about: ["關於我們", "About", "Over ons"],
  foot_honest: [
    "最低價只算已核實、可寄荷蘭、而且有庫存的報價。沒核實的店會標明，不會拿來當第一名。",
    "The lowest price counts only verified, in-stock offers that can ship to the Netherlands. Unverified shops are labeled and are not ranked first.",
    "De laagste prijs telt alleen geverifieerde aanbiedingen op voorraad die naar Nederland kunnen. Niet-geverifieerde winkels zijn gelabeld en staan niet bovenaan.",
  ],
  generated: ["資料日期 {0}", "Data date {0}", "Datum van de gegevens {0}"],
  loading: ["正在讀取價格…", "Loading prices…", "Prijzen laden…"],
  load_error: [
    "價格資料讀不到。請稍後再試。",
    "The price data could not be loaded. Please try again.",
    "De prijsgegevens konden niet geladen worden. Probeer het later opnieuw.",
  ],
  promos_title: ["全站優惠", "Sitewide deals", "Acties in de hele winkel"],
  invite_title: [
    "經由站長邀請連結註冊 {0}（另開新視窗）",
    "Sign up for {0} with the site owner's invite link (opens in a new window)",
    "Meld je aan bij {0} via de uitnodigingslink van de beheerder (opent in nieuw venster)",
  ],
  cb_title: [
    "先註冊返現網站，買罐罐再拿回一點錢",
    "Sign up for a cashback site and get a bit back on every can",
    "Meld je aan bij een cashbacksite en krijg wat terug op elk blikje",
  ],
  cb_desc: [
    "網站上的「含返現」價格需要先註冊對應的返現網站，經由下面連結註冊是用站長的邀請連結。",
    "Prices marked “incl. cashback” require an account with that cashback site. The links below are the site owner's invite links.",
    "Prijzen met „incl. cashback” vereisen een account bij die cashbacksite. De links hieronder zijn uitnodigingslinks van de beheerder.",
  ],
  cb_btn: ["註冊 ↗", "Sign up ↗", "Aanmelden ↗"],
  cb_aria: [
    "註冊 {0}（站長邀請連結，另開新視窗）",
    "Sign up for {0} (site owner's invite link, opens in a new window)",
    "Aanmelden bij {0} (uitnodigingslink van de beheerder, opent in nieuw venster)",
  ],
  lowest_here: ["這一類最低", "Lowest here", "Laagste hier"],
  total: ["總價 {0}", "Total {0}", "Totaal {0}"],
  sister: ["空氣清淨機比價", "Air purifier prices", "Luchtreiniger prijzen"],
  country_label: ["收件國家", "Delivery country", "Land van bezorging"],
  std_units: ["這一類的單位", "Unit for this category", "Eenheid voor deze categorie"],
};

export const COUNTRIES = [
  { id: "nl", open: true, label: "country_nl" },
  { id: "be", open: false, label: "country_be" },
  { id: "lu", open: false, label: "country_lu" },
  { id: "de", open: false, label: "country_de" },
];

export const CATEGORY_ORDER = ["wet", "dry", "litter", "care"];

const BASE_KEY = { "100g": "per_100g", g: "per_g", kg: "per_kg", L: "per_L", capsule: "per_capsule" };
const BASE_SUFFIX = { "100g": "100g", g: "g", kg: "kg", L: "L" };

export const TIP_URL = "https://donate.stripe.com/14A28q0Hk2EweXg6pc1wY00";

export function deviceLang() {
  const list = navigator.languages?.length ? navigator.languages : [navigator.language || ""];
  for (const item of list) {
    const code = String(item || "").toLowerCase();
    if (code.startsWith("zh")) return "zh";
    if (code.startsWith("nl")) return "nl";
    if (code.startsWith("en")) return "en";
  }
  return "en";
}

export function readLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch {
    /* private mode */
  }
  return deviceLang();
}

export function writeLang(lang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* ignore */
  }
  document.documentElement.lang = HTML_LANG[lang] || "en";
}

export function readTab(valid) {
  try {
    const saved = localStorage.getItem(TAB_KEY);
    if (valid.includes(saved)) return saved;
  } catch {
    /* ignore */
  }
  return valid[0] || "wet";
}

export function writeTab(id) {
  try {
    localStorage.setItem(TAB_KEY, id);
  } catch {
    /* ignore */
  }
}

export function readSort() {
  try {
    const view = JSON.parse(localStorage.getItem(VIEW_KEY) || "{}");
    if (["cheap", "drop", "recent"].includes(view.sort)) return view.sort;
  } catch {
    /* ignore */
  }
  return "cheap";
}

export function writeSort(sort) {
  try {
    const view = JSON.parse(localStorage.getItem(VIEW_KEY) || "{}");
    view.sort = sort;
    localStorage.setItem(VIEW_KEY, JSON.stringify(view));
  } catch {
    /* ignore */
  }
}

export function makeT(ui, lang) {
  const index = { zh: 0, en: 1, nl: 2 }[lang] ?? 1;
  return (key, ...args) => {
    const row = ui?.[key] || EXTRA[key];
    let text = row ? row[index] || row[0] : key;
    args.forEach((value, i) => {
      text = text.split(`{${i}}`).join(String(value));
    });
    return text;
  };
}

const SPEC = {
  "礦物結團貓砂・吸味": ["Mineral clumping litter · odour control", "Minerale klontvormende kattenbakvulling · geurcontrole"],
  "貓用蒸乾糧・雞／牛／魚": ["Steam-dried cat food · chicken / beef / fish", "Stoomgedroogd kattenvoer · kip / rund / vis"],
  "本品免運": ["Free shipping on this item", "Gratis verzending voor dit product"],
  "運費未核實": ["Shipping not verified", "Verzending niet geverifieerd"],
  "需訂閱定期配送": ["Subscription required", "Abonnement vereist"],
  "需定期配送": ["Autoship required", "Abonnement vereist"],
  "NL 包裹 €6.99，€89 起免運（官方 shipping 頁）": [
    "NL parcel €6.99, free shipping from €89 (official shipping page)",
    "NL-pakket €6,99, gratis verzending vanaf €89 (officiële verzendpagina)",
  ],
  "依賣家而定": ["Depends on the seller", "Afhankelijk van de verkoper"],
  "Black Friday code BLACKFRIDAY2026 已失效。ORIJEN 三款最佳價回到一次價": [
    "Black Friday code BLACKFRIDAY2026 has expired. The best price for three ORIJEN foods is back to the one-time price.",
    "Black Friday-code BLACKFRIDAY2026 is verlopen. De beste prijs van drie ORIJEN-voeders is weer de eenmalige prijs.",
  ],
  "Gemak 定期配送折扣維持 -15%；RC 優惠至 11 月 28 日止；MAC's 小牛＋雞心頁面 Gemak 標示改為 -5% 優惠券 €10.63": [
    "The Gemak autoship discount stays at -15%. The Royal Canin offer runs until 28 November. On the MAC's veal and chicken heart page, Gemak is now shown as -5%, coupon €10.63.",
    "De Gemak-abonnementskorting blijft -15%. De RC-actie loopt tot 28 november. Op de pagina van MAC's kalf en kippenhart staat Gemak nu als -5%, kortingsbon €10,63.",
  ],
  "bol.com（Plaza 賣家）": ["bol.com (Plaza seller)", "bol.com (Plaza-verkoper)"],
  "Plaza 賣家": ["Plaza seller", "Plaza-verkoper"],
};

function dutchMoney(text) {
  return text.replace(/€\s?\d[\d.]*(?:[–-]\d[\d.]*)?/g, (amount) => amount.replaceAll(".", ","));
}

export function makeTr(i18n, lang) {
  const map = lang === "zh" ? null : i18n?.[lang] || {};
  const lookup = (value) => {
    if (value == null || value === "") return "";
    const text = String(value);
    if (!map) return text;
    if (SPEC[text]) return lang === "nl" ? SPEC[text][1] : SPEC[text][0];
    if (Object.prototype.hasOwnProperty.call(map, text) && !/[\u3400-\u9fff]/.test(map[text])) return map[text];
    const parts = text.split(/\s*[；;]\s*|\s*・\s*|\s*／\s*/).filter(Boolean);
    if (parts.length > 1) {
      const joined = parts.map((part) => lookup(part)).join(" · ");
      return lang === "nl" ? dutchMoney(joined) : joined;
    }
    const over = text.match(/^€([\d.,]+) 已逾門檻，免運$/);
    if (over) {
      return lang === "nl"
        ? `€${over[1].replaceAll(".", ",")} zit boven de drempel voor gratis verzending`
        : `€${over[1]} is over the free-shipping threshold`;
    }
    const cashback = text.match(/^經 (.+) 返現 €([\d.,]+)$/);
    if (cashback) {
      const amount = lang === "nl" ? cashback[2].replaceAll(".", ",") : cashback[2];
      return lang === "nl" ? `${cashback[1]}-cashback €${amount}` : `${cashback[1]} cashback €${amount}`;
    }
    return text;
  };
  return lookup;
}

export function decimals(base) {
  return base === "g" ? 3 : 2;
}

export function eur(value, base, lang) {
  if (value == null || Number.isNaN(Number(value))) return "—";
  let text = Number(value).toFixed(decimals(base));
  if (lang === "nl") text = text.replace(".", ",");
  return `€${text}`;
}

export function dayMonth(iso, lang) {
  if (!iso) return "";
  const [, month, day] = iso.split("-");
  const m = Number(month);
  const d = Number(day);
  if (lang === "zh") return `${m}月${d}日`;
  return `${d} ${MON[lang][m - 1]}`;
}

export function unitPhrase(base, t) {
  return t(BASE_KEY[base] || "per_100g");
}

export function unitSuffix(base, t) {
  if (base === "capsule") return t("u_capsule");
  return BASE_SUFFIX[base] || base;
}

export function categoryUnit(items, t) {
  const bases = [...new Set(items.map((item) => item.base))];
  if (bases.length === 1) return unitPhrase(bases[0], t);
  if (bases.includes("g") && bases.includes("capsule")) return t("unit_mixed_care");
  return bases.map((base) => unitPhrase(base, t)).join(" / ");
}

export function affUrl(url) {
  return applyAffiliate(url, affiliateConfig);
}

export { shopRel };

const SHIP_UNCONFIRMED = /運費未核實|運費未知|運費未顯示|NL運費未知|不宣稱含運|免運門檻未顯示|未顯示金額|未測結帳/;

export function nlShipConfirmed(offer) {
  if (!offer || !offer.in_stock || offer.carried || offer.status !== "verified" || !offer.verified) return false;
  const text = [...(offer.conditions || []), ...(offer.tags || []).map((tag) => tag.t || "")].join(" ");
  return !SHIP_UNCONFIRMED.test(text);
}

export function displayOffer(product) {
  const offers = product?.offers || [];
  const confirmed = offers.filter((offer) => nlShipConfirmed(offer) && offer.pb != null);
  if (confirmed.length) return confirmed.reduce((best, offer) => (offer.pb < best.pb ? offer : best));
  const fresh = offers.filter((offer) => offer.in_stock && !offer.carried && offer.pb != null);
  if (fresh.length) return fresh.reduce((best, offer) => (offer.pb < best.pb ? offer : best));
  return product?.best || null;
}

export function oneTimeBeside(product, best) {
  if (!best?.autoship) return null;
  let chosen = null;
  const consider = (shop, url, price) => {
    if (price == null || price <= best.pb + 1e-9) return;
    if (!chosen || price < chosen.pb) chosen = { shop, url, pb: price };
  };
  consider(best.shop, best.url, best.one_time_pb);
  for (const offer of product?.offers || []) {
    if (!nlShipConfirmed(offer)) continue;
    consider(offer.shop, offer.url, offer.autoship ? offer.one_time_pb : offer.pb);
  }
  return chosen;
}

function priceKey(value) {
  return Math.round(Number(value) * 10000);
}

export function displayHistory(product) {
  const offers = (product?.offers || []).filter((offer) => offer.in_stock && !offer.carried && offer.pb != null);
  const confirmed = offers.filter((offer) => nlShipConfirmed(offer));
  const blocked = new Set();
  if (confirmed.length) {
    const floor = Math.min(...confirmed.map((offer) => offer.pb));
    const groups = new Map();
    for (const offer of offers) {
      const key = priceKey(offer.pb);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(offer);
    }
    for (const [key, list] of groups) {
      if (list.every((offer) => !nlShipConfirmed(offer)) && list[0].pb < floor - 1e-6) blocked.add(key);
    }
  }
  const rows = (product?.history || [])
    .filter((row) => row?.pb != null && !(confirmed.length && blocked.has(priceKey(row.pb))))
    .map((row) => ({ ...row }));
  const winner = displayOffer(product);
  if (winner?.pb != null && product?.date) {
    const point = {
      date: product.date,
      pb: winner.pb,
      unit: winner.unit,
      per100g: winner.per100g ?? null,
      one_time_unit: winner.autoship ? winner.one_time_unit : winner.unit,
    };
    const index = rows.findIndex((row) => row.date === product.date);
    if (index >= 0) rows[index] = { ...rows[index], ...point };
    else rows.push(point);
    rows.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }
  return rows;
}

export function lowNote(product, offer, lang) {
  if (!offer || offer.pb == null) return "";
  const prev = displayHistory(product).filter((row) => row.pb != null && row.date < product.date).map((row) => row.pb);
  if (!prev.length) return "";
  const low = Math.min(...prev);
  const pct = Math.round((offer.pb / low - 1) * 100);
  if (pct <= 0) {
    return lang === "nl" ? "Gelijk aan laagste prijs ooit" : lang === "en" ? "Matches record low" : "持平歷史低價";
  }
  if (lang === "nl") return `${pct}% boven de laagste prijs`;
  if (lang === "en") return `${pct}% above the record low`;
  return `比歷史低價高 ${pct}%`;
}

export function shipLabel(offer, t) {
  if (!offer) return "";
  if (!offer.in_stock) return t("st_oos");
  if (String(offer.status || "").includes("not_nl")) return t("ship_not_nl");
  if (nlShipConfirmed(offer)) return t("ship_ok");
  return t("ship_unconfirmed");
}

export function shipConfirmed(offer) {
  return nlShipConfirmed(offer);
}

export function variantText(value) {
  return String(value || "").replace(/(\d)\s*x\s*(\d)/gi, "$1×$2");
}

export function sectionsOf(products) {
  return CATEGORY_ORDER.map((id) => ({
    id,
    items: products.filter((product) => product.category === id),
  })).filter((section) => section.items.length);
}

export function sortProducts(items, sort) {
  const price = (product) => {
    const value = displayOffer(product)?.pb;
    return value == null ? Infinity : value;
  };
  return [...items].sort((a, b) => {
    if (sort === "drop") {
      const delta = (b.drop || 0) - (a.drop || 0);
      if (delta) return delta;
    } else if (sort === "recent") {
      const delta = String(b.date || "").localeCompare(String(a.date || ""));
      if (delta) return delta;
    }
    return price(a) - price(b);
  });
}

export function assetUrl(path) {
  if (!path) return "";
  if (/^https?:/i.test(path)) return path;
  return `${import.meta.env.BASE_URL}${String(path).replace(/^\//, "")}`;
}

export function productUrl(id) {
  return `${import.meta.env.BASE_URL}product/${id}/`;
}

export { HTML_LANG, LANGS };
