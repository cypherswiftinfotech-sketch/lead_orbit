import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const raw = process.env.DATABASE_URL;
  let host = "unset";
  let port = "unset";
  if (raw) {
    try {
      const u = new URL(raw);
      host = u.hostname;
      port = u.port || "5432";
    } catch {
      host = "invalid-url";
    }
  }

  try {
    const count = await prisma.user.count();
    return NextResponse.json({
      ok: true,
      hasDatabaseUrl: Boolean(raw),
      host,
      port,
      userCount: count,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      {
        ok: false,
        hasDatabaseUrl: Boolean(raw),
        host,
        port,
        error: message,
      },
      { status: 500 }
    );
  }
}
