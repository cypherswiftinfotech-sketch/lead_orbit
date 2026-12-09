import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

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

    if (!listingId || !requirement) {
      return NextResponse.json(
        { error: "Listing and requirement details are required." },
        { status: 400 }
      );
    }

    const listing = await prisma.serviceListing.findUnique({
      where: { id: listingId },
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
        budget,
        status: "NEW",
      },
    });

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
    const status = String(body.status ?? "").trim();
    const notes = body.notes !== undefined ? String(body.notes).trim() : undefined;

    const validStatuses = [
      "NEW",
      "CONTACTED",
      "QUALIFIED",
      "CLOSED_WON",
      "CLOSED_LOST",
    ];
    if (!id || !validStatuses.includes(status)) {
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

    const updated = await prisma.enquiry.update({
      where: { id },
      data: { status, ...(notes !== undefined ? { notes } : {}) },
    });

    return NextResponse.json({ enquiry: updated });
  } catch (err) {
    console.error("Update enquiry error:", err);
    return NextResponse.json(
      { error: "Failed to update enquiry." },
      { status: 500 }
    );
  }
}
