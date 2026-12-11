import assert from "node:assert/strict";
import test from "node:test";
import {
  calendarDays,
  chartSeries,
  isSingleDayOutlier,
  outlierFlags,
  priceBand,
  priceDrop,
  rangeIsFlat,
  rangePosition,
  rowsInWindow,
} from "./trend.js";

function row(date, pb) {
  return { date, pb };
}

test("180-day window keeps the cutoff day and drops the day before", () => {
  const window = rowsInWindow([
    row("2026-06-13", 1),
    row("2026-06-14", 2),
    row("2026-12-11", 3),
  ]);
  assert.deepEqual(window.map((item) => item.date), ["2026-06-14", "2026-12-11"]);
  assert.equal(calendarDays("2026-06-14", "2026-12-11"), 181);
});

test("a shorter history stays whole, and days are calendar days plus the ends", () => {
  const rows = [row("2026-12-12", 2), row("2026-11-01", 1)];
  const window = rowsInWindow(rows);
  assert.deepEqual(window.map((item) => item.date), ["2026-11-01", "2026-12-12"]);
  assert.equal(calendarDays("2026-11-01", "2026-12-12"), 42);
  assert.equal(calendarDays("2026-12-11", "2026-12-11"), 1);
  assert.equal(priceBand(rows, 2).days, 42);
});

test("points older than the window do not move the min, max, or day count", () => {
  const band = priceBand([
    row("2025-01-01", 9),
    row("2026-06-14", 1),
    row("2026-12-11", 3),
  ], 3);
  assert.equal(band.days, 181);
  assert.equal(band.min, 1);
  assert.equal(band.max, 3);
  assert.equal(band.count, 2);
});

test("single-day spikes match the known high and low points", () => {
  assert.equal(isSingleDayOutlier(1.1667, 1.4196, 1.1667), true);
  assert.equal(isSingleDayOutlier(2.357, 2.762, 2.357), true);
  assert.equal(isSingleDayOutlier(19.2694, 22.4944, 18.8833), true);
  assert.equal(isSingleDayOutlier(2.932, 2.0745, 2.932), true);
  assert.equal(isSingleDayOutlier(0.759, 0.5598, 0.759), true);
});

test("outlier rule rejects a 10% neighbor gap, a sub-15% spike, and the ends", () => {
  assert.equal(isSingleDayOutlier(100, 200, 110), false);
  assert.equal(isSingleDayOutlier(100, 200, 109), true);
  assert.equal(isSingleDayOutlier(100, 115, 100), true);
  assert.equal(isSingleDayOutlier(100, 85, 100), true);
  assert.equal(isSingleDayOutlier(100, 114, 100), false);
  const flags = outlierFlags([
    row("2026-12-01", 1),
    row("2026-12-02", 2),
    row("2026-12-03", 1),
  ]);
  assert.deepEqual(flags, [false, true, false]);
});

test("min and max skip the single-day spike", () => {
  const band = priceBand([
    row("2026-12-01", 1),
    row("2026-12-02", 2),
    row("2026-12-03", 1),
    row("2026-12-11", 1.2),
  ], 1.2);
  assert.equal(band.min, 1);
  assert.equal(band.max, 1.2);
  assert.deepEqual(band.outlierDates, ["2026-12-02"]);
  assert.equal(band.flat, false);
});

test("range position clamps today to 3%–97%", () => {
  assert.equal(rangePosition(1.5, 1, 2), 0.5);
  assert.equal(rangePosition(1, 1, 2), 0.03);
  assert.equal(rangePosition(2, 1, 2), 0.97);
  assert.equal(rangePosition(0, 1, 2), 0.03);
  assert.equal(rangePosition(9, 1, 2), 0.97);
  assert.equal(rangePosition(1, 1, 1), null);
});

test("today's price places the dot even when it sits outside the kept range", () => {
  const band = priceBand([row("2026-12-01", 1), row("2026-12-11", 2)], 3);
  assert.equal(band.min, 1);
  assert.equal(band.max, 2);
  assert.equal(band.position, 0.97);
  assert.equal(priceBand([row("2026-12-01", 1), row("2026-12-11", 2)], 0).position, 0.03);
});

test("a tiny spread is flat and does not draw a position", () => {
  assert.equal(rangeIsFlat(1, 1.01), false);
  assert.equal(rangeIsFlat(1, 1.009), true);
  assert.equal(rangeIsFlat(0.4, 0.405), false);
  assert.equal(rangeIsFlat(0.4, 0.404), true);
  const band = priceBand([row("2026-12-01", 1), row("2026-12-11", 1.004)], 1.004);
  assert.equal(band.flat, true);
  assert.equal(band.position, null);
  assert.equal(priceBand([], 1), null);
  assert.equal(priceBand([row("2026-12-11", 1)], null), null);
});

test("a full 180-day reach is half a year, a shorter history is not", () => {
  const full = chartSeries([
    row("2026-06-13", 1),
    row("2026-06-14", 2),
    row("2026-12-11", 3),
  ]);
  assert.equal(full.full, true);
  assert.deepEqual(full.rows.map((item) => item.date), ["2026-06-14", "2026-12-11"]);
  const short = chartSeries([row("2026-11-01", 1), row("2026-12-12", 2)]);
  assert.equal(short.full, false);
  assert.equal(short.days, 42);
  assert.equal(short.count, 2);
});

test("the line skips a single-day spike and dashes a gap over 3 days", () => {
  const chart = chartSeries([
    row("2026-12-01", 1),
    row("2026-12-02", 2),
    row("2026-12-03", 1),
    row("2026-12-06", 1.1),
    row("2026-12-11", 1.2),
  ]);
  assert.deepEqual(chart.rows.map((item) => item.outlier), [false, true, false, false, false]);
  assert.deepEqual(chart.segments, [
    { from: 0, to: 2, dashed: false },
    { from: 2, to: 3, dashed: false },
    { from: 3, to: 4, dashed: true },
  ]);
  assert.equal(chart.segments.some((segment) => segment.from === 1 || segment.to === 1), false);
  assert.equal(chart.max, 1.2);
  assert.equal(chart.min, 1);
});

test("the price drop ignores a single-day spike in the past 30 days", () => {
  const rows = [
    row("2026-11-10", 30),
    row("2026-11-20", 19.2694),
    row("2026-11-21", 22.4944),
    row("2026-11-22", 18.8833),
    row("2026-12-11", 16.661),
  ];
  const pct = priceDrop(rows, 16.661, "2026-12-11");
  assert.equal(pct.toFixed(1), "13.5");
  assert.equal(priceDrop(rows, 19.2694, "2026-12-11"), null);
  assert.equal(priceDrop(rows, 16.661, null), null);
});
