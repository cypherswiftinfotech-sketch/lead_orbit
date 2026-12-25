import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "https://lead-orbit.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/explore", "/events", "/services/", "/provider/", "/business/"],
        disallow: ["/api/", "/admin/", "/dashboard/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
