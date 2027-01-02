import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ClaimBusinessClient } from "@/components/ClaimBusinessClient";

async function ClaimLoader({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;

  const [directory, user] = await Promise.all([
    prisma.directoryBusiness.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            leads: { where: { status: "WAITING_FOR_CLAIM" } },
          },
        },
      },
    }),
    getCurrentUser(),
  ]);

  if (!directory) {
    notFound();
  }

  const myClaim = user
    ? await prisma.businessClaimRequest.findFirst({
        where: { directoryId: id, claimantId: user.id },
        orderBy: { createdAt: "desc" },
      })
    : null;

  const maskedEmail = directory.email
    ? (() => {
        const [local, domain] = directory.email.split("@");
        if (!local || !domain) return "***";
        return `${local.slice(0, 2)}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
      })()
    : null;

  return (
    <ClaimBusinessClient
      directory={JSON.parse(JSON.stringify(directory))}
      waitingLeadsCount={directory._count.leads}
      initialUser={user ? JSON.parse(JSON.stringify(user)) : null}
      initialClaim={myClaim ? JSON.parse(JSON.stringify(myClaim)) : null}
      maskedEmail={maskedEmail}
    />
  );
}

export default function ClaimBusinessPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--jdh-bg-page)] p-8 text-center text-[15px] text-[var(--jdh-text-muted)]">
          Loading business verification page...
        </div>
      }
    >
      <ClaimLoader params={params} />
    </Suspense>
  );
}
