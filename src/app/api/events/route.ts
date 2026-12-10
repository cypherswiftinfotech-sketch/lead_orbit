import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { getCountryCurrency } from "@/lib/countries";

export async function GET() {
  await ensureSeeded();
  const events = await prisma.event.findMany({
    include: {
      organizer: { select: { id: true, name: true, companyName: true } },
      _count: { select: { registrations: true } },
    },
    orderBy: { startAt: "asc" },
  });
  return NextResponse.json({ events });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to publish an event." },
        { status: 401 }
      );
    }
    if (user.role === "SEEKER") {
      return NextResponse.json(
        { error: "Only Service Provider accounts can publish events." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const title = String(body.title ?? "").trim();
    const mode = ["ONLINE", "OFFLINE", "HYBRID"].includes(body.mode)
      ? body.mode
      : "OFFLINE";
    const market = String(body.market ?? "IN").trim().toUpperCase() || "IN";
    const city = String(body.city ?? "").trim();
    const venueOrLink = String(body.venueOrLink ?? "").trim();
    const category = String(body.category ?? "").trim();
    const keywords = String(body.keywords ?? "").trim();
    const description = String(body.description ?? "").trim();
    const startAt = body.startAt ? new Date(body.startAt) : null;
    const endAt = body.endAt
      ? new Date(body.endAt)
      : startAt
      ? new Date(startAt.getTime() + 1000 * 60 * 60 * 2)
      : null;
    const capacity = Math.max(1, Number(body.capacity ?? 100));
    const ticketPrice = Math.max(0, Number(body.ticketPrice ?? 0));
    const currency = body.currency
      ? String(body.currency).trim().toUpperCase()
      : getCountryCurrency(market);

    if (
      !title ||
      !city ||
      !venueOrLink ||
      !category ||
      !keywords ||
      !description ||
      !startAt ||
      Number.isNaN(startAt.getTime())
    ) {
      return NextResponse.json(
        { error: "All required event fields and a valid start date are required." },
        { status: 400 }
      );
    }

    const event = await prisma.event.create({
      data: {
        organizerId: user.id,
        title,
        mode,
        market,
        city,
        venueOrLink,
        category,
        keywords,
        description,
        startAt,
        endAt: endAt!,
        capacity,
        ticketPrice,
        currency,
      },
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    console.error("Create event error:", err);
    return NextResponse.json(
      { error: "Failed to create event." },
      { status: 500 }
    );
  }
}
