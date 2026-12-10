import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { DiscoveryApp } from "@/components/DiscoveryApp";
import type { SearchResponse } from "@/types/domain";

const EMPTY_RESULTS: SearchResponse = {
  listings: [],
  events: [],
  resales: [],
  referrals: [],
  counts: { listings: 0, events: 0, resales: 0, referrals: 0, total: 0 },
};

async function EntryGateLoader() {
  await connection();
  let user = null;
  try {
    user = await getCurrentUser();
  } catch (err) {
    console.error("EntryGate getCurrentUser error:", err);
  }

  if (user) {
    if (user.isAdmin) redirect("/admin");
    if (user.role === "PROVIDER") redirect("/dashboard");
    redirect("/explore");
  }

  return (
    <DiscoveryApp
      initialUser={user ? JSON.parse(JSON.stringify(user)) : null}
      initialResults={EMPTY_RESULTS}
      showEntryGate={true}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--uc-color-8)] p-8 text-center text-[15px] text-[var(--uc-color-4)]">
          Loading Lead Orbit...
        </div>
      }
    >
      <EntryGateLoader />
    </Suspense>
  );
}
