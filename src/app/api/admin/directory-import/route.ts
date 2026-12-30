import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { importOsmBusinesses, OSM_CATEGORY_RULES } from "@/lib/osm-directory";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const [total, unclaimed, pending, claimed] = await Promise.all([
    prisma.directoryBusiness.count(),
    prisma.directoryBusiness.count({ where: { claimStatus: "UNCLAIMED" } }),
    prisma.directoryBusiness.count({ where: { claimStatus: "PENDING_CLAIM" } }),
    prisma.directoryBusiness.count({ where: { claimStatus: "CLAIMED" } }),
  ]);

  return NextResponse.json({
    stats: { total, unclaimed, pending, claimed },
    supportedCategories: Object.entries(OSM_CATEGORY_RULES).map(([slug, r]) => ({
      slug,
      label: r.label,
    })),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      categorySlug?: string;
      city?: string;
      market?: string;
      limit?: number;
    };

    const categorySlug = body.categorySlug?.trim() || "cafe";
    const city = body.city?.trim();
    if (!city) {
      return NextResponse.json(
        { error: "City name is required (e.g. Mumbai, Pune, Jabalpur, Austin)." },
        { status: 400 }
      );
    }

    const result = await importOsmBusinesses({
      categorySlug,
      city,
      market: body.market,
      limit: body.limit,
    });

    return NextResponse.json({ result });
  } catch (err) {
    console.error("OSM directory import error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to import businesses from OpenStreetMap.",
      },
      { status: 500 }
    );
  }
}
