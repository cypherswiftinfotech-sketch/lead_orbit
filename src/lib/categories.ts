import { prisma } from "@/lib/prisma";

export interface CategoryDTO {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  subcategories?: string;
  audience: string;
  href: string;
  imageUrl: string;
  heroImageUrl?: string | null;
  kind: string;
  sortOrder: number;
}

export const DEFAULT_CATEGORIES: Omit<CategoryDTO, "id">[] = [
  {
    slug: "lead-generation",
    name: "Lead Generation",
    tagline: "Verified B2B & B2C service providers ranked by relevance & reviews.",
    audience: "B2B & B2C",
    href: "/services/lead-generation",
    imageUrl: "/categories/lead-generation.jpg",
    kind: "SECTION",
    sortOrder: 1,
  },
  {
    slug: "networking-events",
    name: "Networking Events",
    tagline: "Online, offline, and hybrid business events & summits.",
    audience: "B2B & B2C",
    href: "/services/networking-events",
    imageUrl: "/categories/networking-events.jpg",
    kind: "SECTION",
    sortOrder: 2,
  },
  {
    slug: "reselling",
    name: "Reselling",
    tagline: "Partner resale offers across software, SaaS & services.",
    audience: "B2B",
    href: "/services/reselling",
    imageUrl: "/categories/reselling.jpg",
    kind: "SECTION",
    sortOrder: 3,
  },
  {
    slug: "referrals",
    name: "Referrals",
    tagline: "Tracked multi-hop business referrals with commissions & rewards.",
    audience: "B2B & B2C",
    href: "/services/referrals",
    imageUrl: "/categories/referrals.jpg",
    kind: "SECTION",
    sortOrder: 4,
  },
  {
    slug: "home-office-improvement",
    name: "Home & Office Improvement",
    tagline: "Commercial interiors, workspace fit-outs, deep cleaning & maintenance.",
    audience: "B2B & B2C",
    href: "/services/home-office-improvement",
    imageUrl: "/categories/home-office-improvement.jpg",
    kind: "SECTOR",
    sortOrder: 5,
  },
  {
    slug: "it-software",
    name: "IT & Software",
    tagline: "Cloud migration, FinOps, custom engineering & SaaS implementation.",
    audience: "B2B",
    href: "/services/it-software",
    imageUrl: "/categories/it-software.jpg",
    kind: "SECTOR",
    sortOrder: 6,
  },
  {
    slug: "marketing-revops",
    name: "Marketing & RevOps",
    tagline: "HubSpot automation, pipeline routing, SEO & B2B growth.",
    audience: "B2B",
    href: "/services/marketing-revops",
    imageUrl: "/categories/marketing-revops.jpg",
    kind: "SECTOR",
    sortOrder: 7,
  },
  {
    slug: "insurance",
    name: "Insurance",
    tagline: "Commercial property, cyber liability, E&O & advisory coverage.",
    audience: "B2B & B2C",
    href: "/services/insurance",
    imageUrl: "/categories/insurance.jpg",
    kind: "SECTOR",
    sortOrder: 8,
  },
  {
    slug: "real-estate",
    name: "Real Estate",
    tagline: "Residential buyer advisory, commercial leasing & PropTech.",
    audience: "B2B & B2C",
    href: "/services/real-estate",
    imageUrl: "/categories/real-estate.jpg",
    kind: "SECTOR",
    sortOrder: 9,
  },
  {
    slug: "fintech",
    name: "Fintech",
    tagline: "Payment gateways, lending tech, wealth advisory & financial compliance.",
    audience: "B2B & B2C",
    href: "/services/fintech",
    imageUrl: "/categories/it-software.jpg",
    kind: "SECTOR",
    sortOrder: 10,
  },
  {
    slug: "healthcare",
    name: "Healthcare",
    tagline: "Clinics, dental care, diagnostics, pharmacies & health-tech providers.",
    audience: "B2C",
    href: "/services/healthcare",
    imageUrl: "/categories/insurance.jpg",
    kind: "SECTOR",
    sortOrder: 11,
  },
  {
    slug: "cafe",
    name: "Cafe & Workspaces",
    tagline: "Local cafes, meeting spots, specialty coffee & coworking lounges.",
    audience: "B2C",
    href: "/services/cafe",
    imageUrl: "/categories/home-office-improvement.jpg",
    kind: "SECTOR",
    sortOrder: 12,
  },
  {
    slug: "automobile",
    name: "Automobile",
    tagline: "Car repair, detailing, dealerships, spare parts & EV servicing.",
    audience: "B2C",
    href: "/services/automobile",
    imageUrl: "/categories/home-office-improvement.jpg",
    kind: "SECTOR",
    sortOrder: 13,
  },
];

export async function ensureDefaultCategories() {
  const count = await prisma.category.count();
  if (count < DEFAULT_CATEGORIES.length) {
    for (const item of DEFAULT_CATEGORIES) {
      await prisma.category.upsert({
        where: { slug: item.slug },
        update: {},
        create: item,
      });
    }
  }
}

export async function getAllCategories(): Promise<CategoryDTO[]> {
  await ensureDefaultCategories();
  return prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      tagline: true,
      subcategories: true,
      audience: true,
      href: true,
      imageUrl: true,
      heroImageUrl: true,
      kind: true,
      sortOrder: true,
    },
  });
}
