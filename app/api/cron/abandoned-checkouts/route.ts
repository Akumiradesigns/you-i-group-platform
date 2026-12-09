import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char] ?? char));
}

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: "Email provider is not configured." }, { status: 503 });
  }

  const now = Date.now();
  const cutoff = new Date(now - 60 * 60 * 1000);
  const expiry = new Date(now - 48 * 60 * 60 * 1000);
  const drafts = await prisma.abandonedCheckout.findMany({
    where: { lastActivityAt: { lte: cutoff, gte: expiry }, reminderAttemptedAt: null },
    orderBy: { lastActivityAt: "asc" },
    take: 50
  });

  let sent = 0;
  let skipped = 0;
  for (const draft of drafts) {
    const existingOrder = await prisma.order.findFirst({
      where: {
        customerEmail: draft.customerEmail,
        business: { slug: draft.businessSlug },
        createdAt: { gte: draft.createdAt }
      },
      select: { id: true }
    });

    if (existingOrder) {
      await prisma.abandonedCheckout.update({
        where: { id: draft.id },
        data: { reminderAttemptedAt: new Date() }
      });
      skipped++;
      continue;
    }

    // Claim the single reminder before sending so overlapping runs cannot duplicate it.
    const claim = await prisma.abandonedCheckout.updateMany({
      where: { id: draft.id, reminderAttemptedAt: null, lastActivityAt: { lte: cutoff, gte: expiry } },
      data: { reminderAttemptedAt: new Date() }
    });
    if (claim.count !== 1) {
      skipped++;
      continue;
    }

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin).replace(/\/$/, "");
    const cartUrl = new URL("/cart", siteUrl);
    cartUrl.searchParams.set("business", draft.businessSlug);
    const safeCartUrl = escapeHtml(cartUrl.toString());
    const html =
      "<div style='font-family:Arial,sans-serif;line-height:1.7;color:#24231f;max-width:600px;margin:auto'>" +
      "<h1 style='font-family:Georgia,serif;font-weight:400'>Your checkout is waiting</h1>" +
      "<p>Hello " + escapeHtml(draft.customerName) + ",</p>" +
      "<p>You started checking out with <strong>" + escapeHtml(draft.businessName) + "</strong> but did not finish placing your order.</p>" +
      "<p>If you would still like to continue, return to your cart on the device you used to shop and complete checkout when convenient.</p>" +
      "<p><a href='" + safeCartUrl + "' style='display:inline-block;padding:13px 20px;background:#292720;color:#fff;text-decoration:none'>Return to your cart</a></p>" +
      "<p>If you have already placed an order, please ignore this reminder.</p>" +
      "<p>Regards,<br>You &amp; I Group</p></div>";

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + process.env.RESEND_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          from: "You & I Group <orders@notify.youandicreation.site>",
          to: [draft.customerEmail],
          subject: "Your checkout is waiting — " + draft.businessName,
          html
        })
      });
      if (response.ok) {
        sent++;
      } else {
        console.error("Abandoned checkout email was not accepted by Resend", response.status, await response.text());
      }
    } catch (error) {
      console.error("Abandoned checkout email failed", error);
    }
  }

  return NextResponse.json({ scanned: drafts.length, sent, skipped }, {
    headers: { "Cache-Control": "no-store" }
  });
}
