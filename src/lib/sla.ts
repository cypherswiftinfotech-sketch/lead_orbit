import { prisma } from "./prisma";

export function formatSlaLabel(avgMinutes: number): string {
  if (avgMinutes <= 30) return "Within 30 mins";
  if (avgMinutes <= 60) return "Within 1 hour";
  if (avgMinutes <= 180) return "Within 3 hours";
  if (avgMinutes <= 720) return "Same day";
  return "Within 24 hours";
}

/**
 * Records the provider's first response SLA in minutes on an Enquiry
 * and recalculates the parent ServiceListing's average response SLA.
 */
export async function recordProviderResponseSla(
  enquiryId: string,
  listingId: string,
  enquiryCreatedAt: Date,
  existingFirstResponseMinutes: number | null
): Promise<void> {
  if (existingFirstResponseMinutes === null) {
    const diffMinutes = Math.max(
      1,
      Math.round((Date.now() - enquiryCreatedAt.getTime()) / 60000)
    );
    await prisma.enquiry.update({
      where: { id: enquiryId },
      data: { firstResponseMinutes: diffMinutes },
    });
  }

  const agg = await prisma.enquiry.aggregate({
    where: {
      listingId,
      firstResponseMinutes: { not: null },
    },
    _avg: { firstResponseMinutes: true },
  });

  const avg = agg._avg.firstResponseMinutes;
  if (typeof avg === "number" && Number.isFinite(avg)) {
    const rounded = Math.max(1, Math.round(avg));
    await prisma.serviceListing.update({
      where: { id: listingId },
      data: {
        avgResponseMinutes: rounded,
        responseTime: formatSlaLabel(rounded),
      },
    });
  }
}
