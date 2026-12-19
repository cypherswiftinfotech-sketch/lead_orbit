import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to submit a review." },
      { status: 401 }
    );
  }

  const body = await request.json();
  const listingId = typeof body?.listingId === "string" ? body.listingId.trim() : "";
  const rating = Number(body?.rating);
  const comment = typeof body?.comment === "string" ? body.comment.trim() : "";

  if (!listingId) {
    return NextResponse.json({ error: "Listing ID is required." }, { status: 400 });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json(
      { error: "Rating must be a whole number from 1 to 5." },
      { status: 400 }
    );
  }

  // Only a real user who actually booked this service can review it
  const booking = await prisma.enquiry.findFirst({
    where: {
      listingId,
      senderId: user.id,
    },
    select: { id: true },
  });

  if (!booking) {
    return NextResponse.json(
      { error: "You can only review a service after booking it." },
      { status: 403 }
    );
  }

  // Prevent duplicate reviews from the same user for the same service
  const existing = await prisma.review.findUnique({
    where: {
      listingId_userId: {
        listingId,
        userId: user.id,
      },
    },
    select: { id: true },
  });

  if (existing) {
    return NextResponse.json(
      { error: "You have already reviewed this service." },
      { status: 409 }
    );
  }

  const review = await prisma.review.create({
    data: {
      listingId,
      userId: user.id,
      rating,
      comment,
    },
  });

  const agg = await prisma.review.aggregate({
    where: { listingId },
    _avg: { rating: true },
    _count: { id: true },
  });

  const updatedListing = await prisma.serviceListing.update({
    where: { id: listingId },
    data: {
      rating: Number((agg._avg.rating ?? 0).toFixed(1)),
      reviewCount: agg._count.id,
    },
    select: {
      id: true,
      rating: true,
      reviewCount: true,
    },
  });

  return NextResponse.json({ review, listing: updatedListing }, { status: 201 });
}
