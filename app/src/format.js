import affiliateConfig from "../../affiliate.config.json" with { type: "json" };
import { applyAffiliate, shopRel } from "./affiliate.js";
import { displayOffer, historyGap, nlShipConfirmed } from "./offers.js";

export {
  RANK_PREVIEW,
  displayHistory,
  displayOffer,
  historyGap,
  nlShipConfirmed,
  offerLink,
  offerUnitPrice,
  oneTimeBeside,
  purchaseLine,
  previewRanks,
  rankShops,
  trendSeries,
} from "./offers.js";

const LANGS = ["zh", "en", "nl"];
const HTML_LANG = { zh: "zh-Hant-TW", en: "en", nl: "nl" };
const LANG_KEY = "catfood.lang.v1";
const TAB_KEY = "catfood.tab.v1";
const VIEW_KEY = "catfood.view.v1";
const THEME_KEY = "catfood.theme.v1";

const MON = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  nl: ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],
};

/** 設計稿新增文案。makeT 先查這裡，避免 data.json 裡較舊的同名句子蓋掉。 */
const MX = {
  save: ["一隻貓一年可省約 {0}", "Save about {0} a year", "Bespaar {0} per jaar"],
  save_many: ["{0} 隻貓一年可省約 {1}", "Save about {1} a year · {0} cats", "Bespaar {1} per jaar · {0} katten"],
  save_year: ["一隻貓一年花費約 {0}", "About {0} a year", "Ongeveer {0} per jaar"],
  save_year_many: ["{0} 隻貓一年花費約 {1}", "About {1} a year · {0} cats", "Ongeveer {1} per jaar · {0} katten"],
  save_s: ["一年花費約 {0}・點開自己算", "About {0} a year · open to calculate", "Ongeveer {0} per jaar · reken zelf"],
  save_s_open: ["一年花費約 {0}・點一下收合", "About {0} a year · tap to close", "Ongeveer {0} per jaar · tik om te sluiten"],
  share: ["分享", "Share", "Delen"],
  copied: ["已複製計算機連結", "Calculator link copied", "Rekenlink gekopieerd"],
  calc_aria: ["一年花費計算機", "Yearly cost calculator", "Jaarkostenrekenmachine"],
  calc_wait: ["一年花費計算機", "Yearly cost calculator", "Jaarkostenrekenmachine"],
  calc_wait_s: ["價格讀取後可計算", "Ready once prices have loaded", "Klaar zodra de prijzen geladen zijn"],
  calc_save_why: [
    "買在低價，比一般價省約 {0}%",
    "Buy at a low price and save about {0}% vs. the usual price",
    "Koop voordelig en bespaar ongeveer {0}% t.o.v. de gewone prijs",
  ],
  calc_bar: ["可省約 {0}", "About {0} saved", "Ongeveer {0} bespaard"],
  calc_split: ["每天 {0}・每月 {1}", "{0} a day · {1} a month", "{0} per dag · {1} per maand"],
  calc_food_mix: ["每天約 {0} 包濕食・乾糧 {1} g", "About {0} wet pouches · {1} g dry a day", "Ongeveer {0} zakjes nat · {1} g droog per dag"],
  calc_food_wet: ["每天約 {0} 包濕食", "About {0} wet pouches a day", "Ongeveer {0} zakjes natvoer per dag"],
  calc_food_dry: ["每天乾糧約 {0} g", "About {0} g dry food a day", "Ongeveer {0} g droogvoer per dag"],
  calc_low: ["估算低價一年 {0}", "Estimated low-price year {0}", "Geschat jaar bij lage prijs {0}"],
  calc_cats: ["貓數", "Cats", "Katten"],
  calc_less: ["減少", "Decrease", "Minder"],
  calc_more: ["增加", "Increase", "Meer"],
  calc_kg: ["體重（公斤）", "Weight (kg)", "Gewicht (kg)"],
  calc_slider: ["濕食熱量", "Wet-food calories", "Calorieën natvoer"],
  calc_slider_value: ["濕食佔每天熱量 {0}%", "Wet food is {0}% of daily calories", "Natvoer is {0}% van de calorieën per dag"],
  calc_dry_end: ["只吃乾糧", "Dry only", "Alleen droog"],
  calc_wet_end: ["只吃濕食", "Wet only", "Alleen nat"],
  calc_adjust: ["調整價格與比例", "Adjust prices and percentage", "Prijzen en percentage"],
  calc_typical_wet: ["一般濕食 {0}／100 g", "Usual wet food {0}/100 g", "Gewoon natvoer {0}/100 g"],
  calc_typical_dry: ["一般乾糧 {0}／kg", "Usual dry food {0}/kg", "Gewoon droogvoer {0}/kg"],
  calc_pw: ["自己的濕食每包價", "Your price per wet pouch", "Jouw prijs per zakje natvoer"],
  calc_pd: ["自己的乾糧每公斤", "Your dry food price per kg", "Jouw prijs per kg droogvoer"],
  calc_pouch: ["每包克數", "Grams per pouch", "Gram per zakje"],
  calc_s: ["估算比例", "Estimated percentage", "Geschat percentage"],
  calc_s_note: ["這是假設，用來估算可省多少。", "This percentage is an assumption for the estimate.", "Dit percentage is een aanname voor de schatting."],
  low_h: ["歷史新低", "Record lows", "Laagste prijzen ooit"],
  low_note: ["今天的單價等於歷史最低，或只高出 2% 以內", "Today's price equals the record low, or is within 2% of it", "Prijs van vandaag is gelijk aan of binnen 2% van de laagste prijs ooit"],
  low_chip: ["歷史新低", "Lowest so far", "Laagste tot nu toe"],
  low_near: ["接近歷史低價", "Near the low", "Bijna laagste prijs"],
  low_gap: ["高出歷史最低 {0}%", "{0}% above record low", "{0}% boven laagste ooit"],
  low_eq: ["等於歷史最低", "Equals record low", "Gelijk aan laagste ooit"],
  all_h: ["完整比價", "All prices", "Alle prijzen"],
  ok_s: ["運費已核實", "Shipping verified", "Verzending geverifieerd"],
  no_s: ["運費未核實", "Shipping not verified", "Verzending niet geverifieerd"],
  n_shops: ["比較 {0} 家店與價格走勢", "Compare {0} shops & price trend", "Vergelijk {0} winkels & prijsverloop"],
  hide: ["收起", "Hide", "Verberg"],
  chart_h: ["{0}最低價走勢", "Lowest price per {0}", "Laagste prijs per {0}"],
  rank_h: ["店家排名", "Shop ranking", "Winkelranglijst"],
  full: ["看完整商品頁 ›", "Full product page ›", "Volledige productpagina ›"],
  filt: ["篩選", "Filters", "Filters"],
  filt_h: ["篩選與商品", "Filters & products", "Filters & producten"],
  only_deal: ["只看有折扣或返現", "Deals or cashback only", "Alleen korting of cashback"],
  show_prod: ["選擇要看的商品", "Choose products to show", "Kies welke producten je ziet"],
  more_save_h: ["先註冊返現網站，買罐罐再拿回一點錢", "Sign up for a cashback site and get a bit back on every can", "Meld je aan bij een cashbacksite en krijg wat terug op elk blikje"],
  go_x: ["前往 {0}", "Go to {0}", "Naar {0}"],
  unit_of: ["單位：{0}", "Unit: {0}", "Eenheid: {0}"],
  not_nl: ["不寄荷蘭", "Doesn't ship to NL", "Geen verzending naar NL"],
  oos: ["缺貨", "Out of stock", "Uitverkocht"],
  today: ["今天", "Today", "Vandaag"],
  lowest: ["最低", "Lowest", "Laagste"],
  details: ["詳細資料：價格怎麼算、備註", "Details: how prices are calculated, notes", "Details: berekening, opmerkingen"],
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
  open_product: ["看完整商品頁", "See the full product page", "Bekijk de volledige productpagina"],
  compare_n: ["比較 {0} 家店與價格走勢", "Compare {0} shops & price trend", "Vergelijk {0} winkels & prijsverloop"],
  trend_title: ["價格走勢", "Price trend", "Prijsverloop"],
  trend_need: ["紀錄還不夠，無法畫走勢", "Not enough history to draw a trend", "Nog te weinig gegevens om een verloop te tekenen"],
  trend_chart_aria: ["價格走勢，今天 {0}，最低 {1}", "Price trend, today {0}, lowest {1}", "Prijsverloop, vandaag {0}, laagste {1}"],
  mark_today: ["今天", "Today", "Vandaag"],
  mark_low: ["最低", "Lowest", "Laagste"],
  mark_both: ["今天，也是最低", "Today, and the lowest", "Vandaag, en de laagste"],
  rank_title: ["店家排名", "Shop ranking", "Winkelranglijst"],
  diff_size: ["不同規格", "Different size", "Ander formaat"],
  other_variants: ["其他規格", "Other sizes", "Andere formaten"],
  once_short: ["單次", "One-time", "Eenmalig"],
  go_shop: ["前往商店", "Go to shop", "Naar winkel"],
  data_on: ["資料日期 {0}", "Data date {0}", "Datum {0}"],
  show_rest: ["顯示其他 {0} 筆", "Show {0} more", "Toon nog {0}"],
  show_less: ["只顯示前 5 家", "Show the first 5 shops", "Toon de eerste 5 winkels"],
  privacy: ["隱私權", "Privacy", "Privacy"],
  affiliate: ["聯盟揭露", "Affiliate disclosure", "Affiliatevermelding"],
  about: ["關於我們", "About", "Over ons"],
  foot_honest: [
    "最低價只算已核實、而且有庫存的報價。運費尚未核實會加註，但仍可成為最低價。未核實的店會標明，不會拿來當第一名。",
    "The lowest price counts only verified, in-stock offers. If shipping is not yet verified, the offer is labeled but can still be the lowest price. Unverified shops are labeled and are not ranked first.",
    "De laagste prijs telt alleen geverifieerde aanbiedingen op voorraad. Als de verzending nog niet is geverifieerd, wordt dat vermeld, maar de aanbieding kan nog steeds de laagste prijs zijn. Niet-geverifieerde winkels zijn gelabeld en staan niet bovenaan.",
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
  lv_low: ["偏低", "Low", "Laag"],
  lv_typical: ["一般", "Typical", "Normaal"],
  lv_high: ["偏高", "High", "Hoog"],
  lv_now: ["目前價格", "Price now", "Prijs nu"],
  lv_n: ["{0} 筆紀錄", "{0} records", "{0} metingen"],
  lv_span: ["近 {0} 天 · {1} 筆", "Last {0} days · {1} records", "Laatste {0} dagen · {1} metingen"],
  trend_half: ["近半年", "Last 6 months", "Laatste halfjaar"],
  trend_ndays: ["近 {0} 天", "Last {0} days", "Laatste {0} dagen"],
  trend_records: ["{0} 筆紀錄", "{0} records", "{0} metingen"],
  trend_only: ["只顯示最近 180 天", "Only the last 180 days", "Alleen de laatste 180 dagen"],
  outlier_note: [
    "單日異常，未算進最低／最高",
    "One-day spike, left out of the low and high",
    "Eendagspiek, niet meegeteld in laag en hoog",
  ],
  lv_aria: [
    "今日 {0}，價格{1}；偏低 ≤ {2}，偏高 ≥ {3}",
    "Today {0}, price is {1}; low ≤ {2}, high ≥ {3}",
    "Vandaag {0}, prijs is {1}; laag ≤ {2}, hoog ≥ {3}",
  ],
  lv_scale_low: ["偏低 ≤ {0}", "Low ≤ {0}", "Laag ≤ {0}"],
  lv_scale_high: ["偏高 ≥ {0}", "High ≥ {0}", "Hoog ≥ {0}"],
  lv_stable: ["價格穩定", "Price stable", "Prijs stabiel"],
  range_h: ["近 {0} 天價格區間", "Last {0}-day price range", "Prijsbereik laatste {0} dagen"],
  range_today: ["今天 {0}", "Today {0}", "Vandaag {0}"],
  range_min: ["最低 {0}", "Low {0}", "Laag {0}"],
  range_max: ["最高 {0}", "High {0}", "Hoog {0}"],
  range_flat: ["價格沒什麼變動", "Price barely changed", "Prijs nauwelijks veranderd"],
  range_aria: [
    "近 {0} 天價格區間，最低 {1}，最高 {2}，今天 {3}",
    "Price range over the last {0} days, low {1}, high {2}, today {3}",
    "Prijsbereik van de laatste {0} dagen, laag {1}, hoog {2}, vandaag {3}",
  ],
  above_low: ["比歷史低價高 {0}%", "{0}% above the record low", "{0}% boven de laagste prijs"],
  at_low: ["持平歷史低價", "Matches record low", "Gelijk aan laagste prijs ooit"],
  new_low: ["新低價", "New low", "Nieuwe laagste prijs"],
  drop_pct: ["降價 {0}%", "Down {0}%", "{0}% gedaald"],
  drop_badge: [
    "比近 30 天高點低 {0}%",
    "{0}% below its 30-day high",
    "{0}% lager dan hoogste prijs (30 dagen)",
  ],
  first_order: ["新客首單價", "New-customer price", "Prijs nieuwe klant"],
  first_price: ["新客首單價 {0}", "New-customer price {0}", "Prijs nieuwe klant {0}"],
  sister: ["空氣清淨機比價", "Air purifier prices", "Luchtreiniger prijzen"],
  country_label: ["收件國家", "Delivery country", "Land van bezorging"],
  std_units: ["這一類的單位", "Unit for this category", "Eenheid voor deze categorie"],
  theme_to_light: ["切換為白天模式", "Switch to day mode", "Schakel naar dagmodus"],
  theme_to_dark: ["切換為黑夜模式", "Switch to night mode", "Schakel naar nachtmodus"],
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

export function readTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* private mode */
  }
  return "dark";
}

