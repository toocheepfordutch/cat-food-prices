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
  ship_ok: ["可寄荷蘭", "Ships to NL", "Naar NL"],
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

const AMAZON_TAGS = {
  "amazon.nl": "toocheepfor01-21",
  "amazon.de": "toocheepfordu-21",
  "amazon.com": "tcfd0b-20",
};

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

export function makeTr(i18n, lang) {
  const map = lang === "zh" ? null : i18n?.[lang] || {};
  return (value) => {
    if (value == null || value === "") return "";
    if (!map) return String(value);
    return Object.prototype.hasOwnProperty.call(map, value) ? map[value] : String(value);
  };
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
  if (!url) return url;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const tag = AMAZON_TAGS[host];
    if (!tag) return url;
    parsed.searchParams.set("tag", tag);
    return parsed.toString();
  } catch {
    return url;
  }
}

export function shopRel() {
  return "noopener nofollow";
}

export function isRanked(offer) {
  return !!(offer && offer.in_stock && offer.verified && !offer.carried);
}

export function shipLabel(offer, t) {
  if (!offer) return "";
  if (!offer.in_stock) return t("st_oos");
  if (offer.status === "verified") return t("ship_ok");
  if (offer.status === "partly_verified") return t("st_partly");
  return t("st_unver");
}

export function shipConfirmed(offer) {
  return offer?.status === "verified";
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
    const value = product.best?.pb;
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
