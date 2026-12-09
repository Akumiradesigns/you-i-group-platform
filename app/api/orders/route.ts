import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/customer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const businessSlug = clean(body.businessSlug, 80);
    const paymentMethod = clean(body.paymentMethod, 32);
    const checkoutStartedAtMs = Number(body.checkoutStartedAt);
    const checkoutStartedAt = Number.isFinite(checkoutStartedAtMs) ? new Date(checkoutStartedAtMs) : null;
    const paymentExpiresAt = checkoutStartedAt ? new Date(checkoutStartedAt.getTime() + 30 * 60 * 1000) : null;
    if (paymentMethod === "bank-transfer" && (!checkoutStartedAt || checkoutStartedAt.getTime() > Date.now() + 60_000 || !paymentExpiresAt || paymentExpiresAt.getTime() <= Date.now())) {
      return NextResponse.json({ error: "Your 30-minute checkout window has expired. Return to your cart and start checkout again." }, { status: 410 });
    }
    if (paymentMethod && paymentMethod !== "bank-transfer") return NextResponse.json({ error: "That payment method is not available." }, { status: 400 });
    const deliveryAddress = clean(body.deliveryAddress, 1000);
    const requestedItems = Array.isArray(body.items) ? body.items : [];

    if (!businessSlug || deliveryAddress.length < 10 || requestedItems.length < 1 || requestedItems.length > 30) {
      return NextResponse.json({ error: "Choose items and enter a complete delivery address to continue." }, { status: 400 });
    }

    const items: { itemType: "product" | "vehicle"; productId: string; variantId: string | null; quantity: number }[] = requestedItems.map((item: any) => ({
      itemType: item?.itemType === "vehicle" ? "vehicle" : "product",
      productId: clean(item?.productId, 100),
      variantId: clean(item?.variantId, 100) || null,
      quantity: Number(item?.quantity)
    }));
    const vehicleOrder = businessSlug === "autos" && items.every(item => item.itemType === "vehicle");
    if (items.some(item => item.itemType === "vehicle") && !vehicleOrder) return NextResponse.json({ error: "Vehicle orders must be checked out separately from other products." }, { status: 400 });
    if (vehicleOrder && items.some(item => item.quantity !== 1 || item.variantId)) return NextResponse.json({ error: "Each vehicle must be ordered individually." }, { status: 400 });

    if (items.some(item => !item.productId || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 50)) {
      return NextResponse.json({ error: "One or more cart items are invalid. Please review your cart." }, { status: 400 });
    }

    const account = await getCustomerSession();
    const guestName = clean(body.name, 100);
    const guestEmail = clean(body.email, 254).toLowerCase();
    const guestPhone = clean(body.phone, 25);
    if (!account && (guestName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail) || guestPhone.replace(/\D/g, "").length < 7)) {
      return NextResponse.json({ error: "Enter your name, a valid email address and a phone number." }, { status: 400 });
    }

    if (vehicleOrder) {
      const order = await prisma.$transaction(async tx => {
        const business = await tx.business.findUnique({ where: { slug: "autos", isActive: true }, select: { id: true, name: true, whatsappNumber: true } });
        if (!business) throw new Error("BUSINESS_NOT_FOUND");
        const paymentSettings = await tx.businessPaymentSettings.findUnique({ where: { businessId: business.id } });
        if (paymentSettings?.bankTransferEnabled) {
          if (paymentMethod !== "bank-transfer") throw new Error("PAYMENT_METHOD_REQUIRED");
          if (!paymentSettings.bankName?.trim() || !paymentSettings.bankAccountName?.trim() || !paymentSettings.bankAccountNumber?.trim()) throw new Error("PAYMENT_METHOD_UNAVAILABLE");
        } else if (paymentMethod) throw new Error("PAYMENT_METHOD_UNAVAILABLE");
        const vehicles = await tx.vehicle.findMany({ where: { id: { in: items.map(item => item.productId) }, businessId: business.id, isActive: true, availability: "AVAILABLE" }, select: { id: true, make: true, model: true, year: true, trim: true, priceKobo: true } });
        if (vehicles.length !== new Set(items.map(item => item.productId)).size) throw new Error("VEHICLE_UNAVAILABLE");
        let total = BigInt(0);
        const lines = items.map(item => {
          const vehicle = vehicles.find(v => v.id === item.productId)!;
          total += vehicle.priceKobo;
          return { id: randomBytes(16).toString("hex"), productId: null, productName: [vehicle.year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(" "), sku: "VEH-" + vehicle.id, quantity: 1, unitPriceKobo: vehicle.priceKobo, lineTotalKobo: vehicle.priceKobo, vehicleId: vehicle.id };
        });
        let customerId: string, customerName: string, customerEmail: string | null, customerPhone: string;
        if (account) {
          const customer = await tx.customer.findUnique({ where: { accountId: account.id }, select: { id: true } });
          if (!customer) throw new Error("CUSTOMER_PROFILE_MISSING");
          customerId = customer.id; customerName = account.name; customerEmail = account.email; customerPhone = account.phone;
        } else {
          const customer = await tx.customer.create({ data: { name: guestName, email: guestEmail, phone: guestPhone }, select: { id: true, name: true, email: true, phone: true } });
          customerId = customer.id; customerName = customer.name; customerEmail = customer.email; customerPhone = customer.phone;
        }
        const reference = "YI-ORD-" + randomBytes(5).toString("hex").toUpperCase();
        const created = await tx.order.create({
          data: { businessId: business.id, customerId, reference, customerName, customerEmail, customerPhone, deliveryAddress, status: "PENDING_PAYMENT", paymentMethod: paymentMethod || null, paymentExpiresAt: paymentMethod === "bank-transfer" ? paymentExpiresAt : null, currency: "NGN", subtotalKobo: total, deliveryKobo: BigInt(0), totalKobo: total,
            items: { create: lines.map(({ id, productId, productName, sku, quantity, unitPriceKobo, lineTotalKobo }) => ({ id, productId, productName, sku, quantity, unitPriceKobo, lineTotalKobo })) } },
          select: { id: true, reference: true, status: true, totalKobo: true, paymentExpiresAt: true, customerPhone: true, business: { select: { name: true } } }
        });
        for (const line of lines) {
          const reserved = await tx.vehicle.updateMany({ where: { id: line.vehicleId, businessId: business.id, isActive: true, availability: "AVAILABLE" }, data: { availability: "RESERVED" } });
          if (reserved.count !== 1) throw new Error("VEHICLE_UNAVAILABLE");
        }
        await tx.$executeRaw`INSERT INTO public."OrderStatusUpdate" ("id","orderId","status","note","visibleToCustomer","createdAt") VALUES (${"osu_" + randomBytes(16).toString("hex")}, ${created.id}, 'PENDING_PAYMENT', 'Your vehicle order has been received by YOU & I Autos.', TRUE, NOW())`;
        const payload = { businessName: business.name, reference, customerName, customerEmail, customerPhone, deliveryAddress, totalKobo: total.toString(), items: lines.map(line => ({ name: line.productName, sku: line.sku, quantity: 1, lineTotalKobo: line.lineTotalKobo.toString() })) };
        await tx.$executeRaw`INSERT INTO public."BusinessNotification" ("id","businessId","eventType","recipientNumber","payload","status","createdAt","updatedAt") VALUES (${"bn_" + randomBytes(16).toString("hex")}, ${business.id}, 'ORDER_CREATED', ${business.whatsappNumber}, ${JSON.stringify(payload)}::jsonb, 'PENDING_PROVIDER_SETUP', NOW(), NOW())`;
        return created;
      });
      if (order && process.env.RESEND_API_KEY) {
        try {
          const details = await prisma.order.findFirst({ where: { reference: order.reference }, select: { customerName: true, customerEmail: true, totalKobo: true, items: { select: { productName: true, quantity: true } } } });
          if (details?.customerEmail) {
            const amount = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(Number(details.totalKobo) / 100);
            const rows = details.items.map(line => "<li>" + escapeHtml(line.productName) + " × " + line.quantity + "</li>").join("");
            const html = "<div style='font-family:Arial,sans-serif;line-height:1.6'><h1>Vehicle order received</h1><p>Hello " + escapeHtml(details.customerName) + ",</p><p>Your vehicle order with YOU &amp; I Autos has been received.</p><p><strong>Order reference:</strong> " + escapeHtml(order.reference) + "<br><strong>Status:</strong> Received — awaiting payment confirmation<br><strong>Total:</strong> " + amount + "</p><ul>" + rows + "</ul><p>Keep this reference to track your order. Our team will contact you to confirm availability, inspection and payment arrangements.</p></div>";
            const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ from: "You & I Group <orders@notify.youandicreation.site>", to: [details.customerEmail], subject: "We received your vehicle order — " + order.reference, html }) });
            if (!response.ok) console.error("Autos order email was not accepted by Resend", response.status, await response.text());
          }
        } catch (emailError) { console.error("Autos order receipt email failed", emailError); }
      }
      return NextResponse.json({ reference: order.reference, status: order.status, totalKobo: order.totalKobo.toString(), business: order.business.name, customerPhone: order.customerPhone, paymentExpiresAt: order.paymentExpiresAt?.toISOString() ?? null }, { status: 201, headers: { "Cache-Control": "no-store" } });
    }

    const order = await prisma.$transaction(async tx => {
      const business = await tx.business.findUnique({
        where: { slug: businessSlug, isActive: true },
        select: { id: true, name: true, whatsappNumber: true }
      });
      if (!business) throw new Error("BUSINESS_NOT_FOUND");
      const paymentSettings = await tx.businessPaymentSettings.findUnique({ where: { businessId: business.id } });
      if (paymentSettings?.bankTransferEnabled) {
        if (paymentMethod !== "bank-transfer") throw new Error("PAYMENT_METHOD_REQUIRED");
        if (!paymentSettings.bankName?.trim() || !paymentSettings.bankAccountName?.trim() || !paymentSettings.bankAccountNumber?.trim()) throw new Error("PAYMENT_METHOD_UNAVAILABLE");
      } else if (paymentMethod) throw new Error("PAYMENT_METHOD_UNAVAILABLE");

      const products = await tx.product.findMany({
        where: { id: { in: items.map(item => item.productId) }, businessId: business.id, isActive: true },
        select: {
          id: true, sku: true, name: true, priceKobo: true, stock: true,
          variants: { where: { isActive: true }, select: { id: true, sku: true, size: true, color: true, priceKobo: true, stock: true } }
        }
      });
      if (products.length !== new Set(items.map(item => item.productId)).size) throw new Error("CART_CHANGED");

      const requestedByProduct = new Map<string, number>();
      const requestedByVariant = new Map<string, number>();
      for (const item of items) {
        requestedByProduct.set(item.productId, (requestedByProduct.get(item.productId) || 0) + item.quantity);
        if (item.variantId) requestedByVariant.set(item.variantId, (requestedByVariant.get(item.variantId) || 0) + item.quantity);
      }
      for (const product of products) {
        if ((requestedByProduct.get(product.id) || 0) > product.stock) throw new Error("INSUFFICIENT_AVAILABLE_STOCK");
      }

      let subtotalKobo = BigInt(0);
      const orderItems = items.map(item => {
        const product = products.find(candidate => candidate.id === item.productId)!;
        const variant = item.variantId ? product.variants.find(candidate => candidate.id === item.variantId) : null;
        if (item.variantId && !variant) throw new Error("VARIANT_UNAVAILABLE");
        if (variant && (requestedByVariant.get(variant.id) || 0) > variant.stock) throw new Error("INSUFFICIENT_AVAILABLE_VARIANT_STOCK");
        if (!item.variantId && product.variants.length > 0) throw new Error("CHOOSE_VARIANT");
        const unitPriceKobo = variant ? variant.priceKobo : product.priceKobo;
        const lineTotalKobo = unitPriceKobo * BigInt(item.quantity);
        subtotalKobo += lineTotalKobo;
        const optionLabel = variant ? [variant.size, variant.color].filter(Boolean).join(" / ") : "";
        return {
          id: randomBytes(16).toString("hex"),
          productId: product.id,
          productVariantId: variant?.id ?? null,
          productName: optionLabel ? product.name + " (" + optionLabel + ")" : product.name,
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

      const reference = "YI-ORD-" + randomBytes(5).toString("hex").toUpperCase();
      const createdOrder = await tx.order.create({
        data: {
          businessId: business.id,
          customerId,
          reference,
          customerName,
          customerEmail,
          customerPhone,
          deliveryAddress,
          status: "PENDING_PAYMENT",
          paymentMethod: paymentMethod || null,
          paymentExpiresAt: paymentMethod === "bank-transfer" ? paymentExpiresAt : null,
          currency: "NGN",
          subtotalKobo,
          deliveryKobo: BigInt(0),
          totalKobo: subtotalKobo,
          items: {
            create: orderItems.map(({ id, productId, productName, sku, quantity, unitPriceKobo, lineTotalKobo }) => ({
              id, productId, productName, sku, quantity, unitPriceKobo, lineTotalKobo
            }))
          }
        },
        select: {
          id: true, reference: true, status: true, totalKobo: true, paymentExpiresAt: true, customerPhone: true,
          business: { select: { name: true } }
        }
      });

      // Keep the selected product option on each order line. Unpaid orders
      // do not reserve or deduct stock; payment confirmation rechecks it.
      for (const line of orderItems) {
        await tx.$executeRaw`UPDATE public."OrderItem" SET "productVariantId" = ${line.productVariantId} WHERE "id" = ${line.id} AND "orderId" = ${createdOrder.id}`;
      }

      // Persist an order-received update for the customer account and
      // guest order tracker. This is an in-app notification; no SMS/email
      // provider is called from checkout.
      await tx.$executeRaw`INSERT INTO public."OrderStatusUpdate"
        ("id", "orderId", "status", "note", "visibleToCustomer", "createdAt")
        VALUES (${"osu_" + randomBytes(16).toString("hex")}, ${createdOrder.id},
          'PENDING_PAYMENT', ${"Your order has been received by " + business.name + "."},
          TRUE, NOW())`;

      const notificationPayload = {
        businessName: business.name,
        reference: createdOrder.reference,
        customerName,
        customerEmail,
        customerPhone,
        deliveryAddress,
        totalKobo: subtotalKobo.toString(),
        items: orderItems.map(line => ({
          name: line.productName,
          sku: line.sku,
          quantity: line.quantity,
          lineTotalKobo: line.lineTotalKobo.toString()
        }))
      };
      await tx.$executeRaw`INSERT INTO public."BusinessNotification"
        ("id", "businessId", "eventType", "recipientNumber", "payload", "status", "createdAt", "updatedAt")
        VALUES (${"bn_" + randomBytes(16).toString("hex")}, ${business.id}, 'ORDER_CREATED',
          ${business.whatsappNumber}, ${JSON.stringify(notificationPayload)}::jsonb,
          'PENDING_PROVIDER_SETUP', NOW(), NOW())`;

      return createdOrder;
    });

    // Send the customer a receipt email after the order transaction commits.
    // Email delivery is best-effort: a provider outage must not undo a valid order.
    if (order && process.env.RESEND_API_KEY) {
      try {
        const orderDetails = await prisma.order.findFirst({
          where: { reference: order.reference },
          select: {
            customerName: true, customerEmail: true, currency: true, totalKobo: true,
            items: { select: { productName: true, quantity: true, lineTotalKobo: true } },
          },
        });
        if (orderDetails?.customerEmail) {
          const naira = (value: bigint) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(Number(value) / 100);
          const itemRows = (orderDetails.items ?? []).map(item =>
            `<tr><td style="padding:10px 0;border-bottom:1px solid #eee;">${escapeHtml(item.productName)} × ${item.quantity}</td><td style="padding:10px 0;border-bottom:1px solid #eee;text-align:right;">${naira(item.lineTotalKobo)}</td></tr>`
          ).join("");
          const html = `<div style="font-family:Arial,sans-serif;color:#171717;max-width:600px;margin:auto;line-height:1.6"><h1 style="font-size:24px">Thank you for your order</h1><p>Hello ${escapeHtml(orderDetails.customerName)},</p><p>We have received your order with <strong>${escapeHtml(order.business.name)}</strong>.</p><p><strong>Order reference:</strong> ${escapeHtml(order.reference)}<br><strong>Status:</strong> Received — awaiting payment confirmation</p><table style="width:100%;border-collapse:collapse">${itemRows}<tr><td style="padding:14px 0;font-weight:bold">Total</td><td style="padding:14px 0;text-align:right;font-weight:bold">${naira(orderDetails.totalKobo)}</td></tr></table><p>Keep your order reference to track updates. We will notify you when its status changes.</p><p>Regards,<br>You &amp; I Group</p></div>`;
          const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              from: "You & I Group <orders@notify.youandicreation.site>",
              to: [orderDetails.customerEmail],
              subject: `We received your order — ${order.reference}`,
              html,
            }),
          });
          if (!response.ok) console.error("Order receipt email was not accepted by Resend", response.status, await response.text());
        }
      } catch (emailError) {
        console.error("Order receipt email failed", emailError);
      }
    }

    return NextResponse.json({
      reference: order.reference,
      status: order.status,
      totalKobo: order.totalKobo.toString(),
      business: order.business.name,
      customerPhone: order.customerPhone,
      paymentExpiresAt: order.paymentExpiresAt?.toISOString() ?? null
    }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const knownErrors: Record<string, string> = {
      BUSINESS_NOT_FOUND: "This business is not currently available.",
      PAYMENT_METHOD_REQUIRED: "Choose an available payment method to continue.",
      PAYMENT_METHOD_UNAVAILABLE: "That payment method is not currently available for this business.",
      CART_CHANGED: "One or more products are no longer available. Please refresh your cart.",
      VARIANT_UNAVAILABLE: "A selected product option is no longer available. Please update your cart.",
      CHOOSE_VARIANT: "Please select an option for each product before checkout.",
      CUSTOMER_PROFILE_MISSING: "Your account profile could not be matched. Please sign out and sign in again.",
      INSUFFICIENT_AVAILABLE_STOCK: "One or more items no longer have enough available stock. Please refresh your cart.",
      INSUFFICIENT_AVAILABLE_VARIANT_STOCK: "A selected product option no longer has enough stock. Please refresh your cart.",
      PRODUCT_UNAVAILABLE: "A product in your cart is no longer available.",
      PRODUCT_OPTION_UNAVAILABLE: "A selected product option is no longer available.",
      VEHICLE_UNAVAILABLE: "One or more selected vehicles are no longer available. Please refresh the collection."
    };
    if (knownErrors[message]) return NextResponse.json({ error: knownErrors[message] }, { status: 409 });
    console.error("Order submission failed", error);
    return NextResponse.json({ error: "We could not submit your order right now. Please try again." }, { status: 503 });
  }
}
