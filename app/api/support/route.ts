import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const businesses = ["creation", "management", "sweep-feet", "autos", "structural"];
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
const hashToken = (value: string) => createHash("sha256").update(value).digest("hex");

async function customerIdentity() {
  const account = await getCustomerSession();
  if (!account) return null;
  const customer = await prisma.customer.findUnique({ where: { accountId: account.id }, select: { id: true } });
  return { account, customerId: customer?.id ?? null };
}

export async function GET() {
  try {
    const identity = await customerIdentity();
    if (!identity) return NextResponse.json({ error: "Sign in to view saved conversations." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    if (!identity.customerId) return NextResponse.json({ conversations: [] }, { headers: { "Cache-Control": "no-store" } });
    const conversations = await prisma.conversation.findMany({
      where: { customerId: identity.customerId },
      orderBy: { updatedAt: "desc" },
      take: 30,
      select: { id: true, subject: true, status: true, createdAt: true, updatedAt: true, business: { select: { name: true, slug: true } }, messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true, createdAt: true, senderType: true } } }
    });
    return NextResponse.json({ conversations }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Support conversations could not be loaded", error);
    return NextResponse.json({ error: "Support is temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const businessSlug = clean(body.businessSlug, 40).toLowerCase();
    const subject = clean(body.subject, 120);
    const message = clean(body.message, 3000);
    const orderReference = clean(body.orderReference, 60).toUpperCase();
    if (!businesses.includes(businessSlug) || subject.length < 3 || message.length < 1) {
      return NextResponse.json({ error: "Choose a business, enter a subject and write your message." }, { status: 400 });
    }
    const identity = await customerIdentity();
    let customerId = identity?.customerId ?? null;
    let customerName = identity?.account.name ?? clean(body.name, 100);
    let customerEmail = identity?.account.email ?? clean(body.email, 254).toLowerCase();
    let customerPhone = identity?.account.phone ?? clean(body.phone, 25);
    if (!identity && (customerName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) || customerPhone.replace(/\D/g, "").length < 7)) {
      return NextResponse.json({ error: "Enter your name, a valid email address and phone number." }, { status: 400 });
    }
    const business = await prisma.business.findUnique({ where: { slug: businessSlug }, select: { id: true, name: true, isActive: true } });
    if (!business?.isActive) return NextResponse.json({ error: "This business is currently unavailable." }, { status: 404 });
    let linkedOrderId: string | null = null;
    if (orderReference) {
      const matchedOrder = await prisma.order.findFirst({ where: { businessId: business.id, reference: orderReference, ...(identity?.customerId ? { customerId: identity.customerId } : { customerPhone }) }, select: { id: true } });
      if (!matchedOrder) return NextResponse.json({ error: "We could not match that order reference to your details for this business. Check the reference and phone number." }, { status: 400 });
      linkedOrderId = matchedOrder.id;
    }
    const rawGuestToken = identity ? null : randomBytes(32).toString("base64url");
    const conversation = await prisma.$transaction(async tx => {
      // Only link conversations to verified signed-in customer accounts.
      // Guest contact details are unverified and must never attach a chat to
      // an existing customer profile. A guest's order can still be linked
      // after the order reference and phone number have been matched above.
      if (identity && !customerId) {
        customerId = (await tx.customer.create({
          data: { name: customerName, email: customerEmail || null, phone: customerPhone, accountId: identity.account.id },
          select: { id: true }
        })).id;
      }
      return tx.conversation.create({
        data: {
          businessId: business.id, customerId: identity ? customerId : null, subject, orderId: linkedOrderId,
          guestAccessTokenHash: rawGuestToken ? hashToken(rawGuestToken) : null,
          messages: { create: { senderType: "CUSTOMER", body: message } }
        },
        select: { id: true, subject: true, status: true, createdAt: true, business: { select: { name: true } } }
      });
    });
    return NextResponse.json({ conversation, guestAccessToken: rawGuestToken }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Support conversation could not be created", error);
    return NextResponse.json({ error: "We could not start your conversation. Please try again." }, { status: 503 });
  }
}
