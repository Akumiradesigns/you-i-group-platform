import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type RequestedItem = { itemId?: unknown; variantId?: unknown; itemType?: unknown; quantity?: unknown };
type RequestedBusiness = { businessSlug?: unknown; items?: unknown };

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

function phoneDigits(value: string) {
  return value.replace(/[^0-9]/g, "");
}

function makeReference() {
  return "YI-ORD-" + randomBytes(5).toString("hex").toUpperCase();
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (clean(body.website, 200)) return NextResponse.json({ error: "Unable to submit this order." }, { status: 400 });
    const customerName = clean(body.customerName, 100);
    const customerPhone = clean(body.customerPhone, 25);
    const customerEmail = clean(body.customerEmail, 254).toLowerCase();
    const deliveryAddress = clean(body.deliveryAddress, 1000);
    const digits = phoneDigits(customerPhone);
    const requested = Array.isArray(body.orders) ? body.orders as RequestedBusiness[] : [];
    const paymentMethod = clean(body.paymentMethod, 32);
    const checkoutStartedAtMs = Number(body.checkoutStartedAt);
    const checkoutStartedAt = Number.isFinite(checkoutStartedAtMs) ? new Date(checkoutStartedAtMs) : null;
    const paymentExpiresAt = checkoutStartedAt ? new Date(checkoutStartedAt.getTime() + 30 * 60 * 1000) : null;
    if (paymentMethod === "bank-transfer" && (!checkoutStartedAt || checkoutStartedAt.getTime() > Date.now() + 60_000 || !paymentExpiresAt || paymentExpiresAt.getTime() <= Date.now())) {
      return NextResponse.json({ error: "Your 30-minute checkout window has expired. Return to your cart and start checkout again." }, { status: 410 });
    }
    if (paymentMethod && paymentMethod !== "bank-transfer") return NextResponse.json({ error: "That payment method is not available." }, { status: 400 });

    if (!customerName || !customerPhone || !customerEmail || !deliveryAddress) {
      return NextResponse.json({ error: "Please provide your full name, email address, phone number and delivery address." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return NextResponse.json({ error: "Enter a valid email address so we can send your order confirmation." }, { status: 400 });
    }
    if (digits.length < 7 || digits.length > 15) {
      return NextResponse.json({ error: "Enter a valid contact phone number." }, { status: 400 });
    }
    if (!requested.length || requested.length > 5) {
      return NextResponse.json({ error: "Your cart must contain items from one or more active group businesses." }, { status: 400 });
    }

    const created = await prisma.$transaction(async (tx) => {
      const seenBusinesses = new Set<string>();
      const results: Array<{
        reference: string; businessSlug: string; businessName: string;
        whatsappNumber: string | null; totalKobo: string; paymentMethod: string | null; paymentExpiresAt: string | null;
        bankTransfer: { bankName: string; accountName: string; accountNumber: string } | null;
        items: Array<{ name: string; quantity: number; unitPriceKobo: string }>;
      }> = [];

      const orderedGroups = [...requested].sort((a, b) => clean(a.businessSlug, 50).localeCompare(clean(b.businessSlug, 50)));
      for (const group of orderedGroups) {
        const businessSlug = clean(group.businessSlug, 50);
        const inputItems = Array.isArray(group.items) ? group.items as RequestedItem[] : [];
        if (!businessSlug || !inputItems.length || inputItems.length > 50 || seenBusinesses.has(businessSlug)) {
          throw new Error("One of the business orders has invalid items.");
        }
        seenBusinesses.add(businessSlug);
        const business = await tx.business.findUnique({
          where: { slug: businessSlug, isActive: true },
          select: { id: true, slug: true, name: true, whatsappNumber: true }
        });
        if (!business) throw new Error("A business in your cart is no longer available.");
        const paymentSettings = await tx.businessPaymentSettings.findUnique({ where: { businessId: business.id } });
        const bankTransferReady = paymentSettings?.bankTransferEnabled === true &&
          Boolean(paymentSettings.bankName?.trim() && paymentSettings.bankAccountName?.trim() && paymentSettings.bankAccountNumber?.trim());
        if (paymentSettings?.bankTransferEnabled && !bankTransferReady) throw new Error("PAYMENT_METHOD_UNAVAILABLE");
        if (bankTransferReady && !paymentMethod) throw new Error("PAYMENT_METHOD_REQUIRED");
        if (!bankTransferReady && paymentMethod) throw new Error("PAYMENT_METHOD_UNAVAILABLE");

        const orderLines: Array<{
          productId: string; productVariantId: string | null; productName: string; sku: string;
          quantity: number; unitPriceKobo: bigint; lineTotalKobo: bigint;
        }> = [];
        let subtotal = 0n;
        const seenItems = new Set<string>();
        const quantitiesByProduct = new Map<string, number>();

        for (const item of inputItems) {
          const productId = clean(item.itemId, 100);
          const variantId = clean(item.variantId, 100);
          const quantity = Number(item.quantity);
          if (item.itemType !== "product") throw new Error("Vehicle purchases are handled through the Autos enquiry process for now.");
          const itemKey = productId + ":" + (variantId || "base");
          if (!productId || seenItems.has(itemKey) || !Number.isSafeInteger(quantity) || quantity < 1) {
            throw new Error("A cart item has an invalid product or quantity.");
          }
          seenItems.add(itemKey);
          const product = await tx.product.findFirst({
            where: { id: productId, businessId: business.id, isActive: true },
            select: {
              id: true, sku: true, name: true, priceKobo: true, stock: true,
              variants: { where: { isActive: true }, select: { id: true, sku: true, size: true, color: true, priceKobo: true, stock: true } }
            }
          });
          if (!product) throw new Error("A product in your cart is no longer available. Please refresh your cart.");

          let sku = product.sku;
          let name = product.name;
          let price = product.priceKobo;
          let availableStock = product.stock;

          if (product.variants.length) {
            if (!variantId) throw new Error(`Please select a size or option for ${product.name}.`);
            const variant = product.variants.find((entry) => entry.id === variantId);
            if (!variant) throw new Error(`The selected option for ${product.name} is no longer available.`);
            sku = variant.sku;
            price = variant.priceKobo;
            availableStock = variant.stock;
            const labels = [variant.size, variant.color].filter(Boolean);
            if (labels.length) name += " (" + labels.join(" / ") + ")";
          } else if (variantId) {
            throw new Error(`The selected option for ${product.name} is no longer available.`);
          }

          const aggregateQuantity = (quantitiesByProduct.get(product.id) || 0) + quantity;
          if (quantity > availableStock || aggregateQuantity > product.stock) {
            throw new Error(`${name} does not have enough available stock for this quantity. Please update your cart.`);
          }
          quantitiesByProduct.set(product.id, aggregateQuantity);
          const lineTotal = price * BigInt(quantity);
          subtotal += lineTotal;
          orderLines.push({
            productId: product.id, productVariantId: variantId || null, productName: name, sku,
            quantity, unitPriceKobo: price, lineTotalKobo: lineTotal
          });
        }

        const reference = makeReference();
        const order = await tx.order.create({
          data: {
            businessId: business.id,
            reference,
            customerName,
            customerEmail,
            customerPhone,
            deliveryAddress,
            status: "PENDING_PAYMENT",
            paymentMethod: paymentMethod || null,
            paymentExpiresAt: paymentMethod === "bank-transfer" ? paymentExpiresAt : null,
            currency: "NGN",
            subtotalKobo: subtotal,
            deliveryKobo: 0n,
            totalKobo: subtotal,
            items: { create: orderLines }
          },
          select: { id: true, reference: true, totalKobo: true }
        });

        // No stock is reserved or deducted for an unpaid order. Stock is checked
        // again atomically when the business confirms that payment was received.

        await tx.businessNotification.create({
          data: {
            businessId: business.id,
            eventType: "ORDER_CREATED",
            recipientNumber: business.whatsappNumber,
            status: "PENDING_PROVIDER_SETUP",
            payload: {
              businessName: business.name,
              reference: order.reference,
              customerName,
              customerPhone,
              customerAddress: deliveryAddress,
              totalKobo: subtotal.toString(),
              items: orderLines.map((line) => ({
                name: line.productName, sku: line.sku,
                quantity: line.quantity, lineTotalKobo: line.lineTotalKobo.toString()
              }))
            }
          }
        });

        results.push({
          reference: order.reference,
          businessSlug: business.slug,
          businessName: business.name,
          whatsappNumber: business.whatsappNumber,
          totalKobo: order.totalKobo.toString(),
          paymentMethod: paymentMethod || null,
          paymentExpiresAt: paymentMethod === "bank-transfer" ? paymentExpiresAt!.toISOString() : null,
          bankTransfer: bankTransferReady ? { bankName: paymentSettings!.bankName!, accountName: paymentSettings!.bankAccountName!, accountNumber: paymentSettings!.bankAccountNumber! } : null,
          items: orderLines.map((line) => ({
            name: line.productName, quantity: line.quantity,
            unitPriceKobo: line.unitPriceKobo.toString()
          }))
        });
      }
      return results;
    });

    // Send a receipt after the order transaction commits. Email delivery failure
    // must never undo or duplicate a successfully recorded customer order.
    if (process.env.RESEND_API_KEY && customerEmail) {
      await Promise.all(created.map(async (order) => {
        try {
          const itemRows = order.items.map((item) => `<li>${escapeHtml(item.name)} × ${item.quantity} — ₦${(Number(item.unitPriceKobo) / 100).toLocaleString("en-NG")}</li>`).join("");
          const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://you-i-group-platform-production.up.railway.app").replace(/\/$/, "");
          const bankInstructions = order.paymentMethod === "bank-transfer" && order.bankTransfer ? `<div style="padding:16px;background:#f7f4ee;border:1px solid #e6dfd4;margin:18px 0"><h3>Bank transfer details</h3><p><strong>Bank:</strong> ${escapeHtml(order.bankTransfer.bankName)}</p><p><strong>Account name:</strong> ${escapeHtml(order.bankTransfer.accountName)}</p><p><strong>Account number:</strong> ${escapeHtml(order.bankTransfer.accountNumber)}</p><p>Use your order reference ${escapeHtml(order.reference)} as the transfer narration. Your order remains pending until the business verifies receipt.</p></div>` : "";
          const tracker = `${baseUrl}/customer?reference=${encodeURIComponent(order.reference)}#track-order`;
          const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              from: "You & I Group <orders@notify.youandicreation.site>",
              to: [customerEmail],
              subject: `We received your ${order.businessName} order — ${order.reference}`,
              html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#292720;max-width:600px;margin:auto"><h2>Thank you for your order, ${escapeHtml(customerName)}.</h2><p>Your order request has been received by <strong>${escapeHtml(order.businessName)}</strong>.</p><p><strong>Order reference:</strong> ${escapeHtml(order.reference)}<br><strong>Order total:</strong> ₦${(Number(order.totalKobo) / 100).toLocaleString("en-NG")}<br><strong>Current status:</strong> ${order.paymentMethod === "bank-transfer" ? "Awaiting bank-transfer verification" : "Awaiting payment instructions"}</p>${bankInstructions}<h3>Items</h3><ul>${itemRows}</ul><p>The business will confirm availability, delivery and payment instructions. No payment has been collected through this order submission.</p><p><a href="${tracker}" style="display:inline-block;background:#292720;color:#fff;padding:12px 18px;text-decoration:none">Track your order</a></p><p>Thank you,<br>You &amp; I Group of Companies</p></div>`
            })
          });
          if (!response.ok) console.error("Customer order confirmation email was not accepted by Resend", response.status, await response.text());
        } catch (emailError) {
          console.error("Customer order confirmation email failed", emailError);
        }
      }));
    }

    return NextResponse.json({
      message: paymentMethod === "bank-transfer" ? "Your order has been received. Transfer the exact amount to the account shown at checkout; the business will verify receipt." : "Your order request has been received. Each business will confirm availability and payment details.",
      orders: created
    }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const errorDetails = error && typeof error === "object"
      ? [message, String((error as { meta?: { message?: unknown } }).meta?.message ?? ""), String((error as { meta?: { code?: unknown } }).meta?.code ?? "")].join(" ")
      : message;
    const status = /insufficient_available_stock|insufficient_available_variant_stock|insufficient_stock|product_unavailable|product_option_unavailable/i.test(errorDetails) ? 409 : /PAYMENT_METHOD_REQUIRED|PAYMENT_METHOD_UNAVAILABLE|invalid|provide|valid contact|select|available|only \\d|cart must/i.test(message) ? 400 : 503;
    console.error("Customer order submission failed", error);
    return NextResponse.json({ error: status === 400 || status === 409 ? (status === 409 ? "Some items are now out of stock or no longer available. Please refresh your cart and try again." : message === "PAYMENT_METHOD_REQUIRED" ? "Select the bank-transfer option to continue." : message === "PAYMENT_METHOD_UNAVAILABLE" ? "Bank transfer is not available for this business yet. Please contact the business for payment instructions." : message) : "We could not submit your order right now. Please try again later." }, { status });
  }
}
