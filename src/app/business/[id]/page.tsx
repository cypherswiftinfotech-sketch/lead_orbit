import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { BusinessProfileClient } from "@/components/BusinessProfileClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const decoded = decodeURIComponent(id).trim();
  const listing = await prisma.serviceListing.findFirst({
    where: { OR: [{ slug: decoded }, { id: decoded }] },
    select: { title: true, companyName: true, city: true, segment: true, description: true },
  });
  if (!listing) {
    return { title: "Service Details | Lead Orbit" };
  }
  return {
    title: `${listing.title} by ${listing.companyName} (${listing.city}) | Lead Orbit`,
    description: listing.description.slice(0, 155),
  };
}

async function BusinessProfileLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const decoded = decodeURIComponent(id).trim();

  const [user, existing] = await Promise.all([
    getCurrentUser(),
    prisma.serviceListing.findFirst({
      where: {
        OR: [{ slug: decoded }, { id: decoded }],
      },
      include: {
        owner: {
          select: {
            id: true,
            slug: true,
            name: true,
            companyName: true,
            verificationStatus: true,
          },
        },
        _count: { select: { enquiries: true } },
        reviews: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 25,
        },
      },
    }),
  ]);

  if (!existing) {
    notFound();
  }

  const isPubliclyVisible =
    existing.isVerified && existing.owner.verificationStatus === "VERIFIED";
  const canPreview =
    isPubliclyVisible || user?.id === existing.ownerId || Boolean(user?.isAdmin);

  if (!canPreview) {
    notFound();
  }

  // Increment profile view counter when visited
  const updated = await prisma.serviceListing.update({
    where: { id: existing.id },
    data: { viewCount: { increment: 1 } },
    select: { viewCount: true },
  });

  if (user?.id !== existing.ownerId) {
    await prisma.profileViewLog.create({
      data: {
        providerId: existing.ownerId,
        listingId: existing.id,
        viewerId: user?.id ?? null,
        viewerName: user?.name ?? null,
        viewerCity: user?.city ?? null,
        source: "SEARCH",
      },
    });
  }

  const serializedListing = JSON.parse(
    JSON.stringify({
      ...existing,
      viewCount: updated.viewCount,
    })
  );
  const serializedReviews = JSON.parse(JSON.stringify(existing.reviews));
  const serializedUser = user ? JSON.parse(JSON.stringify(user)) : null;

  return (
    <BusinessProfileClient
      listing={serializedListing}
      reviews={serializedReviews}
      initialUser={serializedUser}
    />
  );
}

export default function BusinessProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--jdh-bg-page)] p-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="h-72 animate-pulse rounded-[12px] bg-[var(--jdh-surface-muted)]" />
            <div className="h-48 animate-pulse rounded-[10px] bg-[var(--jdh-surface-muted)]" />
          </div>
        </div>
      }
    >
      <BusinessProfileLoader params={params} />
    </Suspense>
  );
}
