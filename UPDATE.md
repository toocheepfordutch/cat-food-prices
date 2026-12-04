# 幼貓飼料比價網站：更新方式

## 慕斯每天只要做這一件事

請只把最新的價格檔提交到倉庫的 `data/prices.json`，**一個 commit 就好**。不要再拆成 22 筆，也不要再提交這些檔：

- `docs/index.html`（新版首頁。你若蓋掉，隔天舊版會回到線上）
- `docs/assets/**`（新版頁面的程式與樣式）
- `docs/product/**`（商品內頁改由倉庫裡的程式產生）
- `docs/sitemap.xml`
- `app/**`（新版頁面的原始碼）
- `web/**`（舊版版型，留著對照，不要再改）

`data/prices.json` 就是你現在環境裡那份 `prices.json`（觀測、商品、最後更新日期那些欄位），原樣交進來即可。網站不需要的內部註記不要放進去。交上去之後，GitHub 的免費自動流程會自己跑 `build.py`，整理出 `docs/data.json`、19 個商品內頁和網站地圖，再把新版首頁建出來。你不用自己產生 HTML。

**在每天的推送改成「只提交 `data/prices.json`」之前，新版不能合併進 `main`。** 否則隔天早上約 10 點（阿姆斯特丹時間）舊首頁會把新版蓋掉。

空氣清淨機子站不要碰。它有自己的流程，只寫 `docs/price-tracker/`。

## 在自己電腦上看新版

```bash
python3 build.py --source data
cd app && npm ci && npm run build && npm run preview
```

瀏覽器打開預覽網址後面的 `/cat-food-prices/`。沒有 `data/prices.json` 時，`build.py` 會沿用現有的 `docs/data.json` 只重做商品內頁，不會把首頁改回舊版。

## 結構
- `build.py`：讀 `data/prices.json` → 寫 `docs/data.json`、商品內頁、`docs/sitemap.xml`。**不再寫** `docs/index.html`，也不再複製舊的 `web/app.js`、`web/style.css`。不會寫回資料來源。
- `product_pages.py`：商品內頁（店家排序、歷史、高於低點、訂閱價、運費說明）。沒有 JavaScript 也能讀。
- `app/`：新版頁面（React、Vite）。建置結果寫進 `docs/`，而且不會清空整個 `docs/`（法律頁、商品圖、空氣清淨機子站會留著）。網址前綴是 `/cat-food-prices/`。
- `.github/workflows/build-cat-site.yml`：資料或頁面原始碼更新後自動重建貓站。不提交 `docs/price-tracker`。
- 舊的資料夾路徑（慕斯環境，不再由這個倉庫直接讀）：`/cursor/stores/store-07c67034-b23d-4a5a-9f26-e791b261bad1/cat-wetfood/prices.json`
- `site.config.json`：商品順序、中文名稱、圖片（`target` 欄位已停用，網站不再顯示比價目標）。新商品若未設定會自動加入（使用貓咪佔位圖）。
- `web/`：舊版版型留著對照。多語系翻譯表仍是 `web/i18n.json`，`build.py` 會把它寫進 `docs/data.json`。線上首頁不再用這裡的 `index.html`。
- 分類：依商品的 `category`（`wet`／`dry`／`litter`／`care`）分成濕食、乾飼料、貓砂、保健。一次只顯示一類，沒有商品的分類不顯示。選擇記在 `catfood.tab.v1`。單位：濕食 €/100g、乾飼料 €/kg、貓砂 €/L、保健依商品（每克或每粒）。prices.json 沒寫 category 時，可在 config 寫 `"category"`，再不然依單位推斷。
- 新版畫面上還留著排序（每單位最便宜、降價最多、最近更新），記在 `catfood.view.v1`。舊版那套品牌／年齡／勾選篩選沒有整份搬過來。年齡仍會寫進資料（config 的 `age` 優先），只是這一版畫面上沒有年齡篩選。
- `assets/products/`：商品圖（自行託管，不外連）。新增商品時放一張 480×480 webp 並在 config 指定。線上用的是 `docs/assets/products/`。
- `shoot.py`：headless Chrome 截圖檢查（390×844、1280×800）。Playwright 互動測試（分頁、篩選、排序、重新整理後保留）見 /workspace/shoot_filters.py（不在 repo 裡，斷言依當天資料寫死）。
- `affiliate.config.json`：商店外連的分潤改寫。商品內頁（`affiliate_links.py`）和首頁（`app/src/affiliate.js`）讀同一份。用法見下面一節。

