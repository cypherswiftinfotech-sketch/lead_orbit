import { prisma } from "@/lib/prisma";
import { slugifyText } from "@/lib/slugs";

export interface OsmCategoryRule {
  label: string;
  audience: "B2B" | "B2C" | "BOTH";
  defaultSubCategory: string;
  tagClauses: string[];
}

export const OSM_CATEGORY_RULES: Record<string, OsmCategoryRule> = {
  fintech: {
    label: "Fintech & Financial Services",
    audience: "BOTH",
    defaultSubCategory: "Financial & Fintech Office",
    tagClauses: [
      `["office"~"financial|accountant|tax_advisor|insurance"]`,
      `["amenity"="bank"]`,
    ],
  },
  healthcare: {
    label: "Healthcare",
    audience: "B2C",
    defaultSubCategory: "Clinic & Healthcare",
    tagClauses: [
      `["amenity"~"clinic|hospital|doctors|dentist|pharmacy"]`,
      `["healthcare"~"."]`,
    ],
  },
  cafe: {
    label: "Cafe & Workspaces",
    audience: "B2C",
    defaultSubCategory: "Cafe & Coffee Spot",
    tagClauses: [`["amenity"="cafe"]`],
  },
  automobile: {
    label: "Automobile",
    audience: "B2C",
    defaultSubCategory: "Auto Care & Dealership",
    tagClauses: [
      `["shop"~"car|car_repair|car_parts|tyres|motorcycle"]`,
      `["amenity"="car_wash"]`,
    ],
  },
  "real-estate": {
    label: "Real Estate",
    audience: "BOTH",
    defaultSubCategory: "Real Estate Agency",
    tagClauses: [`["office"="estate_agent"]`],
  },
  "home-office-improvement": {
    label: "Home & Office Improvement",
    audience: "BOTH",
    defaultSubCategory: "Home & Office Contractor",
    tagClauses: [
      `["craft"~"plumber|electrician|carpenter|painter|hvac"]`,
      `["shop"~"interior_decoration|furniture|hardware"]`,
    ],
  },
  "it-software": {
    label: "IT & Software",
    audience: "B2B",
    defaultSubCategory: "IT & Software Company",
    tagClauses: [`["office"~"it|software|telecommunication"]`],
  },
  "marketing-revops": {
    label: "Marketing & RevOps",
    audience: "B2B",
    defaultSubCategory: "Marketing & Consulting Agency",
    tagClauses: [`["office"~"advertising_agency|marketing|consulting"]`],
  },
  insurance: {
    label: "Insurance",
    audience: "BOTH",
    defaultSubCategory: "Insurance Advisory",
    tagClauses: [`["office"="insurance"]`],
  },
};

interface NominatimResult {
  boundingbox?: [string, string, string, string]; // [south, north, west, east]
  display_name?: string;
}

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

async function geocodeCityBbox(
  city: string,
  market: string
): Promise<[number, number, number, number] | null> {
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
  const rows = (await res.json()) as NominatimResult[];
  const bbox = rows[0]?.boundingbox;
  if (!bbox || bbox.length !== 4) return null;

  const south = Number(bbox[0]);
  const north = Number(bbox[1]);
  const west = Number(bbox[2]);
  const east = Number(bbox[3]);
  if ([south, north, west, east].some((n) => Number.isNaN(n))) return null;

  // Clamp overly huge bounding boxes to ~0.35 deg around center so Overpass stays fast
  const latMid = (south + north) / 2;
  const lonMid = (west + east) / 2;
  const clampedSouth = Math.max(south, latMid - 0.18);
  const clampedNorth = Math.min(north, latMid + 0.18);
  const clampedWest = Math.max(west, lonMid - 0.18);
  const clampedEast = Math.min(east, lonMid + 0.18);

  return [clampedSouth, clampedWest, clampedNorth, clampedEast];
}

function pickSubCategory(tags: Record<string, string>, fallback: string): string {
  const raw =
    tags.healthcare ||
    tags.amenity ||
    tags.shop ||
    tags.office ||
    tags.craft ||
    "";
  if (!raw) return fallback;
  return raw
    .split(/[_;]/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ""))
    .join(" ")
    .trim();
}

