/** 收合層價格區間，以及之後半年走勢圖，共用的純計算。不改歷史、不改 data.json。 */

export const RANGE_WINDOW_DAYS = 180;
export const DROP_WINDOW_DAYS = 30;
export const GAP_DASH_DAYS = 3;
export const RANGE_POS_MIN = 0.03;
export const RANGE_POS_MAX = 0.97;

const DAY_MS = 86400000;

export function dayNumber(iso) {
  const ms = Date.parse(`${iso}T00:00:00Z`);
  return Number.isFinite(ms) ? ms : null;
}

/** 首尾兩天都算。11/1 到 12/12 是 42。 */
export function calendarDays(startIso, endIso) {
  const start = dayNumber(startIso);
  const end = dayNumber(endIso);
  if (start == null || end == null || end < start) return 0;
  return Math.round((end - start) / DAY_MS) + 1;
}

function datedRows(rows) {
  return (rows || [])
    .filter((row) => row && row.date && Number.isFinite(Number(row.pb)))
    .map((row) => ({ ...row, pb: Number(row.pb) }))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

/**
 * 以最後一筆日期往回 `days` 天，含剛好落在截止日的那一筆。
 * 全部資料都在視窗裡時，原樣留著。
 */
export function rowsInWindow(rows, days = RANGE_WINDOW_DAYS) {
  const sorted = datedRows(rows);
  if (!sorted.length) return [];
  const end = dayNumber(sorted.at(-1).date);
  if (end == null) return [];
  const cutoff = end - days * DAY_MS;
  return sorted.filter((row) => {
    const ms = dayNumber(row.date);
    return ms != null && ms >= cutoff;
  });
}

/**
 * 單日異常點：前後兩筆彼此差不到 10%（以較低的那筆為底），
 * 中間這筆偏離前後平均至少 15%。高或低都算。價格要是正數。
 */
export function isSingleDayOutlier(prev, mid, next) {
  const before = Number(prev);
  const current = Number(mid);
  const after = Number(next);
  if (![before, current, after].every((value) => Number.isFinite(value) && value > 0)) return false;
  const neighborGap = Math.abs(before - after) / Math.min(before, after);
  if (!(neighborGap < 0.1)) return false;
  const average = (before + after) / 2;
  return Math.abs(current - average) / average >= 0.15;
}

/** 跟傳入列對齊。第一筆和最後一筆一定是 false。 */
export function outlierFlags(rows) {
  const flags = rows.map(() => false);
  for (let index = 1; index < rows.length - 1; index += 1) {
    flags[index] = isSingleDayOutlier(rows[index - 1].pb, rows[index].pb, rows[index + 1].pb);
  }
  return flags;
}

export function rangePosition(today, min, max) {
  const now = Number(today);
  const low = Number(min);
  const high = Number(max);
  if (!Number.isFinite(now) || !Number.isFinite(low) || !Number.isFinite(high) || !(high > low)) return null;
  const raw = (now - low) / (high - low);
  return Math.min(RANGE_POS_MAX, Math.max(RANGE_POS_MIN, raw));
}

/** 最高減最低小於 max(0.005, 最低的 1%) 時，不畫區間條。 */
export function rangeIsFlat(min, max) {
  const low = Number(min);
  const high = Number(max);
  if (!Number.isFinite(low) || !Number.isFinite(high)) return true;
  return high - low < Math.max(0.005, low * 0.01);
}

/**
 * 收合層區間。最低／最高排除單日異常點。
 * `todayPb` 用卡片最佳價，不從區間裡另外再挑。
 */
export function priceBand(rows, todayPb, days = RANGE_WINDOW_DAYS) {
  if (todayPb == null || todayPb === "") return null;
  const today = Number(todayPb);
  if (!Number.isFinite(today)) return null;
  const window = rowsInWindow(rows, days);
  if (!window.length) return null;
  const flags = outlierFlags(window);
  const kept = window.filter((_, index) => !flags[index]);
  const source = kept.length ? kept : window;
  const values = source.map((row) => row.pb);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const flat = rangeIsFlat(min, max);
  return {
    days: calendarDays(window[0].date, window.at(-1).date),
    min,
    max,
    flat,
    position: flat ? null : rangePosition(today, min, max),
    count: window.length,
    outlierDates: window.filter((_, index) => flags[index]).map((row) => row.date),
  };
}

/**
 * 半年走勢。異常點用整段歷史的前後筆判斷，再裁進視窗。
 * 滿半年：最早一筆落在「最後一筆往回 180 天」或更早。
 * 直線只連沒被標成異常的點；跳過之後相鄰兩筆相差超過 3 天就用虛線。
 */
export function chartSeries(rows, days = RANGE_WINDOW_DAYS) {
  const sorted = datedRows(rows);
  const flags = outlierFlags(sorted);
  const marked = sorted.map((row, index) => ({ ...row, outlier: flags[index] }));
  if (!marked.length) return { rows: [], segments: [], full: false, days: 0, min: null, max: null, count: 0 };
  const end = dayNumber(marked.at(-1).date);
  const cutoff = end == null ? null : end - days * DAY_MS;
  const window = cutoff == null
    ? []
    : marked.filter((row) => {
      const ms = dayNumber(row.date);
      return ms != null && ms >= cutoff;
    });
  const kept = [];
  window.forEach((row, index) => {
    if (!row.outlier) kept.push(index);
  });
  const segments = [];
  for (let index = 1; index < kept.length; index += 1) {
    const from = kept[index - 1];
    const to = kept[index];
    const gap = Math.round((dayNumber(window[to].date) - dayNumber(window[from].date)) / DAY_MS);
    segments.push({ from, to, dashed: gap > GAP_DASH_DAYS });
  }
  const source = kept.length ? kept.map((index) => window[index]) : window;
  const values = source.map((row) => row.pb);
  return {
    rows: window,
    segments,
    full: cutoff != null && marked.some((row) => dayNumber(row.date) <= cutoff),
    days: window.length ? calendarDays(window[0].date, window.at(-1).date) : 0,
    min: values.length ? Math.min(...values) : null,
    max: values.length ? Math.max(...values) : null,
    count: window.length,
  };
}

/**
 * 今天最佳價比「過去 30 天、不含今天、排除單日異常點」裡的最高價低多少。
 * 不高於那個高點就回 null。排序選單仍用 product.drop，不走這個函式。
 */
export function priceDrop(rows, todayPb, todayDate, days = DROP_WINDOW_DAYS) {
  if (todayPb == null || todayPb === "" || !todayDate) return null;
  const today = Number(todayPb);
  if (!Number.isFinite(today) || !(today > 0)) return null;
  const sorted = datedRows(rows);
  if (!sorted.length) return null;
  const flags = outlierFlags(sorted);
  const end = dayNumber(todayDate);
  if (end == null) return null;
  const cutoff = end - days * DAY_MS;
  const pool = sorted.filter((row, index) => {
    if (flags[index] || String(row.date) >= String(todayDate)) return false;
    const ms = dayNumber(row.date);
    return ms != null && ms >= cutoff;
  });
  if (!pool.length) return null;
  const peak = Math.max(...pool.map((row) => row.pb));
  if (!(peak > today)) return null;
  const pct = ((peak - today) / peak) * 100;
  return pct > 0 ? pct : null;
}
