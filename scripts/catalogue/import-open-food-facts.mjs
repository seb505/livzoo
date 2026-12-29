#!/usr/bin/env node
/**
 * LIVZOO Open Food Facts staging importer.
 *
 * Node 18+; no third-party dependencies.
 * Required env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 * Optional: OFF_USER_AGENT, OFF_PAGE_SIZE (max 100), OFF_MAX_PAGES, OFF_DELAY_MS.
 *
 * Safe by default: previews only. Pass --apply to write into private catalogue tables.
 * Imported records remain needs_review and are never published to public products.
 */
import process from "node:process";

const APPLY = process.argv.includes("--apply");
const onlyCategory = process.argv.find((arg) => arg.startsWith("--category="))?.split("=")[1];
const DEFAULT_CATEGORIES = [
  "fr:boissons",
  "fr:eaux",
  "fr:produits-laitiers",
  "fr:fromages",
  "fr:pates",
  "fr:biscuits",
  "fr:cereales-pour-le-petit-dejeuner",
  "fr:chocolats",
  "fr:plats-prepares",
  "fr:fruits-et-legumes",
];
const categories = onlyCategory ? [onlyCategory] : DEFAULT_CATEGORIES;
const PAGE_SIZE = Math.min(100, Math.max(1, Number(process.env.OFF_PAGE_SIZE || 100)));
const MAX_PAGES = Math.min(5, Math.max(1, Number(process.env.OFF_MAX_PAGES || 1)));
const DELAY_MS = Math.max(6000, Number(process.env.OFF_DELAY_MS || 6500));
const OFF_USER_AGENT = process.env.OFF_USER_AGENT || "LIVZOO-Catalogue/1.0 (https://github.com/seb505/livzoo)";
const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, "").replace(/\/rest\/v1$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const FIELDS = [
  "code", "product_name", "brands", "quantity", "categories_tags",
  "image_front_url", "image_front_small_url", "photographers_tags",
  "last_modified_t", "lc", "countries_tags"
].join(",");

if (APPLY && (!SUPABASE_URL || !SERVICE_KEY)) {
  throw new Error("SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis avec --apply.");
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const validGtin = (value) => /^\d{8,14}$/.test(String(value || ""));
const asText = (value) => typeof value === "string" && value.trim() ? value.trim() : null;

async function offSearch(category, page) {
  const url = new URL("https://world.openfoodfacts.org/api/v2/search");
  url.searchParams.set("categories_tags", category);
  url.searchParams.set("countries_tags", "france");
  url.searchParams.set("fields", FIELDS);
  url.searchParams.set("page_size", String(PAGE_SIZE));
  url.searchParams.set("page", String(page));
  url.searchParams.set("json", "1");

  // OFF can return transient 503/429 responses. Retry with bounded backoff
  // instead of silently abandoning the category on the first temporary error.
  const maxAttempts = 4;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": OFF_USER_AGENT, "Accept": "application/json" }
      });
      if (response.ok) {
        const body = await response.json();
        return Array.isArray(body.products) ? body.products : [];
      }
      const retryable = response.status === 429 || response.status >= 500;
      if (!retryable || attempt === maxAttempts) {
        throw new Error(`Open Food Facts ${response.status} for ${category} page ${page}`);
      }
      const retryAfter = Number(response.headers.get("retry-after") || 0) * 1000;
      const backoff = Math.max(retryAfter, DELAY_MS * attempt * 2);
      console.warn(`[${category}] Open Food Facts ${response.status}; retry ${attempt + 1}/${maxAttempts} in ${Math.ceil(backoff / 1000)}s.`);
      await sleep(backoff);
    } catch (error) {
      if (attempt === maxAttempts || String(error.message).startsWith("Open Food Facts ")) throw error;
      const backoff = DELAY_MS * attempt * 2;
      console.warn(`[${category}] temporary network error; retry ${attempt + 1}/${maxAttempts} in ${Math.ceil(backoff / 1000)}s.`);
      await sleep(backoff);
    }
  }
  return [];
}

