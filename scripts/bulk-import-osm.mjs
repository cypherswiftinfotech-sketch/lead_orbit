import "dotenv/config";
import crypto from "node:crypto";
import { Client } from "pg";

const TARGET_CITIES = [
  { city: "Mumbai", market: "IN" },
  { city: "Pune", market: "IN" },
  { city: "Bengaluru", market: "IN" },
  { city: "Delhi", market: "IN" },
  { city: "Hyderabad", market: "IN" },
  { city: "Jabalpur", market: "IN" },
  { city: "Indore", market: "IN" },
  { city: "Austin", market: "US" },
  { city: "New York", market: "US" },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function slugifyText(input) {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "business"
  );
}

function classifyElement(tags) {
  const amenity = (tags.amenity || "").toLowerCase();
  const healthcare = (tags.healthcare || "").toLowerCase();
  const shop = (tags.shop || "").toLowerCase();
  const office = (tags.office || "").toLowerCase();
  const craft = (tags.craft || "").toLowerCase();

  if (amenity === "cafe") {
    return { categorySlug: "cafe", audience: "B2C", sub: "Cafe & Coffee Spot" };
  }
  if (
    healthcare ||
    ["clinic", "hospital", "doctors", "dentist", "pharmacy"].includes(amenity)
  ) {
    return {
      categorySlug: "healthcare",
      audience: "B2C",
      sub: healthcare || amenity || "Clinic & Healthcare",
    };
  }
  if (
    ["car", "car_repair", "car_parts", "tyres", "motorcycle"].includes(shop) ||
    amenity === "car_wash"
  ) {
    return {
      categorySlug: "automobile",
      audience: "B2C",
      sub: shop || amenity || "Auto Care & Dealership",
    };
  }
  if (office === "estate_agent") {
    return {
      categorySlug: "real-estate",
      audience: "BOTH",
      sub: "Real Estate Agency",
    };
  }
  if (office === "insurance") {
    return {
      categorySlug: "insurance",
      audience: "BOTH",
      sub: "Insurance Advisory",
    };
  }
  if (["financial", "accountant", "tax_advisor"].includes(office) || amenity === "bank") {
    return {
      categorySlug: "fintech",
      audience: "BOTH",
      sub: office || amenity || "Financial & Fintech Office",
    };
  }
  if (["it", "software", "telecommunication"].includes(office)) {
    return {
      categorySlug: "it-software",
      audience: "B2B",
      sub: office || "IT & Software Company",
    };
  }
  if (["advertising_agency", "marketing", "consulting"].includes(office)) {
    return {
      categorySlug: "marketing-revops",
      audience: "B2B",
      sub: office || "Marketing & Consulting Agency",
    };
  }
  if (
    ["plumber", "electrician", "carpenter", "painter", "hvac"].includes(craft) ||
    ["interior_decoration", "furniture", "hardware"].includes(shop)
  ) {
    return {
      categorySlug: "home-office-improvement",
      audience: "BOTH",
      sub: craft || shop || "Home & Office Contractor",
    };
  }
  return null;
}

function formatSub(raw) {
  return raw
    .split(/[_;]/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ""))
    .join(" ")
    .trim();
}

function buildAddress(tags, city) {
  const parts = [
    tags["addr:housenumber"],
    tags["addr:street"],
    tags["addr:suburb"] || tags["addr:neighbourhood"] || tags["addr:district"],
    tags["addr:city"] || city,
    tags["addr:postcode"],
  ].filter(Boolean);
  return parts.join(", ");
}

async function geocodeCityBbox(city, market) {
  const countryHint = market === "US" ? "United States" : "India";
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", `${city}, ${countryHint}`);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");

  const res = await fetch(url.toString(), {
    headers: {
      "User-Agent": "LeadOrbitDirectory/1.0 (https://lead-orbit.local)",
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) return null;
  const rows = await res.json();
  const bbox = rows[0]?.boundingbox;
  if (!bbox || bbox.length !== 4) return null;

  const south = Number(bbox[0]);
  const north = Number(bbox[1]);
  const west = Number(bbox[2]);
  const east = Number(bbox[3]);
  if ([south, north, west, east].some((n) => Number.isNaN(n))) return null;

  const latMid = (south + north) / 2;
  const lonMid = (west + east) / 2;
  return [
    Math.max(south, latMid - 0.14),
    Math.max(west, lonMid - 0.14),
    Math.min(north, latMid + 0.14),
    Math.min(east, lonMid + 0.14),
  ];
}

async function fetchCityAllCategories(bbox) {
  const b = `${bbox[0]},${bbox[1]},${bbox[2]},${bbox[3]}`;
  const ql = `[out:json][timeout:25];
(
  node["amenity"~"cafe|clinic|hospital|doctors|dentist|pharmacy|bank|car_wash"]["name"](${b});
  way["amenity"~"cafe|clinic|hospital|doctors|dentist|pharmacy|bank|car_wash"]["name"](${b});
  node["shop"~"car|car_repair|car_parts|tyres|motorcycle|interior_decoration|furniture|hardware"]["name"](${b});
  way["shop"~"car|car_repair|car_parts|tyres|motorcycle|interior_decoration|furniture|hardware"]["name"](${b});
  node["office"~"financial|accountant|tax_advisor|insurance|estate_agent|it|software|telecommunication|advertising_agency|marketing|consulting"]["name"](${b});
  way["office"~"financial|accountant|tax_advisor|insurance|estate_agent|it|software|telecommunication|advertising_agency|marketing|consulting"]["name"](${b});
  node["craft"~"plumber|electrician|carpenter|painter|hvac"]["name"](${b});
);
out center 220;`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          "User-Agent": "LeadOrbitDirectory/1.0 (https://lead-orbit.local)",
        },
        body: new URLSearchParams({ data: ql }).toString(),
        signal: AbortSignal.timeout(28000),
      });
      if (res.status === 429 || res.status === 504) {
        await sleep(4000);
        continue;
      }
      if (!res.ok) return [];
      const json = await res.json();
      return (json.elements ?? []).filter((el) => el.tags?.name?.trim());
    } catch {
      if (attempt === 0) await sleep(3000);
    }
  }
  return [];
}

