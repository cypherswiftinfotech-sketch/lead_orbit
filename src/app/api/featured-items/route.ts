import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");
  const current = await getCurrentUser();
  const targetUserId = userId || current?.id;
  if (!targetUserId) {
    return NextResponse.json({ items: [] });
  }
  const items = await prisma.profileFeaturedItem.findMany({
    where: { userId: targetUserId },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const title = String(body.title ?? "").trim();
    const itemType = ["LINK", "CASE_STUDY", "BROCHURE"].includes(body.itemType)
      ? body.itemType
      : "LINK";
    const url = String(body.url ?? "").trim();
    const description = String(body.description ?? "").trim();

    if (!title || !url) {
      return NextResponse.json(
        { error: "Title and URL are required." },
        { status: 400 }
      );
    }

    const item = await prisma.profileFeaturedItem.create({
      data: {
        userId: user.id,
        title,
        itemType,
        url,
        description,
      },
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error("FeaturedItems POST error:", err);
    return NextResponse.json({ error: "Failed to add featured item." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") ?? "";
  if (!id) {
    return NextResponse.json({ error: "Featured item ID required." }, { status: 400 });
  }
  await prisma.profileFeaturedItem.deleteMany({
    where: { id, userId: user.id },
  });
  return NextResponse.json({ ok: true });
}
