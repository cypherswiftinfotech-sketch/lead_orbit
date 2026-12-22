import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({
      savedListingIds: [],
      favoriteProviderIds: [],
    });
  }

  const [saved, favorites] = await Promise.all([
    prisma.savedService.findMany({
      where: { userId: user.id },
      select: { listingId: true },
    }),
    prisma.favoriteBusiness.findMany({
      where: { userId: user.id },
      select: { providerId: true },
    }),
  ]);

  return NextResponse.json({
    savedListingIds: saved.map((s) => s.listingId),
    favoriteProviderIds: favorites.map((f) => f.providerId),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const type = String(body.type ?? "");

    if (type === "SAVED_SERVICE") {
      const listingId = String(body.listingId ?? "").trim();
      if (!listingId) {
        return NextResponse.json({ error: "Listing ID is required." }, { status: 400 });
      }
      const existing = await prisma.savedService.findUnique({
        where: { userId_listingId: { userId: user.id, listingId } },
      });
      if (existing) {
        await prisma.savedService.delete({ where: { id: existing.id } });
        return NextResponse.json({ active: false });
      }
      await prisma.savedService.create({
        data: { userId: user.id, listingId },
      });
      return NextResponse.json({ active: true });
    }

    if (type === "FAVORITE_BUSINESS") {
      const providerId = String(body.providerId ?? "").trim();
      if (!providerId) {
        return NextResponse.json({ error: "Provider ID is required." }, { status: 400 });
      }
      const existing = await prisma.favoriteBusiness.findUnique({
        where: { userId_providerId: { userId: user.id, providerId } },
      });
      if (existing) {
        await prisma.favoriteBusiness.delete({ where: { id: existing.id } });
        return NextResponse.json({ active: false });
      }
      await prisma.favoriteBusiness.create({
        data: { userId: user.id, providerId },
      });
      return NextResponse.json({ active: true });
    }

    return NextResponse.json({ error: "Invalid bookmark type." }, { status: 400 });
  } catch (err) {
    console.error("Bookmarks POST error:", err);
    return NextResponse.json({ error: "Failed to update bookmark." }, { status: 500 });
  }
}