export function writeTheme(theme) {
  const next = theme === "light" ? "light" : "dark";
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* ignore */
  }
  document.documentElement.dataset.theme = next;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", next === "light" ? "#f6f1e8" : "#282828");
  return next;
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
    const row = MX[key] || ui?.[key] || EXTRA[key];
    let text = row ? row[index] || row[0] : key;
    args.forEach((value, i) => {
      text = text.split(`{${i}}`).join(String(value));
    });
    return text;
  };
}

/** 歷史新低卡片的標籤。gap < 0.05 是黃標，其餘（已通過 2% 准入的）是綠標。 */
export function lowChipKind(gap) {
  return Number(gap) < 0.05 ? "low" : "near";
}

const SPEC = {
  "礦物結團貓砂・吸味": ["Mineral clumping litter · odour control", "Minerale klontvormende kattenbakvulling · geurcontrole"],
  "貓用蒸乾糧・雞／牛／魚": ["Steam-dried cat food · chicken / beef / fish", "Stoomgedroogd kattenvoer · kip / rund / vis"],
  "本品免運": ["Free shipping on this item", "Gratis verzending voor dit product"],
  "1x800g Kitten 火雞＋兔肉": ["1x800g Kitten turkey + rabbit", "1x800g Kitten kalkoen + konijn"],
  "6x200g Kitten 火雞＋兔肉": ["6x200g Kitten turkey + rabbit", "6x200g Kitten kalkoen + konijn"],
  "折扣": ["Discount", "Korting"],
  "每月訂閱 -6%": ["Monthly subscription -6%", "Maandelijks abonnement -6%"],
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

const WEEK = {
  zh: ["週日", "週一", "週二", "週三", "週四", "週五", "週六"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  nl: ["zo", "ma", "di", "wo", "do", "vr", "za"],
};

export function weekdayName(iso, lang) {
  const ms = Date.parse(`${iso}T00:00:00Z`);
  if (!Number.isFinite(ms)) return "";
  const names = WEEK[lang] || WEEK.en;
  return names[new Date(ms).getUTCDay()] || "";
}

export function shortDay(iso, lang) {
  if (!iso) return "";
  const [, month, day] = iso.split("-");
  const m = Number(month);
  const d = Number(day);
  if (!m || !d) return "";
  if (lang === "zh") return `${m}/${d}`;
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

export function lowNote(product, offer, lang) {
  const gap = historyGap(product, offer);
  if (!gap) return "";
  if (gap.kind === "new_low") {
    return lang === "nl" ? "Nieuwe laagste prijs" : lang === "en" ? "New low" : "新低價";
  }
  if (gap.kind === "at_low") {
    return lang === "nl" ? "Gelijk aan laagste prijs ooit" : lang === "en" ? "Matches record low" : "持平歷史低價";
  }
  if (lang === "nl") return `${gap.pct}% boven de laagste prijs`;
  if (lang === "en") return `${gap.pct}% above the record low`;
  return `比歷史低價高 ${gap.pct}%`;
}

/** 偏低線與偏高線差距在這個以內（濕食就是 €0.01/100g）時，兩端數字會擠成同一價，不畫三段條。 */
export const LEVEL_FLAT_GAP = 0.01;

export function levelIsFlat(level) {
  if (!level || level.status !== "ok") return false;
  const p25 = Number(level.p25);
  const p75 = Number(level.p75);
  if (!Number.isFinite(p25) || !Number.isFinite(p75)) return false;
  return p75 - p25 <= LEVEL_FLAT_GAP + 1e-9;
}

function bandAt(pos) {
  if (pos < 1 / 3 - 1e-9) return "low";
  if (pos < 2 / 3 - 1e-9) return "typical";
  return "high";
}

/** 三段等寬：最低–p25、p25–p75、p75–最高。標記落在與「偏低／一般／偏高」相同的那一段。 */
export function levelPosition(level) {
  if (!level || level.status !== "ok") return null;
  const nums = ["cur", "p25", "p75", "min", "max"].map((key) => Number(level[key]));
  if (nums.some((value) => !Number.isFinite(value))) return null;
  const [cur, p25, p75, min, max] = nums;
  const seg = (value, start, end) => (end > start ? Math.min(1, Math.max(0, (value - start) / (end - start))) : 0.5);
  let pos = cur <= p25 ? seg(cur, min, p25) / 3 : cur >= p75 ? (2 + seg(cur, p75, max)) / 3 : (1 + seg(cur, p25, p75)) / 3;
  pos = Math.min(0.97, Math.max(0.03, pos));
  const named = level.level;
  if ((named === "low" || named === "typical" || named === "high") && bandAt(pos) !== named) {
    pos = named === "low" ? 1 / 6 : named === "high" ? 5 / 6 : 0.5;
  }
  return pos;
}

export function dropPercent(product) {
  const value = Number(product?.drop);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value);
}

export function isFirstOrder(offer) {
  return /首單/.test(String(offer?.basis || ""));
}

/** 這筆報價自己是首單價，或另有新客首單價時，回傳徽章文案。 */
export function firstOrderLabel(offer, base, lang, t) {
  if (!offer) return "";
  const price = offer.new_customer?.pb;
  const amount = price != null && !Number.isNaN(Number(price)) ? `${eur(price, base, lang)}/${unitSuffix(base, t)}` : "";
  if (!isFirstOrder(offer) && !amount) return "";
  if (amount) return t("first_price", amount);
  return t("first_order");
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

const SHOP_TLD = /(?:nl|be|es|de|bg|com|fr|it|eu|hr|sk|lt|ee|lu|si|pt|at|pl)/i;

/** 顯示用店名：去掉網域後綴，括號裡的賣家註記留著。 */
export function cleanShopName(name) {
  return String(name || "")
    .replace(new RegExp(`\\.${SHOP_TLD.source}\\b`, "gi"), "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const SPEC_NOISE = /regional package|one-time|achat unique|gtin|ean|json-ld|頁面編號|製造商|標籤/i;
const SIZE_LEAD = /^(\d+(?:[.,]\d+)?(?:×\d+(?:[.,]\d+)?)?\s*(?:kg|g|mg|ml|l|capsules|capsule|caps))\b/i;
const SIZE_ANY = /(\d+(?:[.,]\d+)?(?:×\d+(?:[.,]\d+)?)?(?:kg|g|mg|ml|l))\b/i;
const CAPS_ANY = /(\d+)\s*(?:capsules|capsule|caps)\b/i;

function shortSize(token) {
  return String(token || "")
    .replace(/\s+/g, "")
    .replace(/capsules|capsule|caps/i, " caps")
    .replace(/([a-z]+)/i, (unit) => (unit.toLowerCase() === " caps" || unit.toLowerCase() === "caps" ? " caps" : unit.toLowerCase() === "l" ? "L" : unit.toLowerCase()))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * 規格只留可讀的短包裝。去掉方括號內部編號、GTIN／EAN、regional package、
 * one-time Achat unique，以及跟在尺寸後面的爬蟲長句。
 */
export function cleanSpec(value) {
  const original = String(value || "");
  let text = original
    .replace(/[（(][^）)]{0,160}[）)]/g, (chunk) => (SPEC_NOISE.test(chunk) || /編號|EAN|GTIN|JSON/i.test(chunk) ? "" : chunk))
    .replace(/\s*\[[\d.]+\]/g, "")
    .replace(/\b(?:GTIN|EAN|JSON-LD)\s*[-:]?\s*\d+/gi, "")
    .replace(/regional package/gi, "")
    .replace(/one-time/gi, "")
    .replace(/Achat unique/gi, "")
    .replace(/(\d)\s*[xX×]\s*(\d)/g, "$1×$2")
    .replace(/[;；]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s·,，\-–/]+|[\s·,，\-–/]+$/g, "")
    .trim();
  if (!text) return "";
  const noisy = SPEC_NOISE.test(original) || /\[[\d.]+\]/.test(original) || /\b(?:GTIN|EAN)\d/i.test(original);
  const lead = text.match(SIZE_LEAD);
  if (lead) {
    const rest = text.slice(lead[0].length).trim();
    const restRepeatsSize = /\d/.test(rest) && SIZE_ANY.test(rest);
    if (noisy || restRepeatsSize || rest.length > 28) return shortSize(lead[1]);
    return text;
  }
  if (noisy) {
    const caps = text.match(CAPS_ANY) || original.match(CAPS_ANY);
    if (caps) return `${caps[1]} caps`;
    const embedded = text.match(SIZE_ANY);
    if (embedded) return shortSize(embedded[1]);
  }
  return text;
}

export function variantText(value) {
  return cleanSpec(value);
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
