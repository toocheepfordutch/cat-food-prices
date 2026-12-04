/** 商店外連改寫。規則與 affiliate_links.py 相同，都讀 affiliate.config.json。 */

export const SHOP_REL = "sponsored nofollow noopener";

export function shopRel() {
  return SHOP_REL;
}

export function isBlank(value) {
  return value == null || String(value).trim() === "";
}

/** 與 Python urllib.parse.quote(url, safe="") 對齊。 */
export function encodeAffiliateUrl(url) {
  return encodeURIComponent(url).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

function shopHost(hostname) {
  return String(hostname || "").toLowerCase().replace(/^www\./, "");
}

function rulesByHost(config) {
  const shops = config?.shops || {};
  const rules = new Map();
  for (const [host, rule] of Object.entries(shops)) {
    if (!rule || typeof rule !== "object" || String(host).startsWith("_")) continue;
    rules.set(shopHost(host), rule);
  }
  return rules;
}

function applyQuery(url, rule) {
  const entries = Object.entries(rule.params || {}).filter(([, value]) => !isBlank(value));
  if (!entries.length) return url;
  const parsed = new URL(url);
  for (const [key, value] of entries) parsed.searchParams.set(key, String(value).trim());
  return parsed.toString();
}

function applyAwin(url, rule) {
  if (isBlank(rule.mid) || isBlank(rule.affid)) return url;
  const mid = encodeAffiliateUrl(String(rule.mid).trim());
  const affid = encodeAffiliateUrl(String(rule.affid).trim());
  return `https://www.awin1.com/cread.php?awinmid=${mid}&awinaffid=${affid}&ued=${encodeAffiliateUrl(url)}`;
}

function applyTemplate(url, rule) {
  if (isBlank(rule.template)) return url;
  const template = String(rule.template);
  if (!template.includes("{url}") && !template.includes("{encoded_url}")) return url;
  const encoded = encodeAffiliateUrl(url);
  return template.replaceAll("{encoded_url}", encoded).replaceAll("{url}", url);
}

export function applyAffiliate(url, config) {
  if (!url) return url;
  try {
    const parsed = new URL(url);
    const rule = rulesByHost(config).get(shopHost(parsed.hostname));
    if (!rule) return url;
    const kind = String(rule.type || "").trim().toLowerCase();
    if (kind === "query") return applyQuery(url, rule);
    if (kind === "awin") return applyAwin(url, rule);
    if (kind === "template") return applyTemplate(url, rule);
    return url;
  } catch {
    return url;
  }
}
