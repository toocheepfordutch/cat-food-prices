import { useState } from "react";
import CatLayer from "./CatLayer.jsx";

const countries = ["Netherlands", "Belgium", "Luxembourg", "Germany"];
const languages = ["English", "Nederlands", "Deutsch", "Français"];

const categories = [
  { id: "wet", label: "Wet Food", unit: "Price per 100g" },
  { id: "dry", label: "Dry Kibble", unit: "Price per kg", count: "24" },
  { id: "litter", label: "Mineral Litter", unit: "Price per L", count: "12" },
  { id: "health", label: "Health & Care", unit: "Price per g", count: "8" },
];

const offers = [
  {
    name: "MAC's Kitten",
    shop: "CutieCat",
    price: "€0.57",
    pack: "6 × 400g multipack",
    tone: "solid",
    ribbon: true,
    tin: ["#cf442e", "#1d2b44", "#fffdf9"],
  },
  {
    name: "MjAMjAM",
    shop: "Zooplus",
    price: "€1.04",
    pack: "Pure Meaty Delight 800g",
    tone: "quiet",
    tin: ["#515f7a", "#1d2b44", "#d7e2ff"],
  },
  {
    name: "Royal Canin",
    shop: "Bitiba",
    price: "€1.17",
    pack: "Instinctive Gravy 85g",
    tone: "quiet",
    tin: ["#1d2b44", "#cf442e", "#f2e39f"],
  },
];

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

