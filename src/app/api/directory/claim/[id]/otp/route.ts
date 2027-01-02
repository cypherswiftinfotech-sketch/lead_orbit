import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendNotificationEmail } from "@/lib/mailer";
import { handoffDirectoryLeadsToListing } from "@/lib/directory-claim";
import { slugifyText } from "@/lib/slugs";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, 2);
  return `${prefix}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

function hashOtp(code: string, directoryId: string, userId: string): string {
  return crypto
    .createHash("sha256")
    .update(`${code}:${directoryId}:${userId}`)
    .digest("hex");
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in or register first to verify via Email OTP." },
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

    if (directory.claimStatus === "CLAIMED") {
      return NextResponse.json(
        { error: "This business has already been claimed by its verified owner." },
        { status: 409 }
      );
    }

    if (!directory.email) {
      return NextResponse.json(
        {
          error:
            "No official email is listed for this business. Please use document verification below.",
        },
        { status: 400 }
      );
    }

    const body = (await req.json()) as { action?: string; code?: string };
    const action = String(body.action ?? "").toUpperCase();

    if (action === "SEND") {
      const code = String(crypto.randomInt(100000, 1000000));
      const otpHash = hashOtp(code, directory.id, user.id);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await prisma.businessClaimOtp.create({
        data: {
          directoryId: directory.id,
          userId: user.id,
          targetEmail: directory.email,
          otpHash,
          expiresAt,
        },
      });

      await sendNotificationEmail({
        to: directory.email,
        eventType: "BUSINESS_CLAIM_OTP",
        subject: `Lead Orbit Verification Code (${code}) for ${directory.name}`,
        text: `Hello ${directory.name} team,\n\nYour 6-digit Lead Orbit business verification OTP is: ${code}\n\nThis code expires in 10 minutes. Enter it on the claim page to instantly verify and activate your business profile.\n\nRequested by: ${user.name} (${user.email})\nIf you did not request this, you can safely ignore this email.`,
      });

      return NextResponse.json({
        sent: true,
        maskedEmail: maskEmail(directory.email),
        expiresInMinutes: 10,
      });
    }

    if (action === "VERIFY") {
      const code = String(body.code ?? "").trim();
      if (!/^\d{6}$/.test(code)) {
        return NextResponse.json(
          { error: "Please enter the 6-digit verification code." },
          { status: 400 }
        );
      }

      const record = await prisma.businessClaimOtp.findFirst({
        where: {
          directoryId: directory.id,
          userId: user.id,
          verifiedAt: null,
        },
        orderBy: { createdAt: "desc" },
      });

      if (!record) {
        return NextResponse.json(
          { error: "No active OTP found. Please request a new code." },
          { status: 400 }
        );
      }

      if (record.expiresAt < new Date()) {
        return NextResponse.json(
          { error: "This OTP has expired. Please request a new code." },
          { status: 400 }
        );
      }

      if (record.attempts >= 5) {
        return NextResponse.json(
          {
            error:
              "Too many incorrect attempts. Please request a fresh OTP code.",
          },
          { status: 429 }
        );
      }

      const expectedHash = hashOtp(code, directory.id, user.id);
      if (record.otpHash !== expectedHash) {
        const nextAttempts = record.attempts + 1;
        await prisma.businessClaimOtp.update({
          where: { id: record.id },
          data: { attempts: nextAttempts },
        });
        return NextResponse.json(
          {
            error: `Invalid OTP code. ${Math.max(0, 5 - nextAttempts)} attempt(s) remaining.`,
          },
          { status: 400 }
        );
      }

      // OTP Verified -> Auto-Approve Claim & Activate Listing Immediately!
      await prisma.businessClaimOtp.update({
        where: { id: record.id },
        data: { verifiedAt: new Date() },
      });

      const category = await prisma.category.findUnique({
        where: { slug: directory.categorySlug },
        select: { name: true },
      });
      const segmentName =
        category?.name ??
        directory.categorySlug
          .replace(/-/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());

      let listingId = directory.convertedListingId;
      if (!listingId) {
        const baseSlug = slugifyText(`${directory.name}-${directory.city}`).slice(
          0,
          60
        );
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
            }${directory.city}. Email-verified business on Lead Orbit.`,
            priceRange: "Contact for quote",
            contactPhone: directory.phone || user.phone || null,
            contactEmail: directory.email,
            website: directory.website || user.website || null,
            isVerified: true,
          },
        });
        listingId = listing.id;
      }

      await prisma.businessClaimRequest.create({
        data: {
          directoryId: directory.id,
          claimantId: user.id,
          claimantRole: "Verified Email Owner",
          verificationMethod: "EMAIL_OTP",
          businessEmail: directory.email,
          businessPhone: directory.phone,
          proofDocType: "Official Business Email OTP",
          status: "APPROVED",
          adminNote: "Auto-approved via 6-digit Business Email OTP.",
          reviewedAt: new Date(),
        },
      });

      await prisma.businessClaimRequest.updateMany({
        where: {
          directoryId: directory.id,
          status: "PENDING",
        },
        data: {
          status: "REJECTED",
          adminNote: "Claimed automatically by verified business email owner.",
          reviewedAt: new Date(),
        },
      });

      await prisma.directoryBusiness.update({
        where: { id: directory.id },
        data: {
          claimStatus: "CLAIMED",
          claimedByUserId: user.id,
          convertedListingId: listingId,
        },
      });

      await prisma.user.update({
        where: { id: user.id },
        data: {
          verificationStatus: "VERIFIED",
          role: user.role === "SEEKER" ? "BOTH" : user.role,
          companyName: user.companyName || directory.name,
        },
      });

      const handedOffCount = listingId
        ? await handoffDirectoryLeadsToListing(directory.id, listingId)
        : 0;

      return NextResponse.json({
        verified: true,
        listingId,
        handedOffCount,
      });
    }

    return NextResponse.json({ error: "Invalid OTP action." }, { status: 400 });
  } catch (err) {
    console.error("Business Claim OTP error:", err);
    return NextResponse.json(
      { error: "Could not process OTP verification." },
      { status: 500 }
    );
  }
}
