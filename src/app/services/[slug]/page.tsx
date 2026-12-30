import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { loadInitialDiscoveryData } from "@/lib/queries";
import { getSectorBySlug, type SectorMeta } from "@/lib/sectors";
import { prisma } from "@/lib/prisma";
import { DiscoveryApp } from "@/components/DiscoveryApp";
import { EventsDiscoveryClient } from "@/components/EventsDiscoveryClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const normalized = slug.toLowerCase().trim();
  const sector = getSectorBySlug(normalized);
  const label = sector?.name ?? normalized.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    title: `${label} | Verified Providers & Services — Lead Orbit`,
    description:
      sector?.tagline ||
      `Discover verified ${label} providers, compare ratings & service packages, and book appointments on Lead Orbit.`,
  };
}

async function ServiceCategoryLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const normalized = slug.toLowerCase().trim();

  const user = await getCurrentUser();
  await ensureSeeded();
  const serializedUser = user ? JSON.parse(JSON.stringify(user)) : null;

  // 1. Platform Sections under /services/<slug>
  if (normalized === "lead-generation" || normalized === "leadgeneration") {
    const initialResults = await loadInitialDiscoveryData({ part: "LEAD_GEN" });
    return (
      <DiscoveryApp
        initialUser={serializedUser}
        initialResults={initialResults}
        lockedPart="LEAD_GEN"
      />
    );
  }

  if (
    normalized === "networking-events" ||
    normalized === "networking" ||
    normalized === "events"
  ) {
    const initialResults = await loadInitialDiscoveryData({ part: "NETWORKING" });
    return (
      <EventsDiscoveryClient
        initialUser={serializedUser}
        initialEvents={initialResults.events}
      />
    );
  }

  if (normalized === "reselling" || normalized === "resale") {
    const initialResults = await loadInitialDiscoveryData({ part: "RESELLING" });
    return (
      <DiscoveryApp
        initialUser={serializedUser}
        initialResults={initialResults}
        lockedPart="RESELLING"
      />
    );
  }

  if (
    normalized === "referrals" ||
    normalized === "referal" ||
    normalized === "referral" ||
    normalized === "refer"
  ) {
    const initialResults = await loadInitialDiscoveryData({ part: "REFER" });
    return (
      <DiscoveryApp
        initialUser={serializedUser}
        initialResults={initialResults}
        lockedPart="REFER"
      />
    );
  }

  // 2. Service Sectors & Admin-Created Categories under /services/<slug>
  const dbCat = await prisma.category.findUnique({ where: { slug: normalized } });
  const fallback = getSectorBySlug(normalized);
  if (!dbCat && !fallback) notFound();

  const sector: SectorMeta = dbCat
    ? {
        slug: dbCat.slug,
        name: dbCat.name,
        tagline: dbCat.tagline || `Explore verified ${dbCat.name} services & providers.`,
        audience:
          dbCat.audience === "B2B" || dbCat.audience === "B2C"
            ? dbCat.audience
            : "B2B & B2C",
        accentBg: fallback?.accentBg ?? "var(--jdh-surface-blue)",
        accentText: fallback?.accentText ?? "var(--jdh-accent-blue-dark)",
        borderColor: fallback?.borderColor ?? "var(--jdh-border-light)",
      }
    : fallback!;

  const initialResults = await loadInitialDiscoveryData({
    sectorName: sector.name,
    sectorSlug: sector.slug,
  });

  return (
    <DiscoveryApp
      initialUser={serializedUser}
      initialResults={initialResults}
      lockedSector={sector}
    />
  );
}

export default function ServiceCategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--uc-color-8)] p-8 text-center text-[15px] text-[var(--uc-color-4)]">
          Loading category...
        </div>
      }
    >
      <ServiceCategoryLoader params={params} />
    </Suspense>
  );
}
