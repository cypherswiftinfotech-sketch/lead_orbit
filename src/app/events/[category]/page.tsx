import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { loadInitialDiscoveryData } from "@/lib/queries";
import { EventsDiscoveryClient } from "@/components/EventsDiscoveryClient";

function slugToTitle(slug: string, existingCategories: string[]): string {
  const decoded = decodeURIComponent(slug).toLowerCase();
  const matched = existingCategories.find(
    (c) =>
      c
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") === decoded
  );
  if (matched) return matched;
  return decoded
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

async function EventCategoryLoader({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  await connection();
  const { category } = await params;
  const user = await getCurrentUser();
  await ensureSeeded();
  const initialResults = await loadInitialDiscoveryData({ part: "NETWORKING" });

  const allCategories = Array.from(
    new Set([
      "Tech Summit",
      "Industry Meetup",
      "RevOps & Channel",
      "Online Briefing",
      "Real Estate & Expansion",
      ...initialResults.events.map((e) => e.category),
    ])
  );
  const categoryName = slugToTitle(category, allCategories);

  return (
    <EventsDiscoveryClient
      initialUser={user ? JSON.parse(JSON.stringify(user)) : null}
      initialEvents={initialResults.events}
      lockedCategory={categoryName}
    />
  );
}

export default function EventCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bms-bg)] p-8 text-center text-[16px] text-[var(--bms-text-body)]">
          Loading Event Category...
        </div>
      }
    >
      <EventCategoryLoader params={params} />
    </Suspense>
  );
}
