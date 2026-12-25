import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { notifyMany, sendNotificationEmail } from "@/lib/mailer";
import { recordProviderResponseSla } from "@/lib/sla";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to send an enquiry." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const listingId = String(body.listingId ?? "").trim();
    const requirement = String(body.requirement ?? "").trim();
    const senderPhone = body.senderPhone ? String(body.senderPhone).trim() : null;
    const budget = body.budget ? String(body.budget).trim() : null;
    const enquiryType = ["ENQUIRY", "APPOINTMENT", "CALL_REQUEST"].includes(
      body.enquiryType
    )
      ? body.enquiryType
      : "ENQUIRY";
    const preferredDate = body.preferredDate
      ? String(body.preferredDate).trim()
      : null;
    const preferredSlot = body.preferredSlot
      ? String(body.preferredSlot).trim()
      : null;
    const serviceAddress = body.serviceAddress
      ? String(body.serviceAddress).trim()
      : null;

    if (!listingId || !requirement) {
      return NextResponse.json(
        { error: "Listing and requirement details are required." },
        { status: 400 }
      );
    }

    const listing = await prisma.serviceListing.findUnique({
      where: { id: listingId },
      include: { owner: { select: { email: true, name: true } } },
    });
    if (!listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }

    const enquiry = await prisma.enquiry.create({
      data: {
        listingId,
        senderId: user.id,
        senderName: user.name,
        senderEmail: user.email,
        senderPhone,
        requirement,
        enquiryType,
        preferredDate,
        preferredSlot,
        serviceAddress,
        budget,
        status: "NEW",
      },
    });

    const typeLabel =
      enquiryType === "APPOINTMENT"
        ? "Appointment Booking"
        : enquiryType === "CALL_REQUEST"
        ? "Callback Request"
        : "Service Enquiry";

    const notifications = [
      {
        to: user.email,
        eventType: `BOOKING_${enquiryType}`,
        subject: `Lead Orbit: Your ${typeLabel} for ${listing.companyName}`,
        text: `Hi ${user.name},\n\nYour ${typeLabel.toLowerCase()} for "${listing.title}" (${listing.companyName}) has been submitted.\n${
          preferredDate ? `Preferred Date/Time: ${preferredDate}\n` : ""
        }Requirement: ${requirement}\n\nYou can track updates in your Lead Orbit profile.`,
      },
      {
        to: listing.owner.email,
        eventType: `PROVIDER_LEAD_${enquiryType}`,
        subject: `Lead Orbit: New ${typeLabel} from ${user.name}`,
        text: `Hi ${listing.owner.name},\n\nYou received a new ${typeLabel.toLowerCase()} for "${listing.title}".\nCustomer: ${user.name} (${user.email})\n${
          senderPhone ? `Phone: ${senderPhone}\n` : ""
        }${preferredDate ? `Preferred Date/Time: ${preferredDate}\n` : ""}${
          budget ? `Budget: ${budget}\n` : ""
        }Requirement: ${requirement}\n\nManage this lead in your Provider Dashboard.`,
      },
    ];

    if (
      listing.contactEmail &&
      listing.contactEmail.toLowerCase() !== listing.owner.email.toLowerCase()
    ) {
      notifications.push({
        to: listing.contactEmail,
        eventType: `PROVIDER_LEAD_${enquiryType}`,
        subject: `Lead Orbit: New ${typeLabel} from ${user.name}`,
        text: notifications[1].text,
      });
    }

    await notifyMany(notifications);

    return NextResponse.json({ enquiry }, { status: 201 });
  } catch (err) {
    console.error("Create enquiry error:", err);
    return NextResponse.json(
      { error: "Failed to send enquiry." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await req.json();
    const id = String(body.id ?? "").trim();
    const status = body.status !== undefined ? String(body.status).trim() : undefined;
    const notes = body.notes !== undefined ? String(body.notes).trim() : undefined;
    const providerTags =
      body.providerTags !== undefined ? String(body.providerTags).trim() : undefined;

    const validStatuses = [
      "NEW",
      "CONTACTED",
      "QUALIFIED",
      "CLOSED_WON",
      "CLOSED_LOST",
    ];
    if (!id || (status !== undefined && !validStatuses.includes(status))) {
      return NextResponse.json(
        { error: "Valid enquiry ID and status are required." },
        { status: 400 }
      );
    }

    const existing = await prisma.enquiry.findUnique({
      where: { id },
      include: { listing: true },
    });

    if (!existing || existing.listing.ownerId !== user.id) {
      return NextResponse.json(
        { error: "Only the listing provider can update this enquiry." },
        { status: 403 }
      );
    }

    const nextStatus = status ?? existing.status;
    const updated = await prisma.enquiry.update({
      where: { id },
      data: {
        status: nextStatus,
        ...(notes !== undefined ? { notes } : {}),
        ...(providerTags !== undefined ? { providerTags } : {}),
      },
    });

    await recordProviderResponseSla(
      existing.id,
      existing.listingId,
      existing.createdAt,
      existing.firstResponseMinutes
    );

    if (nextStatus !== existing.status) {
      await prisma.enquiryUpdate.create({
        data: {
          enquiryId: id,
          authorId: user.id,
          authorName: existing.listing.companyName,
          authorRole: "PROVIDER",
          statusAfter: nextStatus,
          message: `Moved service stage to ${nextStatus.replace("_", " ")}`,
        },
      });

      await sendNotificationEmail({
        to: existing.senderEmail,
        eventType: "BOOKING_STATUS_UPDATED",
        subject: `Lead Orbit: Status updated to ${nextStatus.replace("_", " ")}`,
        text: `Hi ${existing.senderName},\n\n${existing.listing.companyName} updated your request for "${existing.listing.title}" to: ${nextStatus.replace("_", " ")}.`,
      });
    }

    return NextResponse.json({ enquiry: updated });
  } catch (err) {
    console.error("Update enquiry error:", err);
    return NextResponse.json(
      { error: "Failed to update enquiry." },
      { status: 500 }
    );
  }
}
