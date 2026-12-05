(function () {
  var KEY = "catfood.lang.v1";
  var HTML = { zh: "zh-Hant-TW", en: "en", nl: "nl" };
  function device() {
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i] || "").toLowerCase();
      if (code.indexOf("zh") === 0) return "zh";
      if (code.indexOf("nl") === 0) return "nl";
      if (code.indexOf("en") === 0) return "en";
    }
    return "en";
  }
  function current() {
    try {
      var saved = localStorage.getItem(KEY);
      if (saved === "zh" || saved === "en" || saved === "nl") return saved;
    } catch (e) {}
    return device();
  }
  function apply(lang) {
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    document.documentElement.lang = HTML[lang] || "en";
    document.querySelectorAll("[data-zh]").forEach(function (el) {
      el.textContent = el.getAttribute("data-" + lang) || el.getAttribute("data-zh") || "";
    });
    document.querySelectorAll("[data-eur]").forEach(function (el) {
      var digits = +(el.getAttribute("data-dec") || 2);
      var text = Number(el.getAttribute("data-eur")).toFixed(digits);
      if (lang === "nl") text = text.replace(".", ",");
      el.textContent = "€" + text;
    });
    document.querySelectorAll("[data-lang-btn]").forEach(function (btn) {
      var on = btn.getAttribute("data-lang-btn") === lang;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("[data-label-zh]").forEach(function (el) {
      el.setAttribute("data-label", el.getAttribute("data-label-" + lang) || el.getAttribute("data-label-zh") || "");
    });
    document.querySelectorAll("[data-title-zh]").forEach(function (el) {
      el.setAttribute("title", el.getAttribute("data-title-" + lang) || el.getAttribute("data-title-zh") || "");
    });
    document.querySelectorAll("[data-aria-zh]").forEach(function (el) {
      el.setAttribute("aria-label", el.getAttribute("data-aria-" + lang) || el.getAttribute("data-aria-zh") || "");
    });
  }
  document.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-lang-btn]");
    if (btn) apply(btn.getAttribute("data-lang-btn"));
  });
  apply(current());
})();
