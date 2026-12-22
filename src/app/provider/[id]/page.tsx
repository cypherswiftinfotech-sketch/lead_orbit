import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ProviderProfileClient } from "@/components/ProviderProfileClient";

async function ProviderProfileLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const decoded = decodeURIComponent(id).trim();

  const [currentUser, provider] = await Promise.all([
    getCurrentUser(),
    prisma.user.findFirst({
      where: {
        OR: [{ slug: decoded }, { id: decoded }],
      },
      select: {
        id: true,
        slug: true,
        name: true,
        companyName: true,
        role: true,
        city: true,
        market: true,
        phone: true,
        address: true,
        bio: true,
        verificationStatus: true,
        createdAt: true,
      },
    }),
  ]);

  if (!provider || provider.role === "SEEKER") {
    notFound();
  }

  const canView =
    provider.verificationStatus === "VERIFIED" ||
    currentUser?.id === provider.id ||
    Boolean(currentUser?.isAdmin);

  if (!canView) {
    notFound();
  }

  const listings = await prisma.serviceListing.findMany({
    where: {
      ownerId: provider.id,
      ...(currentUser?.id === provider.id || currentUser?.isAdmin
        ? {}
        : { isVerified: true }),
    },
    include: {
      owner: { select: { id: true, slug: true, name: true, companyName: true } },
      _count: { select: { enquiries: true } },
    },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
  });

  return (
    <ProviderProfileClient
      provider={JSON.parse(JSON.stringify(provider))}
      listings={JSON.parse(JSON.stringify(listings))}
      initialUser={currentUser ? JSON.parse(JSON.stringify(currentUser)) : null}
    />
  );
}

export default function ProviderProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--jdh-bg-page)] p-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="h-56 animate-pulse rounded-[12px] bg-[var(--jdh-surface-muted)]" />
            <div className="h-48 animate-pulse rounded-[10px] bg-[var(--jdh-surface-muted)]" />
          </div>
        </div>
      }
    >
      <ProviderProfileLoader params={params} />
    </Suspense>
  );
}
