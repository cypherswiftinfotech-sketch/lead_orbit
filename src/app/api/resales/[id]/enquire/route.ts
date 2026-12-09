import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to request this resale offer." },
        { status: 401 }
      );
    }

    const { id: offerId } = await context.params;
    const body = await req.json();
    const message = String(body.message ?? "").trim();

    if (!message) {
      return NextResponse.json(
        { error: "Please include your requirement or seat count." },
        { status: 400 }
      );
    }

    const offer = await prisma.resaleOffer.findUnique({ where: { id: offerId } });
    if (!offer) {
      return NextResponse.json(
        { error: "Resale offer not found." },
        { status: 404 }
      );
    }

    const enquiry = await prisma.resaleEnquiry.create({
      data: {
        offerId,
        buyerId: user.id,
        buyerName: user.name,
        buyerEmail: user.email,
        message,
        status: "PENDING",
      },
    });

    return NextResponse.json({ enquiry }, { status: 201 });
  } catch (err) {
    console.error("Resale enquiry error:", err);
    return NextResponse.json(
      { error: "Failed to submit resale enquiry." },
      { status: 500 }
    );
  }
}
