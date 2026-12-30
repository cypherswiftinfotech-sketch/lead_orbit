import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handoffDirectoryLeadsToListing } from "@/lib/directory-claim";
import { slugifyText } from "@/lib/slugs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const directory = await prisma.directoryBusiness.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          leads: { where: { status: "WAITING_FOR_CLAIM" } },
        },
      },
    },
  });

  if (!directory) {
    return NextResponse.json(
      { error: "Directory business not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    directory,
    waitingLeadsCount: directory._count.leads,
  });
}

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in or register to claim this business." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const directory = await prisma.directoryBusiness.findUnique({
      where: { id },
    });

    if (!directory) {
      return NextResponse.json(
        { error: "Directory business not found." },
        { status: 404 }
      );
    }

    if (
      directory.claimStatus === "CLAIMED" &&
      directory.claimedByUserId &&
      directory.claimedByUserId !== user.id
    ) {
      return NextResponse.json(
        { error: "This business has already been claimed by its verified owner." },
        { status: 409 }
      );
    }

    const category = await prisma.category.findUnique({
      where: { slug: directory.categorySlug },
      select: { name: true },
    });
    const segmentName =
      category?.name ??
      directory.categorySlug
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

    const isUserVerified = user.verificationStatus === "VERIFIED";

    let listingId = directory.convertedListingId;
    if (!listingId) {
      const baseSlug = slugifyText(`${directory.name}-${directory.city}`).slice(0, 60);
      const listing = await prisma.serviceListing.create({
        data: {
          ownerId: user.id,
          title: directory.name,
          slug: `${baseSlug}-${Date.now().toString(36)}`,
          companyName: directory.name,
          segment: segmentName,
          audience: directory.audience || "B2C",
          market: directory.market || "IN",
          city: directory.city,
          address: directory.address,
          serviceAreas: directory.area,
          businessHours: directory.openingHours,
          keywords: `${directory.categorySlug}, ${directory.subCategory ?? ""}, ${directory.city}, ${directory.area ?? ""}`,
          description: `${directory.subCategory || segmentName} serving ${
            directory.area ? `${directory.area}, ` : ""
          }${directory.city}. Claimed and managed on Lead Orbit.`,
          priceRange: "Contact for quote",
          contactPhone: directory.phone || user.phone || null,
          contactEmail: directory.email || user.email,
          website: directory.website || user.website || null,
          isVerified: isUserVerified,
        },
      });
      listingId = listing.id;
    }

    const nextClaimStatus = isUserVerified ? "CLAIMED" : "PENDING_CLAIM";

    const updatedDirectory = await prisma.directoryBusiness.update({
      where: { id: directory.id },
      data: {
        claimStatus: nextClaimStatus,
        claimedByUserId: user.id,
        convertedListingId: listingId,
      },
    });

    // Update user role to PROVIDER/BOTH if they were only SEEKER
    if (user.role === "SEEKER") {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          role: "BOTH",
          companyName: user.companyName || directory.name,
        },
      });
    }

    let handedOffCount = 0;
    if (isUserVerified && listingId) {
      handedOffCount = await handoffDirectoryLeadsToListing(
        directory.id,
        listingId
      );
    }

    return NextResponse.json({
      directory: updatedDirectory,
      listingId,
      isUserVerified,
      handedOffCount,
    });
  } catch (err) {
    console.error("Claim business error:", err);
    return NextResponse.json(
      { error: "Could not complete business claim." },
      { status: 500 }
    );
  }
}
