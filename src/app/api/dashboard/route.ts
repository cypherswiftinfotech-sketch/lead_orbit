import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    // Run sequentially so we never exhaust Supabase session pooler connections
    const myListings = await prisma.serviceListing.findMany({
      where: { ownerId: user.id },
      include: { _count: { select: { enquiries: true } } },
      orderBy: { createdAt: "desc" },
    });

    const incomingEnquiries = await prisma.enquiry.findMany({
      where: { listing: { ownerId: user.id } },
      include: {
        listing: { select: { id: true, title: true } },
        updates: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    });

    const outgoingEnquiries = await prisma.enquiry.findMany({
      where: { senderId: user.id },
      include: {
        listing: { select: { id: true, slug: true, title: true, companyName: true, city: true } },
        updates: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    });

    const organizedEvents = await prisma.event.findMany({
      where: { organizerId: user.id },
      include: { _count: { select: { registrations: true } } },
      orderBy: { startAt: "asc" },
    });

    const myRegistrations = await prisma.eventRegistration.findMany({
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
    });

    const myResaleOffers = await prisma.resaleOffer.findMany({
      where: { resellerId: user.id },
      include: {
        enquiries: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    });

    const myResaleEnquiries = await prisma.resaleEnquiry.findMany({
      where: { buyerId: user.id },
      include: {
        offer: { select: { id: true, title: true, makerName: true, priceLabel: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const createdReferrals = await prisma.referral.findMany({
      where: { creatorId: user.id },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        hops: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    });

    const assignedReferrals = await prisma.referral.findMany({
      where: { assigneeId: user.id },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        hops: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    });

    const myReviews = await prisma.review.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        listingId: true,
        rating: true,
        comment: true,
        createdAt: true,
        listing: { select: { id: true, slug: true, title: true, companyName: true, city: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const savedServices = await prisma.savedService.findMany({
      where: { userId: user.id },
      include: {
        listing: {
          select: {
            id: true,
            slug: true,
            title: true,
            companyName: true,
            segment: true,
            city: true,
            market: true,
            priceRange: true,
            imageUrl: true,
            rating: true,
            reviewCount: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const favoriteBusinesses = await prisma.favoriteBusiness.findMany({
      where: { userId: user.id },
      include: {
        provider: {
          select: {
            id: true,
            slug: true,
            name: true,
            companyName: true,
            city: true,
            market: true,
            verificationStatus: true,
            _count: { select: { listings: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const notifications = await prisma.notificationLog.findMany({
      where: { toEmail: user.email },
      orderBy: { createdAt: "desc" },
      take: 25,
    });

    const savedAddresses = await prisma.savedAddress.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });

    const featuredItems = await prisma.profileFeaturedItem.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    const profileViews = await prisma.profileViewLog.findMany({
      where: { providerId: user.id },
      orderBy: { createdAt: "desc" },
      take: 40,
    });

    const endorsementsReceived = await prisma.partnerEndorsement.findMany({
      where: { toProviderId: user.id },
      include: {
        fromUser: {
          select: {
            id: true,
            slug: true,
            name: true,
            companyName: true,
            city: true,
            verificationStatus: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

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
      savedServices,
      favoriteBusinesses,
      notifications,
      savedAddresses,
      featuredItems,
      profileViews,
      endorsementsReceived,
    });
  } catch (err) {
    console.error("Dashboard GET error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not load dashboard data." },
      { status: 500 }
    );
  }
}