## 聯盟連結（`affiliate.config.json`）

商店外連只認 repo 根目錄這一份設定。沒有寫進去的網域，連結維持原網址。`web/app.js` 是舊版對照，不再產生線上頁面，也不再放分潤代碼。

核准了新的聯盟代碼之後，在 `shops` 加一筆。網域不要帶 `www.`。三種寫法：

查詢參數。現在的 Amazon 就是這種，`amazon.nl`、`amazon.de`、`amazon.com` 已經填好，不要改值：

```json
"某店網域": { "type": "query", "params": { "tag": "核准後的代碼" } }
```

Awin（Medpets、zooplus、bitiba）。`mid` 是商家編號，`affid` 是我們的發佈商編號。`affid` 留空或 `null` 時，這筆等於沒設定，連結維持原網址。`medpets.nl`（mid `81519`）和 zooplus 荷蘭／比利時（`zooplus.nl`、`zooplus.be`，mid `8139`）已經留了空白範例，把 `affid` 填上即可。bitiba 要等拿到 mid 再加一筆，不要自己編編號。

```json
"medpets.nl": { "type": "awin", "mid": "81519", "affid": "核准後的 affid" }
```

套好之後的網址是 `https://www.awin1.com/cread.php?awinmid={mid}&awinaffid={affid}&ued={編碼後的原網址}`。

通用樣板，給 TradeTracker（Brekz）、Daisycon、bol 用。`{url}` 是原網址，`{encoded_url}` 是編碼後的原網址。樣板裡至少要有其中一個，否則維持原網址。

```json
"brekz.nl": { "type": "template", "template": "https://example.invalid/click?u={encoded_url}" }
```

不要自己編 Amazon 西班牙、法國、義大利站的 tag，也不要填還沒核准的代碼。改完設定再跑 `python3 build.py --source data` 和 `cd app && npm run build`。

自動建置（`.github/workflows/build-cat-site.yml`）目前的觸發清單沒有 `affiliate.config.json`。這次沒有改那個流程檔。之後若只改這份設定、沒有一起改到清單裡的檔，推上去不會自動重建，要在 GitHub 手動跑「Build cat food site」。

## 舊的整包提交方式已停用

不要再 `git add -A` 後把 `docs/index.html` 和商品內頁一起推進 `main`。那樣會把新版首頁蓋回舊版。價格更新只提交 `data/prices.json`。若 build 輸出有「未翻譯：」，再另補 `web/i18n.json`（那是翻譯表，不是每天的價格）。

## 第一次發佈到 GitHub Pages
1. 在 GitHub 建立空的公開 repo：`yeeee0919/cat-food-prices`（不要勾 README）。
2. ```bash
   cd /workspace/cat-food-site
   gh auth login            # 或設定可推送的 remote 認證
   git remote add origin https://github.com/yeeee0919/cat-food-prices.git
   git push -u origin main
   ```
3. Repo → Settings → Pages → Source: Deploy from a branch → `main` / `/docs`。
4. 網址：https://yeeee0919.github.io/cat-food-prices/

## 備用：ShipStatic（免帳號，匿名部署 3 天後失效，需開 claim 連結保留）
```bash
npx -y @shipstatic/ship ./docs
```

## 意見回饋（Google 表單）
在 `site.config.json` 的 `"feedback_url"` 填入表單網址（例如 `"https://forms.gle/xxxx"`），執行 `python3 build.py` 後推送。空字串時網站不顯示入口。

## 價格水準膠囊
`build.py` 的 `price_level()`：取該商品最近 90 天「每日最低有效單價」（與走勢圖相同），≥ 7 天才顯示；今日 ≤ 第 25 百分位＝偏低、≥ 第 75 百分位＝偏高、其餘＝一般。不足 7 天顯示「資料累積中」。

