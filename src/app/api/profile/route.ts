import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendNotificationEmail } from "@/lib/mailer";
import { generateUniqueUserSlug } from "@/lib/slugs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return NextResponse.json({ user });
}

export async function PUT(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = await req.json();
    const name = typeof body?.name === "string" && body.name.trim() ? body.name.trim() : user.name;
    const companyName =
      typeof body?.companyName === "string" ? body.companyName.trim() || null : user.companyName;
    const market =
      typeof body?.market === "string" && body.market.trim()
        ? body.market.trim().toUpperCase()
        : user.market;
    const city = typeof body?.city === "string" && body.city.trim() ? body.city.trim() : user.city;
    const phone = typeof body?.phone === "string" ? body.phone.trim() || null : null;
    const address = typeof body?.address === "string" ? body.address.trim() || null : null;
    const bio = typeof body?.bio === "string" ? body.bio.trim() || null : null;
    const avatarUrl =
      typeof body?.avatarUrl === "string" ? body.avatarUrl.trim() || null : user.avatarUrl;
    const headline =
      typeof body?.headline === "string" ? body.headline.trim() || null : user.headline;
    const website =
      typeof body?.website === "string" ? body.website.trim() || null : user.website;
    const showPhonePublic =
      typeof body?.showPhonePublic === "boolean" ? body.showPhonePublic : user.showPhonePublic;
    const showEmailPublic =
      typeof body?.showEmailPublic === "boolean" ? body.showEmailPublic : user.showEmailPublic;
    const isPublicProfileActive =
      typeof body?.isPublicProfileActive === "boolean"
        ? body.isPublicProfileActive
        : user.isPublicProfileActive;
    const requestedSlug =
      typeof body?.slug === "string" && body.slug.trim() ? body.slug.trim() : null;
    const verificationDocType =
      typeof body?.verificationDocType === "string"
        ? body.verificationDocType.trim() || null
        : null;
    const verificationDocUrl =
      typeof body?.verificationDocUrl === "string"
        ? body.verificationDocUrl.trim() || null
        : null;

    const docChanged =
      Boolean(verificationDocUrl) && verificationDocUrl !== user.verificationDocUrl;
    const nextVerificationStatus =
      verificationDocUrl &&
      (docChanged ||
        user.verificationStatus === "UNVERIFIED" ||
        user.verificationStatus === "REJECTED")
        ? "PENDING"
        : user.verificationStatus;

    const nextSlug = requestedSlug
      ? await generateUniqueUserSlug(requestedSlug, user.id)
      : !user.slug || companyName !== user.companyName || name !== user.name
        ? await generateUniqueUserSlug(companyName || name, user.id)
        : user.slug;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name,
        slug: nextSlug,
        companyName,
        market,
        city,
        phone,
        address,
        bio,
        avatarUrl,
        headline,
        website,
        showPhonePublic,
        showEmailPublic,
        isPublicProfileActive,
        verificationDocType,
        verificationDocUrl,
        verificationStatus: nextVerificationStatus,
        ...(docChanged ? { verificationNote: null } : {}),
      },
      select: {
        id: true,
        slug: true,
        name: true,
        email: true,
        companyName: true,
        role: true,
        isAdmin: true,
        market: true,
        city: true,
        phone: true,
        address: true,
        bio: true,
        avatarUrl: true,
        headline: true,
        website: true,
        showPhonePublic: true,
        showEmailPublic: true,
        isPublicProfileActive: true,
        verificationDocType: true,
        verificationDocUrl: true,
        verificationStatus: true,
        verificationNote: true,
      },
    });

    if (nextVerificationStatus === "PENDING" && docChanged) {
      await sendNotificationEmail({
        to: user.email,
        eventType: "KYC_SUBMITTED",
        subject: "Lead Orbit: Verification documents received",
        text: `Hi ${updated.name},\n\nWe received your verification details (${updated.verificationDocType ?? "ID / Business Document"}). Our Admin team will review your background verification shortly and notify you once your account is verified.`,
      });
    }

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Update profile error:", err);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
