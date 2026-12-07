import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  LIMITS,
  STORAGE_KEY,
  calc,
  cardTitle,
  decode,
  encode,
  formatAmount,
  formatEuro,
  formatParam,
  formatUnitPrice,
  hasShareParams,
  typicalPrices,
} from "./calc.js";

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return null;
    const params = new URLSearchParams();
    for (const key of ["c", "kg", "r", "p", "pw", "pd", "s"]) {
      if (data[key] != null && data[key] !== "") params.set(key, String(data[key]));
    }
    return decode(params.toString());
  } catch {
    return null;
  }
}

function boot() {
  const search = window.location.search;
  if (hasShareParams(search)) return { state: decode(search), open: true };
  return { state: readStored() || decode(""), open: false };
}

function draftsFrom(state) {
  return {
    kg: formatParam(state.kg),
    p: String(state.p),
    pw: state.pw == null ? "" : formatParam(state.pw),
    pd: state.pd == null ? "" : formatParam(state.pd),
    s: String(state.s),
  };
}

function parseDraft(text, spec) {
  const raw = String(text).trim().replace(",", ".");
  if (raw === "") return spec.allowEmpty ? { ok: true, value: null } : { ok: false };
  if (/^\d+\.$/.test(raw)) return { ok: false };
  const n = Number(raw);
  if (!Number.isFinite(n)) return { ok: false };
  if (spec.integer && !Number.isInteger(n)) return { ok: false };
  if (n < spec.min || n > spec.max) return { ok: false };
  return { ok: true, value: n };
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 2.2v7.2M5.4 4.8 8 2.2l2.6 2.6M3.2 8.2v4a1 1 0 0 0 1 1h7.6a1 1 0 0 0 1-1v-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function foodLine(result, t, lang) {
  const pouches = formatAmount(result.pouches, 1, lang);
  const dry = formatAmount(result.dryG, 0, lang);
  if (result.wetG <= 0.05) return t("calc_food_dry", dry);
  if (result.dryG <= 0.05) return t("calc_food_wet", pouches);
  return t("calc_food_mix", pouches, dry);
}

export default function CalcCard({ products, lang, t, onCopied }) {
  const uid = useId();
  const [{ state, open: startOpen }] = useState(boot);
  const [model, setModel] = useState(state);
  const [draft, setDraft] = useState(() => draftsFrom(state));
  const [open, setOpen] = useState(startOpen);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [live, setLive] = useState("");
  const modelRef = useRef(model);
  modelRef.current = model;

  const prices = useMemo(() => typicalPrices(products), [products]);
  const ready = prices.wet != null && prices.dry != null;
  const result = ready
    ? calc({
      cats: model.c,
      kg: model.kg,
      ratio: model.r,
      pouchG: model.p,
      savePct: model.s,
      wetPer100g: prices.wet,
      dryPerKg: prices.dry,
      pouchPrice: model.pw,
      dryPrice: model.pd,
    })
    : null;

  function commit(partial) {
    setModel((current) => {
      const next = { ...current, ...partial };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* 沒有 localStorage 時仍可計算 */
      }
      return next;
    });
  }

  function bind(key, spec) {
    return {
      value: draft[key],
      onChange: (event) => {
        const text = event.target.value;
        setDraft((current) => ({ ...current, [key]: text }));
        const parsed = parseDraft(text, spec);
        if (parsed.ok) commit({ [key]: parsed.value });
      },
      onBlur: (event) => {
        const parsed = parseDraft(event.target.value, spec);
        if (!parsed.ok) {
          setDraft((current) => ({ ...current, [key]: draftsFrom(modelRef.current)[key] }));
          return;
        }
        let value = parsed.value;
        if (key === "kg" && value != null) value = Number(value.toFixed(1));
        if ((key === "p" || key === "s") && value != null) value = Math.round(value);
        if ((key === "pw" || key === "pd") && value != null) value = Number(value.toFixed(4));
        commit({ [key]: value });
        setDraft((current) => ({ ...current, [key]: value == null ? "" : formatParam(value) }));
      },
    };
  }

  const kgField = bind("kg", { ...LIMITS.kg, integer: false, allowEmpty: false });
  const pouchField = bind("p", { ...LIMITS.pouch, integer: true, allowEmpty: false });
  const pwField = bind("pw", { ...LIMITS.pouchPrice, integer: false, allowEmpty: true });
  const pdField = bind("pd", { ...LIMITS.dryPrice, integer: false, allowEmpty: true });
  const saveField = bind("s", { ...LIMITS.save, integer: true, allowEmpty: false });

  const yearText = result ? formatEuro(result.year, lang) : "";
  const saveText = result ? formatEuro(result.save, lang) : "";
  const title = !result
    ? t("calc_wait")
    : cardTitle(t, {
      cats: model.c,
      save: result.save,
      amount: result.save > 0 ? saveText : yearText,
    });
  const subtitle = !result
    ? t("calc_wait_s")
    : t(open ? "save_s_open" : "save_s", yearText);

  const summary = result
    ? [
      title,
      t("calc_split", formatEuro(result.daily, lang, 2), formatEuro(result.monthly, lang)),
      foodLine(result, t, lang),
      model.s > 0 ? t("calc_save_why", model.s) : "",
      t("calc_low", formatEuro(result.lowYear, lang)),
    ].filter(Boolean).join("。")
    : "";

  useEffect(() => {
    if (!open || !summary) return undefined;
    const timer = setTimeout(() => setLive(summary), 700);
    return () => clearTimeout(timer);
  }, [open, summary]);

  async function share() {
    const url = new URL(window.location.href);
    url.hash = "";
    url.search = encode(modelRef.current);
    const text = title;
    if (navigator.share) {
      try {
        await navigator.share({ title: t("brand"), text, url: url.toString() });
      } catch {
        /* 使用者取消分享 */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      onCopied?.();
    } catch {
      /* 沒有剪貼簿時不把錯誤送進主控台 */
    }
  }

  const usualPouch = ready ? (prices.wet * model.p) / 100 : null;
  const ratioId = `${uid}-ratio`;
  const kgId = `${uid}-kg`;
  const catsId = `${uid}-cats`;

  return (
    <section className={open ? "save calc calc-open" : "save calc"} aria-label={t("calc_aria")}>
      <div className="calc-head">
        <button
          type="button"
          className="calc-toggle"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="calc-titles">
            <b>{title}</b>
            <small>{subtitle}</small>
          </span>
          <svg className="calc-chevron" viewBox="0 0 9 6" width="12" height="8" aria-hidden="true">
            <path d="M1 1.2 4.5 4.8 8 1.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button type="button" className="btn soft calc-share" onClick={share}>
          <ShareIcon />{t("share")}
        </button>
      </div>
      <div className="calc-live" aria-live="polite">{live}</div>
      {open ? (
        <div className="calc-body">
          {result ? (
            <div className="calc-out">
              <p>{t("calc_split", formatEuro(result.daily, lang, 2), formatEuro(result.monthly, lang))}</p>
              <p>{foodLine(result, t, lang)}</p>
              {model.s > 0 ? (
                <div className="calc-bar">
                  <b>{t("calc_bar", saveText)}</b>
                  <p>{t("calc_save_why", model.s)}</p>
                </div>
              ) : null}
              <p className="calc-low">{t("calc_low", formatEuro(result.lowYear, lang))}</p>
            </div>
          ) : (
            <p className="calc-out">{t("calc_wait_s")}</p>
          )}

          <div className="calc-grid">
            <div className="calc-field">
              <span id={catsId}>{t("calc_cats")}</span>
              <div className="calc-step" role="group" aria-labelledby={catsId}>
                <button
                  type="button"
                  aria-label={t("calc_less")}
                  disabled={model.c <= LIMITS.cats.min}
                  onClick={() => commit({ c: Math.max(LIMITS.cats.min, model.c - 1) })}
                >
                  −
                </button>
                <output>{model.c}</output>
                <button
                  type="button"
                  aria-label={t("calc_more")}
                  disabled={model.c >= LIMITS.cats.max}
                  onClick={() => commit({ c: Math.min(LIMITS.cats.max, model.c + 1) })}
                >
                  +
                </button>
              </div>
            </div>
            <div className="calc-field">
              <label htmlFor={kgId}>{t("calc_kg")}</label>
              <input id={kgId} type="number" inputMode="decimal" step="0.1" min={LIMITS.kg.min} max={LIMITS.kg.max} autoComplete="off" {...kgField} />
            </div>
            <div className="calc-field calc-span">
              <label htmlFor={ratioId}>
                {t("calc_slider")} <b>{model.r}%</b>
              </label>
              <input
                id={ratioId}
                className="calc-range"
                type="range"
                min="0"
                max="100"
                step="5"
                value={model.r}
                aria-valuetext={t("calc_slider_value", model.r)}
                style={{ "--pct": `${model.r}%` }}
                onChange={(event) => commit({ r: Number(event.target.value) })}
              />
              <span className="calc-ends">
                <span>{t("calc_dry_end")}</span>
                <span>{t("calc_wet_end")}</span>
              </span>
            </div>
          </div>

          <details
            className="calc-more"
            open={adjustOpen}
            onToggle={(event) => setAdjustOpen(event.currentTarget.open)}
          >
            <summary>{t("calc_adjust")}</summary>
            {ready ? (
              <div className="calc-refs">
                <p>{t("calc_typical_wet", formatUnitPrice(prices.wet, lang))}</p>
                <p>{t("calc_typical_dry", formatUnitPrice(prices.dry, lang))}</p>
              </div>
            ) : null}
            <div className="calc-grid">
              <div className="calc-field">
                <label htmlFor={`${uid}-pw`}>{t("calc_pw")}</label>
                <input
                  id={`${uid}-pw`}
                  type="number"
                  inputMode="decimal"
                  min={LIMITS.pouchPrice.min}
                  max={LIMITS.pouchPrice.max}
                  step="0.01"
                  autoComplete="off"
                  placeholder={usualPouch != null ? formatEuro(usualPouch, lang, 2) : ""}
                  {...pwField}
                />
              </div>
              <div className="calc-field">
                <label htmlFor={`${uid}-pd`}>{t("calc_pd")}</label>
                <input
                  id={`${uid}-pd`}
                  type="number"
                  inputMode="decimal"
                  min={LIMITS.dryPrice.min}
                  max={LIMITS.dryPrice.max}
                  step="0.01"
                  autoComplete="off"
                  placeholder={ready ? formatEuro(prices.dry, lang, 2) : ""}
                  {...pdField}
                />
              </div>
              <div className="calc-field">
                <label htmlFor={`${uid}-p`}>{t("calc_pouch")}</label>
                <input
                  id={`${uid}-p`}
                  type="number"
                  inputMode="numeric"
                  min={LIMITS.pouch.min}
                  max={LIMITS.pouch.max}
                  step="1"
                  autoComplete="off"
                  {...pouchField}
                />
              </div>
              <div className="calc-field">
                <label htmlFor={`${uid}-s`}>{t("calc_s")}</label>
                <span className="calc-unit">
                  <input
                    id={`${uid}-s`}
                    type="number"
                    inputMode="numeric"
                    min={LIMITS.save.min}
                    max={LIMITS.save.max}
                    step="1"
                    autoComplete="off"
                    {...saveField}
                  />
                  <i>%</i>
                </span>
                <small>{t("calc_s_note")}</small>
              </div>
            </div>
          </details>
        </div>
      ) : null}
    </section>
  );
}
