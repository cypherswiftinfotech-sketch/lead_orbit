import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { computeProfileCompleteness } from "@/lib/gmb-ranking";
import { generateUniqueListingSlug } from "@/lib/slugs";

export async function GET() {
  await ensureSeeded();
  const listings = await prisma.serviceListing.findMany({
    where: {
      isVerified: true,
      owner: { verificationStatus: "VERIFIED" },
    },
    include: {
      owner: { select: { id: true, name: true, companyName: true } },
      _count: { select: { enquiries: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ listings });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to create a business listing." },
        { status: 401 }
      );
    }
    if (user.role === "SEEKER") {
      return NextResponse.json(
        { error: "Only Service Provider accounts can publish business listings." },
        { status: 403 }
      );
    }
    if (user.verificationStatus !== "VERIFIED" && !user.isAdmin) {
      return NextResponse.json(
        {
          error:
            "Your account must be verified by an administrator before you can publish a service listing. Please complete your Profile & Verification details first.",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const title = String(body.title ?? "").trim();
    const companyName = String(
      body.companyName ?? user.companyName ?? user.name
    ).trim();
    const segment = String(body.segment ?? "").trim();
    const audience = ["B2B", "B2C", "BOTH"].includes(body.audience)
      ? body.audience
      : "BOTH";
    const market = String(body.market ?? "IN").trim().toUpperCase() || "IN";
    const city = String(body.city ?? "").trim();
    const state = body.state ? String(body.state).trim() : null;
    const address = body.address ? String(body.address).trim() : null;
    const postalCode = body.postalCode ? String(body.postalCode).trim() : null;
    const serviceAreas = body.serviceAreas
      ? String(body.serviceAreas).trim()
      : null;
    const businessHours = body.businessHours
      ? String(body.businessHours).trim()
      : null;
    const yearsInBusiness = body.yearsInBusiness
      ? Math.max(0, Number(body.yearsInBusiness))
      : null;
    const keywords = String(body.keywords ?? "").trim();
    const description = String(body.description ?? "").trim();
    const priceRange = String(body.priceRange ?? "").trim();
    const responseTime = String(body.responseTime ?? "Within 2 hours").trim();
    const contactPhone = body.contactPhone
      ? String(body.contactPhone).trim()
      : null;
    const contactEmail = body.contactEmail
      ? String(body.contactEmail).trim()
      : user.email;
    const website = body.website ? String(body.website).trim() : null;
    const imageUrl =
      typeof body.imageUrl === "string" && body.imageUrl.trim().length > 0
        ? body.imageUrl.trim()
        : null;
    const packagesJson =
      typeof body.packagesJson === "string" && body.packagesJson.trim().length > 0
        ? body.packagesJson.trim()
        : null;
    const warrantyBadge =
      typeof body.warrantyBadge === "string" && body.warrantyBadge.trim().length > 0
        ? body.warrantyBadge.trim()
        : null;
    const galleryUrlsJson =
      typeof body.galleryUrlsJson === "string" && body.galleryUrlsJson.trim().length > 0
        ? body.galleryUrlsJson.trim()
        : null;

    if (
      !title ||
      !companyName ||
      !segment ||
      !city ||
      !keywords ||
      !description ||
      !priceRange
    ) {
      return NextResponse.json(
        { error: "All required listing fields must be filled in." },
        { status: 400 }
      );
    }

    const { score: profileScore } = computeProfileCompleteness({
      title,
      companyName,
      segment,
      city,
      state,
      address,
      postalCode,
      serviceAreas,
      businessHours,
      yearsInBusiness,
      contactPhone,
      contactEmail,
      website,
      keywords,
      description,
      priceRange,
      responseTime,
    });

    const slug = await generateUniqueListingSlug(title);
    const listing = await prisma.serviceListing.create({
      data: {
        ownerId: user.id,
        title,
        slug,
        companyName,
        segment,
        audience,
        market,
        city,
        state,
        address,
        postalCode,
        serviceAreas,
        businessHours,
        yearsInBusiness,
        profileScore,
        keywords,
        description,
        priceRange,
        responseTime,
        contactPhone,
        contactEmail,
        website,
        imageUrl,
        packagesJson,
        warrantyBadge,
        galleryUrlsJson,
      },
    });

    return NextResponse.json({ listing }, { status: 201 });
  } catch (err) {
    console.error("Create listing error:", err);
    return NextResponse.json(
      { error: "Failed to create listing." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    }

    const body = await req.json();
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    const imageUrl =
      typeof body?.imageUrl === "string" && body.imageUrl.trim().length > 0
        ? body.imageUrl.trim()
        : null;

    if (!id) {
      return NextResponse.json({ error: "Listing ID is required." }, { status: 400 });
    }

    const existing = await prisma.serviceListing.findUnique({
      where: { id },
      select: { id: true, ownerId: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }
    if (existing.ownerId !== user.id && !user.isAdmin) {
      return NextResponse.json(
        { error: "You can only update your own service listings." },
        { status: 403 }
      );
    }

    const listing = await prisma.serviceListing.update({
      where: { id },
      data: { imageUrl },
    });

    return NextResponse.json({ listing });
  } catch (err) {
    console.error("Update listing image error:", err);
    return NextResponse.json(
      { error: "Failed to update listing image." },
      { status: 500 }
    );
  }
}
