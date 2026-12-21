import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getAllCategories } from "@/lib/categories";
import { prisma } from "@/lib/prisma";

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  const categories = await getAllCategories();
  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await request.json();
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const rawSlug = typeof body?.slug === "string" ? body.slug.trim() : "";
  const slug = toSlug(rawSlug || name);
  const tagline = typeof body?.tagline === "string" ? body.tagline.trim() : "";
  const subcategories = typeof body?.subcategories === "string" ? body.subcategories.trim() : "";
  const audience =
    body?.audience === "B2B" || body?.audience === "B2C" ? body.audience : "B2B & B2C";
  const kind = body?.kind === "SECTION" ? "SECTION" : "SECTOR";
  const rawHref = typeof body?.href === "string" ? body.href.trim() : "";
  const href = rawHref || `/services/${slug}`;
  const imageUrl =
    typeof body?.imageUrl === "string" && body.imageUrl.trim().length > 0
      ? body.imageUrl.trim()
      : "/categories/lead-generation.jpg";
  const heroImageUrl =
    typeof body?.heroImageUrl === "string" && body.heroImageUrl.trim().length > 0
      ? body.heroImageUrl.trim()
      : null;
  const sortOrder = Number.isFinite(Number(body?.sortOrder)) ? Number(body.sortOrder) : 10;

  if (!name || !slug) {
    return NextResponse.json({ error: "Category name and slug are required." }, { status: 400 });
  }

  const existing = await prisma.category.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json(
      { error: `A category with slug "${slug}" already exists.` },
      { status: 409 }
    );
  }

  const category = await prisma.category.create({
    data: {
      slug,
      name,
      tagline,
      subcategories,
      audience,
      href,
      imageUrl,
      heroImageUrl,
      kind,
      sortOrder,
    },
  });

  return NextResponse.json({ category }, { status: 201 });
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await request.json();
  const id = typeof body?.id === "string" ? body.id.trim() : "";
  if (!id) {
    return NextResponse.json({ error: "Category id is required." }, { status: 400 });
  }

  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Category not found." }, { status: 404 });
  }

  const name =
    typeof body?.name === "string" && body.name.trim().length > 0
      ? body.name.trim()
      : existing.name;
  const tagline =
    typeof body?.tagline === "string" ? body.tagline.trim() : existing.tagline;
  const subcategories =
    typeof body?.subcategories === "string" ? body.subcategories.trim() : existing.subcategories;
  const audience =
    body?.audience === "B2B" || body?.audience === "B2C" || body?.audience === "B2B & B2C"
      ? body.audience
      : existing.audience;
  const kind = body?.kind === "SECTION" || body?.kind === "SECTOR" ? body.kind : existing.kind;
  const href =
    typeof body?.href === "string" && body.href.trim().length > 0
      ? body.href.trim()
      : existing.href;
  const imageUrl =
    typeof body?.imageUrl === "string" && body.imageUrl.trim().length > 0
      ? body.imageUrl.trim()
      : existing.imageUrl;
  const heroImageUrl =
    typeof body?.heroImageUrl === "string"
      ? body.heroImageUrl.trim() || null
      : existing.heroImageUrl;
  const sortOrder = Number.isFinite(Number(body?.sortOrder))
    ? Number(body.sortOrder)
    : existing.sortOrder;

  const category = await prisma.category.update({
    where: { id },
    data: {
      name,
      tagline,
      subcategories,
      audience,
      kind,
      href,
      imageUrl,
      heroImageUrl,
      sortOrder,
    },
  });

  return NextResponse.json({ category });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim() ?? "";
  if (!id) {
    return NextResponse.json({ error: "Category id is required." }, { status: 400 });
  }

  await prisma.category.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
