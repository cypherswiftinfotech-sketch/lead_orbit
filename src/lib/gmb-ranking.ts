export type SearchPriority = "BALANCED" | "NEAR_ME" | "TOP_RATED" | "FASTEST";

export interface GmbListingFields {
  title: string;
  companyName: string;
  segment: string;
  city: string;
  state?: string | null;
  address?: string | null;
  postalCode?: string | null;
  serviceAreas?: string | null;
  businessHours?: string | null;
  yearsInBusiness?: number | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  website?: string | null;
  imageUrl?: string | null;
  keywords: string;
  description: string;
  priceRange?: string | null;
  responseTime?: string | null;
  avgResponseMinutes?: number | null;
  isVerified?: boolean;
  rating?: number;
  reviewCount?: number;
  enquiryCount?: number;
}

export interface ProfileCompletenessResult {
  score: number;
  missingTips: string[];
}

const SYNONYM_MAP: Record<string, string[]> = {
  interior: ["fit-out", "workspace", "design", "renovation", "office"],
  design: ["interior", "fit-out", "architecture", "ui", "ux"],
  cleaning: ["sanitization", "maintenance", "deep", "facility"],
  cloud: ["aws", "azure", "finops", "kubernetes", "devops", "migration"],
  software: ["saas", "engineering", "app", "portal", "next.js", "development"],
  marketing: ["seo", "revops", "growth", "hubspot", "crm", "leads"],
  seo: ["search", "marketing", "organic", "ranking", "growth"],
  insurance: ["coverage", "liability", "policy", "health", "cyber", "risk"],
  property: ["real estate", "leasing", "office", "commercial", "residential"],
  office: ["commercial", "workspace", "leasing", "fit-out"],
};

const PRIORITY_WEIGHTS: Record<
  SearchPriority,
  { rel: number; dist: number; prom: number }
> = {
  BALANCED: { rel: 0.45, dist: 0.25, prom: 0.30 },
  NEAR_ME: { rel: 0.25, dist: 0.55, prom: 0.20 },
  TOP_RATED: { rel: 0.25, dist: 0.15, prom: 0.60 },
  FASTEST: { rel: 0.30, dist: 0.20, prom: 0.50 },
};

export function computeProfileCompleteness(
  listing: GmbListingFields
): ProfileCompletenessResult {
  let score = 0;
  const missingTips: string[] = [];

  if (listing.title.trim()) score += 10;
  if (listing.companyName.trim()) score += 5;
  if (listing.segment.trim()) score += 5;

  if (listing.city.trim()) score += 10;
  if (listing.address?.trim()) score += 10;
  else missingTips.push("Add street address / locality");

  if (listing.postalCode?.trim()) score += 5;
  else missingTips.push("Add PIN / ZIP code");

  if (listing.serviceAreas?.trim()) score += 10;
  else missingTips.push("Add service areas served");

  if (listing.businessHours?.trim()) score += 5;
  else missingTips.push("Add business hours");

  if (listing.contactPhone?.trim()) score += 5;
  else missingTips.push("Add contact phone");

  if (listing.contactEmail?.trim()) score += 5;
  if (listing.website?.trim()) score += 5;
  else missingTips.push("Add website URL");

  const kwCount = listing.keywords
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean).length;
  if (kwCount >= 3) score += 10;
  else if (kwCount >= 1) {
    score += 5;
    missingTips.push("Add at least 3 keywords");
  } else {
    missingTips.push("Add search keywords");
  }

  if (listing.description.trim().length >= 60) score += 10;
  else if (listing.description.trim().length >= 20) {
    score += 5;
    missingTips.push("Write a richer description (60+ chars)");
  } else {
    missingTips.push("Add service description");
  }

  if ((listing.yearsInBusiness ?? 0) > 0) score += 5;
  else missingTips.push("Add years in business");

  return { score: Math.min(100, score), missingTips };
}

export interface GmbRankBreakdown {
  total: number;
  relevance: number;
  distance: number;
  prominence: number;
  completeness: number;
  priority?: SearchPriority;
}

/**
 * Google My Business-style weighted ranking score (0–100):
 * - Relevance (normalized 0–100): exact phrase, token coverage, semantic synonyms across title, segment, keywords, description, priceRange
 * - Distance / Proximity (normalized 0–100): exact city, serviceAreas, PIN/ZIP, state, address
 * - Prominence (normalized 0–100): verified booking rating, review volume, enquiry engagement, verification, response speed, years in business, cover photo, completeness
 * Weights adapt dynamically based on the user's selected requirement priority (BALANCED | NEAR_ME | TOP_RATED | FASTEST).
 */
