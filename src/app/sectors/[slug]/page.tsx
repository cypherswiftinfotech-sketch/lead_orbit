import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { loadInitialDiscoveryData } from "@/lib/queries";
import { getSectorBySlug, type SectorMeta } from "@/lib/sectors";
import { prisma } from "@/lib/prisma";
import { DiscoveryApp } from "@/components/DiscoveryApp";

async function SectorLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const dbCat = await prisma.category.findUnique({ where: { slug } });
  const fallback = getSectorBySlug(slug);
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

  const user = await getCurrentUser();
  await ensureSeeded();
  const initialResults = await loadInitialDiscoveryData({
    sectorName: sector.name,
  });

  return (
    <DiscoveryApp
      initialUser={user ? JSON.parse(JSON.stringify(user)) : null}
      initialResults={initialResults}
      lockedSector={sector}
    />
  );
}

export default function SectorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--uc-color-8)] p-8 text-center text-[15px] text-[var(--uc-color-4)]">
          Loading Sector...
        </div>
      }
    >
      <SectorLoader params={params} />
    </Suspense>
  );
}
