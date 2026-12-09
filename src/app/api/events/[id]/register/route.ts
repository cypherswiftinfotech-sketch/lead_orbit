import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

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
      include: { _count: { select: { registrations: true } } },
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

    return NextResponse.json({ registration }, { status: 201 });
  } catch (err) {
    console.error("Event register error:", err);
    return NextResponse.json(
      { error: "Failed to register for event." },
      { status: 500 }
    );
  }
}
