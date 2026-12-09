import { prisma } from "./prisma";
import { hashPassword } from "./auth";

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded() {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed() {
  // Only ensure the platform admin account exists; all businesses, services,
  // events, resale offers, and referrals come dynamically from real users in DB.
  const existingAdmin = await prisma.user.findUnique({
    where: { email: "admin@leadorbit.in" },
    select: { id: true, isAdmin: true },
  });

  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        name: "Platform Admin",
        email: "admin@leadorbit.in",
        passwordHash: hashPassword("password123"),
        companyName: "Lead Orbit Operations",
        role: "BOTH",
        isAdmin: true,
        market: "IN",
        city: "Mumbai",
      },
    });
  } else if (!existingAdmin.isAdmin) {
    await prisma.user.update({
      where: { id: existingAdmin.id },
      data: { isAdmin: true },
    });
  }
}
