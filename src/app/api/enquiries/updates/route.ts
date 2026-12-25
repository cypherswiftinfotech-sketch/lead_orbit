import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendNotificationEmail } from "@/lib/mailer";
import { recordProviderResponseSla } from "@/lib/sla";

const VALID_STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "CLOSED_WON", "CLOSED_LOST"];

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = await req.json();
    const enquiryId = typeof body?.enquiryId === "string" ? body.enquiryId.trim() : "";
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const requestedStatus =
      typeof body?.status === "string" && VALID_STATUSES.includes(body.status.trim())
        ? body.status.trim()
        : null;

    if (!enquiryId || !message) {
      return NextResponse.json(
        { error: "Enquiry ID and update message are required." },
        { status: 400 }
      );
    }

    const enquiry = await prisma.enquiry.findUnique({
      where: { id: enquiryId },
      include: {
        listing: {
          include: {
            owner: { select: { id: true, name: true, email: true } },
          },
        },
        sender: { select: { id: true, name: true, email: true } },
      },
    });

    if (!enquiry) {
      return NextResponse.json({ error: "Service booking not found." }, { status: 404 });
    }

    const isProvider = enquiry.listing.ownerId === user.id;
    const isSeeker = enquiry.senderId === user.id;

    if (!isProvider && !isSeeker) {
      return NextResponse.json(
        { error: "Only the customer or service provider can post progress updates." },
        { status: 403 }
      );
    }

    const authorRole = isProvider ? "PROVIDER" : "SEEKER";
    const statusAfter =
      isProvider && requestedStatus && requestedStatus !== enquiry.status
        ? requestedStatus
        : null;

    if (statusAfter) {
      await prisma.enquiry.update({
        where: { id: enquiry.id },
        data: { status: statusAfter },
      });
    }

    const update = await prisma.enquiryUpdate.create({
      data: {
        enquiryId: enquiry.id,
        authorId: user.id,
        authorName: isProvider ? enquiry.listing.companyName : user.name,
        authorRole,
        statusAfter,
        message,
      },
    });

    if (isProvider) {
      await recordProviderResponseSla(
        enquiry.id,
        enquiry.listingId,
        enquiry.createdAt,
        enquiry.firstResponseMinutes
      );
    }

    // Notify the other party via email
    const recipientEmail = isProvider ? enquiry.senderEmail : enquiry.listing.owner.email;
    const recipientName = isProvider ? enquiry.senderName : enquiry.listing.owner.name;
    const actorLabel = isProvider ? enquiry.listing.companyName : user.name;

    await sendNotificationEmail({
      to: recipientEmail,
      eventType: "SERVICE_PROGRESS_UPDATE",
      subject: `Lead Orbit: New progress update on "${enquiry.listing.title}"`,
      text: `Hi ${recipientName},\n\n${actorLabel} posted a progress update on "${enquiry.listing.title}":\n\n"${message}"${
        statusAfter ? `\nNew Stage: ${statusAfter.replace("_", " ")}` : ""
      }\n\nSign in to your Lead Orbit dashboard to view the full tracker and reply.`,
    });

    return NextResponse.json({ update, statusAfter }, { status: 201 });
  } catch (err) {
    console.error("Create enquiry update error:", err);
    return NextResponse.json(
      { error: "Failed to post progress update." },
      { status: 500 }
    );
  }
}
