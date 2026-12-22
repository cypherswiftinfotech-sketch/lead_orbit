import { prisma } from "./prisma";

export function slugifyText(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "business";
}

export async function generateUniqueUserSlug(
  baseText: string,
  excludeUserId?: string
): Promise<string> {
  const base = slugifyText(baseText);
  let candidate = base;
  let counter = 2;
  while (true) {
    const existing = await prisma.user.findFirst({
      where: {
        slug: candidate,
        ...(excludeUserId ? { NOT: { id: excludeUserId } } : {}),
      },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

export async function generateUniqueListingSlug(
  baseText: string,
  excludeListingId?: string
): Promise<string> {
  const base = slugifyText(baseText);
  let candidate = base;
  let counter = 2;
  while (true) {
    const existing = await prisma.serviceListing.findFirst({
      where: {
        slug: candidate,
        ...(excludeListingId ? { NOT: { id: excludeListingId } } : {}),
      },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}
