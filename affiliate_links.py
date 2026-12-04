"""商店外連改寫。規則只讀 repo 根目錄的 affiliate.config.json。"""
import json
from pathlib import Path
from urllib.parse import parse_qsl, quote, urlencode, urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parent
CONFIG_PATH = ROOT / "affiliate.config.json"
SHOP_REL = "sponsored nofollow noopener"
AWIN_PREFIX = "https://www.awin1.com/cread.php"

_DEFAULT = None


def load_config(path=None):
    source = Path(path) if path else CONFIG_PATH
    return json.loads(source.read_text(encoding="utf-8"))


def default_config():
    global _DEFAULT
    if _DEFAULT is None:
        _DEFAULT = load_config()
    return _DEFAULT


def is_blank(value):
    return value is None or str(value).strip() == ""


def shop_host(hostname):
    return (hostname or "").lower().removeprefix("www.")


def encode_affiliate_url(url):
    return quote(url, safe="")


def _rules(config):
    rules = {}
    shops = (config or {}).get("shops") or {}
    for host, rule in shops.items():
        if not isinstance(rule, dict) or str(host).startswith("_"):
            continue
        rules[shop_host(host)] = rule
    return rules


def _apply_query(url, rule):
    params = {key: value for key, value in (rule.get("params") or {}).items() if not is_blank(value)}
    if not params:
        return url
    parts = urlsplit(url)
    query = dict(parse_qsl(parts.query, keep_blank_values=True))
    for key, value in params.items():
        query[str(key)] = str(value).strip()
    return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment))


def _apply_awin(url, rule):
    if is_blank(rule.get("mid")) or is_blank(rule.get("affid")):
        return url
    mid = quote(str(rule.get("mid")).strip(), safe="")
    affid = quote(str(rule.get("affid")).strip(), safe="")
    return f"{AWIN_PREFIX}?awinmid={mid}&awinaffid={affid}&ued={encode_affiliate_url(url)}"


def _apply_template(url, rule):
    template = rule.get("template")
    if is_blank(template):
        return url
    text = str(template)
    if "{url}" not in text and "{encoded_url}" not in text:
        return url
    encoded = encode_affiliate_url(url)
    return text.replace("{encoded_url}", encoded).replace("{url}", url)


def apply_affiliate(url, config):
    """依設定改寫一條商店網址。沒有規則、或代碼是空的，回傳原網址。"""
    if not url:
        return ""
    try:
        parts = urlsplit(url)
        rule = _rules(config).get(shop_host(parts.hostname))
        if not rule:
            return url
        kind = str(rule.get("type") or "").strip().lower()
        if kind == "query":
            return _apply_query(url, rule)
        if kind == "awin":
            return _apply_awin(url, rule)
        if kind == "template":
            return _apply_template(url, rule)
        return url
    except Exception:
        return url


def aff_url(url, config=None):
    if config is None:
        config = default_config()
    return apply_affiliate(url, config)
