import { useEffect, useMemo, useState } from "react";
import CatLayer from "./CatLayer.jsx";
import {
  COUNTRIES,
  HTML_LANG,
  LANGS,
  TIP_URL,
  affUrl,
  assetUrl,
  categoryUnit,
  dayMonth,
  displayOffer,
  dropPercent,
  eur,
  firstOrderLabel,
  historyGap,
  levelIsFlat,
  levelPosition,
  makeT,
  makeTr,
  offerUnitPrice,
  oneTimeBeside,
  previewRanks,
  purchaseLine,
  productUrl,
  rankShops,
  readLang,
  readSort,
  readTab,
  sectionsOf,
  shipConfirmed,
  shipLabel,
  shopRel,
  shortDay,
  sortProducts,
  trendSeries,
  unitSuffix,
  variantText,
  writeLang,
  writeSort,
  writeTab,
} from "./format.js";

function MoneyLine({ text }) {
  const parts = String(text || "").split(/(€[\d.,]+(?:[–-][\d.,]+)?)/);
  return parts.map((part, index) =>
    part.startsWith("€") ? (
      <span key={index} className="whitespace-nowrap">{part}</span>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}

function Chevron({ className = "" }) {
  return (
    <svg viewBox="0 0 8 5" className={`h-[5px] w-2 ${className}`} aria-hidden="true">
      <path d="M1 1l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" aria-hidden="true">
      <path d="M2 8L8 2M4 2h4v4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 13 13" className="h-[13px] w-[13px]" aria-hidden="true">
      <circle cx="6.5" cy="6.5" r="5.2" fill="none" stroke="#695f28" strokeWidth="1.2" />
      <path d="M3.8 6.6l1.8 1.8 3.6-3.6" fill="none" stroke="#695f28" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function CategoryIcon({ id }) {
  if (id === "wet") {
    return (
      <svg viewBox="0 0 16 16" className="h-[15px] w-[15px]" aria-hidden="true">
        <path d="M3 6.5h10l-.8 6.2a1 1 0 0 1-1 .8H4.8a1 1 0 0 1-1-.8L3 6.5Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M5 6.5c0-2 1.2-3.2 3-3.2s3 1.2 3 3.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  if (id === "dry") {
    return (
      <svg viewBox="0 0 16 16" className="h-[15px] w-[15px]" aria-hidden="true">
        <circle cx="5" cy="8" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="10.5" cy="6.2" r="1.7" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="11" cy="10.2" r="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  if (id === "litter") {
    return (
      <svg viewBox="0 0 16 16" className="h-[15px] w-[15px]" aria-hidden="true">
        <path d="M3.5 5.5h9v7.2a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V5.5Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M3 5.5h10M6 5.5V4.2h4V5.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="h-[15px] w-[15px]" aria-hidden="true">
      <path d="M8 2.5v11M3.2 8h9.6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function Menu({ label, value, options, onChange, dot = false }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        className="inline-flex h-7 items-center gap-1.5 rounded-full bg-cream px-3 text-xs font-medium tracking-wide text-ink"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={label}
        onClick={() => setOpen((current) => !current)}
      >
        {dot ? <span className="h-2 w-2 shrink-0 rounded-full bg-coral" /> : null}
        <span className="truncate">{value}</span>
        <Chevron />
      </button>
      {open ? (
        <ul role="listbox" className="absolute right-0 z-10 mt-1.5 min-w-[168px] rounded-xl bg-paper p-1.5 shadow-card">
          {options.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                role="option"
                aria-selected={option.selected}
                aria-disabled={option.disabled || undefined}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-ink hover:bg-cream aria-selected:bg-cream disabled:text-bark"
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
              >
                <span>{option.label}</span>
                {option.hint ? <span className="text-[11px] font-semibold text-bark">{option.hint}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function inviteHref(invites, portal) {
  const name = String(portal || "").trim();
  if (!name) return "";
  const hit = (invites || []).find((item) => String(item?.name || "").trim() === name && String(item?.url || "").trim());
  return hit ? String(hit.url).trim() : "";
}

function cashTagsOf(offer) {
  return (offer?.tags || []).filter((tag) => tag?.k === "cash" && tag.t);
}

function CashTag({ tag, href, t, tr }) {
  const label = tr(tag.t);
  const className = "inline-flex max-w-full items-center rounded-full bg-index px-2.5 py-0.5 text-[11px] font-semibold leading-snug text-ink";
  if (!href) return <span className={className}>{label}</span>;
  return (
    <a
      className={`${className} underline decoration-coral underline-offset-2 hover:bg-[#c9d7fb]`}
      href={href}
      target="_blank"
      rel={shopRel()}
      title={t("invite_title", tag.p || "")}
    >
      {label}
    </a>
  );
}

function LevelBar({ level, base, t, lang }) {
  if (levelIsFlat(level)) {
    return (
      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="inline-flex items-center rounded-full bg-cream px-2 py-0.5 text-[11px] font-semibold text-bark">{t("lv_stable")}</span>
        <span className="text-[11px] text-bark">{t("lv_n", level.n)}</span>
      </div>
    );
  }
  const pos = levelPosition(level);
  if (pos == null) return null;
  const suffix = unitSuffix(base, t);
  const word = ["low", "typical", "high"].includes(level.level) ? t(`lv_${level.level}`) : "";
  const now = `${eur(level.cur, base, lang)}/${suffix}`;
  const low = eur(level.p25, base, lang);
  const high = eur(level.p75, base, lang);
  const tagClass = {
    low: "bg-[#e5f5ee] text-[#0f7a55]",
    typical: "bg-cream text-bark",
    high: "bg-[#fff1e2] text-coral",
  }[level.level] || "bg-cream text-bark";
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs">
        <span className="font-semibold text-bark">{t("lv_now")}</span>
        {word ? <b className={`rounded-full px-2 py-0.5 text-[11px] ${tagClass}`}>{word}</b> : null}
        <span className="text-[11px] text-bark sm:ml-auto">{t("lv_n", level.n)}</span>
      </div>
      <div
        className="relative mt-2 flex h-2 gap-0.5"
        role="img"
        aria-label={t("lv_aria", now, word, low, high)}
      >
        <span className="h-full flex-1 rounded-l-full bg-[#bfe3d2]" />
        <span className="h-full flex-1 bg-[#e7e0d6]" />
        <span className="h-full flex-1 rounded-r-full bg-[#f6d2b8]" />
        <span
          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink bg-paper shadow"
          style={{ left: `${(pos * 100).toFixed(1)}%` }}
        />
      </div>
      <div className="mt-1 grid grid-cols-3 gap-2 text-[11px] leading-tight tabular-nums text-bark">
        <span>{t("lv_scale_low", low)}</span>
        <span className="text-center">{t("lv_typical")}</span>
        <span className="text-right">{t("lv_scale_high", high)}</span>
      </div>
    </div>
  );
}

function purchaseText(offer, t, tr) {
  const line = purchaseLine(offer);
  const kind = line.subscription ? t("autoship_badge") : t("once_short");
  return line.basis ? `${kind} · ${tr(line.basis)}` : kind;
}

function TrendChart({ product, t, lang }) {
  const series = trendSeries(product);
  const suffix = unitSuffix(product.base, t);
  return (
    <div>
      <h3 className="text-xs font-bold tracking-[0.04em] text-bark">
        {t("trend_title")}
        <span className="ml-2 font-mono font-semibold">€/{suffix}</span>
      </h3>
      {series.enough ? <TrendSvg product={product} series={series} suffix={suffix} t={t} lang={lang} /> : (
        <p className="mt-2 text-sm leading-relaxed text-bark">{t("trend_need")}</p>
      )}
    </div>
  );
}

function TrendSvg({ product, series, suffix, t, lang }) {
  const { points, lowIndex, todayIndex } = series;
  const width = 360;
  const height = 148;
  const left = 48;
  const right = 12;
  const top = 16;
  const bottom = 24;
  const values = points.map((point) => point.value);
  const dataMin = Math.min(...values);
  const dataMax = Math.max(...values);
  const pad = (dataMax - dataMin) * 0.22 || Math.max(Math.abs(dataMin) * 0.08, 0.04);
  const min = dataMin - pad;
  const max = dataMax + pad;
  const xAt = (index) => left + ((width - left - right) * (points.length === 1 ? 0.5 : index / (points.length - 1)));
  const yAt = (value) => top + ((height - top - bottom) * (1 - (value - min) / (max - min)));
  const ticks = dataMin === dataMax ? [dataMin] : [dataMin, (dataMin + dataMax) / 2, dataMax];
  const line = points.map((point, index) => `${xAt(index).toFixed(1)},${yAt(point.value).toFixed(1)}`).join(" ");
  const step = Math.max(1, Math.ceil(points.length / 5));
  const labels = new Set([0, points.length - 1, lowIndex, todayIndex]);
  points.forEach((_, index) => {
    if (index % step === 0) labels.add(index);
  });
  const today = points[todayIndex];
  const low = points[lowIndex];
  const todayPrice = `${eur(today.value, product.base, lang)}/${suffix}`;
  const lowPrice = `${eur(low.value, product.base, lang)}/${suffix}`;
  const samePoint = lowIndex === todayIndex;
  return (
    <div className="mt-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={t("trend_chart_aria", todayPrice, lowPrice)}>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={left} x2={width - right} y1={yAt(tick)} y2={yAt(tick)} stroke="#e7e0d6" strokeWidth="1" />
            <text x={left - 6} y={yAt(tick) + 3} textAnchor="end" fill="#59413c" fontSize="10" fontFamily="IBM Plex Mono, ui-monospace, monospace">
              {eur(tick, product.base, lang)}
            </text>
          </g>
        ))}
        <polyline fill="none" stroke="#cf442e" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={line} />
        {points.map((point, index) => {
          const marked = index === lowIndex || index === todayIndex;
          const lowest = index === lowIndex;
          const current = index === todayIndex;
          return (
            <circle
              key={`${point.date}-${index}`}
              cx={xAt(index)}
              cy={yAt(point.value)}
              r={marked ? 4.5 : 2.6}
              fill={current ? "#cf442e" : lowest ? "#f2e39f" : "#fffdf9"}
              stroke={current && lowest ? "#f2e39f" : current ? "#fffdf9" : "#cf442e"}
              strokeWidth={marked ? 2 : 1.5}
            >
              <title>{`${shortDay(point.date, lang)} ${eur(point.value, product.base, lang)}/${suffix}`}</title>
            </circle>
          );
        })}
        {[...labels].sort((a, b) => a - b).map((index) => (
          <text key={`d-${index}`} x={xAt(index)} y={height - 6} textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"} fill="#59413c" fontSize="10">
            {shortDay(points[index].date, lang)}
          </text>
        ))}
      </svg>
      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold leading-snug text-bark">
        {samePoint ? (
            <span className="inline-flex items-center gap-1.5">
              <i aria-hidden="true" className="h-2 w-2 rounded-full bg-coral" />
              {t("mark_both")} {shortDay(today.date, lang)} {todayPrice}
            </span>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <i aria-hidden="true" className="h-2 w-2 rounded-full bg-coral" />
                {t("mark_today")} {shortDay(today.date, lang)} {todayPrice}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i aria-hidden="true" className="h-2 w-2 rounded-full bg-ribbon ring-1 ring-ink" />
                {t("mark_low")} {shortDay(low.date, lang)} {lowPrice}
              </span>
          </>
        )}
      </p>
    </div>
  );
}

function ShopRank({ product, groups, t, tr, lang, invites }) {
  const suffix = unitSuffix(product.base, t);
  const winnerSize = displayOffer(product)?.size || "";
  if (!groups.length) return null;
  return (
    <div className="mt-4">
      <h3 className="text-xs font-bold tracking-[0.04em] text-bark">{t("rank_title")}</h3>
      <ol className="mt-1">
        {groups.map((group) => {
          const offer = group.offer;
          const cashTags = cashTagsOf(offer);
          const firstLabel = firstOrderLabel(offer, product.base, lang, t);
          const variant = variantText(tr(offer.variant)) || (product.pack ? tr(product.pack) : "");
          const when = dayMonth(offer.date || product.date, lang);
          return (
            <li key={`${group.shop}-${offer.variant || ""}-${offer.date || ""}`} data-shop={group.shop} data-openable={group.openable ? "yes" : "no"} className="border-t border-[#e7e0d6] py-3 first:border-t-0">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 w-5 shrink-0 text-center font-mono text-xs font-semibold text-bark">{group.rank ?? "–"}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold leading-snug">
                      {tr(group.shop)}
                      {group.differentSize ? (
                        <span className="ml-1.5 inline-flex rounded-full bg-ribbon px-2 py-0.5 align-middle text-[11px] font-semibold text-[#211b00]">{t("diff_size")}</span>
                      ) : null}
                    </p>
                    <p className="shrink-0 text-right">
                      <span className="font-display text-xl font-bold leading-none tabular-nums">{eur(group.price, product.base, lang)}</span>
                      <span className="text-xs text-bark">/{suffix}</span>
                    </p>
                  </div>
                  {variant ? <p className="mt-0.5 text-[13px] font-medium leading-snug text-bark">{variant}</p> : null}
                  <p className="mt-0.5 text-[13px] leading-snug text-bark">{purchaseText(offer, t, tr)}</p>
                  <p className={`mt-0.5 flex flex-wrap items-center gap-1.5 text-[13px] font-medium leading-snug ${group.confirmed ? "text-olive" : "text-bark"}`}>
                    {group.confirmed ? <Check /> : null}
                    <span>{shipLabel(offer, t)}</span>
                  </p>
                  {cashTags.length || firstLabel ? (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {firstLabel ? (
                        <span className="inline-flex items-center rounded-full bg-ribbon px-2.5 py-0.5 text-[11px] font-semibold text-[#211b00]">{firstLabel}</span>
                      ) : null}
                      {cashTags.map((tag, index) => (
                        <CashTag key={`${tag.p || ""}-${tag.t}-${index}`} tag={tag} href={inviteHref(invites, tag.p)} t={t} tr={tr} />
                      ))}
                    </div>
                  ) : null}
                  {group.others.length ? (
                    <div className="mt-1.5 rounded-lg bg-paper px-2.5 py-1.5 text-[12px] leading-snug text-bark">
                      <p className="font-semibold text-ink">{t("other_variants")}</p>
                      <ul>
                        {group.others.map((other, index) => (
                          <li key={`${other.url || ""}-${other.variant || ""}-${index}`} className="mt-0.5">
                            {winnerSize && other.size && String(other.size) !== String(winnerSize) ? (
                              <span className="mr-1 font-semibold text-ink">{t("diff_size")}</span>
                            ) : null}
                            {variantText(tr(other.variant)) || other.size}
                            {" · "}
                            {purchaseText(other, t, tr)}
                            {" · "}
                            <span className="tabular-nums">{eur(offerUnitPrice(other), product.base, lang)}/{suffix}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {when ? <p className="mt-1 text-[11px] font-medium text-bark">{t("data_on", when)}</p> : null}
                  {group.openable ? (
                    <a className="mt-2 inline-flex h-8 items-center rounded-full bg-paper px-3 text-xs font-semibold text-ink hover:bg-[#f3ecdf]" href={affUrl(offer.url)} target="_blank" rel={shopRel()}>
                      {t("go_shop")}
                    </a>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function ProductCard({ product, lowest, invites, t, tr, lang }) {
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const best = displayOffer(product);
  const oneTime = oneTimeBeside(product, best);
  const shopCount = Number(product.shop_count) || 0;
  const groups = useMemo(() => rankShops(product), [product]);
  const preview = useMemo(() => previewRanks(groups), [groups]);
  const rows = showAll ? groups : preview.shown;
  const panelId = `compare-${product.id}`;
  const suffix = unitSuffix(product.base, t);
  const price = best ? eur(best.pb, product.base, lang) : "—";
  const ship = shipLabel(best, t);
  const confirmed = shipConfirmed(best);
  const shipTag = (best?.tags || []).find((tag) => tag.k === "ship");
  const cashTags = cashTagsOf(best);
  const href = productUrl(product.id);
  const name = tr(product.name);
  const desc = tr(product.desc);
  const gap = historyGap(product, best);
  const drop = dropPercent(product);
  const firstLabel = firstOrderLabel(best, product.base, lang, t);
  const hasBadges = Boolean(gap || drop || firstLabel || cashTags.length);

  return (
    <article data-product={product.id} className="relative min-w-0 rounded-xl bg-paper px-4 py-5 shadow-card sm:px-6 sm:py-6">
      {lowest ? (
        <span className="absolute -top-2.5 left-6 inline-flex h-5 items-center gap-1.5 rounded-full bg-ribbon px-3 text-[11px] font-bold tracking-[0.05em] text-[#211b00]">
          <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true">
            <circle cx="6" cy="6" r="4.2" fill="none" stroke="#211b00" strokeWidth="1.2" />
            <path d="M6 3.4v2.8l1.6 1" fill="none" stroke="#211b00" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          {t("lowest_here")}
        </span>
      ) : null}
      <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex items-center gap-4">
          <a href={href} className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-cream">
            {product.image ? (
              <img src={assetUrl(product.image)} alt="" className="h-full w-full object-contain" width="64" height="64" />
            ) : (
              <span aria-hidden="true">🐱</span>
            )}
          </a>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-bark">{product.brand}</p>
            <h2 className="font-display text-2xl font-bold leading-tight">
              <a href={href} className="hover:text-coral">{name}</a>
            </h2>
            {desc ? <p className="mt-0.5 text-[13px] font-medium leading-snug text-bark">{desc}</p> : null}
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm font-semibold text-slate">
              {best ? <span>{tr(best.shop)}</span> : t("no_offer")}
              {best ? <span className="font-normal text-bark">·</span> : null}
              {best ? <span className="font-medium text-bark">{tr(best.basis)}</span> : null}
            </p>
            {best ? (
              <p className={`mt-0.5 flex flex-wrap items-center gap-1.5 text-[13px] font-medium leading-snug ${confirmed ? "text-olive" : "text-bark"}`}>
                {confirmed ? <Check /> : null}
                <span>{ship}</span>
              </p>
            ) : null}
            {shipTag ? (
              <p className="mt-0.5 text-[13px] font-medium leading-snug text-bark">
                <MoneyLine text={tr(shipTag.t)} />
              </p>
            ) : null}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p>
            <strong className="font-display text-[32px] font-bold leading-none tracking-[-0.03em] tabular-nums">{price}</strong>
            {best ? <span className="text-sm text-bark">/{suffix}</span> : null}
          </p>
          {best ? <p className="mt-1.5 text-[11px] font-semibold leading-tight text-bark">{t("total", eur(best.price, "kg", lang))}</p> : null}
        </div>
      </div>
      {hasBadges ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {gap?.kind === "above" ? (
            <span className="inline-flex items-center rounded-full bg-coral px-2.5 py-0.5 text-[11px] font-semibold text-white">{t("above_low", gap.pct)}</span>
          ) : null}
          {gap?.kind === "at_low" ? (
            <span className="inline-flex items-center rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-semibold text-olive">{t("at_low")}</span>
          ) : null}
          {drop ? (
            <span className="inline-flex items-center rounded-full bg-[#e5f5ee] px-2.5 py-0.5 text-[11px] font-semibold text-[#0f7a55]" title={t("drop_badge", drop)}>
              {t("drop_pct", drop)}
            </span>
          ) : null}
          {firstLabel ? (
            <span className="inline-flex items-center rounded-full bg-ribbon px-2.5 py-0.5 text-[11px] font-semibold text-[#211b00]">{firstLabel}</span>
          ) : null}
          {cashTags.map((tag, index) => (
            <CashTag key={`${tag.p || ""}-${tag.t}-${index}`} tag={tag} href={inviteHref(invites, tag.p)} t={t} tr={tr} />
          ))}
        </div>
      ) : null}
      <LevelBar level={product.level} base={product.base} t={t} lang={lang} />
      {best ? (
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0 text-[13px] text-bark">
            <p className="font-mono text-xs font-semibold tracking-wide">
              {variantText(tr(best.variant))}
              {product.pack ? ` · ${tr(product.pack)}` : ""}
            </p>
            {best.autoship ? <p className="mt-1 font-semibold text-coral">{t("autoship_badge")}</p> : null}
            {oneTime ? (
              <p className="mt-1">
                {t("alt_once")}{" "}
                <a className="font-semibold text-ink underline decoration-coral/40 underline-offset-2" href={affUrl(oneTime.url)} target="_blank" rel={shopRel()}>
                  {tr(oneTime.shop)}
                </a>{" "}
                {eur(oneTime.pb, product.base, lang)}/{suffix}
              </p>
            ) : null}
          </div>
          <a
            className={`inline-flex h-10 min-w-[138px] items-center justify-center gap-1.5 rounded-full px-5 text-sm font-semibold ${
              lowest ? "bg-coral text-white hover:bg-[#b23826]" : "bg-cream text-ink hover:bg-[#f3ecdf]"
            }`}
            href={affUrl(best.url)}
            target="_blank"
            rel={shopRel()}
          >
            {t("go_to", tr(best.shop))} <Arrow />
          </a>
        </div>
      ) : null}
      {shopCount >= 2 ? (
        <button
          type="button"
          className="mt-4 flex w-full items-center justify-between gap-3 rounded-full bg-cream px-4 py-2.5 text-left text-sm font-semibold text-ink hover:bg-[#f3ecdf]"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => {
            setOpen((current) => {
              if (current) setShowAll(false);
              return !current;
            });
          }}
        >
          <span>{t("compare_n", shopCount)}</span>
          <Chevron className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      ) : null}
      {open ? (
        <div id={panelId} className="mt-3 rounded-xl bg-cream px-3 py-3 sm:px-4">
          <TrendChart product={product} t={t} lang={lang} />
          <ShopRank product={product} groups={rows} t={t} tr={tr} lang={lang} invites={invites} />
          {preview.hiddenOffers > 0 ? (
            <button type="button" className="mt-1 text-sm font-semibold text-coral" onClick={() => setShowAll((current) => !current)}>
              {showAll ? t("show_less") : t("show_rest", preview.hiddenOffers)}
            </button>
          ) : null}
        </div>
      ) : null}
      <p className="mt-3 text-right">
        <a className="text-xs font-semibold text-bark underline-offset-2 hover:text-ink hover:underline" href={href}>
          {t("open_product")}
        </a>
      </p>
    </article>
  );
}

function MoneyBlocks({ data, t, tr }) {
  const promos = data.promos || [];
  const invites = (data.cashback_invites || []).filter((item) => item?.url && item?.name);
  if (!promos.length && !invites.length) return null;
  return (
    <div className="mt-8 flex flex-col gap-4">
      {promos.length ? (
        <section aria-labelledby="promos-h" className="rounded-xl bg-paper px-6 py-6 shadow-card">
          <h2 id="promos-h" className="font-display text-xl font-bold tracking-[-0.03em]">{t("promos_title")}</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {promos.map((promo) => {
              const href = String(promo.url || "").trim();
              const shop = promo.shop || "";
              return (
                <li key={`${shop}-${promo.text || ""}`} className="rounded-xl bg-cream px-4 py-3">
                  <p className="font-semibold">
                    {href ? (
                      <a className="underline decoration-coral underline-offset-2 hover:text-coral" href={href} target="_blank" rel={shopRel()}>
                        {shop}
                      </a>
                    ) : shop}
                  </p>
                  {promo.text ? <p className="mt-1 text-sm leading-relaxed text-bark">{tr(promo.text)}</p> : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      {invites.length ? (
        <section aria-labelledby="cb-h" className="rounded-xl bg-paper px-6 py-6 shadow-card">
          <h2 id="cb-h" className="font-display text-xl font-bold tracking-[-0.03em]">{t("cb_title")}</h2>
          <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-bark">{t("cb_desc")}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {invites.map((item) => (
              <div key={item.name} className="flex max-w-full flex-col items-start gap-1">
                <a
                  className="inline-flex h-11 max-w-full items-center gap-3 rounded-full bg-cream px-4 text-sm font-semibold text-ink hover:bg-[#f3ecdf]"
                  href={item.url}
                  target="_blank"
                  rel={shopRel()}
                  aria-label={t("cb_aria", item.name)}
                >
                  <span>{item.name}</span>
                  <span className="text-coral">{t("cb_btn")}</span>
                </a>
                {String(item.note || "").trim() ? <p className="px-2 text-[11px] leading-snug text-bark">{tr(item.note)}</p> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default function Home() {
  const [lang, setLang] = useState(readLang);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [category, setCategory] = useState("wet");
  const [sort, setSort] = useState(readSort);
  const [countryNote, setCountryNote] = useState(false);

  useEffect(() => {
    writeLang(lang);
  }, [lang]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${import.meta.env.BASE_URL}data.json`)
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then((json) => {
        if (cancelled) return;
        setData(json);
        const sections = sectionsOf(json.products || []);
        setCategory(readTab(sections.map((section) => section.id)));
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const t = useMemo(() => makeT(data?.ui, lang), [data, lang]);
  const tr = useMemo(() => makeTr(data?.i18n, lang), [data, lang]);
  const sections = useMemo(() => sectionsOf(data?.products || []), [data]);
  const active = sections.find((section) => section.id === category) || sections[0];
  const products = useMemo(() => sortProducts(active?.items || [], sort), [active, sort]);
  const lowestId = useMemo(() => {
    const ranked = (active?.items || []).map((product) => ({ product, offer: displayOffer(product) })).filter((item) => item.offer?.pb != null);
    if (!ranked.length) return null;
    return ranked.reduce((best, item) => (item.offer.pb < best.offer.pb ? item : best)).product.id;
  }, [active]);

  useEffect(() => {
    if (!data) return;
    const title = tr(data.title) || t("brand");
    document.title = `${title}${t("title_suffix")}`;
    document.documentElement.lang = HTML_LANG[lang];
  }, [data, lang, t, tr]);

  const updated = data ? (lang === "zh" && data.updated_zh ? data.updated_zh : dayMonth(data.updated, lang)) : "";
  const next = data ? (lang === "zh" && data.next_zh ? data.next_zh : dayMonth(data.next, lang)) : "";
  const country = COUNTRIES[0];

  function chooseCategory(id) {
    setCategory(id);
    writeTab(id);
  }

  function chooseSort(id) {
    setSort(id);
    writeSort(id);
  }

  return (
    <div className="min-h-screen bg-[#EAEAEA] text-ink">
      <div className="relative flex min-h-screen w-full flex-col overflow-hidden rounded-bl-[140px] rounded-br-none rounded-tl-none rounded-tr-[140px] bg-[#282828] pb-40 pt-6 sm:pb-64 sm:pt-7">
        <div className="relative z-10 mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-4 sm:px-10 md:px-16">
          <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl bg-paper px-4 py-2.5 shadow-card sm:gap-4 sm:px-6 sm:py-3.5">
            <a href={import.meta.env.BASE_URL} className="flex min-w-0 items-center gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded bg-ink font-display text-sm font-bold text-paper">C</span>
              <p className="font-display text-xl font-bold tracking-[-0.03em]">{t("brand")}</p>
            </a>
            <div className="flex gap-2">
              <Menu
                dot
                label={t("country_label")}
                value={t(country.label)}
                options={COUNTRIES.map((item) => ({
                  id: item.id,
                  label: t(item.label),
                  hint: item.open ? "" : t("country_soon"),
                  disabled: !item.open,
                  selected: item.id === "nl",
                }))}
                onChange={(option) => {
                  if (option.id !== "nl") setCountryNote(true);
                }}
              />
              <Menu
                label={t("lang_label")}
                value={lang === "zh" ? "中文" : lang === "nl" ? "Nederlands" : "English"}
                options={LANGS.map((id) => ({
                  id,
                  label: id === "zh" ? "中文" : id === "nl" ? "Nederlands" : "English",
                  selected: id === lang,
                }))}
                onChange={(option) => setLang(option.id)}
              />
            </div>
          </header>

          {countryNote ? <p className="mt-4 rounded-xl bg-ribbon px-6 py-2.5 text-xs font-medium text-[#211b00]">{t("country_note")}</p> : null}

          <section className="relative mt-3 flex flex-wrap items-end justify-between gap-3 overflow-hidden rounded-xl bg-paper px-4 py-3 shadow-card sm:mt-4 sm:gap-6 sm:px-6 sm:py-6">
            <div className="sm:pl-14 md:pl-16">
              <h1 className="font-display text-2xl font-semibold tracking-[-0.03em]">{data ? tr(data.title) : t("brand")}</h1>
              <p className="mt-2 max-w-[62ch] text-sm text-bark">{t("hero_line")}</p>
            </div>
            <div className="relative z-[1] flex flex-wrap items-center gap-2 pb-0.5">
              <span className="rounded-full bg-index px-2.5 py-1 text-xs font-medium tracking-wide text-[#0c1b34]">
                {data ? t("updated_on", updated) : t("loading")}
              </span>
              {data ? <span className="font-mono text-xs font-semibold tracking-wide text-bark">{t("next_on", next)}</span> : null}
            </div>
            <span className="pointer-events-none absolute -right-4 -top-8 h-24 w-24 rounded-full bg-ribbon/40" />
          </section>

          <div className="mt-3 grid items-start gap-3 min-[900px]:mt-4 min-[900px]:grid-cols-[246px_minmax(0,1fr)] min-[900px]:gap-4">
            <div className="rounded-xl bg-paper px-2 py-2 shadow-card min-[900px]:hidden">
              <div>
                <div role="tablist" aria-label={t("nav_aria")} className="flex min-w-0 gap-1.5 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
                  {sections.map((section) => {
                    const selected = section.id === active?.id;
                    return (
                      <button
                        key={section.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => chooseCategory(section.id)}
                        className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-semibold ${
                          selected ? "bg-coral text-white" : "bg-cream text-ink"
                        }`}
                      >
                        {t(`nav_${section.id}`)}
                        <span className={`font-mono text-[10px] ${selected ? "text-white/80" : "text-bark"}`}>{section.items.length}</span>
                      </button>
                    );
                  })}
                </div>
                <select
                  aria-label={t("sort_label")}
                  className="mt-2 h-8 w-full rounded-full bg-cream px-3 text-xs font-semibold text-ink"
                  value={sort}
                  title={t(sort === "drop" ? "sort_drop" : sort === "recent" ? "sort_recent" : "sort_cheap")}
                  onChange={(event) => chooseSort(event.target.value)}
                >
                  <option value="cheap">{t("sort_cheap")}</option>
                  <option value="drop">{t("sort_drop")}</option>
                  <option value="recent">{t("sort_recent")}</option>
                </select>
              </div>
            </div>
            <aside className="hidden rounded-xl bg-paper p-4 shadow-card min-[900px]:block">
              <p className="mb-2 flex items-center justify-between text-xs font-bold tracking-[0.05em] text-bark">
                {t("nav_aria")}
                <span className="h-2 w-2 rounded-full bg-coral" />
              </p>
              <ul className="flex flex-col gap-1.5" role="tablist" aria-label={t("nav_aria")}>
                {sections.map((section) => {
                  const selected = section.id === active?.id;
                  return (
                    <li key={section.id}>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => chooseCategory(section.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-full px-4 ${
                          selected ? "h-[46px] bg-coral text-lg font-semibold text-white" : "h-10 bg-cream text-base font-medium text-ink hover:bg-[#f3ecdf]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <CategoryIcon id={section.id} />
                          {t(`nav_${section.id}`)}
                        </span>
                        {selected ? (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#fcf9f8]" />
                        ) : (
                          <span className="font-mono text-xs font-semibold text-bark">{section.items.length}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4 rounded-lg bg-cream px-3 py-2.5 text-center">
                <p className="text-xs font-semibold tracking-wide text-bark">{t("std_units")}</p>
                <p className="mt-0.5 font-display text-sm font-bold">{active ? categoryUnit(active.items, t) : ""}</p>
              </div>
              <label className="mt-4 block text-xs font-semibold tracking-wide text-bark">
                {t("sort_label")}
                <select
                  className="mt-1.5 h-10 w-full rounded-full bg-cream px-4 text-base font-medium text-ink"
                  value={sort}
                  onChange={(event) => chooseSort(event.target.value)}
                >
                  <option value="cheap">{t("sort_cheap")}</option>
                  <option value="drop">{t("sort_drop")}</option>
                  <option value="recent">{t("sort_recent")}</option>
                </select>
              </label>
            </aside>

            <section aria-label={active ? t(`nav_${active.id}`) : ""} className="flex min-w-0 flex-col gap-3.5 pt-2 min-[900px]:pt-2.5">
              {error ? <p className="rounded-xl bg-paper px-6 py-6 text-sm shadow-card">{t("load_error")}</p> : null}
              {!data && !error ? <p className="rounded-xl bg-paper px-6 py-6 text-sm shadow-card">{t("loading")}</p> : null}
              {products.map((product) => (
                <ProductCard key={product.id} product={product} lowest={product.id === lowestId} invites={data?.cashback_invites} t={t} tr={tr} lang={lang} />
              ))}
            </section>
          </div>

          {data ? <MoneyBlocks data={data} t={t} tr={tr} /> : null}

          <footer className="relative z-10 mt-auto flex flex-wrap items-end justify-between gap-3 px-1 pt-8 text-xs font-semibold tracking-wide text-white">
            <div className="max-w-[68ch]">
              <p className="flex items-start gap-2">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-white" />
                <span>{t("foot_honest")}</span>
              </p>
              {data ? <p className="mt-1 pl-4 font-medium text-white/80">{t("foot1")}</p> : null}
              {data ? <p className="mt-1 pl-4 font-mono text-[11px] font-medium text-white/70">{t("generated", data.generated_zh || data.updated || "")}</p> : null}
            </div>
            <p className="flex flex-wrap gap-x-3 gap-y-2 font-medium">
              <a className="underline-offset-[3px] hover:text-ribbon" href={`${import.meta.env.BASE_URL}privacy.html`}>{t("privacy")}</a>
              <a className="underline-offset-[3px] hover:text-ribbon" href={`${import.meta.env.BASE_URL}affiliate-disclosure.html`}>{t("affiliate")}</a>
              <a className="underline-offset-[3px] hover:text-ribbon" href={`${import.meta.env.BASE_URL}over-ons.html`}>{t("about")}</a>
              <a className="underline-offset-[3px] hover:text-ribbon" href={TIP_URL} target="_blank" rel="noopener">{t("tip_link")}</a>
              {data?.feedback_url ? (
                <a className="underline-offset-[3px] hover:text-ribbon" href={data.feedback_url} target="_blank" rel="noopener">{t("feedback")}</a>
              ) : null}
              <a className="underline-offset-[3px] hover:text-ribbon" href={`${import.meta.env.BASE_URL}price-tracker/`}>{t("sister")}</a>
            </p>
          </footer>
        </div>
        <CatLayer />
      </div>
    </div>
  );
}
