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
  keywords: string;
  description: string;
  priceRange?: string | null;
  responseTime?: string | null;
  isVerified?: boolean;
  rating?: number;
  reviewCount?: number;
}

export interface ProfileCompletenessResult {
  score: number;
  missingTips: string[];
}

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
}

/**
 * Google My Business-style local ranking score (0–100):
 * - Relevance (up to 45): query terms matched in title, segment, keywords, description
 * - Distance / Proximity (up to 25): city, serviceAreas, postalCode, state, address
 * - Prominence (up to 30): rating, review volume, verification, response speed, completeness
 * Returns null if the listing does not match an explicitly supplied query or location.
 */
export function computeGmbRankScore(
  terms: string[],
  locationTerm: string,
  listing: GmbListingFields
): GmbRankBreakdown | null {
  const titleLower = listing.title.toLowerCase();
  const companyLower = listing.companyName.toLowerCase();
  const segmentLower = listing.segment.toLowerCase();
  const keywordsLower = listing.keywords.toLowerCase();
  const descLower = listing.description.toLowerCase();
  const cityLower = listing.city.toLowerCase();
  const stateLower = (listing.state ?? "").toLowerCase();
  const addrLower = (listing.address ?? "").toLowerCase();
  const pinLower = (listing.postalCode ?? "").toLowerCase();
  const areasLower = (listing.serviceAreas ?? "").toLowerCase();

  // 1. Distance / Proximity (0–25)
  let distance = 0;
  if (locationTerm) {
    if (cityLower.includes(locationTerm)) distance += 18;
    if (areasLower.includes(locationTerm)) distance += 12;
    if (pinLower && pinLower.includes(locationTerm)) distance += 12;
    if (addrLower.includes(locationTerm) || stateLower.includes(locationTerm)) {
      distance += 8;
    }
    if (
      distance === 0 &&
      (keywordsLower.includes(locationTerm) || descLower.includes(locationTerm))
    ) {
      distance = 6;
    }
    if (distance === 0) return null; // Location specified but not served
    distance = Math.min(25, distance);
  } else {
    // Baseline proximity credit when user hasn't narrowed by city
    distance = listing.serviceAreas?.trim() ? 12 : 8;
  }

  // 2. Relevance (0–45)
  let relevance = 0;
  if (terms.length > 0) {
    let matchedAny = false;
    for (const term of terms) {
      let pts = 0;
      if (titleLower.includes(term)) pts += 18;
      if (segmentLower.includes(term) || companyLower.includes(term)) pts += 10;
      if (keywordsLower.includes(term)) pts += 12;
      if (descLower.includes(term)) pts += 5;
      if (pts > 0) {
        matchedAny = true;
        relevance += pts;
      }
    }
    if (!matchedAny) return null;
    relevance = Math.min(45, relevance);
  } else {
    relevance = 20;
  }

  // 3. Prominence (0–30)
  const rating = listing.rating ?? 0;
  const reviews = listing.reviewCount ?? 0;
  const ratingScore = Math.min(8, rating * 1.6);
  const reviewVolScore = Math.min(4, Math.log10(reviews + 1) * 2.5);
  const verifiedScore = listing.isVerified ? 5 : 0;
  const respLower = (listing.responseTime ?? "").toLowerCase();
  const speedScore =
    respLower.includes("30 min") || respLower.includes("1 hour")
      ? 3
      : respLower.includes("2 hour")
      ? 2
      : 1;
  const { score: completeness } = computeProfileCompleteness(listing);
  const completenessPts = Math.round((completeness / 100) * 10);

  const prominence = Math.min(
    30,
    Math.round(ratingScore + reviewVolScore + verifiedScore + speedScore + completenessPts)
  );

  return {
    total: Math.min(100, relevance + distance + prominence),
    relevance,
    distance,
    prominence,
    completeness,
  };
}
