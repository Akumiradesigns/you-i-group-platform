import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/customer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const businessSlug = clean(body.businessSlug, 80);
    const deliveryAddress = clean(body.deliveryAddress, 1000);
    const requestedItems = Array.isArray(body.items) ? body.items : [];

    if (!businessSlug || deliveryAddress.length < 10 || requestedItems.length < 1 || requestedItems.length > 30) {
      return NextResponse.json({ error: "Choose items and enter a delivery address to continue." }, { status: 400 });
    }

    const items: { productId: string; variantId: string | null; quantity: number }[] = requestedItems.map((item: any) => ({
      productId: clean(item?.productId, 100),
      variantId: clean(item?.variantId, 100) || null,
      quantity: Number(item?.quantity)
    }));

    if (items.some((item: { productId: string; quantity: number }) =>
      !item.productId || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 50
    )) {
      return NextResponse.json({ error: "One or more cart items are invalid. Please review your cart." }, { status: 400 });
    }

    // Vehicles are handled as direct enquiries, not paid product checkout orders.
    if (requestedItems.some((item: any) => item?.itemType === "vehicle")) {
      return NextResponse.json({ error: "Vehicle enquiries are arranged directly with YOU & I Autos. Please remove vehicles from this checkout and contact Autos." }, { status: 400 });
    }

    const account = await getCustomerSession();
    const guestName = clean(body.name, 100);
    const guestEmail = clean(body.email, 254).toLowerCase();
    const guestPhone = clean(body.phone, 25);
    if (!account && (guestName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail) || guestPhone.replace(/\D/g, "").length < 7)) {
      return NextResponse.json({ error: "Enter your name, a valid email address and a phone number." }, { status: 400 });
    }

    const order = await prisma.$transaction(async tx => {
      const business = await tx.business.findUnique({
        where: { slug: businessSlug, isActive: true },
        select: { id: true, name: true }
      });
      if (!business) throw new Error("BUSINESS_NOT_FOUND");

      const products = await tx.product.findMany({
        where: { id: { in: items.map(item => item.productId) }, businessId: business.id, isActive: true },
        select: {
          id: true, sku: true, name: true, priceKobo: true, stock: true,
          variants: { where: { isActive: true }, select: { id: true, sku: true, priceKobo: true, stock: true } }
        }
      });
      if (products.length !== new Set(items.map(item => item.productId)).size) throw new Error("CART_CHANGED");

      let subtotalKobo = BigInt(0);
      const orderItems = items.map(item => {
        const product = products.find(candidate => candidate.id === item.productId)!;
        const variant = item.variantId ? product.variants.find(candidate => candidate.id === item.variantId) : null;
        if (item.variantId && !variant) throw new Error("VARIANT_UNAVAILABLE");
        if (!item.variantId && product.variants.length > 0) throw new Error("CHOOSE_VARIANT");
        const availableStock = variant ? variant.stock : product.stock;
        if (item.quantity > availableStock) throw new Error("INSUFFICIENT_STOCK");
        const unitPriceKobo = variant ? variant.priceKobo : product.priceKobo;
        const lineTotalKobo = unitPriceKobo * BigInt(item.quantity);
        subtotalKobo += lineTotalKobo;
        return {
          productId: product.id,
          productName: product.name,
          sku: variant?.sku ?? product.sku,
          quantity: item.quantity,
          unitPriceKobo,
          lineTotalKobo
        };
      });

      let customerId: string;
      let customerName: string;
      let customerEmail: string | null;
      let customerPhone: string;
      if (account) {
        const customer = await tx.customer.findUnique({ where: { accountId: account.id }, select: { id: true } });
        if (!customer) throw new Error("CUSTOMER_PROFILE_MISSING");
        customerId = customer.id;
        customerName = account.name;
        customerEmail = account.email;
        customerPhone = account.phone;
      } else {
        const customer = await tx.customer.create({
          data: { name: guestName, email: guestEmail, phone: guestPhone },
          select: { id: true, name: true, email: true, phone: true }
        });
        customerId = customer.id;
        customerName = customer.name;
        customerEmail = customer.email;
        customerPhone = customer.phone;
      }

      const reference = `YI-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
      return tx.order.create({
        data: {
          businessId: business.id,
          customerId,
          reference,
          customerName,
          customerEmail,
          customerPhone,
          deliveryAddress,
          status: "PENDING_PAYMENT",
          currency: "NGN",
          subtotalKobo,
          deliveryKobo: BigInt(0),
          totalKobo: subtotalKobo,
          items: { create: orderItems }
        },
        select: {
          reference: true, status: true, totalKobo: true,
          business: { select: { name: true } }
        }
      });
    });

    return NextResponse.json({
      reference: order.reference,
      status: order.status,
      totalKobo: order.totalKobo.toString(),
      business: order.business.name
    }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const knownErrors: Record<string, string> = {
      BUSINESS_NOT_FOUND: "This business is not currently available.",
      CART_CHANGED: "One or more products are no longer available. Please refresh your cart.",
      VARIANT_UNAVAILABLE: "A selected product option is no longer available. Please update your cart.",
      CHOOSE_VARIANT: "Please select an option for each product before checkout.",
      INSUFFICIENT_STOCK: "One or more items no longer have enough stock. Please update your cart.",
      CUSTOMER_PROFILE_MISSING: "Your account profile could not be matched. Please sign out and sign in again."
    };
    if (knownErrors[message]) return NextResponse.json({ error: knownErrors[message] }, { status: 409 });
    console.error("Order submission failed", error);
    return NextResponse.json({ error: "We could not submit your order right now. Please try again." }, { status: 503 });
  }
}
