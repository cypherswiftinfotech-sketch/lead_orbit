export interface SectorMeta {
  slug: string;
  name: string;
  tagline: string;
  audience: "B2B" | "B2C" | "B2B & B2C";
  accentBg: string;
  accentText: string;
  borderColor: string;
}

export const SECTORS: SectorMeta[] = [
  {
    slug: "home-office-improvement",
    name: "Home & Office Improvement",
    tagline: "Commercial interiors, workspace fit-outs, deep cleaning & maintenance.",
    audience: "B2B & B2C",
    accentBg: "var(--jd-bg-light-blues)",
    accentText: "var(--jd-text-timer-countdown)",
    borderColor: "var(--jd-bg-dc-primary)",
  },
  {
    slug: "it-software",
    name: "IT & Software",
    tagline: "Cloud migration, FinOps, custom engineering & SaaS implementation.",
    audience: "B2B",
    accentBg: "var(--jd-bg-blog-card-3)",
    accentText: "var(--uc-color-3)",
    borderColor: "var(--uc-color-5)",
  },
  {
    slug: "marketing-revops",
    name: "Marketing & RevOps",
    tagline: "HubSpot automation, pipeline routing, SEO & B2B growth.",
    audience: "B2B",
    accentBg: "var(--jd-bg-blog-card-2)",
    accentText: "var(--jd-bg-dc-primary-hover)",
    borderColor: "var(--jd-bg-dc-primary)",
  },
  {
    slug: "insurance",
    name: "Insurance",
    tagline: "Commercial property, cyber liability, E&O & advisory coverage.",
    audience: "B2B & B2C",
    accentBg: "var(--jd-bg-avatar-odd)",
    accentText: "var(--jd-text-discount-off)",
    borderColor: "var(--jd-bg-avatar-accent)",
  },
  {
    slug: "real-estate",
    name: "Real Estate",
    tagline: "Residential buyer advisory, commercial leasing & PropTech.",
    audience: "B2B & B2C",
    accentBg: "var(--jd-bg-progress-track)",
    accentText: "var(--jd-text-timer-countdown)",
    borderColor: "var(--jd-bg-dc-primary-hover-mid)",
  },
];

export function getSectorBySlug(slug: string): SectorMeta | undefined {
  return SECTORS.find((s) => s.slug === slug);
}
