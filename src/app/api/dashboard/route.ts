import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const [
    myListings,
    incomingEnquiries,
    outgoingEnquiries,
    organizedEvents,
    myRegistrations,
    myResaleOffers,
    myResaleEnquiries,
    createdReferrals,
    assignedReferrals,
    myReviews,
  ] = await Promise.all([
    prisma.serviceListing.findMany({
      where: { ownerId: user.id },
      include: { _count: { select: { enquiries: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.enquiry.findMany({
      where: { listing: { ownerId: user.id } },
      include: {
        listing: { select: { id: true, title: true } },
        updates: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.enquiry.findMany({
      where: { senderId: user.id },
      include: {
        listing: { select: { id: true, title: true, companyName: true, city: true } },
        updates: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.event.findMany({
      where: { organizerId: user.id },
      include: { _count: { select: { registrations: true } } },
      orderBy: { startAt: "asc" },
    }),
    prisma.eventRegistration.findMany({
      where: { userId: user.id },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            mode: true,
            city: true,
            venueOrLink: true,
            startAt: true,
            ticketPrice: true,
            currency: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.resaleOffer.findMany({
      where: { resellerId: user.id },
      include: {
        enquiries: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.resaleEnquiry.findMany({
      where: { buyerId: user.id },
      include: {
        offer: { select: { id: true, title: true, makerName: true, priceLabel: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.referral.findMany({
      where: { creatorId: user.id },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        hops: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.referral.findMany({
      where: { assigneeId: user.id },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        hops: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.review.findMany({
      where: { userId: user.id },
      select: { listingId: true, rating: true, comment: true },
    }),
  ]);

  return NextResponse.json({
    user,
    myListings,
    incomingEnquiries,
    outgoingEnquiries,
    organizedEvents,
    myRegistrations,
    myResaleOffers,
    myResaleEnquiries,
    createdReferrals,
    assignedReferrals,
    myReviews,
  });
}
