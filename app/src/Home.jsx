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
  eur,
  lowNote,
  makeT,
  makeTr,
  oneTimeBeside,
  productUrl,
  readLang,
  readSort,
  readTab,
  sectionsOf,
  shipConfirmed,
  shipLabel,
  shopRel,
  sortProducts,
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

function Chevron() {
  return (
    <svg viewBox="0 0 8 5" className="h-[5px] w-2" aria-hidden="true">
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

function Menu({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        className="inline-flex h-8 max-w-[9.5rem] items-center gap-1.5 rounded-full bg-cream px-3 text-xs font-medium text-ink"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={label}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="truncate">{value}</span>
        <Chevron />
      </button>
      {open ? (
        <ul role="listbox" className="absolute right-0 z-20 mt-1.5 min-w-[168px] rounded-xl bg-paper p-1.5 shadow-card">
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

function ProductCard({ product, lowest, t, tr, lang }) {
  const best = displayOffer(product);
  const oneTime = oneTimeBeside(product, best);
  const suffix = unitSuffix(product.base, t);
  const price = best ? eur(best.pb, product.base, lang) : "—";
  const ship = shipLabel(best, t);
  const confirmed = shipConfirmed(best);
  const shipTag = (best?.tags || []).find((tag) => tag.k === "ship");
  const href = productUrl(product.id);
  const name = tr(product.name);

  return (
    <article className="relative rounded-xl bg-paper px-4 py-4 shadow-card sm:px-5">
      {lowest ? (
        <span className="absolute -top-2.5 left-4 inline-flex h-5 items-center rounded-full bg-ribbon px-2.5 text-[11px] font-bold tracking-wide text-[#211b00]">
          {t("lowest_here")}
        </span>
      ) : null}
      <div className="flex items-start gap-3">
        <a href={href} className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-cream sm:h-16 sm:w-16">
          {product.image ? (
            <img src={assetUrl(product.image)} alt="" className="h-full w-full object-contain" width="64" height="64" />
          ) : (
            <span aria-hidden="true">🐱</span>
          )}
        </a>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-bark">{product.brand}</p>
          <h2 className="font-display text-lg font-bold leading-tight sm:text-2xl">
            <a href={href} className="hover:text-coral">{name}</a>
          </h2>
          <p className="mt-0.5 text-sm text-slate">
            {best ? <span className="font-semibold">{tr(best.shop)}</span> : t("no_offer")}
            {best ? <span className="text-bark"> · {tr(best.basis)}</span> : null}
          </p>
          {best ? (
            <p className={`mt-0.5 text-[13px] font-medium leading-snug ${confirmed ? "text-olive" : "text-bark"}`}>
              <span className="block">{ship}</span>
              {shipTag ? <span className="block text-bark"><MoneyLine text={tr(shipTag.t)} /></span> : null}
            </p>
          ) : null}
        </div>
        <div className="w-[5.6rem] shrink-0 text-right sm:w-auto">
          <p className="font-display text-[26px] font-bold leading-none tracking-[-0.03em] tabular-nums sm:text-[32px]">{price}</p>
          {best ? <p className="mt-1 text-xs text-bark">/{suffix}</p> : null}
          {best ? <p className="mt-0.5 text-[11px] font-semibold leading-tight text-bark">{t("total", eur(best.price, "kg", lang))}</p> : null}
        </div>
      </div>
      {best ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 text-[13px] text-bark">
            <p>{variantText(tr(best.variant))}{product.pack ? ` · ${tr(product.pack)}` : ""}</p>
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
            {lowNote(product, best, lang) ? <p className="mt-1">{lowNote(product, best, lang)}</p> : null}
            {!lowNote(product, best, lang) && product.badge?.text && best?.shop === product.best?.shop ? <p className="mt-1">{tr(product.badge.text)}</p> : null}
          </div>
          <div className="flex items-center gap-2">
            <a className="text-xs font-semibold text-bark underline-offset-2 hover:text-ink hover:underline" href={href}>
              {t("open_product")}
            </a>
            <a
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-coral px-4 text-sm font-semibold text-white hover:bg-[#b23826]"
              href={affUrl(best.url)}
              target="_blank"
              rel={shopRel()}
            >
              {t("go_to", tr(best.shop))} <Arrow />
            </a>
          </div>
        </div>
      ) : null}
    </article>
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
      <div className="relative min-h-screen bg-[#282828] px-3 pb-8 pt-3 sm:rounded-[40px] sm:px-6 sm:pt-5 lg:px-8">
        <CatLayer />
        <div className="relative z-10 mx-auto flex w-full max-w-[1120px] flex-col">
          <header className="flex items-center justify-between gap-3 rounded-xl bg-paper px-3 py-2.5 shadow-card sm:px-5 sm:py-3.5">
            <a href={import.meta.env.BASE_URL} className="flex min-w-0 items-center gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded bg-ink font-display text-sm font-bold text-paper">C</span>
              <p className="truncate font-display text-lg font-bold tracking-[-0.03em] sm:text-xl">{t("brand")}</p>
            </a>
            <div className="flex shrink-0 gap-1.5 sm:gap-2">
              <Menu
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

          {countryNote ? <p className="mt-2 rounded-xl bg-ribbon px-3 py-2 text-xs font-medium text-[#211b00]">{t("country_note")}</p> : null}

          <section className="mt-3 rounded-xl bg-paper px-4 py-3 shadow-card sm:px-5 sm:py-4">
            <h1 className="font-display text-xl font-bold tracking-[-0.03em] sm:text-2xl">{data ? tr(data.title) : t("brand")}</h1>
            <p className="mt-1 max-w-[68ch] text-sm text-bark">{t("hero_line")}</p>
            <p className="mt-2 font-mono text-[11px] font-semibold tracking-wide text-bark sm:text-xs">
              {data ? `${t("updated_on", updated)} · ${t("next_on", next)}` : t("loading")}
            </p>
          </section>

          <div className="mt-3 grid items-start gap-3 lg:grid-cols-[240px_minmax(0,1fr)]">
            <aside className="rounded-xl bg-paper p-3 shadow-card sm:p-4">
              <p className="mb-2 text-xs font-bold tracking-[0.05em] text-bark">{t("nav_aria")}</p>
              <ul className="grid grid-cols-2 gap-1.5 lg:flex lg:flex-col" role="tablist" aria-label={t("nav_aria")}>
                {sections.map((section) => {
                  const selected = section.id === active?.id;
                  return (
                    <li key={section.id}>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => chooseCategory(section.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-full px-3 ${
                          selected ? "h-10 bg-coral text-sm font-semibold text-white sm:h-[46px] sm:text-base" : "h-9 bg-cream text-sm font-medium text-ink hover:bg-[#f3ecdf] sm:h-10"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 whitespace-nowrap">
                          <CategoryIcon id={section.id} />
                          {t(`nav_${section.id}`)}
                        </span>
                        <span className={`font-mono text-xs font-semibold ${selected ? "text-white" : "text-bark"}`}>{section.items.length}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-3 rounded-lg bg-cream px-3 py-2 text-center">
                <p className="text-[11px] font-semibold tracking-wide text-bark">{t("std_units")}</p>
                <p className="font-display text-sm font-bold">{active ? categoryUnit(active.items, t) : ""}</p>
              </div>
              <label className="mt-3 block text-[11px] font-semibold text-bark">
                {t("sort_label")}
                <select
                  className="mt-1 h-9 w-full rounded-full bg-cream px-3 text-sm font-medium text-ink"
                  value={sort}
                  onChange={(event) => chooseSort(event.target.value)}
                >
                  <option value="cheap">{t("sort_cheap")}</option>
                  <option value="drop">{t("sort_drop")}</option>
                  <option value="recent">{t("sort_recent")}</option>
                </select>
              </label>
            </aside>

            <section aria-label={active ? t(`nav_${active.id}`) : ""} className="flex flex-col gap-3 pt-1">
              {error ? <p className="rounded-xl bg-paper px-4 py-6 text-sm shadow-card">{t("load_error")}</p> : null}
              {!data && !error ? <p className="rounded-xl bg-paper px-4 py-6 text-sm shadow-card">{t("loading")}</p> : null}
              {products.map((product) => (
                <ProductCard key={product.id} product={product} lowest={product.id === lowestId} t={t} tr={tr} lang={lang} />
              ))}
            </section>
          </div>

          <footer className="relative z-10 mt-8 rounded-xl bg-[#282828] px-1 pb-4 pt-2 text-xs font-medium leading-relaxed text-white">
            <p>{t("foot_honest")}</p>
            {data ? <p className="mt-1 text-white/80">{t("foot1")}</p> : null}
            {data ? <p className="mt-1 font-mono text-[11px] text-white/70">{t("generated", data.generated_zh || data.updated || "")}</p> : null}
            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-2">
              <a className="underline decoration-white/40 underline-offset-[3px] hover:text-ribbon" href={`${import.meta.env.BASE_URL}privacy.html`}>{t("privacy")}</a>
              <a className="underline decoration-white/40 underline-offset-[3px] hover:text-ribbon" href={`${import.meta.env.BASE_URL}affiliate-disclosure.html`}>{t("affiliate")}</a>
              <a className="underline decoration-white/40 underline-offset-[3px] hover:text-ribbon" href={`${import.meta.env.BASE_URL}over-ons.html`}>{t("about")}</a>
              <a className="underline decoration-white/40 underline-offset-[3px] hover:text-ribbon" href={TIP_URL} target="_blank" rel="noopener">{t("tip_link")}</a>
              {data?.feedback_url ? (
                <a className="underline decoration-white/40 underline-offset-[3px] hover:text-ribbon" href={data.feedback_url} target="_blank" rel="noopener">{t("feedback")}</a>
              ) : null}
              <a className="underline decoration-white/40 underline-offset-[3px] hover:text-ribbon" href={`${import.meta.env.BASE_URL}price-tracker/`}>{t("sister")}</a>
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
