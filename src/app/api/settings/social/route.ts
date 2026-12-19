import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const settings = await prisma.siteSettings.findUnique({
      where: { id: "default" },
    });
    return NextResponse.json({
      settings: settings ?? {
        id: "default",
        facebookUrl: null,
        instagramUrl: null,
        twitterUrl: null,
        linkedinUrl: null,
        youtubeUrl: null,
      },
    });
  } catch (err) {
    console.error("Get social settings error:", err);
    return NextResponse.json({
      settings: {
        id: "default",
        facebookUrl: null,
        instagramUrl: null,
        twitterUrl: null,
        linkedinUrl: null,
        youtubeUrl: null,
      },
    });
  }
}

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const clean = (val: unknown) => {
      const s = String(val ?? "").trim();
      return s.length > 0 ? s : null;
    };

    const settings = await prisma.siteSettings.upsert({
      where: { id: "default" },
      update: {
        facebookUrl: clean(body.facebookUrl),
        instagramUrl: clean(body.instagramUrl),
        twitterUrl: clean(body.twitterUrl),
        linkedinUrl: clean(body.linkedinUrl),
        youtubeUrl: clean(body.youtubeUrl),
      },
      create: {
        id: "default",
        facebookUrl: clean(body.facebookUrl),
        instagramUrl: clean(body.instagramUrl),
        twitterUrl: clean(body.twitterUrl),
        linkedinUrl: clean(body.linkedinUrl),
        youtubeUrl: clean(body.youtubeUrl),
      },
    });

    return NextResponse.json({ settings });
  } catch (err) {
    console.error("Update social settings error:", err);
    return NextResponse.json(
      { error: "Failed to save social links." },
      { status: 500 }
    );
  }
}
