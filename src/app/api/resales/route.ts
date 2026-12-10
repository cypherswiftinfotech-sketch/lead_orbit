import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const resales = await prisma.resaleOffer.findMany({
    include: {
      reseller: { select: { id: true, name: true, companyName: true } },
      _count: { select: { enquiries: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ resales });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to list a resale offer." },
        { status: 401 }
      );
    }
    if (user.role === "SEEKER") {
      return NextResponse.json(
        { error: "Only Service Provider accounts can publish resale offers." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const title = String(body.title ?? "").trim();
    const makerName = String(body.makerName ?? "").trim();
    const offerType = body.offerType === "SERVICE" ? "SERVICE" : "SOFTWARE";
    const audience = ["B2B", "B2C", "BOTH"].includes(body.audience)
      ? body.audience
      : "B2B";
    const market = String(body.market ?? "IN").trim().toUpperCase() || "IN";
    const city = String(body.city ?? "").trim();
    const keywords = String(body.keywords ?? "").trim();
    const description = String(body.description ?? "").trim();
    const priceLabel = String(body.priceLabel ?? "").trim();
    const commissionOrMargin = body.commissionOrMargin
      ? String(body.commissionOrMargin).trim()
      : null;

    if (
      !title ||
      !makerName ||
      !city ||
      !keywords ||
      !description ||
      !priceLabel
    ) {
      return NextResponse.json(
        { error: "All required resale offer fields must be filled in." },
        { status: 400 }
      );
    }

    const offer = await prisma.resaleOffer.create({
      data: {
        resellerId: user.id,
        title,
        makerName,
        offerType,
        audience,
        market,
        city,
        keywords,
        description,
        priceLabel,
        commissionOrMargin,
      },
    });

    return NextResponse.json({ offer }, { status: 201 });
  } catch (err) {
    console.error("Create resale offer error:", err);
    return NextResponse.json(
      { error: "Failed to create resale offer." },
      { status: 500 }
    );
  }
}