export function computeGmbRankScore(
  terms: string[],
  locationTerm: string,
  listing: GmbListingFields,
  priority: SearchPriority = "BALANCED"
): GmbRankBreakdown | null {
  const titleLower = listing.title.toLowerCase();
  const companyLower = listing.companyName.toLowerCase();
  const segmentLower = listing.segment.toLowerCase();
  const keywordsLower = listing.keywords.toLowerCase();
  const descLower = listing.description.toLowerCase();
  const priceLower = (listing.priceRange ?? "").toLowerCase();
  const cityLower = listing.city.toLowerCase();
  const stateLower = (listing.state ?? "").toLowerCase();
  const addrLower = (listing.address ?? "").toLowerCase();
  const pinLower = (listing.postalCode ?? "").toLowerCase();
  const areasLower = (listing.serviceAreas ?? "").toLowerCase();

  // 1. Distance / Proximity (0–100 raw scale)
  let rawDistance = 0;
  if (locationTerm) {
    if (cityLower === locationTerm) rawDistance += 65;
    else if (cityLower.includes(locationTerm)) rawDistance += 50;
    if (areasLower.includes(locationTerm)) rawDistance += 30;
    if (pinLower && pinLower.includes(locationTerm)) rawDistance += 30;
    if (addrLower.includes(locationTerm) || stateLower.includes(locationTerm)) {
      rawDistance += 20;
    }
    if (
      rawDistance === 0 &&
      (keywordsLower.includes(locationTerm) || descLower.includes(locationTerm))
    ) {
      rawDistance = 20;
    }
    if (rawDistance === 0) return null; // Location specified but not served
    rawDistance = Math.min(100, rawDistance);
  } else {
    rawDistance = listing.serviceAreas?.trim() ? 55 : 35;
    if (listing.address?.trim()) rawDistance += 10;
    rawDistance = Math.min(100, rawDistance);
  }

  // 2. Relevance (0–100 raw scale with synonym & full-query coverage boost)
  let rawRelevance = 0;
  if (terms.length > 0) {
    let matchedTerms = 0;
    const fullPhrase = terms.join(" ");
    if (fullPhrase.length > 2) {
      if (titleLower.includes(fullPhrase)) rawRelevance += 25;
      else if (keywordsLower.includes(fullPhrase)) rawRelevance += 15;
    }

    for (const term of terms) {
      let pts = 0;
      if (titleLower.includes(term)) pts += 32;
      if (segmentLower.includes(term) || companyLower.includes(term)) pts += 18;
      if (keywordsLower.includes(term)) pts += 24;
      if (descLower.includes(term)) pts += 12;
      if (priceLower.includes(term)) pts += 10;

      // Semantic synonym matching if direct match was weak
      if (pts === 0 && SYNONYM_MAP[term]) {
        for (const syn of SYNONYM_MAP[term]) {
          if (titleLower.includes(syn) || keywordsLower.includes(syn) || descLower.includes(syn)) {
            pts += 12;
            break;
          }
        }
      }

      if (pts > 0) {
        matchedTerms += 1;
        rawRelevance += pts;
      }
    }
    if (matchedTerms === 0) return null;
    // Coverage bonus when all user requirement terms are satisfied
    if (matchedTerms === terms.length && terms.length > 1) {
      rawRelevance += 15;
    }
    rawRelevance = Math.min(100, rawRelevance);
  } else {
    rawRelevance = 50;
  }

  // 3. Prominence & Trust (0–100 raw scale)
  const rating = listing.rating ?? 0;
  const reviews = listing.reviewCount ?? 0;
  const enquiries = listing.enquiryCount ?? 0;
  const ratingScore = Math.min(25, rating * 5); // up to 25 pts
  const reviewVolScore = Math.min(15, Math.log10(reviews + 1) * 9); // up to 15 pts
  const engagementScore = Math.min(10, Math.log10(enquiries + 1) * 7); // up to 10 pts
  const verifiedScore = listing.isVerified ? 14 : 0;
  const photoScore = listing.imageUrl?.trim() ? 6 : 0;
  const yearsScore = Math.min(8, (listing.yearsInBusiness ?? 0) * 1);
  const respLower = (listing.responseTime ?? "").toLowerCase();
  const speedScore =
    typeof listing.avgResponseMinutes === "number" && listing.avgResponseMinutes > 0
      ? listing.avgResponseMinutes <= 30
        ? 14
        : listing.avgResponseMinutes <= 60
        ? 11
        : listing.avgResponseMinutes <= 180
        ? 7
        : 4
      : respLower.includes("30 min") || respLower.includes("15 min")
      ? 12
      : respLower.includes("1 hour")
      ? 9
      : respLower.includes("2 hour")
      ? 6
      : 3;
  const { score: completeness } = computeProfileCompleteness(listing);
  const completenessPts = Math.round((completeness / 100) * 10);

  const rawProminence = Math.min(
    100,
    Math.round(
      ratingScore +
        reviewVolScore +
        engagementScore +
        verifiedScore +
        photoScore +
        yearsScore +
        speedScore +
        completenessPts
    )
  );

  // Apply dynamic weights from user's chosen requirement priority
  const weights = PRIORITY_WEIGHTS[priority] ?? PRIORITY_WEIGHTS.BALANCED;
  const relevance = Math.round(rawRelevance * weights.rel);
  const distance = Math.round(rawDistance * weights.dist);
  const prominence = Math.round(rawProminence * weights.prom);
  const total = Math.min(100, relevance + distance + prominence);

  return {
    total,
    relevance,
    distance,
    prominence,
    completeness,
    priority,
  };
}