function Menu({ label, options, value, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        className="inline-flex h-7 items-center gap-1.5 rounded-full bg-cream px-3 text-xs font-medium tracking-wide text-ink"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((current) => !current)}
      >
        {label === "country" ? <span className="h-2 w-2 rounded-full bg-coral" /> : null}
        {value}
        <Chevron />
      </button>
      {open ? (
        <ul role="listbox" className="absolute right-0 z-10 mt-1.5 min-w-[148px] rounded-xl bg-paper p-1.5 shadow-card">
          {options.map((option) => (
            <li key={option}>
              <button
                type="button"
                role="option"
                aria-selected={option === value}
                className="w-full rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-ink hover:bg-cream aria-selected:bg-cream"
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export default function Home() {
  const [country, setCountry] = useState("Netherlands");
  const [language, setLanguage] = useState("English");
  const [category, setCategory] = useState("wet");
  const active = categories.find((item) => item.id === category);

  return (
    <div className="min-h-screen bg-[#EAEAEA] text-ink">
      <div className="relative flex min-h-screen w-full flex-col overflow-hidden rounded-bl-[140px] rounded-br-none rounded-tl-none rounded-tr-[140px] bg-[#282828] pb-16 pt-6 sm:pb-20 sm:pt-7">
        <div className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-10 md:px-16">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-paper px-6 py-3.5 shadow-card">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded bg-ink font-display text-sm font-bold text-paper">C</span>
            <p className="font-display text-xl font-bold tracking-[-0.03em]">Cat Prices</p>
            <span className="rounded-full bg-[#f0eded] px-2 py-0.5 text-[11px] font-semibold tracking-[0.05em] text-bark">
              LINOCUT REGISTRY
            </span>
          </div>
          <div className="flex gap-2">
            <Menu label="country" options={countries} value={country} onChange={setCountry} />
            <Menu label="language" options={languages} value={language} onChange={setLanguage} />
          </div>
        </header>

        <section className="relative mt-4 flex flex-wrap items-end justify-between gap-6 overflow-hidden rounded-xl bg-paper px-6 py-6 shadow-card">
          <div className="pl-14 md:pl-16">
            <h1 className="flex items-baseline gap-1.5 font-display text-2xl font-semibold tracking-[-0.03em]">
              About <span className="text-[54px] font-bold leading-none tracking-[-0.04em] text-coral tabular-nums">€500</span> a year
            </h1>
            <p className="mt-2 max-w-[62ch] text-sm text-bark">
              Estimated savings from typical wet-food price gaps across vetted European pet apothecaries.
            </p>
          </div>
          <div className="relative z-[1] flex items-center gap-2 pb-0.5">
            <span className="rounded-full bg-index px-2.5 py-1 text-xs font-medium tracking-wide text-[#0c1b34]">Daily Fresh Index</span>
            <span className="font-mono text-xs font-semibold tracking-wide text-bark">UPDATED TODAY</span>
          </div>
          <span className="absolute -right-4 -top-8 h-24 w-24 rounded-full bg-ribbon/40" />
        </section>

        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[246px_minmax(0,1fr)]">
          <aside className="rounded-xl bg-paper p-4 shadow-card">
            <p className="mb-2 flex items-center justify-between text-xs font-bold tracking-[0.05em] text-bark">
              RATION CATEGORY
              <span className="h-2 w-2 rounded-full bg-coral" />
            </p>
            <ul className="flex flex-col gap-1.5">
              {categories.map((item) => {
                const selected = item.id === category;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setCategory(item.id)}
                      className={`flex w-full items-center justify-between rounded-full px-4 ${
                        selected ? "h-[46px] bg-coral text-lg font-semibold text-white" : "h-10 bg-cream text-base font-medium text-ink hover:bg-[#f3ecdf]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <CategoryIcon id={item.id} />
                        {item.label}
                      </span>
                      {selected ? <span className="h-2 w-2 rounded-full bg-[#fcf9f8]" /> : <span className="font-mono text-xs font-semibold text-bark">{item.count}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 rounded-lg bg-cream px-3 py-2.5 text-center">
              <p className="text-xs font-semibold tracking-wide text-bark">Standardized Units</p>
              <p className="mt-0.5 font-display text-sm font-bold">{active.unit}</p>
            </div>
          </aside>

          <section aria-label="Wet food prices" className="flex flex-col gap-3.5 pt-2.5">
            {offers.map((offer) => (
                  <article key={offer.name} className="relative grid items-center gap-4 rounded-xl bg-paper px-6 py-6 shadow-card sm:grid-cols-[minmax(0,1fr)_auto]">
                    {offer.ribbon ? (
                      <span className="absolute -top-2.5 left-6 inline-flex h-5 items-center gap-1.5 rounded-full bg-ribbon px-3 text-[11px] font-bold tracking-[0.05em] text-[#211b00]">
                        <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true">
                          <circle cx="6" cy="6" r="4.2" fill="none" stroke="#211b00" strokeWidth="1.2" />
                          <path d="M6 3.4v2.8l1.6 1" fill="none" stroke="#211b00" strokeWidth="1.2" strokeLinecap="round" />
                        </svg>
                        LOWEST INDEX PRICE
                      </span>
                    ) : null}
                    <div className="flex items-center gap-4">
                      <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-cream">
                        <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true">
                          <rect x="12" y="8" width="16" height="24" rx="3" fill={offer.tin[0]} />
                          <rect x="12" y="8" width="16" height="5" rx="2" fill={offer.tin[1]} />
                          <rect x="15" y="17" width="10" height="8" rx="1" fill={offer.tin[2]} />
                        </svg>
                      </span>
                      <div>
                        <h2 className="font-display text-2xl font-bold leading-tight">{offer.name}</h2>
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-slate">
                          {offer.shop}
                          <span className="font-normal text-bark">·</span>
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-olive">
                            <Check />
                            Shipping verified
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-5 sm:justify-end">
                      <div className="text-right">
                        <p>
                          <strong className="font-display text-[32px] font-bold leading-none tracking-[-0.03em] tabular-nums">{offer.price}</strong>
                          <span className="text-sm text-bark">/100g</span>
                        </p>
                        <p className="mt-1.5 font-mono text-xs font-semibold tracking-wide text-bark">{offer.pack}</p>
                      </div>
                      <a
                        className={`inline-flex h-10 min-w-[138px] items-center justify-center gap-1.5 rounded-full px-5 text-sm font-semibold ${
                          offer.tone === "solid" ? "bg-coral text-white hover:bg-[#b23826]" : "bg-cream text-ink hover:bg-[#f3ecdf]"
                        }`}
                        href={`#${offer.shop}`}
                      >
                        Go to shop <Arrow />
                      </a>
                    </div>
                  </article>
            ))}
          </section>
        </div>

        <footer className="mt-auto flex flex-wrap items-center justify-between gap-3 px-1 pt-8 text-xs font-semibold tracking-wide text-white">
          <p className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-white" />
            Prices audited daily from official distributor feeds
          </p>
          <p className="flex gap-3 font-medium">
            <a className="underline-offset-[3px] hover:text-ribbon" href="#sponsor">Sponsor a tin</a>
            <span aria-hidden="true">·</span>
            <a className="underline-offset-[3px] hover:text-ribbon" href="#feedback">Feedback</a>
          </p>
        </footer>
        </div>
        <CatLayer />
      </div>
    </div>
  );
}