## 返現網站邀請連結（`cashback_invites`）
`site.config.json` 的 `"cashback_invites"`：`{ "返現網站名稱": "站長邀請連結" }`（目前存了 Woolsocks、CashbackXL、TopCashback UK／US、iGraal (DE)、ShopBack、Social Deal 共 7 個）。
- `build.py` 的 `cashback_invites()` 只輸出「今日資料實際用到」的網站：比對網站上各商品今日報價的返現標籤（`cashback_portal`，去掉括號內文字）與新客返現（`cashback_new_customer.portal`）。名稱比對忽略大小寫與空白，需與 prices.json 的 portal 名稱一致（例如 `ShopBuddies（Woolsocks All-in-One 禮品卡）` 視為 ShopBuddies，不算 Woolsocks）。
- 符合的網站會出現在頁尾上方「先註冊返現網站，買罐罐再拿回一點錢」區塊（每站一顆按鈕），同時報價上的「XXX 返現 €x.xx」標籤也會連到該邀請連結；連結皆 `target="_blank" rel="noopener sponsored"`。
- 資料裡出現新的返現網站時會自動顯示；沒有對應邀請連結的網站（例如 ShopBuddies）不會列出，要加就在設定檔補一筆，名稱與 portal 相同即可。沒有任何符合的網站時整個區塊不顯示。
- 不要寫註冊獎金金額（未核實）。

### 返現網站顯示名稱（`cashback_display_names`）與註冊備註（`cashback_invite_notes`）
- `"cashback_display_names"`：`{ 原名: 顯示名 }`，`build.py` 的 `apply_display_names()` 在輸出前把網站資料中所有文字（不含 url 欄位）替換，長的先換。目前：`ShopBuddies（Woolsocks All-in-One 禮品卡）` → `Woolsocks（All-in-One 禮品卡）`、`ShopBuddies` → `Woolsocks`。prices.json 仍寫 ShopBuddies，網站上一律顯示 Woolsocks。
- 邀請連結的比對用「改名後」的名稱，所以 ShopBuddies 的報價會對到 `cashback_invites` 的 Woolsocks。
- `"cashback_invite_notes"`：`{ 顯示名: 備註 }`，顯示在註冊按鈕下方的灰色小字（目前 Woolsocks：「返現確認可能要等幾個月」）。

## 多語系（中文／English／Nederlands，`web/i18n.json`）

- 右上角語言選單：預設依裝置語言（`navigator.languages` 第一個 zh→中文、nl→荷蘭文、en 或其他→英文），手動選擇存在瀏覽器 localStorage `catfood.lang.v1`（與關注商品 `catfood.hidden.v1` 分開）。`<html lang>`、標題、頁首、按鈕、FAB、頁尾都會跟著切換；荷蘭文金額用逗號（€1,16）。
- **介面文字**：`web/i18n.json` 的 `ui`，每個 key 是 `[中文, English, Nederlands]`，`{0}`、`{1}` 是代入值。改字只改這裡，`app.js` 不用動。
- **資料文字**（prices.json 裡的中文：規格、標籤、優惠、備註…）在 `python3 build.py` 時翻譯，結果內嵌到網頁。商品名稱的品牌／英文部分與商店名稱維持原文，只翻中文描述。規則在 `data`：
  1. `exact`：整句對照（最優先）。
  2. 其餘句子以「；」切段，每段依序套用 `patterns`（正規式，`$1` 代入，**順序有意義，較具體的放前面**），再套用 `phrases`（片語，長的先換），最後把全形標點轉半形。
  3. 某一段換完仍有中文 → 該段在英／荷文版**保留中文原文**（網站不會壞），並在 build 輸出列出：
     `多語系：N 段中文沒有翻譯… 未翻譯：<原文>`
- **補翻譯**：每次 build 後看有沒有「未翻譯：」。有的話：
  - 常見詞（新口味、新單位）→ 加到 `phrases`，例如 `"鴨肉": ["duck", "eend"]`。
  - 有數字的固定句型 → 加到 `patterns`，例如 `["(\\d+) 罐起每罐 (€[\\d.,]+)", "$2 per can from $1 cans", "$2 per blik vanaf $1 blikken"]`（放在會搶先吃掉同一段文字的較通用規則之前）。
  - 一次性的長句 → 加到 `exact` 或當成整段片語加到 `phrases`。
  - 再跑 `python3 build.py`，直到顯示「全部有英文／荷蘭文翻譯」，再 commit。
