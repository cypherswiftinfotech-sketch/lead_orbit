import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { loadInitialDiscoveryData } from "@/lib/queries";
import { EventsDiscoveryClient } from "@/components/EventsDiscoveryClient";

async function EventsLoader() {
  await connection();
  const user = await getCurrentUser();
  await ensureSeeded();
  const initialResults = await loadInitialDiscoveryData({ part: "NETWORKING" });

  return (
    <EventsDiscoveryClient
      initialUser={user ? JSON.parse(JSON.stringify(user)) : null}
      initialEvents={initialResults.events}
    />
  );
}

export default function EventsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bms-bg)] p-8 text-center text-[16px] text-[var(--bms-text-body)]">
          Loading Events...
        </div>
      }
    >
      <EventsLoader />
    </Suspense>
  );
}
