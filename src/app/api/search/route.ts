import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { computeGmbRankScore, type SearchPriority } from "@/lib/gmb-ranking";

function scoreMatch(
  terms: string[],
  locationTerm: string,
  fields: {
    title: string;
    keywords: string;
    description: string;
    city: string;
    extra?: string;
  }
): number {
  const titleLower = fields.title.toLowerCase();
  const keywordsLower = fields.keywords.toLowerCase();
  const descLower = fields.description.toLowerCase();
  const cityLower = fields.city.toLowerCase();
  const extraLower = (fields.extra ?? "").toLowerCase();

  let score = 0;

  if (locationTerm) {
    if (cityLower.includes(locationTerm) || extraLower.includes(locationTerm)) {
      score += 40;
    } else if (
      keywordsLower.includes(locationTerm) ||
      descLower.includes(locationTerm)
    ) {
      score += 20;
    } else {
      return -1; // Location filter specified but did not match
    }
  }

  if (terms.length === 0) {
    return score + 10;
  }

  let matchedAny = false;
  for (const term of terms) {
    let termScore = 0;
    if (titleLower.includes(term)) termScore += 30;
    if (keywordsLower.includes(term)) termScore += 25;
    if (extraLower.includes(term)) termScore += 15;
    if (descLower.includes(term)) termScore += 10;
    if (termScore > 0) {
      matchedAny = true;
      score += termScore;
    }
  }

  return matchedAny ? score : -1;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  try {
    await ensureSeeded();
    const q = (searchParams.get("q") ?? "").trim().toLowerCase();
    const location = (searchParams.get("location") ?? "").trim().toLowerCase();
    const area = (searchParams.get("area") ?? "").trim().toLowerCase();
    const market = (searchParams.get("market") ?? "ALL").toUpperCase();
    const part = (searchParams.get("part") ?? "ALL").toUpperCase();
    const audience = (searchParams.get("audience") ?? "ALL").toUpperCase();
    const sector = (searchParams.get("sector") ?? "").trim().toLowerCase();
    const rawPriority = (searchParams.get("priority") ?? "BALANCED").toUpperCase();
    const priority: SearchPriority =
      rawPriority === "NEAR_ME" ||
      rawPriority === "TOP_RATED" ||
      rawPriority === "FASTEST"
        ? rawPriority
        : "BALANCED";

    const terms = q
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const marketFilter = market !== "ALL" && market !== "" ? { market } : {};
    const audienceFilter =
      audience === "B2B" || audience === "B2C"
        ? { OR: [{ audience }, { audience: "BOTH" }] }
        : {};

    const rawListings =
      part === "ALL" || part === "LEAD_GEN"
        ? await prisma.serviceListing.findMany({
            where: {
              ...marketFilter,
              ...audienceFilter,
              isVerified: true,
              owner: { verificationStatus: "VERIFIED" },
            },
            include: {
              owner: { select: { id: true, slug: true, name: true, companyName: true } },
              _count: { select: { enquiries: true } },
            },
            orderBy: { createdAt: "desc" },
          })
        : [];

    const dirSectorFilter = sector
      ? {
          OR: [
            { categorySlug: { equals: sector, mode: "insensitive" as const } },
            {
              categorySlug: {
                equals: sector.replace(/\s+/g, "-"),
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {};

    const dirLocationFilter = location
      ? {
          OR: [
            { city: { contains: location, mode: "insensitive" as const } },
            { area: { contains: location, mode: "insensitive" as const } },
            { address: { contains: location, mode: "insensitive" as const } },
          ],
        }
      : {};

    const dirQueryFilter =
      terms.length > 0
        ? {
            AND: terms.map((t) => ({
              OR: [
                { name: { contains: t, mode: "insensitive" as const } },
                { subCategory: { contains: t, mode: "insensitive" as const } },
                { categorySlug: { contains: t, mode: "insensitive" as const } },
                { area: { contains: t, mode: "insensitive" as const } },
                { address: { contains: t, mode: "insensitive" as const } },
              ],
            })),
          }
        : {};

    const rawDirectories =
      part === "ALL" || part === "LEAD_GEN"
        ? await prisma.directoryBusiness.findMany({
            where: {
              ...marketFilter,
              ...audienceFilter,
              ...dirSectorFilter,
              ...dirLocationFilter,
              ...dirQueryFilter,
              claimStatus: { not: "CLAIMED" },
            },
            orderBy: { createdAt: "desc" },
            take: 150,
          })
        : [];

    const rawEvents =
      part === "ALL" || part === "NETWORKING"
        ? await prisma.event.findMany({
            where: { ...marketFilter },
            include: {
              organizer: { select: { id: true, name: true, companyName: true } },
              _count: { select: { registrations: true } },
            },
            orderBy: { startAt: "asc" },
          })
        : [];

    const rawResales =
      part === "ALL" || part === "RESELLING"
        ? await prisma.resaleOffer.findMany({
            where: { ...marketFilter, ...audienceFilter },
            include: {
              reseller: { select: { id: true, name: true, companyName: true } },
              _count: { select: { enquiries: true } },
            },
            orderBy: { createdAt: "desc" },
          })
        : [];

    const rawReferrals =
      part === "ALL" || part === "REFER"
        ? await prisma.referral.findMany({
            where: { ...marketFilter },
            include: {
              creator: { select: { id: true, name: true, companyName: true } },
              assignee: { select: { id: true, name: true, companyName: true } },
              hops: { orderBy: { createdAt: "asc" } },
            },
            orderBy: { createdAt: "desc" },
          })
        : [];

    const listings = rawListings
      .map((item) => {
        const rank = computeGmbRankScore(
          terms,
          location,
          { ...item, enquiryCount: item._count.enquiries },
          priority
        );
        return {
          ...item,
          _score: rank ? rank.total : -1,
          _rankBreakdown: rank ?? undefined,
        };
      })
      .filter((item) => {
        if (item._score < 0) return false;
        if (sector && item.segment.toLowerCase() !== sector) return false;
        if (area) {
          const areaHaystack = `${item.serviceAreas ?? ""} ${item.address ?? ""} ${item.postalCode ?? ""} ${item.city}`.toLowerCase();
          if (!areaHaystack.includes(area)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (Boolean(b.isFeatured) !== Boolean(a.isFeatured)) {
          return b.isFeatured ? 1 : -1;
        }
        return b._score - a._score;
      });

    const events = rawEvents
      .map((item) => ({
        ...item,
        _score: scoreMatch(terms, location, {
          title: item.title,
          keywords: item.keywords,
          description: item.description,
          city: item.city,
          extra: `${item.category} ${item.venueOrLink} ${item.mode}`,
        }),
      }))
      .filter((item) => item._score >= 0)
      .sort((a, b) => b._score - a._score);

    const resales = rawResales
      .map((item) => ({
        ...item,
        _score: scoreMatch(terms, location, {
          title: item.title,
          keywords: item.keywords,
          description: item.description,
          city: item.city,
          extra: `${item.makerName} ${item.offerType}`,
        }),
      }))
      .filter((item) => item._score >= 0)
      .sort((a, b) => b._score - a._score);

    const referrals = rawReferrals
      .map((item) => ({
        ...item,
        _score: scoreMatch(terms, location, {
          title: item.title,
          keywords: item.keywords,
          description: item.requirement,
          city: item.city,
          extra: `${item.segment} ${item.rewardType}`,
        }),
      }))
      .filter(
        (item) =>
          item._score >= 0 &&
          (!sector || item.segment.toLowerCase() === sector)
      )
      .sort((a, b) => b._score - a._score);

    const directoryBusinesses = rawDirectories
      .map((item) => ({
        ...item,
        _score: scoreMatch(terms, location, {
          title: item.name,
          keywords: `${item.categorySlug} ${item.subCategory ?? ""} ${item.area ?? ""}`,
          description: `${item.address ?? ""} ${item.openingHours ?? ""}`,
          city: item.city,
          extra: `${item.area ?? ""} ${item.subCategory ?? ""} ${item.categorySlug}`,
        }),
      }))
      .filter((item) => {
        if (item._score < 0) return false;
        if (sector) {
          const catSlugNorm = item.categorySlug.replace(/-/g, " ").toLowerCase();
          if (
            item.categorySlug.toLowerCase() !== sector &&
            catSlugNorm !== sector
          ) {
            return false;
          }
        }
        if (area) {
          const areaHaystack = `${item.area ?? ""} ${item.address ?? ""} ${item.city}`.toLowerCase();
          if (!areaHaystack.includes(area)) return false;
        }
        return true;
      })
      .sort((a, b) => b._score - a._score);

    return NextResponse.json({
      listings,
      events,
      resales,
      referrals,
      directoryBusinesses,
      counts: {
        listings: listings.length,
        events: events.length,
        resales: resales.length,
        referrals: referrals.length,
        directoryBusinesses: directoryBusinesses.length,
        total:
          listings.length +
          events.length +
          resales.length +
          referrals.length +
          directoryBusinesses.length,
      },
    });
  } catch (err) {
    console.error("Unified search error:", err);
    return NextResponse.json(
      { error: "Failed to search platform." },
      { status: 500 }
    );
  }
}
