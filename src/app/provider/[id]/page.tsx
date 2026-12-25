import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ProviderProfileClient } from "@/components/ProviderProfileClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const decoded = decodeURIComponent(id).trim();
  const provider = await prisma.user.findFirst({
    where: { OR: [{ slug: decoded }, { id: decoded }] },
    select: { name: true, companyName: true, headline: true, city: true, market: true, bio: true },
  });
  if (!provider) {
    return { title: "Business Profile | Lead Orbit" };
  }
  const titleName = provider.companyName || provider.name;
  return {
    title: `${titleName} (${provider.city}) | Lead Orbit Verified Business`,
    description:
      provider.headline ||
      provider.bio?.slice(0, 155) ||
      `View verified services, portfolio, and partner endorsements for ${titleName} in ${provider.city} (${provider.market}).`,
  };
}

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
        email: true,
        companyName: true,
        role: true,
        city: true,
        market: true,
        phone: true,
        address: true,
        bio: true,
        avatarUrl: true,
        headline: true,
        website: true,
        showPhonePublic: true,
        showEmailPublic: true,
        isPublicProfileActive: true,
        verificationStatus: true,
        createdAt: true,
      },
    }),
  ]);

  if (!provider || provider.role === "SEEKER") {
    notFound();
  }

  const canView =
    (provider.verificationStatus === "VERIFIED" && provider.isPublicProfileActive) ||
    currentUser?.id === provider.id ||
    Boolean(currentUser?.isAdmin);

  if (!canView) {
    notFound();
  }

  if (currentUser?.id !== provider.id) {
    await prisma.profileViewLog.create({
      data: {
        providerId: provider.id,
        viewerId: currentUser?.id ?? null,
        viewerName: currentUser?.name ?? null,
        viewerCity: currentUser?.city ?? null,
        source: "DIRECT",
      },
    });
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

  const featuredItems = await prisma.profileFeaturedItem.findMany({
    where: { userId: provider.id },
    orderBy: { createdAt: "desc" },
  });

  const endorsements = await prisma.partnerEndorsement.findMany({
    where: { toProviderId: provider.id },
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

  const safeProvider = {
    ...provider,
    phone: provider.showPhonePublic ? provider.phone : null,
    email: provider.showEmailPublic ? provider.email : null,
  };

  return (
    <ProviderProfileClient
      provider={JSON.parse(JSON.stringify(safeProvider))}
      listings={JSON.parse(JSON.stringify(listings))}
      featuredItems={JSON.parse(JSON.stringify(featuredItems))}
      initialEndorsements={JSON.parse(JSON.stringify(endorsements))}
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
