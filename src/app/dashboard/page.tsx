import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { DashboardClient } from "@/components/DashboardClient";

async function DashboardLoader() {
  await connection();
  const user = await getCurrentUser();
  await ensureSeeded();
  return (
    <DashboardClient
      initialUser={user ? JSON.parse(JSON.stringify(user)) : null}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--uc-color-8)] p-8 text-center text-[15px] text-[var(--uc-color-4)]">
          Loading Dashboard...
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
