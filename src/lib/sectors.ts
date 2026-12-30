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
    accentBg: "var(--jdh-surface-blue)",
    accentText: "var(--jdh-accent-blue-dark)",
    borderColor: "var(--jdh-border-light)",
  },
  {
    slug: "it-software",
    name: "IT & Software",
    tagline: "Cloud migration, FinOps, custom engineering & SaaS implementation.",
    audience: "B2B",
    accentBg: "var(--jdh-bg-card)",
    accentText: "var(--jdh-accent-blue)",
    borderColor: "var(--jdh-border-mid)",
  },
  {
    slug: "marketing-revops",
    name: "Marketing & RevOps",
    tagline: "HubSpot automation, pipeline routing, SEO & B2B growth.",
    audience: "B2B",
    accentBg: "var(--jdh-surface-muted)",
    accentText: "var(--jdh-accent-burnt)",
    borderColor: "var(--jdh-border-light)",
  },
  {
    slug: "insurance",
    name: "Insurance",
    tagline: "Commercial property, cyber liability, E&O & advisory coverage.",
    audience: "B2B & B2C",
    accentBg: "var(--jdh-bg-card)",
    accentText: "var(--jdh-accent-green)",
    borderColor: "var(--jdh-border-mid)",
  },
  {
    slug: "real-estate",
    name: "Real Estate",
    tagline: "Residential buyer advisory, commercial leasing & PropTech.",
    audience: "B2B & B2C",
    accentBg: "var(--jdh-surface-blue)",
    accentText: "var(--jdh-accent-blue-dark)",
    borderColor: "var(--jdh-border-light)",
  },
  {
    slug: "fintech",
    name: "Fintech",
    tagline: "Payment gateways, lending tech, wealth advisory & financial compliance.",
    audience: "B2B & B2C",
    accentBg: "var(--jdh-bg-card)",
    accentText: "var(--jdh-accent-blue)",
    borderColor: "var(--jdh-border-mid)",
  },
  {
    slug: "healthcare",
    name: "Healthcare",
    tagline: "Clinics, dental care, diagnostics, pharmacies & health-tech providers.",
    audience: "B2C",
    accentBg: "var(--jdh-surface-muted)",
    accentText: "var(--jdh-accent-green)",
    borderColor: "var(--jdh-border-light)",
  },
  {
    slug: "cafe",
    name: "Cafe & Workspaces",
    tagline: "Local cafes, meeting spots, specialty coffee & coworking lounges.",
    audience: "B2C",
    accentBg: "var(--jdh-surface-muted)",
    accentText: "var(--jdh-accent-burnt)",
    borderColor: "var(--jdh-border-light)",
  },
  {
    slug: "automobile",
    name: "Automobile",
    tagline: "Car repair, detailing, dealerships, spare parts & EV servicing.",
    audience: "B2C",
    accentBg: "var(--jdh-bg-card)",
    accentText: "var(--jdh-accent-blue-dark)",
    borderColor: "var(--jdh-border-mid)",
  },
];

export function getSectorBySlug(slug: string): SectorMeta | undefined {
  return SECTORS.find((s) => s.slug === slug);
}