async function insertBatch(client, rows) {
  if (rows.length === 0) return 0;
  const cols = [
    "id",
    "source",
    "externalId",
    "name",
    "slug",
    "categorySlug",
    "subCategory",
    "audience",
    "market",
    "city",
    "area",
    "address",
    "phone",
    "website",
    "email",
    "lat",
    "lng",
    "openingHours",
  ];
  const values = [];
  const placeholders = rows.map((row, rIdx) => {
    const base = rIdx * cols.length;
    cols.forEach((c) => values.push(row[c] ?? null));
    const p = cols.map((_, cIdx) => `$${base + cIdx + 1}`).join(", ");
    return `(${p})`;
  });

  const sql = `
    INSERT INTO "DirectoryBusiness" (${cols.map((c) => `"${c}"`).join(", ")})
    VALUES ${placeholders.join(", ")}
    ON CONFLICT ("source", "externalId") DO NOTHING
  `;
  const result = await client.query(sql, values);
  return result.rowCount ?? 0;
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is missing in .env");

  const allRows = [];
  const seenExternalIds = new Set();

  for (const { city, market } of TARGET_CITIES) {
    const bbox = await geocodeCityBbox(city, market);
    if (!bbox) {
      console.log(`Skipped ${city} (${market}): could not geocode`);
      await sleep(1100);
      continue;
    }
    await sleep(1100);
    const elements = await fetchCityAllCategories(bbox);
    let cityCount = 0;

    for (const el of elements) {
      const externalId = `osm:${el.type}/${el.id}`;
      if (seenExternalIds.has(externalId)) continue;
      const tags = el.tags ?? {};
      const cls = classifyElement(tags);
      if (!cls) continue;

      seenExternalIds.add(externalId);
      const name = tags.name.trim();
      const baseSlug = slugifyText(`${name}-${city}`).slice(0, 70);

      allRows.push({
        id: `dir_${crypto.randomBytes(8).toString("hex")}`,
        source: "OSM",
        externalId,
        name,
        slug: `${baseSlug}-${el.id}`.slice(0, 95),
        categorySlug: cls.categorySlug,
        subCategory: formatSub(cls.sub),
        audience: cls.audience,
        market,
        city,
        area:
          tags["addr:suburb"] ||
          tags["addr:neighbourhood"] ||
          tags["addr:district"] ||
          null,
        address: buildAddress(tags, city) || null,
        phone:
          tags["contact:phone"] ||
          tags.phone ||
          tags["contact:mobile"] ||
          null,
        website: tags["contact:website"] || tags.website || tags.url || null,
        email: tags["contact:email"] || tags.email || null,
        lat: el.lat ?? el.center?.lat ?? null,
        lng: el.lon ?? el.center?.lon ?? null,
        openingHours: tags.opening_hours || null,
      });
      cityCount++;
    }
    console.log(`${city} (${market}): +${cityCount} businesses fetched`);
    await sleep(1500);
  }

  console.log(`\nConnecting to Supabase to insert ${allRows.length} rows...`);
  const client = new Client({
    connectionString,
    ssl: connectionString.includes("supabase")
      ? { rejectUnauthorized: false }
      : undefined,
  });
  await client.connect();

  let insertedTotal = 0;
  for (let i = 0; i < allRows.length; i += 400) {
    const chunk = allRows.slice(i, i + 400);
    const inserted = await insertBatch(client, chunk);
    insertedTotal += inserted;
    console.log(`Batch ${Math.floor(i / 400) + 1}: inserted ${inserted} rows`);
  }

  const countRes = await client.query(
    `SELECT "categorySlug", COUNT(*)::int AS cnt FROM "DirectoryBusiness" GROUP BY "categorySlug" ORDER BY cnt DESC`
  );
  console.log("\nCurrent DirectoryBusiness totals by category:");
  for (const r of countRes.rows) {
    console.log(`  ${r.categorySlug}: ${r.cnt}`);
  }
  console.log(`\nDone! Newly inserted: ${insertedTotal}`);
  await client.end();
}

main().catch((err) => {
  console.error("Bulk import error:", err);
  process.exit(1);
});
