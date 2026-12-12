import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import CalcCard from "./CalcCard.jsx";
import CatLayer from "./CatLayer.jsx";
import {
  COUNTRIES,
  LANGS,
  TIP_URL,
  affUrl,
  assetUrl,
  cleanShopName,
  cleanSpec,
  dayMonth,
  displayHistory,
  displayOffer,
  eur,
  firstOrderLabel,
  historyGap,
  levelIsFlat,
  levelPosition,
  lowChipKind,
  makeT,
  makeTr,
  offerLink,
  oneTimeBeside,
  previewRanks,
  productUrl,
  purchaseLine,
  rankShops,
  readLang,
  readSort,
  readTab,
  readTheme,
  sectionsOf,
  shipConfirmed,
  shopRel,
  shortDay,
  sortProducts,
  unitSuffix,
  weekdayName,
  writeLang,
  writeSort,
  writeTab,
  writeTheme,
} from "./format.js";
import { calendarDays, chartSeries, priceBand, priceDrop } from "./trend.js";

const LANG_NAME = { zh: "中文", en: "English", nl: "Nederlands" };

function useContentTop(lang, wide) {
  useLayoutEffect(() => {
    const frame = document.querySelector(".frame");
    const pickers = document.querySelector(".pickers");
    if (!frame || !pickers) return undefined;
    const apply = () => {
      const frameTop = frame.getBoundingClientRect().top;
      const header = document.querySelector(".top");
      const bottom = header ? header.getBoundingClientRect().bottom : pickers.getBoundingClientRect().bottom;
      frame.style.setProperty("--content-top", `${Math.ceil(bottom - frameTop + 12)}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(pickers);
    pickers.querySelectorAll(".pick").forEach((pick) => observer.observe(pick));
    const header = document.querySelector(".top");
    if (header) observer.observe(header);
    window.addEventListener("resize", apply);
    document.fonts?.ready?.then(apply);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", apply);
    };
  }, [lang, wide]);
}

function useWide() {
  const query = "(min-width: 900px)";
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setWide(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return wide;
}

function recordLow(product) {
  const best = displayOffer(product);
  const rows = displayHistory(product).filter((row) => row.pb != null);
  if (!best || best.pb == null || new Set(rows.map((row) => row.date)).size < 7) return null;
  const min = Math.min(...rows.map((row) => row.pb), best.pb);
  const gap = (best.pb / min - 1) * 100;
  return gap <= 2 + 1e-9 ? { gap, product, best } : null;
}

function recordLows(products) {
  return products.map(recordLow).filter(Boolean).sort((a, b) => a.gap - b.gap).slice(0, 3);
}

function cashTags(offer) {
  return (offer?.tags || []).filter((tag) => tag?.k === "cash" && tag.t);
}

function inviteHref(invites, portal) {
  const name = String(portal || "").trim();
  if (!name) return "";
  const hit = (invites || []).find((item) => String(item?.name || "").trim() === name && String(item?.url || "").trim());
  return hit ? String(hit.url).trim() : "";
}

function shownDrop(product) {
  const best = displayOffer(product);
  const pct = priceDrop(displayHistory(product), best?.pb, product.date);
  if (pct == null) return "";
  const text = pct.toFixed(1);
  return Number(text) > 0 ? text : "";
}

function levelNote(product, t) {
  const level = product.level;
  const count = Number(level?.n);
  const days = level?.since && product.date ? calendarDays(level.since, product.date) : 0;
  if (days > 0 && Number.isFinite(count)) return t("lv_span", days, count);
  if (Number.isFinite(count)) return t("lv_n", count);
  return "";
}

function productName(product, tr) {
  return `${product.brand} ${tr(product.name)}`.replace(/^(\S+) \1\b/, "$1");
}

function buyKind(offer, t, lang) {
  if (purchaseLine(offer).subscription) return t("autoship_badge");
  if (lang === "en") return "One-time";
  if (lang === "nl") return "Eenmalig";
  return "單次購買";
}

function shipShort(offer, t) {
  if (!offer?.in_stock) return t("oos");
  if (String(offer.status || "").includes("not_nl")) return t("not_nl");
  return shipConfirmed(offer) ? t("ok_s") : t("no_s");
}

function levelWord(level, t) {
  return ["low", "typical", "high"].includes(level?.level) ? t(`lv_${level.level}`) : "";
}

function noteText(item, tr) {
  if (typeof item === "string") return tr(item);
  if (item && typeof item === "object") return tr(item.detail || item.text || item.item || "");
  return "";
}

function visibleItems(items, state) {
  return items.filter((product) => {
    if (state.hidden.has(product.id)) return false;
    const best = displayOffer(product);
    if (state.deal && !(product.deal || cashTags(best).length)) return false;
    if (state.brands.size && !state.brands.has(product.brand)) return false;
    if (state.age && !(product.age === state.age || product.age === "all" || !product.age)) return false;
    return true;
  });
}

function CatIcon({ id }) {
  if (id === "wet") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7.6 8.4h8.8l-.7 8.6a1.8 1.8 0 0 1-1.8 1.6H10a1.8 1.8 0 0 1-1.8-1.6l-.6-8.6Z" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
        <path d="M6.6 8.4h10.8" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        <path d="M9.4 8.4c.2-2 1.4-3.2 2.6-3.2 1 0 1.8.7 2.2 1.6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        <path d="M9.3 12.5h5.4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === "dry") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4.2 11.4c.9 4.8 3.6 7 7.8 7s6.9-2.2 7.8-7H4.2Z" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
        <path d="M8 11.4V9.8c0-1.5 1.7-2.6 4-2.6s4 1.1 4 2.6v1.6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        <circle cx="10.2" cy="14" r="1" fill="currentColor" />
        <circle cx="13.7" cy="14.4" r="0.85" fill="currentColor" />
      </svg>
    );
  }
  if (id === "litter") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3.4 11h10.6v5.2a1.6 1.6 0 0 1-1.6 1.6H5a1.6 1.6 0 0 1-1.6-1.6V11Z" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
        <path d="M5.8 11V9.1h6.2V11" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14.8 15.8 19.8 7.4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        <circle cx="14.2" cy="16.6" r="1.85" fill="none" stroke="currentColor" strokeWidth="1.75" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 19.2 6.1 13.1a3.5 3.5 0 0 1 5-5L12 9.2l.9-1.1a3.5 3.5 0 0 1 5 5L12 19.2Z" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M12 11.3v3.5M10.2 13h3.6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path d="M12 4.2v2.1M12 17.7v2.1M4.2 12h2.1M17.7 12h2.1M6.4 6.4l1.5 1.5M16.1 16.1l1.5 1.5M17.6 6.4l-1.5 1.5M7.9 16.1l-1.5 1.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15.2 4.6a7.2 7.2 0 1 0 4.4 12.6A7.4 7.4 0 0 1 15.2 4.6Z" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
    </svg>
  );
}

function shopLabel(name, tr) {
  return cleanShopName(tr(name || ""));
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M3 9 9 3M5 3h4v4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 9 6" aria-hidden="true">
      <path d="M1 1.2 4.5 4.8 8 1.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2.2 6.2 4.8 8.8 9.8 3.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TrendIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 11l4-4 3 3 5-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GoButton({ best, primary, small, t, tr }) {
  const size = small ? " sm" : "";
  const href = offerLink(best);
  if (href) {
    return (
      <a className={`btn gobtn${primary ? " primary" : ""}${size}`} href={affUrl(href)} target="_blank" rel={shopRel()}>
        <span>{t("go_x", shopLabel(best.shop, tr))}</span>
        <ArrowIcon />
      </a>
    );
  }
  return <span className={`btn off${size}`}>{t("no_s")}</span>;
}

function FactLines({ product, best, t, tr, lang }) {
  if (!best) return <div className="facts"><p>{t("no_offer")}</p></div>;
  const confirmed = shipConfirmed(best);
  const desc = tr(product.desc);
  const pack = product.pack ? cleanSpec(tr(product.pack)) : "";
  return (
    <div className="facts">
      <p>
        <span className={confirmed ? "ok" : undefined}>
          {confirmed ? <Check /> : null}
          {shipShort(best, t)}
        </span>
        <span className="sep">·</span>
        <span>{buyKind(best, t, lang)}</span>
      </p>
      {desc ? <p>{desc}</p> : null}
      {pack ? <p>{pack}</p> : null}
    </div>
  );
}

function CashChip({ tag, invites, t, tr }) {
  const href = inviteHref(invites, tag.p);
  const label = tr(tag.t);
  if (!href) return <span className="chip">{label}</span>;
  return (
    <a className="chip cash" href={href} target="_blank" rel={shopRel()} title={t("invite_title", tag.p || "")}>
      {label}
    </a>
  );
}

function LevelBlock({ product, t, lang }) {
  const level = product.level;
  if (!level || level.status !== "ok") return null;
  if (levelIsFlat(level)) {
    return (
      <div className="lvl">
        <div className="hd">
          <span className="chip">{t("lv_stable")}</span>
          <span className="n">{levelNote(product, t)}</span>
        </div>
      </div>
    );
  }
  const pos = levelPosition(level);
  if (pos == null) return null;
  const word = levelWord(level, t);
  const suffix = unitSuffix(product.base, t);
  const now = `${eur(level.cur, product.base, lang)}/${suffix}`;
  const tone = level.level === "low" || level.level === "high" ? `lv-${level.level}` : "";
  return (
    <div className="lvl">
      <div className="hd">
        <span>{t("lv_now")}</span>
        {word ? <span className={`chip ${tone}`}>{word}</span> : null}
        <span className="n">{levelNote(product, t)}</span>
      </div>
      <div className="bar" role="img" aria-label={t("lv_aria", now, word, eur(level.p25, product.base, lang), eur(level.p75, product.base, lang))}>
        <span />
        <span />
        <span />
        <u style={{ left: `${(pos * 100).toFixed(1)}%` }} />
      </div>
      <div className="scale">
        <span>{t("lv_scale_low", eur(level.p25, product.base, lang))}</span>
        <span>{t("lv_typical")}</span>
        <span>{t("lv_scale_high", eur(level.p75, product.base, lang))}</span>
      </div>
    </div>
  );
}

function nearestPoint(clientX, svg, xs, viewWidth) {
  const rect = svg.getBoundingClientRect();
  if (!(rect.width > 0)) return 0;
  const x = ((clientX - rect.left) / rect.width) * viewWidth;
  let best = 0;
  let dist = Infinity;
  xs.forEach((point, index) => {
    const gap = Math.abs(point - x);
    if (gap < dist) {
      dist = gap;
      best = index;
    }
  });
  return best;
}

function TrendBlock({ product, wide, t, tr, lang }) {
  const gradId = useId().replace(/:/g, "");
  const series = chartSeries(displayHistory(product));
  const suffix = unitSuffix(product.base, t);
  const drop = shownDrop(product);
  const plotRef = useRef(null);
  const svgRef = useRef(null);
  const [active, setActive] = useState(null);
  const head = (
    <div className="hd">
      <h4><TrendIcon />{t("chart_h", suffix)}</h4>
      <span className="trend-chips">
        {drop ? <span className="chip blue">{t("drop_badge", drop)}</span> : null}
        {series.days > 0 ? <span className="chip">{series.full ? t("trend_half") : t("trend_ndays", series.days)}</span> : null}
      </span>
    </div>
  );
  if (series.rows.length < 2 || series.min == null || series.max == null) {
    return (
      <div className="trend">
        {head}
        <p className="wait">{t("trend_one", product.date, "")}</p>
      </div>
    );
  }
  const width = wide ? 740 : 320;
  const height = wide ? 96 : 88;
  const padL = 46;
  const padR = 8;
  const padT = 8;
  const padB = 8;
  const start = Date.parse(`${series.rows[0].date}T00:00:00Z`);
  const end = Date.parse(`${series.rows.at(-1).date}T00:00:00Z`);
  const span = Math.max(1, end - start);
  const values = series.rows.map((row) => row.pb);
  const yLow = Math.min(series.min, ...values);
  const yHigh = Math.max(series.max, ...values);
  const pad = (yHigh - yLow) * 0.12 || Math.max(Math.abs(yLow) * 0.06, 0.04);
  const y0 = yLow - pad;
  const y1 = yHigh + pad;
  const xOf = (date) => padL + ((Date.parse(`${date}T00:00:00Z`) - start) / span) * (width - padL - padR);
  const yOf = (value) => padT + (height - padT - padB) * (1 - (value - y0) / (y1 - y0));
  const xs = series.rows.map((row) => Number(xOf(row.date).toFixed(1)));
  const ys = series.rows.map((row) => Number(yOf(row.pb).toFixed(1)));
  let yMin = yOf(series.min);
  let yMax = yOf(series.max);
  if (Math.abs(yMin - yMax) < 14) {
    const mid = (yMin + yMax) / 2;
    yMax = mid - 8;
    yMin = mid + 8;
  }
  const lowText = eur(series.min, product.base, lang);
  const highText = eur(series.max, product.base, lang);
  const point = active == null ? null : series.rows[active];
  const lines = point ? pointText(point, product, suffix, t, tr, lang) : [];
  const leftPct = point ? (xs[active] / width) * 100 : 0;
  const topPct = point ? (ys[active] / height) * 100 : 0;
  const flip = leftPct > 58;
  const above = topPct > 70;

  function choose(clientX) {
    if (!svgRef.current) return;
    setActive(nearestPoint(clientX, svgRef.current, xs, width));
  }

  return (
    <div className="trend">
      {head}
      <div
        className="trend-plot"
        ref={plotRef}
        tabIndex={0}
        role="slider"
        aria-label={t("trend_aria")}
        aria-valuemin={0}
        aria-valuemax={series.rows.length - 1}
        aria-valuenow={active == null ? series.rows.length - 1 : active}
        aria-valuetext={lines.join(" · ") || t("trend_aria")}
        aria-keyshortcuts="ArrowLeft ArrowRight"
        onMouseMove={(event) => choose(event.clientX)}
        onMouseLeave={() => {
          if (plotRef.current !== document.activeElement) setActive(null);
        }}
        onFocus={() => setActive((current) => (current == null ? series.rows.length - 1 : current))}
        onBlur={() => setActive(null)}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          setActive((current) => {
            const index = current == null ? series.rows.length - 1 : current;
            return event.key === "ArrowLeft" ? Math.max(0, index - 1) : Math.min(series.rows.length - 1, index + 1);
          });
        }}
        onTouchStart={(event) => {
          const touch = event.changedTouches?.[0];
          if (touch) choose(touch.clientX);
        }}
        onTouchMove={(event) => {
          const touch = event.touches?.[0];
          if (touch) choose(touch.clientX);
        }}
      >
        <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4f5d7a" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#4f5d7a" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width={width} height={height} fill="transparent" />
          <path
            d={`M ${xs[0]} ${height - padB} ${xs.map((x, index) => `L ${x} ${ys[index]}`).join(" ")} L ${xs.at(-1)} ${height - padB} Z`}
            fill={`url(#${gradId})`}
          />
          <line x1={padL} x2={width - padR} y1={yOf(series.max)} y2={yOf(series.max)} stroke="#c4bbb0" strokeDasharray="3 3" />
          <line x1={padL} x2={width - padR} y1={yOf(series.min)} y2={yOf(series.min)} stroke="#c4bbb0" strokeDasharray="3 3" />
          <text x={padL - 6} y={yMax} textAnchor="end" dominantBaseline="middle" fill="#6b635b" fontSize="10">{highText}</text>
          <text x={padL - 6} y={yMin} textAnchor="end" dominantBaseline="middle" fill="#6b635b" fontSize="10">{lowText}</text>
          {series.segments.map((segment) => (
            <line
              key={`${segment.from}-${segment.to}`}
              x1={xs[segment.from]}
              y1={ys[segment.from]}
              x2={xs[segment.to]}
              y2={ys[segment.to]}
              stroke="#4f5d7a"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={segment.dashed ? "4 3" : undefined}
            />
          ))}
          <circle cx={xs.at(-1)} cy={ys.at(-1)} r="3.2" fill="#cf442e" />
          {point ? (
            <>
              <line x1={xs[active]} x2={xs[active]} y1={padT} y2={height - padB} stroke="#26221f" strokeDasharray="2 2" />
              <circle cx={xs[active]} cy={ys[active]} r="5.5" fill="#fff" stroke="#26221f" strokeWidth="1.6" />
            </>
          ) : null}
        </svg>
        {point ? (
          <div
            className="trend-tip"
            aria-hidden="true"
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              transform: `${flip ? "translateX(calc(-100% - 10px))" : "translateX(10px)"} ${above ? "translateY(-110%)" : "translateY(12px)"}`,
            }}
          >
            {lines.map((line, index) => (
              index === 0 ? <b key={index}>{line}</b> : <span key={index}>{line}</span>
            ))}
          </div>
        ) : null}
      </div>
      <div className="axis">
        <span>{shortDay(series.rows[0].date, lang)}</span>
        <span>{shortDay(series.rows.at(-1).date, lang)}</span>
      </div>
      <div className="trend-note">
        <span>{t("trend_records", series.count)}</span>
        <span>{t("trend_only")}</span>
      </div>
    </div>
  );
}

function pointText(row, product, suffix, t, tr, lang) {
  const when = [shortDay(row.date, lang), weekdayName(row.date, lang)].filter(Boolean).join(" ");
  const lines = [`${when}${row.date === product.date ? ` ${t("today")}` : ""}`];
  lines.push(`${eur(row.pb, product.base, lang)}/${suffix}`);
  if (row.shop) lines.push(shopLabel(row.shop, tr));
  return lines;
}

function RankBlock({ product, open, onToggle, invites, t, tr, lang, productHref }) {
  const groups = rankShops(product);
  const suffix = unitSuffix(product.base, t);
  const preview = groups.length ? previewRanks(groups) : { shown: [], hidden: [] };
  const list = open ? groups : preview.shown;
  const foot = (
    <div className="rank-foot">
      {preview.hidden.length ? (
        <button type="button" className="link-btn" onClick={onToggle}>
          {open ? t("show_less") : t("show_rest", preview.hidden.length)}
        </button>
      ) : <span />}
      <a className="full" href={productHref}>{t("full")}</a>
    </div>
  );
  if (!groups.length) return foot;
  return (
    <div className="rank">
      <h4>{t("rank_h")}</h4>
      <ol>
        {list.map((group) => {
          const offer = group.offer;
          const variant = cleanSpec(tr(offer.variant)) || (product.pack ? cleanSpec(tr(product.pack)) : "");
          const first = firstOrderLabel(offer, product.base, lang, t);
          return (
            <li key={`${group.shop}-${offer.variant || ""}-${offer.url || ""}`} className={group.confirmed ? undefined : "un"}>
              <span className={group.rank ? "rk" : "rk none"}>{group.rank ?? "–"}</span>
              <div>
                <div className="rk-shop">{shopLabel(group.shop, tr)}</div>
                <div className="rk-sub">
                  <b>{eur(group.price, product.base, lang)}/{suffix}</b>
                  {variant ? ` · ${variant}` : ""}
                  {` · ${buyKind(offer, t, lang)}`}
                </div>
              </div>
              <div className="rk-right">
                <span className={group.confirmed ? "ok" : undefined}>{group.confirmed ? "✓ " : ""}{shipShort(offer, t)}</span>
                {group.openable ? (
                  <a className="btn sm" href={affUrl(offer.url)} target="_blank" rel={shopRel()}>{t("go")}</a>
                ) : null}
              </div>
              {first || cashTags(offer).length ? (
                <div className="rk-tags">
                  {first ? <span className="chip first">{first}</span> : null}
                  {cashTags(offer).map((tag, index) => (
                    <CashChip key={`${tag.p || ""}-${tag.t}-${index}`} tag={tag} invites={invites} t={t} tr={tr} />
                  ))}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      {foot}
    </div>
  );
}

function RangeBlock({ product, t, lang }) {
  const best = displayOffer(product);
  const today = best?.pb;
  const band = priceBand(displayHistory(product), today);
  if (!band) return null;
  if (band.flat || band.position == null) return <p className="range-flat">{t("range_flat")}</p>;
  const low = eur(band.min, product.base, lang);
  const high = eur(band.max, product.base, lang);
  const now = eur(today, product.base, lang);
  return (
    <div className="range">
      <div className="range-top">
        <span>{t("range_h", band.days)}</span>
        <span>{t("range_today", now)}</span>
      </div>
      <div className="bar" role="img" aria-label={t("range_aria", band.days, low, high, now)}>
        <span />
        <span />
        <span />
        <u style={{ left: `${(band.position * 100).toFixed(1)}%` }} />
      </div>
      <div className="range-ends">
        <span>{t("range_min", low)}</span>
        <span>{t("range_max", high)}</span>
      </div>
    </div>
  );
}

function ProductCard({ product, lowest, open, rankOpen, onToggle, onToggleRank, invites, wide, t, tr, lang }) {
  const best = displayOffer(product);
  const suffix = unitSuffix(product.base, t);
  const oneTime = oneTimeBeside(product, best);
  const shops = rankShops(product).length;
  const gap = historyGap(product, best);
  const drop = shownDrop(product);
  const first = best ? firstOrderLabel(best, product.base, lang, t) : "";
  const price = best ? eur(best.pb, product.base, lang) : "—";
  const href = productUrl(product.id);
  const go = <GoButton best={best} primary={lowest} t={t} tr={tr} />;
  return (
    <article className={open ? "card open" : "card"}>
      <div className="rowtop">
        <a className="thumb" href={href} aria-label={product.brand}>
          {product.image ? <img src={assetUrl(product.image)} alt="" width="52" height="52" /> : "🐱"}
        </a>
        <div className="main">
          <div className="nameline">
            <h3><a href={href}>{productName(product, tr)}</a></h3>
            {gap ? (
              <span className={gap.kind === "new_low" ? "chip newlow" : "chip gap"}>
                {gap.kind === "new_low" ? t("new_low") : gap.kind === "at_low" ? t("at_low") : t("above_low", gap.pct)}
              </span>
            ) : null}
          </div>
        </div>
        <div className="buy">
          <div className="price">
            <b>{price}</b>
            {best ? <small>/{suffix}</small> : null}
            {best ? <em>{t("total", eur(best.price, "kg", lang))}</em> : null}
          </div>
          {wide ? <div className="godesk">{go}</div> : null}
        </div>
        <FactLines product={product} best={best} t={t} tr={tr} lang={lang} />
        <div className="range-col">
          <RangeBlock product={product} t={t} lang={lang} />
        </div>
        <div className="rowact">
          <button type="button" className="toggle" aria-expanded={open} onClick={onToggle}>
            {open ? t("hide") : t("n_shops", shops)} <Chevron />
          </button>
          <div className="left">
            {drop ? <span className="chip drop">{t("drop_pct", drop)}</span> : null}
            {first ? <span className="chip first">{first}</span> : null}
            {best ? cashTags(best).map((tag, index) => (
              <CashChip key={`${tag.p || ""}-${tag.t}-${index}`} tag={tag} invites={invites} t={t} tr={tr} />
            )) : null}
          </div>
          {wide ? null : <span className="gomobile">{go}</span>}
        </div>
      </div>
      {open ? <div className="more">
        {oneTime ? (
          <p className="onetime">
            {t("alt_once")}{" "}
            <a href={affUrl(oneTime.url)} target="_blank" rel={shopRel()}>{shopLabel(oneTime.shop, tr)}</a>
            {" "}
            {eur(oneTime.pb, product.base, lang)}/{suffix}
          </p>
        ) : null}
        <LevelBlock product={product} t={t} lang={lang} />
        <TrendBlock product={product} wide={wide} t={t} tr={tr} lang={lang} />
        <RankBlock
          product={product}
          open={rankOpen}
          onToggle={onToggleRank}
          invites={invites}
          t={t}
          tr={tr}
          lang={lang}
          productHref={href}
        />
      </div> : null}
    </article>
  );
}

function LowArrow() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h9.5M8.75 4.25 12.5 8l-3.75 3.75" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LowCard({ item, t, tr, lang }) {
  const { product, best, gap } = item;
  const suffix = unitSuffix(product.base, t);
  const name = productName(product, tr);
  const href = productUrl(product.id);
  const shop = shopLabel(best?.shop, tr);
  const spec = cleanSpec(tr(best?.variant || "")) || (product.pack ? cleanSpec(tr(product.pack)) : "");
  const near = lowChipKind(gap) === "near";
  const subscription = purchaseLine(best).subscription;
  const meta = [shop, spec].filter(Boolean).join(" · ");
  return (
    <a className="low" href={href} aria-label={name}>
      <div className="low-photo">
        {product.image ? <img src={assetUrl(product.image)} alt="" width="72" height="72" /> : "🐱"}
      </div>
      <div className="low-copy">
        <div className="low-name">
          <h3 title={name}>{name}</h3>
          <span className={near ? "chip near" : "chip rec"}>{near ? t("low_near") : t("low_chip")}</span>
        </div>
        <p className="low-meta">
          {meta}
          {subscription ? <span className="low-sub">{t("autoship_badge")}</span> : null}
        </p>
        <div className="low-foot">
          <div className="price">
            <b>{eur(best.pb, product.base, lang)}</b>
            <small>/{suffix}</small>
          </div>
          <span className="low-go" aria-hidden="true"><LowArrow /></span>
        </div>
      </div>
    </a>
  );
}

function LowGrid({ items, t, tr, lang }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) return undefined;
    let lastWidth = -1;
    const measure = () => {
      const cards = [...grid.children];
      if (!cards.length) return;
      for (const card of cards) card.style.minHeight = "";
      const max = Math.max(...cards.map((card) => card.getBoundingClientRect().height));
      if (!(max > 0)) return;
      const next = `${max}px`;
      for (const card of cards) card.style.minHeight = next;
    };
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width ?? 0;
      if (Math.abs(width - lastWidth) < 0.5) return;
      lastWidth = width;
      measure();
    });
    observer.observe(grid);
    measure();
    let cancel = false;
    document.fonts?.ready?.then(() => {
      if (!cancel) {
        lastWidth = -1;
        measure();
      }
    });
    return () => {
      cancel = true;
      observer.disconnect();
    };
  }, [items, lang]);
  return (
    <div className="lows" ref={ref}>
      {items.map((item) => <LowCard key={item.product.id} item={item} t={t} tr={tr} lang={lang} />)}
    </div>
  );
}

function CatButtons({ sections, activeId, onPick, t }) {
  return sections.map((section) => (
    <button
      key={section.id}
      type="button"
      className="cat-btn"
      role="tab"
      aria-selected={section.id === activeId}
      onClick={() => onPick(section.id)}
    >
      <CatIcon id={section.id} />
      <span>{t(`nav_${section.id}`)}</span>
      <em>{section.items.length}</em>
    </button>
  ));
}

function SortSelect({ value, onChange, t }) {
  return (
    <select className="tb-sel" aria-label={t("sort_label")} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="cheap">{t("sort_cheap")}</option>
      <option value="drop">{t("sort_drop")}</option>
      <option value="recent">{t("sort_recent")}</option>
    </select>
  );
}

function FilterButton({ count, onClick, t }) {
  return (
    <button type="button" className="btn soft" onClick={onClick}>
      {t("filt")}{count ? ` · ${count}` : ""}
    </button>
  );
}

export default function Home() {
  const wide = useWide();
  const [lang, setLang] = useState(readLang);
  const [theme, setTheme] = useState(readTheme);
  useContentTop(lang, wide);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [category, setCategory] = useState("wet");
  const [sort, setSort] = useState(readSort);
  const [deal, setDeal] = useState(false);
  const [brands, setBrands] = useState(() => new Set());
  const [age, setAge] = useState("");
  const [hidden, setHidden] = useState(() => new Set());
  const [openIds, setOpenIds] = useState(() => new Set());
  const [rankOpen, setRankOpen] = useState(() => new Set());
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState(false);
  const base = import.meta.env.BASE_URL;

  useEffect(() => {
    document.title = "Cat Prices";
    writeLang(lang);
  }, [lang]);

  useEffect(() => {
    writeTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(false), 1600);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${base}data.json`)
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then((json) => {
        if (cancelled) return;
        setData(json);
        const nextSections = sectionsOf(json.products || []);
        const saved = readTab(nextSections.map((section) => section.id));
        const section = nextSections.find((item) => item.id === saved) || nextSections[0];
        if (!section) return;
        setCategory(section.id);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [base]);

  const t = useMemo(() => makeT(data?.ui, lang), [data, lang]);
  const tr = useMemo(() => makeTr(data?.i18n, lang), [data, lang]);
  const sections = useMemo(() => sectionsOf(data?.products || []), [data]);
  const active = sections.find((section) => section.id === category) || sections[0];
  const filterState = useMemo(() => ({ hidden, deal, brands, age }), [hidden, deal, brands, age]);
  const list = useMemo(
    () => sortProducts(visibleItems(active?.items || [], filterState), sort),
    [active, filterState, sort],
  );
  const lows = useMemo(() => recordLows(data?.products || []), [data]);
  const lowestId = useMemo(() => {
    const ranked = (active?.items || [])
      .map((product) => ({ product, offer: displayOffer(product) }))
      .filter((item) => item.offer?.pb != null);
    if (!ranked.length) return null;
    return ranked.reduce((best, item) => (item.offer.pb < best.offer.pb ? item : best)).product.id;
  }, [active]);
  const invites = (data?.cashback_invites || []).filter((item) => item?.url && item?.name);
  const activeCount = (deal ? 1 : 0) + brands.size + (age ? 1 : 0) + hidden.size;
  const updated = data ? (lang === "zh" && data.updated_zh ? data.updated_zh : dayMonth(data.updated, lang)) : "";
  const next = data ? (lang === "zh" && data.next_zh ? data.next_zh : dayMonth(data.next, lang)) : "";
  const countLabel = !active
    ? ""
    : list.length === active.items.length
      ? t("n_items", active.items.length)
      : t("n_items_of", list.length, active.items.length);

  function chooseCategory(id) {
    setCategory(id);
    writeTab(id);
    setBrands(new Set());
    setAge("");
    setHidden(new Set());
    setDeal(false);
    setRankOpen(new Set());
    setOpenIds(new Set());
    const scroller = document.getElementById("scroll");
    if (scroller) scroller.scrollTop = 0;
  }

  function chooseSort(value) {
    setSort(value);
    writeSort(value);
  }

  function toggleSet(setter, id) {
    setter((current) => {
      const nextSet = new Set(current);
      if (nextSet.has(id)) nextSet.delete(id);
      else nextSet.add(id);
      return nextSet;
    });
  }

  const brandsInCat = [...new Set((active?.items || []).map((product) => product.brand))];
  const agesInCat = [...new Set((active?.items || []).map((product) => product.age).filter(Boolean))];
  const showAge = agesInCat.some((item) => item !== "all") && new Set((active?.items || []).map((product) => product.age)).size > 1;
  const shopNotes = [];
  for (const product of data?.products || []) {
    const offer = (product.offers || []).find((item) => item.detail);
    if (!offer) continue;
    shopNotes.push({ product, offer });
    if (shopNotes.length >= 6) break;
  }

  return (
    <div className="frame" data-frame="">
      <header className="top">
        <a className="brand" href={base}>
          <img className="logo" src={`${base}logo/logo-cat-h-${theme === "light" ? "light" : "dark"}.svg`} alt="Cat Prices" height="28" />
        </a>
        <p className="sub">{t("hero_line")}</p>
        <div className="pickers">
          <label className="pick">
            <i />
            <span className="val">{t("country_nl")}</span>
            <select aria-label={t("country_label")} value="nl" onChange={() => {}}>
              {COUNTRIES.map((item) => (
                <option key={item.id} value={item.id} disabled={!item.open}>
                  {t(item.label)}{item.open ? "" : `（${t("country_soon")}）`}
                </option>
              ))}
            </select>
          </label>
          <label className="pick">
            <span className="val">{LANG_NAME[lang]}</span>
            <select aria-label={t("lang_label")} value={lang} onChange={(event) => setLang(event.target.value)}>
              {LANGS.map((id) => <option key={id} value={id}>{LANG_NAME[id]}</option>)}
            </select>
          </label>
          <button
            type="button"
            className="theme-btn"
            aria-pressed={theme === "dark"}
            aria-label={theme === "dark" ? t("theme_to_light") : t("theme_to_dark")}
            onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
          >
            {theme === "dark" ? <MoonIcon /> : <SunIcon />}
          </button>
        </div>
      </header>

      {wide && active ? (
        <aside className="side" aria-label={t("nav_aria")}>
          <div className="box">
            <div role="tablist" aria-label={t("nav_aria")}>
              <CatButtons sections={sections} activeId={active.id} onPick={chooseCategory} t={t} />
            </div>
          </div>
        </aside>
      ) : null}

      <div className="scroll-fade" aria-hidden="true" />
      <main className="scroll" id="scroll">
        <div className="scroll-in">
          <CalcCard
            products={data?.products || []}
            lang={lang}
            t={t}
            onCopied={() => setToast(true)}
          />

          {lows.length ? (
            <section className="sec" aria-labelledby="low-h">
              <h2 id="low-h">{t("low_h")}<small>{t("low_note")}</small></h2>
              <LowGrid items={lows} t={t} tr={tr} lang={lang} />
            </section>
          ) : null}

          {active ? (
            <section className="sec" aria-label={t("all_h")}>
              {wide ? null : (
                <div className="cats-box" role="tablist" aria-label={t("nav_aria")}>
                  <CatButtons sections={sections} activeId={active.id} onPick={chooseCategory} t={t} />
                </div>
              )}
              <div className="toolbar">
                <div className="tb-title">
                  <b>{t(`nav_${active.id}`)}</b>
                  <span>{countLabel}</span>
                </div>
                <span className="tb-tools">
                  <SortSelect value={sort} onChange={chooseSort} t={t} />
                  <FilterButton count={activeCount} onClick={() => setSheet(true)} t={t} />
                </span>
              </div>
              <div className="list">
                {list.length ? list.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    lowest={product.id === lowestId}
                    open={openIds.has(product.id)}
                    rankOpen={rankOpen.has(product.id)}
                    onToggle={() => toggleSet(setOpenIds, product.id)}
                    onToggleRank={() => toggleSet(setRankOpen, product.id)}
                    invites={invites}
                    wide={wide}
                    t={t}
                    tr={tr}
                    lang={lang}
                  />
                )) : <p className="empty">{t("empty_filter")}</p>}
              </div>
            </section>
          ) : (
            <p className="panel">{error ? t("load_error") : t("loading")}</p>
          )}

          {invites.length ? (
            <section className="panel">
              <h2>{t("more_save_h")}</h2>
              <p>{t("cb_desc")}</p>
              <div className="invites">
                {invites.map((item) => (
                  <div key={item.name}>
                    <a className="inv" href={item.url} target="_blank" rel={shopRel()} aria-label={t("cb_aria", item.name)}>
                      {item.name}<span>{t("cb_btn")}</span>
                    </a>
                    {String(item.note || "").trim() ? <p className="inv-note">{tr(item.note)}</p> : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {(data?.promos || []).length ? (
            <section className="panel">
              <h2>{t("promos_title")}</h2>
              <ul className="promos">
                {data.promos.map((promo) => (
                  <li key={`${promo.shop}-${promo.text || ""}`}>
                    <b>{shopLabel(promo.shop, tr)}</b>
                    {tr(promo.text)}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {data ? (
            <details className="d">
              <summary>{t("details")}</summary>
              <h3>{t("d_calc")}</h3>
              <p>{t("foot1")}</p>
              {data.details?.assumptions ? <p className="gap">{tr(data.details.assumptions)}</p> : null}
              {(data.details?.promos_other || []).length ? (
                <>
                  <h3>{t("d_promos_other")}</h3>
                  <ul>
                    {data.details.promos_other.map((item) => (
                      <li key={`${item.shop}-${item.text || ""}`}>{shopLabel(item.shop, tr)}：{tr(item.text)}</li>
                    ))}
                  </ul>
                </>
              ) : null}
              <h3>{t("d_notes")}</h3>
              <ul>
                {shopNotes.map(({ product, offer }) => (
                  <li key={`${product.id}-${offer.shop}`}>{product.brand} · {shopLabel(offer.shop, tr)}：{tr(offer.detail)}</li>
                ))}
              </ul>
              {(data.details?.unverified || []).length ? (
                <>
                  <h3>{t("d_unverified")}</h3>
                  <ul>
                    {data.details.unverified.slice(0, 5).map((item) => {
                      const text = noteText(item, tr);
                      return text ? <li key={text}>{text}</li> : null;
                    })}
                  </ul>
                </>
              ) : null}
            </details>
          ) : null}

          {data ? (
            <footer className="ft">
              <p>{t("foot_honest")}</p>
              <nav>
                <a href={`${base}privacy.html`}>{t("privacy")}</a>
                <a href={`${base}affiliate-disclosure.html`}>{t("affiliate")}</a>
                <a href={`${base}over-ons.html`}>{t("about")}</a>
                <a href={TIP_URL} target="_blank" rel="noopener">{t("tip_link")}</a>
                {data.feedback_url ? <a href={data.feedback_url} target="_blank" rel="noopener">{t("feedback")}</a> : null}
                <a href={`${base}price-tracker/`}>{t("sister")}</a>
              </nav>
              <p>{t("generated", data.generated_zh || data.updated || "")}</p>
              <p className="fresh">{t("updated_on", updated)}<br />{t("next_on", next)}</p>
            </footer>
          ) : null}
          <div className="spacer" aria-hidden="true" />
        </div>
      </main>

      <CatLayer theme={theme} />

      <div className={sheet ? "sheet show" : "sheet"} id="sheet">
        {sheet && active ? (
          <>
            <h3>
              {t("filt_h")}
              <button type="button" className="x" aria-label={t("close")} onClick={() => setSheet(false)}>✕</button>
            </h3>
            <label className="chk">
              <input type="checkbox" checked={deal} onChange={(event) => setDeal(event.target.checked)} />
              {t("only_deal")}
            </label>
            {brandsInCat.length > 1 ? (
              <>
                <h5>{t("f_brand")}</h5>
                <div className="opts">
                  {brandsInCat.map((brand) => (
                    <button key={brand} type="button" className="opt" aria-pressed={brands.has(brand)} onClick={() => toggleSet(setBrands, brand)}>
                      {brand}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
            {showAge ? (
              <>
                <h5>{t("f_age")}</h5>
                <div className="opts">
                  {["kitten", "adult"].map((id) => (
                    <button key={id} type="button" className="opt" aria-pressed={age === id} onClick={() => setAge((current) => (current === id ? "" : id))}>
                      {t(id === "kitten" ? "age_kitten" : "age_adult")}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
            <h5>{t("show_prod")}</h5>
            {active.items.map((product) => (
              <label className="chk" key={product.id}>
                <input
                  type="checkbox"
                  checked={!hidden.has(product.id)}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setHidden((current) => {
                      const nextSet = new Set(current);
                      if (checked) nextSet.delete(product.id);
                      else nextSet.add(product.id);
                      return nextSet;
                    });
                  }}
                />
                {productName(product, tr)}
              </label>
            ))}
            <div className="row">
              <button
                type="button"
                className="opt"
                onClick={() => {
                  setDeal(false);
                  setBrands(new Set());
                  setAge("");
                  setHidden(new Set());
                }}
              >
                {t("f_clear")}
              </button>
              <button type="button" className="btn" onClick={() => setSheet(false)}>{t("show_n", list.length)}</button>
            </div>
          </>
        ) : null}
      </div>
      <div className={toast ? "toast show" : "toast"} id="toast" role="status">{t("copied")}</div>
    </div>
  );
}
