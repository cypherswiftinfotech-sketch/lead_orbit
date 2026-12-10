import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { notifyMany } from "@/lib/mailer";

export async function GET() {
  await ensureSeeded();
  const referrals = await prisma.referral.findMany({
    include: {
      creator: { select: { id: true, name: true, companyName: true } },
      assignee: { select: { id: true, name: true, companyName: true } },
      hops: {
        include: {
          fromUser: { select: { id: true, name: true } },
          toUser: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ referrals });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to post or refer a requirement." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const title = String(body.title ?? "").trim();
    const requirement = String(body.requirement ?? "").trim();
    const segment = String(body.segment ?? "").trim();
    const market = String(body.market ?? "IN").trim().toUpperCase() || "IN";
    const city = String(body.city ?? "").trim();
    const keywords = String(body.keywords ?? "").trim();
    const rewardType = ["CREDIT", "COMMISSION", "CUSTOM"].includes(body.rewardType)
      ? body.rewardType
      : "COMMISSION";
    const rewardValue = String(body.rewardValue ?? "").trim();
    const initialRecipientEmail = body.recipientEmail
      ? String(body.recipientEmail).trim().toLowerCase()
      : "";
    const initialRecipientName = body.recipientName
      ? String(body.recipientName).trim()
      : "";

    if (!title || !requirement || !segment || !city || !keywords || !rewardValue) {
      return NextResponse.json(
        { error: "All required referral fields must be filled in." },
        { status: 400 }
      );
    }

    let assigneeId: string | null = null;
    if (initialRecipientEmail) {
      const matched = await prisma.user.findUnique({
        where: { email: initialRecipientEmail },
        select: { id: true },
      });
      if (matched) assigneeId = matched.id;
    }

    const referral = await prisma.referral.create({
      data: {
        title,
        requirement,
        segment,
        market,
        city,
        keywords,
        creatorId: user.id,
        assigneeId,
        rewardType,
        rewardValue,
        status: initialRecipientEmail ? "PASSED_ON" : "OPEN",
        ...(initialRecipientEmail
          ? {
              hops: {
                create: {
                  fromUserId: user.id,
                  toUserId: assigneeId,
                  toName: initialRecipientName || initialRecipientEmail,
                  toEmail: initialRecipientEmail,
                  note: "Initial referral sent",
                },
              },
            }
          : {}),
      },
      include: {
        hops: true,
      },
    });

    const notifications = [
      {
        to: user.email,
        eventType: "REFERRAL_CREATED",
        subject: `Lead Orbit: Referral posted — ${title}`,
        text: `Hi ${user.name},\n\nYour referral "${title}" (${segment}, Reward: ${rewardValue}) is now tracked on Lead Orbit.`,
      },
    ];
    if (initialRecipientEmail) {
      notifications.push({
        to: initialRecipientEmail,
        eventType: "REFERRAL_RECEIVED",
        subject: `Lead Orbit: ${user.name} referred a requirement to you`,
        text: `Hi ${initialRecipientName || initialRecipientEmail},\n\n${user.name} (${user.email}) referred "${title}" to you.\nRequirement: ${requirement}\nReward: ${rewardValue}`,
      });
    }
    await notifyMany(notifications);

    return NextResponse.json({ referral }, { status: 201 });
  } catch (err) {
    console.error("Create referral error:", err);
    return NextResponse.json(
      { error: "Failed to create referral." },
      { status: 500 }
    );
  }
}
