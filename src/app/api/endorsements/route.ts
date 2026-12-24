import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const providerId = searchParams.get("providerId");
  if (!providerId) {
    return NextResponse.json({ endorsements: [] });
  }
  const endorsements = await prisma.partnerEndorsement.findMany({
    where: { toProviderId: providerId },
    include: {
      fromUser: {
        select: {
          id: true,
          slug: true,
          name: true,
          companyName: true,
          city: true,
          verificationStatus: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ endorsements });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const toProviderId = String(body.toProviderId ?? "").trim();
    const relationship =
      String(body.relationship ?? "Business Partner").trim() || "Business Partner";
    const message = String(body.message ?? "").trim();

    if (!toProviderId || !message) {
      return NextResponse.json(
        { error: "Provider ID and endorsement message are required." },
        { status: 400 }
      );
    }
    if (toProviderId === user.id) {
      return NextResponse.json(
        { error: "You cannot endorse your own profile." },
        { status: 400 }
      );
    }

    const endorsement = await prisma.partnerEndorsement.upsert({
      where: {
        fromUserId_toProviderId: {
          fromUserId: user.id,
          toProviderId,
        },
      },
      update: { relationship, message },
      create: {
        fromUserId: user.id,
        toProviderId,
        relationship,
        message,
      },
      include: {
        fromUser: {
          select: {
            id: true,
            slug: true,
            name: true,
            companyName: true,
            city: true,
            verificationStatus: true,
          },
        },
      },
    });
    return NextResponse.json({ endorsement }, { status: 201 });
  } catch (err) {
    console.error("Endorsements POST error:", err);
    return NextResponse.json({ error: "Failed to save endorsement." }, { status: 500 });
  }
}
