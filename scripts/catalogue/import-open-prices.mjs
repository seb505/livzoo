#!/usr/bin/env node
/**
 * Import Open Prices observations for GTINs already in the private LIVZOO catalogue.
 * Public, read-only Open Prices API. Records stay in a private reference table;
 * they are never presented as prices from the selected Delle store.
 * Node 20+, no dependencies.
 */
import process from "node:process";

const BASE = "https://prices.openfoodfacts.org/api/v1";
const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const USER_AGENT = process.env.OPEN_PRICES_USER_AGENT || "LIVZOO-Price-Reference/1.0 (https://github.com/seb505/livzoo)";
const LIMIT = Math.max(1, Math.min(10000, Number(process.env.MAX_GTINS || 1000)));
const DELAY_MS = Math.max(550, Number(process.env.REQUEST_DELAY_MS || 600));
if (!SUPABASE_URL || !KEY) throw new Error("SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY requis.");

const headers = { apikey: KEY, Authorization: `Bearer ${KEY}`, Accept: "application/json", "Content-Type": "application/json" };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function getJson(url, extraHeaders = {}) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT, ...extraHeaders } });
    if (response.ok) return response.json();
    if (![429, 500, 502, 503, 504].includes(response.status) || attempt === 5)
      throw new Error(`GET ${url} -> ${response.status}: ${(await response.text()).slice(0, 300)}`);
    const retry = Number(response.headers.get("retry-after") || 0) * 1000;
    await sleep(Math.max(retry, attempt * 1800));
  }
}
async function supa(path, options = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...options, headers: { ...headers, ...options.headers } });
  const body = await response.text();
  if (!response.ok) throw new Error(`Supabase ${response.status}: ${body.slice(0, 500)}`);
  return body ? JSON.parse(body) : [];
}
const products = await supa(`catalog_products?select=gtin&gtin=not.is.null&limit=${LIMIT}`);
const gtins = [...new Set(products.map(p => String(p.gtin || "").replace(/\D/g, "")).filter(x => /^\d{8,14}$/.test(x)))];
console.log(`GTINs uniques à rechercher : ${gtins.length}`);

function locationFields(p) {
  const l = p.location || {};
  const proof = p.proof || {};
  const price = Number(p.price);
  if (!Number.isFinite(price) || price <= 0 || price > 100000) return null;
  const cents = Math.round(price * 100);
  if (!Number.isSafeInteger(cents) || cents <= 0) return null;
  return {
    source_price_id: Number(p.id),
    product_code: String(p.product_code || p.product?.code || ""),
    price_cents: cents,
    currency: p.currency || "EUR",
    price_date: p.date || null,
    price_type: p.type || null,
    price_per: p.price_per || null,
    is_discounted: Boolean(p.price_is_discounted),
    location_source_id: l.id ?? p.location_id ?? null,
    location_name: l.name || l.osm_name || null,
    location_address: [l.address, l.city].filter(Boolean).join(", ") || null,
    location_city: l.city || l.osm_city || null,
    location_country: l.country || l.osm_country || null,
    proof_source_id: proof.id ?? p.proof_id ?? null,
    proof_type: proof.type || null,
    proof_url: proof.file_path || proof.image_thumb_path || null,
    source_url: `https://prices.openfoodfacts.org/prices/${p.id}`,
    source_name: "Open Prices",
    dataset_license: "ODbL 1.0",
    imported_at: new Date().toISOString(),
    raw_record: p
  };
}
let seen = 0, stored = 0, errors = 0;
for (const [i, gtin] of gtins.entries()) {
  try {
    const url = new URL(`${BASE}/prices`);
    url.searchParams.set("product_code", gtin);
    url.searchParams.set("page_size", "100");
    url.searchParams.set("ordering", "-date");
    let page = 1, keepGoing = true;
    while (keepGoing) {
      url.searchParams.set("page", String(page));
      const body = await getJson(url);
      const rows = Array.isArray(body) ? body : (body.results || body.items || []);
      const mapped = rows.map(locationFields).filter(Boolean).filter(x => x.product_code === gtin);
      if (mapped.length) {
        for (let j = 0; j < mapped.length; j += 100) {
          const saved = await supa("open_prices_references?on_conflict=source_price_id", {
            method: "POST",
            headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
            body: JSON.stringify(mapped.slice(j, j + 100))
          });
          stored += mapped.slice(j, j + 100).length;
        }
      }
      seen += rows.length;
      keepGoing = Boolean(body.next) || rows.length === 100;
      page++;
      if (page > 20) break;
    }
  } catch (e) {
    errors++;
    console.error(`[${gtin}] ${e.message}`);
  }
  if ((i + 1) % 25 === 0) console.log(`Progression ${i + 1}/${gtins.length}; prix lus ${seen}; erreurs ${errors}`);
  await sleep(DELAY_MS);
}
console.log(JSON.stringify({ gtins: gtins.length, prices_seen: seen, upsert_attempted: stored, errors }));
if (errors) process.exitCode = 1;
