import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { SECTORS } from "@/lib/sectors";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "https://lead-orbit.vercel.app";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/explore`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/events`, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/services/lead-generation`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/services/networking-events`, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/services/reselling`, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/services/referrals`, changeFrequency: "daily", priority: 0.8 },
    ...SECTORS.map((s) => ({
      url: `${baseUrl}/services/${s.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.85,
    })),
  ];

  try {
    const [providers, listings] = await Promise.all([
      prisma.user.findMany({
        where: {
          role: { not: "SEEKER" },
          verificationStatus: "VERIFIED",
          isPublicProfileActive: true,
        },
        select: { id: true, slug: true, createdAt: true },
        take: 500,
      }),
      prisma.serviceListing.findMany({
        where: {
          isVerified: true,
          owner: { verificationStatus: "VERIFIED", isPublicProfileActive: true },
        },
        select: { id: true, slug: true, createdAt: true },
        take: 1000,
      }),
    ]);

    const providerRoutes: MetadataRoute.Sitemap = providers.map((p) => ({
      url: `${baseUrl}/provider/${p.slug || p.id}`,
      lastModified: p.createdAt,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    const listingRoutes: MetadataRoute.Sitemap = listings.map((l) => ({
      url: `${baseUrl}/business/${l.slug || l.id}`,
      lastModified: l.createdAt,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticRoutes, ...providerRoutes, ...listingRoutes];
  } catch {
    return staticRoutes;
  }
}
