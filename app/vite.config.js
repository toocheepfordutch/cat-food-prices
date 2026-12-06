import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const docs = path.resolve(root, "../docs");

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

const SHIP_UNCONFIRMED = /運費未核實|運費未知|運費未顯示|NL運費未知|不宣稱含運|免運門檻未顯示|未顯示金額|未測結帳/;

function nlShipConfirmed(offer) {
  if (!offer || !offer.in_stock || offer.carried || offer.status !== "verified" || !offer.verified) return false;
  const text = [...(offer.conditions || []), ...(offer.tags || []).map((tag) => tag.t || "")].join(" ");
  return !SHIP_UNCONFIRMED.test(text);
}

function displayOffer(product) {
  const offers = product.offers || [];
  const confirmed = offers.filter((offer) => nlShipConfirmed(offer) && offer.pb != null);
  if (confirmed.length) return confirmed.reduce((best, offer) => (offer.pb < best.pb ? offer : best));
  const fresh = offers.filter((offer) => offer.in_stock && !offer.carried && offer.pb != null);
  if (fresh.length) return fresh.reduce((best, offer) => (offer.pb < best.pb ? offer : best));
  return product.best || null;
}

function money(value, base) {
  if (value == null || Number.isNaN(Number(value))) return "—";
  const digits = base === "g" ? 3 : 2;
  return `€${Number(value).toFixed(digits)}`;
}

function unit(base) {
  return { "100g": "/100g", g: "/g", kg: "/kg", L: "/L", capsule: "/粒" }[base] || "";
}

function fallbackHtml() {
  const data = JSON.parse(fs.readFileSync(path.join(docs, "data.json"), "utf8"));
  const items = data.products
    .map((product) => {
      const best = displayOffer(product);
      const price = best ? `${money(best.pb, product.base)}${unit(product.base)}` : "—";
      const shop = best ? ` · ${esc(best.shop)}` : "";
      return `<li><a href="product/${esc(product.id)}/">${esc(product.brand)} ${esc(product.name)}</a> <b>${esc(price)}</b>${shop}</li>`;
    })
    .join("");
  return `<noscript id="static-fallback"><div class="ns"><h1>Cat Prices</h1><p>只比較可寄到荷蘭的價格。資料日期 ${esc(data.updated_zh || data.updated || "")}。</p><ul>${items}</ul><p><a href="privacy.html">隱私權</a> · <a href="affiliate-disclosure.html">聯盟揭露</a> · <a href="over-ons.html">關於我們／聯絡</a> · <a href="https://donate.stripe.com/14A28q0Hk2EweXg6pc1wY00">贊助一個罐罐</a></p></div></noscript>`;
}

function catSite() {
  return {
    name: "cat-site-data",
    transformIndexHtml(html) {
      const block = fallbackHtml();
      if (html.includes('<noscript id="static-fallback">')) {
        return html.replace(/<noscript id="static-fallback">[\s\S]*?<\/noscript>/, block);
      }
      return html.replace("</body>", `${block}\n</body>`);
    },
    configureServer(server) {
      const icons = path.resolve(root, "../web/icons");
      const iconType = {
        "favicon-32.png": "image/png",
        "apple-touch-icon.png": "image/png",
        "favicon.ico": "image/x-icon",
        "manifest.webmanifest": "application/manifest+json",
      };
      server.middlewares.use((req, res, next) => {
        const url = req.url || "";
        // dev 預覽可能走舊子路徑或新根目錄，兩種都接受（正式建置不受影響）。
        const stripped = url.replace(/^\/cat-food-prices(?=\/)/, "");
        if (stripped.startsWith("/data.json")) {
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          fs.createReadStream(path.join(docs, "data.json")).pipe(res);
          return;
        }
        const icon = stripped.match(/^\/(favicon-32\.png|favicon\.ico|apple-touch-icon\.png|manifest\.webmanifest)(?:\?|$)/);
        if (icon) {
          const file = path.join(icons, icon[1]);
          if (fs.existsSync(file)) {
            res.setHeader("Content-Type", iconType[icon[1]]);
            fs.createReadStream(file).pipe(res);
            return;
          }
        }
        const image = stripped.match(/^\/(assets\/products\/[^?]+)/);
        if (image) {
          const file = path.join(docs, image[1]);
          if (fs.existsSync(file)) {
            res.setHeader("Content-Type", "image/webp");
            fs.createReadStream(file).pipe(res);
            return;
          }
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), catSite()],
  // 相對路徑：同一份建置在 github.io 子路徑、pages.dev 根目錄、將來 /nl/cat/ 都能用。
  // 站內連結與資源都走 import.meta.env.BASE_URL，會跟著變，不用再寫死前綴。
  base: "./",
  build: {
    outDir: docs,
    emptyOutDir: false,
  },
});
