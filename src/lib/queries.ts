import { prisma } from "./prisma";
import type { SearchResponse } from "@/types/domain";

export async function loadInitialDiscoveryData(opts?: {
  part?: "LEAD_GEN" | "NETWORKING" | "RESELLING" | "REFER";
  sectorName?: string;
}): Promise<SearchResponse> {
  const part = opts?.part;
  const sectorName = opts?.sectorName;

  const [listings, events, resales, referrals] = await Promise.all([
    !part || part === "LEAD_GEN"
      ? prisma.serviceListing.findMany({
          where: sectorName ? { segment: sectorName } : undefined,
          include: {
            owner: { select: { id: true, name: true, companyName: true } },
            _count: { select: { enquiries: true } },
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    !part || (part === "NETWORKING" && !sectorName)
      ? prisma.event.findMany({
          include: {
            organizer: { select: { id: true, name: true, companyName: true } },
            _count: { select: { registrations: true } },
          },
          orderBy: { startAt: "asc" },
        })
      : Promise.resolve([]),
    !part || (part === "RESELLING" && !sectorName)
      ? prisma.resaleOffer.findMany({
          include: {
            reseller: { select: { id: true, name: true, companyName: true } },
            _count: { select: { enquiries: true } },
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    !part || part === "REFER"
      ? prisma.referral.findMany({
          where: sectorName ? { segment: sectorName } : undefined,
          include: {
            creator: { select: { id: true, name: true, companyName: true } },
            assignee: { select: { id: true, name: true, companyName: true } },
            hops: { orderBy: { createdAt: "asc" } },
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ]);

  return {
    listings: JSON.parse(JSON.stringify(listings)),
    events: JSON.parse(JSON.stringify(events)),
    resales: JSON.parse(JSON.stringify(resales)),
    referrals: JSON.parse(JSON.stringify(referrals)),
    counts: {
      listings: listings.length,
      events: events.length,
      resales: resales.length,
      referrals: referrals.length,
      total: listings.length + events.length + resales.length + referrals.length,
    },
  };
}