function buildAddress(tags: Record<string, string>, city: string): string {
  const parts = [
    tags["addr:housenumber"],
    tags["addr:street"],
    tags["addr:suburb"] || tags["addr:neighbourhood"] || tags["addr:district"],
    tags["addr:city"] || city,
    tags["addr:postcode"],
  ].filter(Boolean);
  return parts.join(", ");
}

export async function importOsmBusinesses(params: {
  categorySlug: string;
  city: string;
  market?: string;
  limit?: number;
}): Promise<{
  categorySlug: string;
  city: string;
  market: string;
  totalFetched: number;
  createdCount: number;
  updatedCount: number;
}> {
  const categorySlug = params.categorySlug.trim().toLowerCase();
  const city = params.city.trim();
  const market = params.market === "US" ? "US" : "IN";
  const limit = Math.min(Math.max(params.limit ?? 25, 1), 60);

  const rule = OSM_CATEGORY_RULES[categorySlug];
  if (!rule) {
    throw new Error(`Unsupported OSM category: ${categorySlug}`);
  }

  const bbox = await geocodeCityBbox(city, market);
  if (!bbox) {
    throw new Error(`Could not locate city "${city}" on OpenStreetMap`);
  }

  const bboxStr = `${bbox[0]},${bbox[1]},${bbox[2]},${bbox[3]}`;
  const queryBlocks = rule.tagClauses
    .map(
      (clause) =>
        `  node${clause}["name"](${bboxStr});\n  way${clause}["name"](${bboxStr});`
    )
    .join("\n");

  const overpassQl = `[out:json][timeout:25];\n(\n${queryBlocks}\n);\nout center ${limit};`;

  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
      "User-Agent": "LeadOrbitDirectory/1.0 (https://lead-orbit.local)",
    },
    body: new URLSearchParams({ data: overpassQl }).toString(),
    signal: AbortSignal.timeout(28000),
  });

  if (!res.ok) {
    throw new Error(`Overpass API returned HTTP ${res.status}`);
  }

  const json = (await res.json()) as { elements?: OverpassElement[] };
  const elements = (json.elements ?? []).filter((el) => el.tags?.name?.trim());

  let createdCount = 0;
  let updatedCount = 0;

  for (const el of elements.slice(0, limit)) {
    const tags = el.tags ?? {};
    const name = tags.name.trim();
    const externalId = `osm:${el.type}/${el.id}`;
    const lat = el.lat ?? el.center?.lat ?? null;
    const lng = el.lon ?? el.center?.lon ?? null;
    const area =
      tags["addr:suburb"] ||
      tags["addr:neighbourhood"] ||
      tags["addr:district"] ||
      null;
    const phone = tags["contact:phone"] || tags.phone || tags["contact:mobile"] || null;
    const website = tags["contact:website"] || tags.website || tags.url || null;
    const email = tags["contact:email"] || tags.email || null;
    const openingHours = tags.opening_hours || null;
    const subCategory = pickSubCategory(tags, rule.defaultSubCategory);
    const address = buildAddress(tags, city) || null;
    const baseSlug = slugifyText(`${name}-${city}`).slice(0, 70);
    const uniqueSlug = `${baseSlug}-${el.id}`.slice(0, 90);

    const existing = await prisma.directoryBusiness.findUnique({
      where: { source_externalId: { source: "OSM", externalId } },
      select: { id: true },
    });

    await prisma.directoryBusiness.upsert({
      where: { source_externalId: { source: "OSM", externalId } },
      update: {
        name,
        categorySlug,
        subCategory,
        audience: rule.audience,
        market,
        city,
        area,
        address,
        phone,
        website,
        email,
        lat,
        lng,
        openingHours,
        tagsJson: JSON.stringify(tags),
      },
      create: {
        source: "OSM",
        externalId,
        name,
        slug: uniqueSlug,
        categorySlug,
        subCategory,
        audience: rule.audience,
        market,
        city,
        area,
        address,
        phone,
        website,
        email,
        lat,
        lng,
        openingHours,
        tagsJson: JSON.stringify(tags),
      },
    });

    if (existing) {
      updatedCount++;
    } else {
      createdCount++;
    }
  }

  return {
    categorySlug,
    city,
    market,
    totalFetched: elements.length,
    createdCount,
    updatedCount,
  };
}
