import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getAllCategories } from "@/lib/categories";
import { sendNotificationEmail } from "@/lib/mailer";
import { promotePendingClaimsForVerifiedUser } from "@/lib/directory-claim";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
    if (!user.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      );
    }

    // Run sequentially so we never exhaust Supabase session pooler connections
    const users = await prisma.user.findMany({
      select: {
        id: true,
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
        verificationDocType: true,
        verificationDocUrl: true,
        verificationStatus: true,
        verificationNote: true,
        createdAt: true,
        _count: {
          select: {
            listings: true,
            sentEnquiries: true,
            organizedEvents: true,
            eventRegistrations: true,
            resaleOffers: true,
            createdReferrals: true,
            assignedReferrals: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const listings = await prisma.serviceListing.findMany({
      include: {
        owner: { select: { id: true, name: true, email: true, companyName: true } },
        _count: { select: { enquiries: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const enquiries = await prisma.enquiry.findMany({
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            companyName: true,
            city: true,
            market: true,
          },
        },
        sender: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const events = await prisma.event.findMany({
      include: {
        organizer: { select: { id: true, name: true, email: true, companyName: true } },
        _count: { select: { registrations: true } },
      },
      orderBy: { startAt: "asc" },
    });

    const registrations = await prisma.eventRegistration.findMany({
      include: {
        event: {
          select: {
            id: true,
            title: true,
            mode: true,
            city: true,
            ticketPrice: true,
            currency: true,
          },
        },
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const resales = await prisma.resaleOffer.findMany({
      include: {
        reseller: { select: { id: true, name: true, email: true, companyName: true } },
        _count: { select: { enquiries: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const resaleEnquiries = await prisma.resaleEnquiry.findMany({
      include: {
        offer: {
          select: { id: true, title: true, makerName: true, priceLabel: true },
        },
        buyer: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const referrals = await prisma.referral.findMany({
      include: {
        creator: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
        hops: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    });

    const notifications = await prisma.notificationLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const socialSettings = await prisma.siteSettings.findUnique({
      where: { id: "default" },
    });

    const categories = await getAllCategories();

    return NextResponse.json({
      users,
      listings,
      enquiries,
      events,
      registrations,
      resales,
      resaleEnquiries,
      referrals,
      notifications,
      socialSettings,
      categories,
    });
  } catch (err) {
    console.error("Admin GET error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load admin data." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const kind = String(body.kind ?? "");
    const id = String(body.id ?? "");

    if (kind === "VERIFY_USER") {
      const verificationStatus = String(body.verificationStatus ?? "VERIFIED").toUpperCase();
      const verificationNote =
        typeof body.verificationNote === "string" ? body.verificationNote.trim() || null : null;
      if (!["VERIFIED", "REJECTED", "PENDING", "UNVERIFIED"].includes(verificationStatus)) {
        return NextResponse.json({ error: "Invalid verification status." }, { status: 400 });
      }
      const targetUser = await prisma.user.findUnique({ where: { id } });
      if (!targetUser) {
        return NextResponse.json({ error: "User not found." }, { status: 404 });
      }
      const updatedUser = await prisma.user.update({
        where: { id },
        data: { verificationStatus, verificationNote },
      });
      if (verificationStatus === "VERIFIED" || verificationStatus === "REJECTED") {
        await prisma.serviceListing.updateMany({
          where: { ownerId: id },
          data: { isVerified: verificationStatus === "VERIFIED" },
        });
        if (verificationStatus === "VERIFIED") {
          await promotePendingClaimsForVerifiedUser(id);
        }
        await sendNotificationEmail({
          to: targetUser.email,
          eventType: `ACCOUNT_${verificationStatus}`,
          subject:
            verificationStatus === "VERIFIED"
              ? "Lead Orbit: Your account is now Verified ✓"
              : "Lead Orbit: Action needed on your verification",
          text:
            verificationStatus === "VERIFIED"
              ? `Hi ${targetUser.name},\n\nGreat news! Your Lead Orbit account and background verification have been approved by our admin team. Your account and listings now carry the Verified badge.`
              : `Hi ${targetUser.name},\n\nYour verification submission could not be approved.${
                  verificationNote ? `\nAdmin Note: ${verificationNote}` : ""
                }\n\nPlease update your details or upload a clearer document from your Profile in the Dashboard.`,
        });
      }
      return NextResponse.json({ user: updatedUser });
    }

    if (kind === "TOGGLE_VERIFIED") {
      const listing = await prisma.serviceListing.findUnique({ where: { id } });
      if (!listing) {
        return NextResponse.json({ error: "Listing not found." }, { status: 404 });
      }
      const updated = await prisma.serviceListing.update({
        where: { id },
        data: { isVerified: !listing.isVerified },
      });
      return NextResponse.json({ listing: updated });
    }

    if (kind === "TOGGLE_FEATURED") {
      const listing = await prisma.serviceListing.findUnique({ where: { id } });
      if (!listing) {
        return NextResponse.json({ error: "Listing not found." }, { status: 404 });
      }
      const updated = await prisma.serviceListing.update({
        where: { id },
        data: { isFeatured: !listing.isFeatured },
      });
      return NextResponse.json({ listing: updated });
    }

    if (kind === "ENQUIRY_STATUS") {
      const updated = await prisma.enquiry.update({
        where: { id },
        data: { status: String(body.status) },
      });
      return NextResponse.json({ enquiry: updated });
    }

    if (kind === "REFERRAL_STATUS") {
      const updated = await prisma.referral.update({
        where: { id },
        data: { status: String(body.status) },
      });
      return NextResponse.json({ referral: updated });
    }

    return NextResponse.json({ error: "Invalid admin action." }, { status: 400 });
  } catch (err) {
    console.error("Admin PATCH error:", err);
    return NextResponse.json({ error: "Admin update failed." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const kind = String(body.kind ?? "");
    const id = String(body.id ?? "");

    if (!id) {
      return NextResponse.json({ error: "Record ID is required." }, { status: 400 });
    }

    if (kind === "USER") {
      if (id === user.id) {
        return NextResponse.json(
          { error: "You cannot delete your own active admin account." },
          { status: 400 }
        );
      }
      await prisma.user.delete({ where: { id } });
      return NextResponse.json({ ok: true });
    }

    if (kind === "LISTING") {
      await prisma.serviceListing.delete({ where: { id } });
      return NextResponse.json({ ok: true });
    }

    if (kind === "ENQUIRY") {
      await prisma.enquiry.delete({ where: { id } });
      return NextResponse.json({ ok: true });
    }

    if (kind === "EVENT") {
      await prisma.event.delete({ where: { id } });
      return NextResponse.json({ ok: true });
    }

    if (kind === "REGISTRATION") {
      await prisma.eventRegistration.delete({ where: { id } });
      return NextResponse.json({ ok: true });
    }

    if (kind === "RESALE") {
      await prisma.resaleOffer.delete({ where: { id } });
      return NextResponse.json({ ok: true });
    }

    if (kind === "RESALE_ENQUIRY") {
      await prisma.resaleEnquiry.delete({ where: { id } });
      return NextResponse.json({ ok: true });
    }

    if (kind === "REFERRAL") {
      await prisma.referral.delete({ where: { id } });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Invalid delete kind." }, { status: 400 });
  } catch (err) {
    console.error("Admin DELETE error:", err);
    return NextResponse.json({ error: "Admin delete failed." }, { status: 500 });
  }
}
