import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendNotificationEmail } from "@/lib/mailer";

function renderTemplate(
  tpl: string,
  vars: { name: string; city: string; category: string; claimUrl: string }
) {
  return tpl
    .replace(/\{name\}/gi, vars.name)
    .replace(/\{city\}/gi, vars.city)
    .replace(/\{category\}/gi, vars.category)
    .replace(/\{claimUrl\}/gi, vars.claimUrl);
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const categorySlug = (searchParams.get("category") ?? "").trim();
  const city = (searchParams.get("city") ?? "").trim();
  const outreachStatus = (searchParams.get("status") ?? "NOT_CONTACTED").trim();
  const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? "25"), 1), 50);

  const where = {
    claimStatus: "UNCLAIMED",
    ...(categorySlug ? { categorySlug } : {}),
    ...(city ? { city: { equals: city, mode: "insensitive" as const } } : {}),
    ...(outreachStatus !== "ALL" ? { outreachStatus } : {}),
    OR: [{ email: { not: null } }, { phone: { not: null } }],
  };

  const [rows, notContactedCount, emailedCount, whatsappCount, cityGroups, categoryGroups] =
    await Promise.all([
      prisma.directoryBusiness.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          id: true,
          name: true,
          categorySlug: true,
          subCategory: true,
          city: true,
          area: true,
          phone: true,
          email: true,
          website: true,
          outreachStatus: true,
          lastOutreachedAt: true,
        },
      }),
      prisma.directoryBusiness.count({
        where: {
          claimStatus: "UNCLAIMED",
          outreachStatus: "NOT_CONTACTED",
          ...(categorySlug ? { categorySlug } : {}),
          ...(city ? { city: { equals: city, mode: "insensitive" as const } } : {}),
        },
      }),
      prisma.directoryBusiness.count({
        where: {
          claimStatus: "UNCLAIMED",
          outreachStatus: "EMAILED",
          ...(categorySlug ? { categorySlug } : {}),
          ...(city ? { city: { equals: city, mode: "insensitive" as const } } : {}),
        },
      }),
      prisma.directoryBusiness.count({
        where: {
          claimStatus: "UNCLAIMED",
          outreachStatus: "WHATSAPP_SENT",
          ...(categorySlug ? { categorySlug } : {}),
          ...(city ? { city: { equals: city, mode: "insensitive" as const } } : {}),
        },
      }),
      prisma.directoryBusiness.groupBy({
        by: ["city"],
        where: {
          claimStatus: "UNCLAIMED",
          ...(categorySlug ? { categorySlug } : {}),
        },
        _count: { _all: true },
        orderBy: { _count: { city: "desc" } },
        take: 100,
      }),
      prisma.directoryBusiness.groupBy({
        by: ["categorySlug"],
        where: { claimStatus: "UNCLAIMED" },
        _count: { _all: true },
        orderBy: { _count: { categorySlug: "desc" } },
      }),
    ]);

  return NextResponse.json({
    rows,
    counts: {
      notContacted: notContactedCount,
      emailed: emailedCount,
      whatsappSent: whatsappCount,
    },
    cities: cityGroups.map((g) => ({ city: g.city, count: g._count._all })),
    categories: categoryGroups.map((g) => ({
      slug: g.categorySlug,
      count: g._count._all,
    })),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      action?: string;
      ids?: string[];
      id?: string;
      origin?: string;
      subjectTemplate?: string;
      bodyTemplate?: string;
      categorySlug?: string;
      city?: string;
    };

    const action = String(body.action ?? "").toUpperCase();
    const origin = (body.origin ?? "https://lead-orbit.vercel.app").replace(/\/+$/, "");

    if (action === "MARK_WHATSAPP") {
      const id = String(body.id ?? "").trim();
      if (!id) {
        return NextResponse.json({ error: "Business ID required." }, { status: 400 });
      }
      await prisma.directoryBusiness.update({
        where: { id },
        data: {
          outreachStatus: "WHATSAPP_SENT",
          lastOutreachedAt: new Date(),
        },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "SEND_EMAIL_BATCH") {
      const ids = Array.isArray(body.ids) ? body.ids.slice(0, 25) : [];
      if (ids.length === 0) {
        return NextResponse.json(
          { error: "Select or load at least 1 business to email." },
          { status: 400 }
        );
      }

      const subjectTpl =
        body.subjectTemplate?.trim() ||
        "{name} is listed free on Lead Orbit ({city}) — Claim & receive leads";
      const bodyTpl =
        body.bodyTemplate?.trim() ||
        "Hello {name} team,\n\nYour business is already listed for free on Lead Orbit under {category} in {city}.\n\nThere is no listing fee. Verify your business ownership here to unlock free customer leads and manage enquiries directly:\n{claimUrl}\n\nBest regards,\nLead Orbit Team";

      const targets = await prisma.directoryBusiness.findMany({
        where: {
          id: { in: ids },
          claimStatus: "UNCLAIMED",
          outreachStatus: "NOT_CONTACTED",
          email: { not: null },
        },
        select: {
          id: true,
          name: true,
          city: true,
          categorySlug: true,
          email: true,
        },
      });

      let sentCount = 0;
      for (const biz of targets) {
        if (!biz.email) continue;
        const claimUrl = `${origin}/claim/${biz.id}`;
        const vars = {
          name: biz.name,
          city: biz.city,
          category: biz.categorySlug,
          claimUrl,
        };
        await sendNotificationEmail({
          to: biz.email,
          eventType: "VENDOR_FREE_LISTING_OUTREACH",
          subject: renderTemplate(subjectTpl, vars),
          text: renderTemplate(bodyTpl, vars),
        });
        await prisma.directoryBusiness.update({
          where: { id: biz.id },
          data: {
            outreachStatus: "EMAILED",
            lastOutreachedAt: new Date(),
          },
        });
        sentCount++;
      }

      return NextResponse.json({
        sentCount,
        skippedCount: ids.length - sentCount,
      });
    }

    if (action === "EXPORT_CSV") {
      const categorySlug = body.categorySlug?.trim() || "";
      const city = body.city?.trim() || "";

      const exportRows = await prisma.directoryBusiness.findMany({
        where: {
          claimStatus: "UNCLAIMED",
          outreachStatus: "NOT_CONTACTED",
          ...(categorySlug ? { categorySlug } : {}),
          ...(city ? { city: { equals: city, mode: "insensitive" as const } } : {}),
          OR: [{ email: { not: null } }, { phone: { not: null } }],
        },
        take: 200,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          categorySlug: true,
          city: true,
          phone: true,
          email: true,
          website: true,
        },
      });

      const esc = (v: string | null) => {
        const s = v ?? "";
        return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const lines = [
        "name,categorySlug,city,phone,email,website,claimUrl",
        ...exportRows.map((r) =>
          [
            esc(r.name),
            esc(r.categorySlug),
            esc(r.city),
            esc(r.phone),
            esc(r.email),
            esc(r.website),
            esc(`${origin}/claim/${r.id}`),
          ].join(",")
        ),
      ];

      return new NextResponse("\uFEFF" + lines.join("\r\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="lead-orbit-outreach-batch.csv"',
        },
      });
    }

    return NextResponse.json({ error: "Invalid outreach action." }, { status: 400 });
  } catch (err) {
    console.error("Admin outreach error:", err);
    return NextResponse.json(
      { error: "Outreach action failed." },
      { status: 500 }
    );
  }
}
