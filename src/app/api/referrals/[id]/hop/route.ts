import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { notifyMany, sendNotificationEmail } from "@/lib/mailer";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to act on this referral." },
        { status: 401 }
      );
    }

    const { id: referralId } = await context.params;
    const body = await req.json();
    const action = String(body.action ?? "").trim(); // PASS_ON | ACCEPT | MARK_WORKED_OUT | MARK_REWARDED

    const referral = await prisma.referral.findUnique({
      where: { id: referralId },
      include: { creator: { select: { email: true, name: true } } },
    });
    if (!referral) {
      return NextResponse.json({ error: "Referral not found." }, { status: 404 });
    }

    if (action === "PASS_ON") {
      const toName = String(body.toName ?? "").trim();
      const toEmail = String(body.toEmail ?? "").trim().toLowerCase();
      const note = body.note ? String(body.note).trim() : null;

      if (!toName || !toEmail) {
        return NextResponse.json(
          { error: "Recipient name and email are required to refer onward." },
          { status: 400 }
        );
      }

      const targetUser = await prisma.user.findUnique({
        where: { email: toEmail },
        select: { id: true },
      });

      const [hop, updated] = await prisma.$transaction([
        prisma.referralHop.create({
          data: {
            referralId,
            fromUserId: user.id,
            toUserId: targetUser?.id ?? null,
            toName,
            toEmail,
            note,
          },
        }),
        prisma.referral.update({
          where: { id: referralId },
          data: {
            assigneeId: targetUser?.id ?? referral.assigneeId,
            status: "PASSED_ON",
          },
          include: { hops: { orderBy: { createdAt: "asc" } } },
        }),
      ]);

      await notifyMany([
        {
          to: toEmail,
          eventType: "REFERRAL_PASSED_ON",
          subject: `Lead Orbit: ${user.name} referred "${referral.title}" to you`,
          text: `Hi ${toName},\n\n${user.name} (${user.email}) passed a requirement to you: "${referral.title}".\nReward: ${referral.rewardValue}${note ? `\nNote: ${note}` : ""}`,
        },
        {
          to: referral.creator.email,
          eventType: "REFERRAL_HOP_TRACKED",
          subject: `Lead Orbit: Your referral "${referral.title}" was passed to ${toName}`,
          text: `Hi ${referral.creator.name},\n\n${user.name} referred "${referral.title}" onward to ${toName} (${toEmail}).`,
        },
      ]);

      return NextResponse.json({ hop, referral: updated });
    }

    if (action === "ACCEPT") {
      const updated = await prisma.referral.update({
        where: { id: referralId },
        data: { assigneeId: user.id, status: "ACCEPTED" },
        include: { hops: { orderBy: { createdAt: "asc" } } },
      });
      await sendNotificationEmail({
        to: referral.creator.email,
        eventType: "REFERRAL_ACCEPTED",
        subject: `Lead Orbit: ${user.name} accepted "${referral.title}"`,
        text: `Hi ${referral.creator.name},\n\n${user.name} (${user.email}) accepted your referral "${referral.title}".`,
      });
      return NextResponse.json({ referral: updated });
    }

    if (action === "MARK_WORKED_OUT" || action === "MARK_REWARDED") {
      if (referral.creatorId !== user.id && referral.assigneeId !== user.id) {
        return NextResponse.json(
          { error: "Only the creator or current assignee can update outcome." },
          { status: 403 }
        );
      }
      const nextStatus = action === "MARK_REWARDED" ? "REWARDED" : "WORKED_OUT";
      const updated = await prisma.referral.update({
        where: { id: referralId },
        data: { status: nextStatus },
        include: { hops: { orderBy: { createdAt: "asc" } } },
      });
      await sendNotificationEmail({
        to: referral.creator.email,
        eventType: `REFERRAL_${nextStatus}`,
        subject: `Lead Orbit: Referral "${referral.title}" marked ${nextStatus.replace("_", " ")}`,
        text: `Hi ${referral.creator.name},\n\nReferral "${referral.title}" has been marked as ${nextStatus.replace("_", " ")} (Reward: ${referral.rewardValue}).`,
      });
      return NextResponse.json({ referral: updated });
    }

    return NextResponse.json({ error: "Invalid referral action." }, { status: 400 });
  } catch (err) {
    console.error("Referral hop error:", err);
    return NextResponse.json(
      { error: "Failed to update referral." },
      { status: 500 }
    );
  }
}
