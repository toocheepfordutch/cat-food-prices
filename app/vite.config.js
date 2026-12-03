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
      const best = product.best;
      const price = best ? `${money(best.pb, product.base)}${unit(product.base)}` : "—";
      const shop = best ? ` · ${esc(best.shop)}` : "";
      return `<li><a href="product/${esc(product.id)}/">${esc(product.brand)} ${esc(product.name)}</a> <b>${esc(price)}</b>${shop}</li>`;
    })
    .join("");
  return `<noscript id="static-fallback"><div class="ns"><h1>${esc(data.title || "幼貓飼料比價")}</h1><p>只比較可寄到荷蘭的價格。資料日期 ${esc(data.updated_zh || data.updated || "")}。</p><ul>${items}</ul><p><a href="privacy.html">隱私權</a> · <a href="affiliate-disclosure.html">聯盟揭露</a> · <a href="over-ons.html">關於我們／聯絡</a> · <a href="https://donate.stripe.com/14A28q0Hk2EweXg6pc1wY00">贊助一個罐罐</a></p></div></noscript>`;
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
      server.middlewares.use((req, res, next) => {
        const url = req.url || "";
        if (url.startsWith("/cat-food-prices/data.json")) {
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          fs.createReadStream(path.join(docs, "data.json")).pipe(res);
          return;
        }
        const image = url.match(/^\/cat-food-prices\/(assets\/products\/[^?]+)/);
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
  base: "/cat-food-prices/",
  build: {
    outDir: docs,
    emptyOutDir: false,
  },
});
