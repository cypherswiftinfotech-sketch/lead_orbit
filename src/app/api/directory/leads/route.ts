import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendNotificationEmail } from "@/lib/mailer";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to submit a quote request." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as {
      directoryId?: string;
      requirement?: string;
      preferredDate?: string;
      budget?: string;
      senderPhone?: string;
    };

    const directoryId = body.directoryId?.trim();
    const requirement = body.requirement?.trim();
    if (!directoryId || !requirement) {
      return NextResponse.json(
        { error: "Directory business ID and requirement are required." },
        { status: 400 }
      );
    }

    const directory = await prisma.directoryBusiness.findUnique({
      where: { id: directoryId },
    });

    if (!directory) {
      return NextResponse.json(
        { error: "Directory business not found." },
        { status: 404 }
      );
    }

    // If already claimed & converted to a ServiceListing, route directly as a native Enquiry!
    if (directory.claimStatus === "CLAIMED" && directory.convertedListingId) {
      const enquiry = await prisma.enquiry.create({
        data: {
          listingId: directory.convertedListingId,
          senderId: user.id,
          senderName: user.name,
          senderEmail: user.email,
          senderPhone: body.senderPhone?.trim() || user.phone || null,
          requirement,
          enquiryType: "ENQUIRY",
          preferredDate: body.preferredDate?.trim() || null,
          budget: body.budget?.trim() || null,
          status: "NEW",
        },
      });
      return NextResponse.json(
        {
          mode: "DIRECT_ENQUIRY",
          enquiry,
          claimUrl: `/claim/${directory.id}`,
        },
        { status: 201 }
      );
    }

    const lead = await prisma.directoryLead.create({
      data: {
        directoryId: directory.id,
        senderId: user.id,
        senderName: user.name,
        senderEmail: user.email,
        senderPhone: body.senderPhone?.trim() || user.phone || null,
        requirement,
        preferredDate: body.preferredDate?.trim() || null,
        budget: body.budget?.trim() || null,
        status: "WAITING_FOR_CLAIM",
      },
    });

    const verifiedAlternativesCount = await prisma.serviceListing.count({
      where: {
        isVerified: true,
        owner: { verificationStatus: "VERIFIED" },
        city: { contains: directory.city, mode: "insensitive" },
      },
    });

    const claimUrl = `/claim/${directory.id}`;

    if (directory.email) {
      await sendNotificationEmail({
        to: directory.email,
        subject: `New Lead Orbit customer enquiry for ${directory.name}`,
        text: `Hello ${directory.name},\n\n${user.name} (${user.email}) submitted a requirement in ${directory.city}:\n"${requirement}"\n\nClaim your free Lead Orbit business profile to reply and manage this lead: ${claimUrl}`,
        eventType: "DIRECTORY_LEAD_INVITE",
      });
    }

    return NextResponse.json(
      {
        mode: "WAITING_FOR_CLAIM",
        lead,
        claimUrl,
        verifiedAlternativesCount,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Directory lead error:", err);
    return NextResponse.json(
      { error: "Could not save quote request." },
      { status: 500 }
    );
  }
}
