import { prisma } from "@/lib/prisma";

/**
 * Converts any WAITING_FOR_CLAIM DirectoryLead records for a claimed DirectoryBusiness
 * into native Enquiry records on its converted ServiceListing so the provider sees them
 * immediately in their Dashboard.
 */
export async function handoffDirectoryLeadsToListing(
  directoryId: string,
  listingId: string
): Promise<number> {
  const waitingLeads = await prisma.directoryLead.findMany({
    where: {
      directoryId,
      status: "WAITING_FOR_CLAIM",
    },
    orderBy: { createdAt: "asc" },
  });

  if (waitingLeads.length === 0) return 0;

  let handedOff = 0;
  for (const lead of waitingLeads) {
    const enquiry = await prisma.enquiry.create({
      data: {
        listingId,
        senderId: lead.senderId,
        senderName: lead.senderName,
        senderEmail: lead.senderEmail,
        senderPhone: lead.senderPhone,
        requirement: lead.requirement,
        enquiryType: "ENQUIRY",
        preferredDate: lead.preferredDate,
        budget: lead.budget,
        status: "NEW",
      },
    });

    await prisma.directoryLead.update({
      where: { id: lead.id },
      data: {
        status: "HANDED_OFF",
        handedOffEnquiryId: enquiry.id,
      },
    });
    handedOff++;
  }

  return handedOff;
}

/**
 * When Admin verifies a user's KYC, promote any PENDING_CLAIM DirectoryBusiness
 * owned by that user to CLAIMED and hand off all waiting leads to their listing.
 */
export async function promotePendingClaimsForVerifiedUser(
  userId: string
): Promise<number> {
  const pendingClaims = await prisma.directoryBusiness.findMany({
    where: {
      claimedByUserId: userId,
      claimStatus: "PENDING_CLAIM",
    },
  });

  let totalHandedOff = 0;
  for (const dir of pendingClaims) {
    await prisma.directoryBusiness.update({
      where: { id: dir.id },
      data: { claimStatus: "CLAIMED" },
    });
    if (dir.convertedListingId) {
      totalHandedOff += await handoffDirectoryLeadsToListing(
        dir.id,
        dir.convertedListingId
      );
    }
  }
  return totalHandedOff;
}
