import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ALLOWED_METHODS = [
  "BUSINESS_DOCUMENT",
  "STOREFRONT_PROOF",
  "DOMAIN_EMAIL",
  "PHONE_OTP_CALL",
] as const;

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const [directory, user] = await Promise.all([
    prisma.directoryBusiness.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            leads: { where: { status: "WAITING_FOR_CLAIM" } },
          },
        },
      },
    }),
    getCurrentUser(),
  ]);

  if (!directory) {
    return NextResponse.json(
      { error: "Directory business not found." },
      { status: 404 }
    );
  }

  const myClaim = user
    ? await prisma.businessClaimRequest.findFirst({
        where: { directoryId: id, claimantId: user.id },
        orderBy: { createdAt: "desc" },
      })
    : null;

  return NextResponse.json({
    directory,
    waitingLeadsCount: directory._count.leads,
    myClaim,
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in or register to submit a business claim." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const directory = await prisma.directoryBusiness.findUnique({
      where: { id },
    });

    if (!directory) {
      return NextResponse.json(
        { error: "Directory business not found." },
        { status: 404 }
      );
    }

    if (directory.claimStatus === "CLAIMED") {
      return NextResponse.json(
        { error: "This business has already been verified and claimed by its owner." },
        { status: 409 }
      );
    }

    const body = (await req.json()) as {
      claimantRole?: string;
      verificationMethod?: string;
      businessRegNumber?: string;
      businessPhone?: string;
      businessEmail?: string;
      proofDocType?: string;
      proofDocUrl?: string;
      notes?: string;
    };

    const claimantRole = body.claimantRole?.trim();
    const verificationMethod = body.verificationMethod?.trim() || "BUSINESS_DOCUMENT";
    const proofDocType = body.proofDocType?.trim();
    const proofDocUrl = body.proofDocUrl?.trim() || null;
    const businessRegNumber = body.businessRegNumber?.trim() || null;
    const businessPhone = body.businessPhone?.trim() || null;
    const businessEmail = body.businessEmail?.trim() || null;
    const notes = body.notes?.trim() || null;

    if (!claimantRole || !proofDocType) {
      return NextResponse.json(
        { error: "Your business role and proof type are required." },
        { status: 400 }
      );
    }

    if (
      !ALLOWED_METHODS.includes(
        verificationMethod as (typeof ALLOWED_METHODS)[number]
      )
    ) {
      return NextResponse.json(
        { error: "Invalid business verification method." },
        { status: 400 }
      );
    }

    if (
      (verificationMethod === "BUSINESS_DOCUMENT" ||
        verificationMethod === "STOREFRONT_PROOF") &&
      !proofDocUrl
    ) {
      return NextResponse.json(
        {
          error:
            "Please upload a business registration document or storefront photo as ownership proof.",
        },
        { status: 400 }
      );
    }

    if (verificationMethod === "DOMAIN_EMAIL" && !businessEmail) {
      return NextResponse.json(
        { error: "Official business domain email is required." },
        { status: 400 }
      );
    }

    if (verificationMethod === "PHONE_OTP_CALL" && !businessPhone) {
      return NextResponse.json(
        { error: "Official business phone number is required for verification." },
        { status: 400 }
      );
    }

    const existingPending = await prisma.businessClaimRequest.findFirst({
      where: {
        directoryId: directory.id,
        claimantId: user.id,
        status: "PENDING",
      },
    });

    if (existingPending) {
      return NextResponse.json(
        {
          error:
            "You already have a pending business verification claim under review for this listing.",
        },
        { status: 409 }
      );
    }

    const claim = await prisma.businessClaimRequest.create({
      data: {
        directoryId: directory.id,
        claimantId: user.id,
        claimantRole,
        verificationMethod,
        businessRegNumber,
        businessPhone,
        businessEmail,
        proofDocType,
        proofDocUrl,
        notes,
        status: "PENDING",
      },
    });

    return NextResponse.json({ claim }, { status: 201 });
  } catch (err) {
    console.error("Business claim submission error:", err);
    return NextResponse.json(
      { error: "Could not submit business verification claim." },
      { status: 500 }
    );
  }
}
