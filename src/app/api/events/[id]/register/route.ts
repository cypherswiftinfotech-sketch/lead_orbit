import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { notifyMany } from "@/lib/mailer";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to register for this event." },
        { status: 401 }
      );
    }

    const { id: eventId } = await context.params;
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        organizer: { select: { email: true, name: true } },
        _count: { select: { registrations: true } },
      },
    });

    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    if (event._count.registrations >= event.capacity) {
      return NextResponse.json(
        { error: "This event has reached full capacity." },
        { status: 409 }
      );
    }

    const existing = await prisma.eventRegistration.findFirst({
      where: { eventId, userId: user.id, status: "CONFIRMED" },
    });
    if (existing) {
      return NextResponse.json({ registration: existing, alreadyRegistered: true });
    }

    const ticketCode = `LO-${event.market}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const registration = await prisma.eventRegistration.create({
      data: {
        eventId,
        userId: user.id,
        attendeeName: user.name,
        attendeeEmail: user.email,
        ticketCode,
        paymentStatus: event.ticketPrice > 0 ? "SIMULATED_PAID" : "FREE",
        status: "CONFIRMED",
      },
    });

    await notifyMany([
      {
        to: user.email,
        eventType: "EVENT_TICKET_CONFIRMED",
        subject: `Lead Orbit Ticket: ${event.title} (${ticketCode})`,
        text: `Hi ${user.name},\n\nYour registration for "${event.title}" is confirmed.\nTicket Code: ${ticketCode}\nMode: ${event.mode}\nVenue/Link: ${event.venueOrLink}`,
      },
      {
        to: event.organizer.email,
        eventType: "EVENT_NEW_ATTENDEE",
        subject: `Lead Orbit: New attendee for ${event.title}`,
        text: `Hi ${event.organizer.name},\n\n${user.name} (${user.email}) registered for "${event.title}". Ticket Code: ${ticketCode}.`,
      },
    ]);

    return NextResponse.json({ registration }, { status: 201 });
  } catch (err) {
    console.error("Event register error:", err);
    return NextResponse.json(
      { error: "Failed to register for event." },
      { status: 500 }
    );
  }
}
