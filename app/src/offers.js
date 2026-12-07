const SHIP_UNCONFIRMED = /運費未核實|運費未知|運費未顯示|NL運費未知|不宣稱含運|免運門檻未顯示|未顯示金額|未測結帳/;

export const RANK_PREVIEW = 5;

export function nlShipConfirmed(offer) {
  if (!offer || !offer.in_stock || offer.carried || offer.status !== "verified" || !offer.verified) return false;
  const text = [...(offer.conditions || []), ...(offer.tags || []).map((tag) => tag.t || "")].join(" ");
  return !SHIP_UNCONFIRMED.test(text);
}

/** 有網址就能前往。運費未核實只加註，不拿來關掉按鈕。 */
export function offerLink(offer) {
  return offer?.url ? String(offer.url) : "";
}

/** 最佳價＝有貨＋已核實＋非 carried＋pb 非空的最低 pb。運費未核實只加註、不排除。沒有合格報價才回退 product.best。 */
export function displayOffer(product) {
  const offers = product?.offers || [];
  const fresh = offers.filter((offer) => offer.in_stock && offer.verified && !offer.carried && offer.pb != null);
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

/** 每日走勢原樣保留（含運費未核實但更便宜的點）。今天的點改成卡片最佳價，不從 shops 反推。 */
export function displayHistory(product) {
  const rows = (product?.history || [])
    .filter((row) => row?.pb != null)
    .map((row) => ({ ...row }));
  const winner = displayOffer(product);
  if (winner?.pb != null && product?.date) {
    const point = {
      date: product.date,
      pb: winner.pb,
      unit: winner.unit,
      per100g: winner.per100g ?? null,
      one_time_unit: winner.autoship ? winner.one_time_unit : winner.unit,
      shop: winner.shop,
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
  if (offer.pb < low - 1e-6) return { kind: "new_low", pct: 0 };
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
 * 一家店一列。列上的價格是該店可排名報價裡最便宜的那個。
 * 卡片最佳價那一列永遠排第一，運費未核實也一樣；有網址就可前往。
 * 同店其他規格留在該列下面。verified 為 false 的店排在後面，不能當第一名。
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
      openable: (Boolean(hit) || nlShipConfirmed(primary)) && Boolean(offerLink(primary)),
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
    if (index > 0) {
      const [group] = groups.splice(index, 1);
      groups.unshift(group);
    }
  }
  const winnerRow = (group) => Boolean(winner) && sameOffer(group.offer, winner);
  return groups.map((group, index) => {
    const ranked = group.confirmed || winnerRow(group);
    return {
      ...group,
      rank: ranked
        ? groups.slice(0, index).filter((item) => item.confirmed || winnerRow(item)).length + 1
        : null,
    };
  });
}

export function previewRanks(groups, limit = RANK_PREVIEW) {
  const shown = groups.slice(0, limit);
  const hidden = groups.slice(limit);
  const hiddenOffers = hidden.reduce((sum, group) => sum + 1 + group.others.length, 0);
  return { shown, hidden, hiddenOffers };
}

/** 走勢跟卡片主價同一條歷史：今天的點是畫面上的最佳價。 */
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
