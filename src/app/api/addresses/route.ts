import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ addresses: [] });
  }
  const addresses = await prisma.savedAddress.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ addresses });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const label = String(body.label ?? "").trim();
    const addressLine = String(body.addressLine ?? "").trim();
    const city = String(body.city ?? user.city ?? "").trim();
    const postalCode = body.postalCode ? String(body.postalCode).trim() : null;
    const isDefault = Boolean(body.isDefault);

    if (!label || !addressLine || !city) {
      return NextResponse.json(
        { error: "Label, address line, and city are required." },
        { status: 400 }
      );
    }

    if (isDefault) {
      await prisma.savedAddress.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      });
    }

    const address = await prisma.savedAddress.create({
      data: {
        userId: user.id,
        label,
        addressLine,
        city,
        postalCode,
        isDefault,
      },
    });
    return NextResponse.json({ address }, { status: 201 });
  } catch (err) {
    console.error("Addresses POST error:", err);
    return NextResponse.json({ error: "Failed to save address." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") ?? "";
  if (!id) {
    return NextResponse.json({ error: "Address ID required." }, { status: 400 });
  }
  await prisma.savedAddress.deleteMany({
    where: { id, userId: user.id },
  });
  return NextResponse.json({ ok: true });
}
