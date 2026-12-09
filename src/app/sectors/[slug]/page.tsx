import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { loadInitialDiscoveryData } from "@/lib/queries";
import { getSectorBySlug } from "@/lib/sectors";
import { DiscoveryApp } from "@/components/DiscoveryApp";

async function SectorLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const sector = getSectorBySlug(slug);
  if (!sector) notFound();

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
