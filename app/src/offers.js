const SHIP_UNCONFIRMED = /運費未核實|運費未知|運費未顯示|NL運費未知|不宣稱含運|免運門檻未顯示|未顯示金額|未測結帳/;

export const RANK_PREVIEW = 5;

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

export function historyGap(product, offer) {
  if (!offer || offer.pb == null || !product) return null;
  const prev = displayHistory(product).filter((row) => row.pb != null && row.date < product.date).map((row) => row.pb);
  if (!prev.length) return null;
  const low = Math.min(...prev);
  const pct = Math.round((offer.pb / low - 1) * 100);
  if (pct <= 0) return { kind: "at_low", pct: 0 };
  return { kind: "above", pct };
}

/** 跟卡片主價同一個基準：有 pb 用 pb，否則退回 per100g。 */
/** 單次／訂閱一定要標。basis 如果只是重複這句，就不另外再寫一次。 */
export function purchaseLine(offer) {
  const basis = String(offer?.basis || "");
  const subscription = Boolean(offer?.autoship);
  const plain = subscription ? /^(定期配送價|需定期配送|需訂閱定期配送)$/.test(basis) : basis === "單次購買";
  return { subscription, basis: plain ? "" : basis };
}

export function offerUnitPrice(offer) {
  const raw = offer?.pb != null ? offer.pb : offer?.per100g;
  if (raw == null || raw === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function sameOffer(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const left = offerUnitPrice(a);
  const right = offerUnitPrice(b);
  return a.shop === b.shop
    && String(a.url || "") === String(b.url || "")
    && String(a.variant || "") === String(b.variant || "")
    && left != null
    && left === right;
}

function cheapest(items) {
  return items.reduce((best, offer) => (offerUnitPrice(offer) < offerUnitPrice(best) ? offer : best));
}

/**
 * 一家店一列。列上的價格是該店可排名報價裡最便宜的那個（卡片主價那家就是第一名）。
 * 同店其他規格留在該列下面，不跟主規格拆成另一名。未核實的店排在已核實之後。
 */
export function rankShops(product) {
  const winner = displayOffer(product);
  const winnerSize = winner?.size ? String(winner.size) : "";
  const offers = (product?.offers || []).filter((offer) => offerUnitPrice(offer) != null);
  const byShop = new Map();
  for (const offer of offers) {
    const shop = String(offer.shop || "");
    if (!byShop.has(shop)) byShop.set(shop, []);
    byShop.get(shop).push(offer);
  }
  const groups = [];
  for (const [shop, items] of byShop) {
    const hit = winner ? items.find((offer) => sameOffer(offer, winner)) : null;
    const confirmed = items.filter((offer) => nlShipConfirmed(offer));
    const fresh = items.filter((offer) => offer.in_stock && !offer.carried);
    const pool = confirmed.length ? confirmed : fresh.length ? fresh : items;
    const primary = hit || cheapest(pool);
    const others = items
      .filter((offer) => offer !== primary)
      .sort((a, b) => offerUnitPrice(a) - offerUnitPrice(b) || String(a.variant || "").localeCompare(String(b.variant || "")));
    groups.push({
      shop,
      offer: primary,
      others,
      price: offerUnitPrice(primary),
      confirmed: nlShipConfirmed(primary),
      openable: nlShipConfirmed(primary) && Boolean(primary?.url),
      differentSize: Boolean(winnerSize && primary?.size && String(primary.size) !== winnerSize),
    });
  }
  groups.sort((a, b) => {
    if (a.confirmed !== b.confirmed) return a.confirmed ? -1 : 1;
    if (a.price !== b.price) return a.price - b.price;
    return a.shop.localeCompare(b.shop);
  });
  if (winner && offerUnitPrice(winner) != null) {
    const index = groups.findIndex((group) => sameOffer(group.offer, winner));
    const anyConfirmed = groups.some((group) => group.confirmed);
    if (index > 0 && (nlShipConfirmed(winner) || !anyConfirmed)) {
      const [group] = groups.splice(index, 1);
      groups.unshift(group);
    }
  }
  return groups.map((group, index) => ({
    ...group,
    rank: group.confirmed ? groups.slice(0, index).filter((item) => item.confirmed).length + 1 : null,
  }));
}

export function previewRanks(groups, limit = RANK_PREVIEW) {
  const shown = groups.slice(0, limit);
  const hidden = groups.slice(limit);
  const hiddenOffers = hidden.reduce((sum, group) => sum + 1 + group.others.length, 0);
  return { shown, hidden, hiddenOffers };
}

/** 走勢跟卡片主價同一條歷史：今天的點是畫面上的最低價，而不另計未核實的更低價。 */
export function trendSeries(product) {
  const points = displayHistory(product)
    .map((row) => ({ date: row?.date, value: offerUnitPrice(row) }))
    .filter((point) => point.date && point.value != null);
  if (points.length < 2) return { points, enough: false, lowIndex: -1, todayIndex: -1 };
  let lowIndex = 0;
  points.forEach((point, index) => {
    if (point.value < points[lowIndex].value) lowIndex = index;
  });
  let todayIndex = points.findIndex((point) => point.date === product?.date);
  if (todayIndex < 0) todayIndex = points.length - 1;
  return { points, enough: true, lowIndex, todayIndex };
}
