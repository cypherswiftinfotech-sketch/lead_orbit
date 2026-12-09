import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { loadInitialDiscoveryData } from "@/lib/queries";
import { DiscoveryApp } from "@/components/DiscoveryApp";

async function ReferLoader() {
  await connection();
  const user = await getCurrentUser();
  await ensureSeeded();
  const initialResults = await loadInitialDiscoveryData({ part: "REFER" });

  return (
    <DiscoveryApp
      initialUser={user ? JSON.parse(JSON.stringify(user)) : null}
      initialResults={initialResults}
      lockedPart="REFER"
    />
  );
}

export default function ReferPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--uc-color-8)] p-8 text-center text-[15px] text-[var(--uc-color-4)]">
          Loading Tracked Referrals...
        </div>
      }
    >
      <ReferLoader />
    </Suspense>
  );
}
