import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ProfilePageClient } from "@/components/ProfilePageClient";

async function ProfileLoader() {
  await connection();
  const user = await getCurrentUser();
  return (
    <ProfilePageClient
      initialUser={user ? JSON.parse(JSON.stringify(user)) : null}
    />
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--jdh-bg-page)] p-8">
          <div className="mx-auto max-w-7xl space-y-4">
            <div className="h-28 animate-pulse rounded-[12px] bg-[var(--jdh-surface-muted)]" />
            <div className="h-80 animate-pulse rounded-[12px] bg-[var(--jdh-surface-muted)]" />
          </div>
        </div>
      }
    >
      <ProfileLoader />
    </Suspense>
  );
}
