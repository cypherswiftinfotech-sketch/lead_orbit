import { prisma } from "./prisma";
import type { SearchResponse } from "@/types/domain";

export async function loadInitialDiscoveryData(opts?: {
  part?: "LEAD_GEN" | "NETWORKING" | "RESELLING" | "REFER";
  sectorName?: string;
  sectorSlug?: string;
}): Promise<SearchResponse> {
  const part = opts?.part;
  const sectorName = opts?.sectorName;
  const sectorSlug = opts?.sectorSlug;

  const listings =
    !part || part === "LEAD_GEN"
      ? await prisma.serviceListing.findMany({
          where: {
            isVerified: true,
            owner: { verificationStatus: "VERIFIED" },
            ...(sectorName ? { segment: sectorName } : {}),
          },
          include: {
            owner: { select: { id: true, slug: true, name: true, companyName: true } },
            _count: { select: { enquiries: true } },
          },
          orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        })
      : [];

  const events =
    !part || (part === "NETWORKING" && !sectorName)
      ? await prisma.event.findMany({
          include: {
            organizer: { select: { id: true, name: true, companyName: true } },
            _count: { select: { registrations: true } },
          },
          orderBy: { startAt: "asc" },
        })
      : [];

  const resales =
    !part || (part === "RESELLING" && !sectorName)
      ? await prisma.resaleOffer.findMany({
          include: {
            reseller: { select: { id: true, name: true, companyName: true } },
            _count: { select: { enquiries: true } },
          },
          orderBy: { createdAt: "desc" },
        })
      : [];

  const referrals =
    !part || part === "REFER"
      ? await prisma.referral.findMany({
          where: sectorName ? { segment: sectorName } : undefined,
          include: {
            creator: { select: { id: true, name: true, companyName: true } },
            assignee: { select: { id: true, name: true, companyName: true } },
            hops: { orderBy: { createdAt: "asc" } },
          },
          orderBy: { createdAt: "desc" },
        })
      : [];

  const directoryBusinesses =
    !part || part === "LEAD_GEN"
      ? await prisma.directoryBusiness.findMany({
          where: {
            claimStatus: { not: "CLAIMED" },
            ...(sectorSlug ? { categorySlug: sectorSlug } : {}),
          },
          orderBy: { createdAt: "desc" },
          take: 40,
        })
      : [];

  return {
    listings: JSON.parse(JSON.stringify(listings)),
    events: JSON.parse(JSON.stringify(events)),
    resales: JSON.parse(JSON.stringify(resales)),
    referrals: JSON.parse(JSON.stringify(referrals)),
    directoryBusinesses: JSON.parse(JSON.stringify(directoryBusinesses)),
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
  };
}
