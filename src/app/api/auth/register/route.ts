import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { generateUniqueUserSlug } from "@/lib/slugs";

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const companyName = body.companyName ? String(body.companyName).trim() : null;
    const role = ["SEEKER", "PROVIDER"].includes(body.role)
      ? body.role
      : "SEEKER";
    const market = String(body.market ?? "IN").trim().toUpperCase() || "IN";
    const city = String(body.city ?? "").trim();
    const headline = body.headline ? String(body.headline).trim() : null;

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Name, valid email, and password (min 6 characters) are required." },
        { status: 400 }
      );
    }

    if (role === "PROVIDER" && !companyName) {
      return NextResponse.json(
        { error: "Business or company name is required for a Service Provider account." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const slug = await generateUniqueUserSlug(companyName || name);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        slug,
        passwordHash: hashPassword(password),
        companyName,
        headline,
        role,
        market,
        city,
      },
      select: {
        id: true,
        slug: true,
        name: true,
        email: true,
        companyName: true,
        headline: true,
        role: true,
        isAdmin: true,
        market: true,
        city: true,
        verificationStatus: true,
      },
    });

    await setSessionCookie(user.id);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
