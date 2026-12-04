import { readFileSync } from "node:fs";
import { applyAffiliate } from "../app/src/affiliate.js";

const config = JSON.parse(readFileSync(new URL("../affiliate.config.json", import.meta.url), "utf8"));
const urls = JSON.parse(readFileSync(0, "utf8"));
process.stdout.write(JSON.stringify(urls.map((url) => applyAffiliate(url, config))));
