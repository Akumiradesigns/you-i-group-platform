import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const allowedBusinessSlugs = new Set([
  "creation",
  "sweep-feet",
  "management",
  "autos",
  "structural",
]);

export async function GET(request: NextRequest) {
  const businessSlug = request.nextUrl.searchParams.get("business")?.trim().toLowerCase();

  if (!businessSlug || !allowedBusinessSlugs.has(businessSlug)) {
    return NextResponse.json({ error: "Choose a valid business." }, { status: 400 });
  }

  try {
    const business = await prisma.business.findUnique({
      where: { slug: businessSlug, isActive: true },
      select: {
        id: true,
        name: true,
        paymentSettings: {
          select: {
            bankTransferEnabled: true,
            bankName: true,
            bankAccountName: true,
            bankAccountNumber: true,
            flutterwaveEnabled: true,
          },
        },
      },
    });

    if (!business) {
      return NextResponse.json({ error: "This business is not currently available." }, { status: 404 });
    }

    const settings = business.paymentSettings;
    const bankTransfer = settings?.bankTransferEnabled &&
      settings.bankName?.trim() &&
      settings.bankAccountName?.trim() &&
      settings.bankAccountNumber?.trim()
      ? {
          enabled: true,
          bankName: settings.bankName,
          accountName: settings.bankAccountName,
          accountNumber: settings.bankAccountNumber,
        }
      : { enabled: false };

    return NextResponse.json({
      business: { slug: businessSlug, name: business.name },
      methods: {
        bankTransfer,
        flutterwave: { enabled: settings?.flutterwaveEnabled === true },
      },
    }, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "Vary": "Cookie",
      },
    });
  } catch (error) {
    console.error("Payment options lookup failed", error);
    return NextResponse.json({ error: "Payment options are temporarily unavailable." }, { status: 503 });
  }
}