function classifyCategory(tags) {
  const path = (Array.isArray(tags) ? tags : []).join(" ").toLowerCase();
  if (path.includes("en:waters")) return "drinks-water";
  if (path.includes("en:soft-drinks") || path.includes("en:sodas")) return "drinks-soda";
  if (path.includes("en:juices") || path.includes("en:nectars")) return "drinks-juice";
  if (path.includes("en:coffee")) return "drinks-coffee";
  if (path.includes("en:teas") || path.includes("en:infusions")) return "drinks-tea";
  if (path.includes("en:energy-drinks")) return "drinks-energy";
  if (path.includes("en:beverages") || path.includes("en:drinks")) return "drinks";
  if (path.includes("en:cheeses") || path.includes("en:cheese")) return "food-cheese";
  if (path.includes("en:dairies") || path.includes("en:milk") || path.includes("en:yogurts")) return "food-dairy";
  if (path.includes("en:breakfasts") || path.includes("en:breakfast-cereals")) return "food-breakfast";
  if (path.includes("en:frozen-foods") || path.includes("en:frozen-")) return "food-frozen";
  if (path.includes("en:canned-foods") || path.includes("en:canned-")) return "food-canned";
  if (path.includes("en:pasta") || path.includes("en:rice")) return "food-pasta-rice";
  if (path.includes("en:chocolates") || path.includes("en:sweet-snacks") || path.includes("en:snacks")) return "food-snacks";
  if (path.includes("en:fruits")) return "food-fruit";
  if (path.includes("en:vegetables")) return "food-vegetables";
  if (path.includes("en:meats") || path.includes("en:meat")) return "food-meat";
  if (path.includes("en:poultry")) return "food-poultry";
  if (path.includes("en:seafood") || path.includes("en:fish")) return "food-fish";
  if (path.includes("en:eggs")) return "food-eggs";
  if (path.includes("en:bread") || path.includes("en:bakery")) return "food-bakery";
  if (path.includes("en:desserts") || path.includes("en:pastries")) return "food-pastry";
  return "food";
}

function mapProduct(p) {
  const gtin = String(p.code || "").trim();
  const name = asText(p.product_name);
  if (!validGtin(gtin) || !name) return null;
  const image = asText(p.image_front_url);
  const cats = Array.isArray(p.categories_tags) ? p.categories_tags : [];
  const photographers = Array.isArray(p.photographers_tags) ? p.photographers_tags.join(", ") : null;
  return {
    gtin,
    canonical_name: name,
    brand: asText(p.brands),
    quantity_label: asText(p.quantity),
    category_path: cats.join(" > ") || null,\n    category_id: classifyCategory(cats),
    image_url: image,
    image_license: image ? "CC BY-SA (Open Food Facts image licence; verify version and attribution)" : null,
    image_attribution: image ? (photographers || "Open Food Facts contributors; image attribution to be reviewed") : null,
    dataset_key: "openfoodfacts_odbl",
    review_status: "needs_review"
  };
}

async function supabaseRequest(path, options = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      "apikey": SERVICE_KEY,
      "Authorization": `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      ...options.headers
    }
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Supabase ${response.status}: ${body}`);
  return body ? JSON.parse(body) : [];
}

const collected = new Map();
for (const category of categories) {
  for (let page = 1; page <= MAX_PAGES; page++) {
    try {
      const products = await offSearch(category, page);
      for (const raw of products) {
        const mapped = mapProduct(raw);
        if (mapped) collected.set(mapped.gtin, { mapped, raw, category });
      }
      console.log(`[${category}] page ${page}: ${products.length} lignes, ${collected.size} GTIN uniques`);
      if (products.length < PAGE_SIZE) break;
    } catch (error) {
      console.error(`[${category}] ${error.message}`);
      break;
    }
    await sleep(DELAY_MS);
  }
  await sleep(DELAY_MS);
}

const records = [...collected.values()];
console.log(`Total prêt pour revue: ${records.length} produits distincts.`);
console.log(APPLY ? "Mode écriture staging activé." : "Mode aperçu uniquement. Relancer avec --apply pour importer.");
if (!APPLY || records.length === 0) process.exit(0);

const products = records.map((r) => r.mapped);
const inserted = await supabaseRequest(
  "catalog_products?on_conflict=dataset_key,gtin",
  {
    method: "POST",
    headers: { "Prefer": "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify(products)
  }
);
const idByGtin = new Map(inserted.map((p) => [p.gtin, p.id]));
const sources = records.flatMap(({ mapped, raw, category }) => {
  const id = idByGtin.get(mapped.gtin);
  if (!id) return [];
  return [{
    catalog_product_id: id,
    source_name: "Open Food Facts",
    source_type: "open_database",
    source_record_id: mapped.gtin,
    source_url: `https://world.openfoodfacts.org/product/${mapped.gtin}`,
    dataset_license: "ODbL 1.0 / Database Contents License",
    attribution_text: "Open Food Facts contributors; database attribution and share-alike obligations apply. Product images are CC BY-SA and require individual attribution review.",
    source_checked_at: new Date().toISOString(),
    raw_record: { category_query: category, product: raw }
  }];
});
for (let i = 0; i < sources.length; i += 100) {
  await supabaseRequest(
    "catalog_product_sources?on_conflict=catalog_product_id,source_name,source_record_id",
    {
      method: "POST",
      headers: { "Prefer": "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(sources.slice(i, i + 100))
    }
  );
}
console.log(`Import terminé: ${inserted.length} produits en staging, tous needs_review.`);
