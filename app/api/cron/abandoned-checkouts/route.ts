import { createPublicKey, verify } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OIDC_ISSUER = "https://token.actions.githubusercontent.com";
const OIDC_AUDIENCE = "you-i-group-abandoned-checkout";
const TRUSTED_SUBJECTS = new Set([
  "repo:Akumiradesigns/you-i-group-platform:ref:refs/heads/main",
  "repo:Akumiradesigns@362522636/you-i-group-platform@1476152614:ref:refs/heads/main"
]);

function decodePart(value: string) {
  return JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
}

async function isTrustedSchedulerToken(request: NextRequest) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  const parts = token.split(".");
  if (parts.length !== 3) return false;

  try {
    const header = decodePart(parts[0]);
    const claims = decodePart(parts[1]);
    if (header.alg !== "RS256" || typeof header.kid !== "string") return false;
    if (claims.iss !== OIDC_ISSUER || !TRUSTED_SUBJECTS.has(claims.sub)) return false;
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!audiences.includes(OIDC_AUDIENCE)) return false;
    if (typeof claims.exp !== "number" || claims.exp <= Math.floor(Date.now() / 1000)) return false;
    if (typeof claims.nbf === "number" && claims.nbf > Math.floor(Date.now() / 1000) + 30) return false;
    if (claims.repository !== "Akumiradesigns/you-i-group-platform" || claims.repository_owner !== "Akumiradesigns" || claims.repository_id !== "1476152614" || claims.repository_owner_id !== "362522636" || claims.ref !== "refs/heads/main") return false;

    const jwksResponse = await fetch(`${OIDC_ISSUER}/.well-known/jwks`, { cache: "no-store" });
    if (!jwksResponse.ok) return false;
    const jwks = await jwksResponse.json() as { keys?: Array<Record<string, unknown>> };
    const jwk = jwks.keys?.find((key) => key.kid === header.kid && key.kty === "RSA");
    if (!jwk) return false;

    const publicKey = createPublicKey({ key: JSON.parse(JSON.stringify(jwk)), format: "jwk" });
    return verify(
      "RSA-SHA256",
      Buffer.from(parts[0] + "." + parts[1]),
      publicKey,
      Buffer.from(parts[2], "base64url")
    );
  } catch (error) {
    console.error("Abandoned checkout scheduler token validation failed", error);
    return false;
  }
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char] ?? char));
}

export async function GET(request: NextRequest) {
  if (!(await isTrustedSchedulerToken(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: "Email provider is not configured." }, { status: 503 });
  }

  // Safe manual delivery check: sends only to the owner's confirmed test inbox and never reads or changes checkout records.
  if (request.nextUrl.searchParams.get("test") === "1") {
    const testRecipient = "Miraclenwaele12@gmail.com";
    const testHtml =
      "<div style='font-family:Arial,sans-serif;line-height:1.7;color:#24231f;max-width:600px;margin:auto'>" +
      "<h1 style='font-family:Georgia,serif;font-weight:400'>Your checkout reminder is ready</h1>" +
      "<p>Hello,</p>" +
      "<p>This is a test of the You &amp; I Group abandoned-checkout reminder email.</p>" +
      "<p>Your email reminder system is able to send messages through the configured email service.</p>" +
      "<p>Regards,<br>You &amp; I Group</p></div>";
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.RESEND_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: "You & I Group <orders@notify.youandicreation.site>",
        to: [testRecipient],
        subject: "You & I Group — abandoned checkout email test",
        html: testHtml
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Abandoned checkout test email was not accepted by Resend", response.status, result);
      return NextResponse.json({ error: "Test email was not accepted by the email provider." }, { status: 502 });
    }
    return NextResponse.json({ test: true, recipient: testRecipient, accepted: true, emailId: result.id ?? null }, {
      headers: { "Cache-Control": "no-store" }
    });
  }

  const now = Date.now();
  const cutoff = new Date(now - 60 * 60 * 1000);
  const expiry = new Date(now - 48 * 60 * 60 * 1000);
  const drafts = await prisma.abandonedCheckout.findMany({
    where: { lastActivityAt: { lte: cutoff, gte: expiry }, reminderAttemptedAt: null },
    orderBy: { lastActivityAt: "asc" },
    take: 50
  });

  await prisma.abandonedCheckout.deleteMany({
    where: { lastActivityAt: { lt: expiry } }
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

    // Atomically claim the reminder so overlapping scheduler runs cannot duplicate it.
    const claimedAt = new Date();
    const claim = await prisma.abandonedCheckout.updateMany({
      where: { id: draft.id, reminderAttemptedAt: null, lastActivityAt: { lte: cutoff, gte: expiry } },
      data: { reminderAttemptedAt: claimedAt }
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
        await prisma.abandonedCheckout.updateMany({
          where: { id: draft.id, reminderAttemptedAt: claimedAt },
          data: { reminderAttemptedAt: null }
        });
      }
    } catch (error) {
      console.error("Abandoned checkout email failed", error);
      await prisma.abandonedCheckout.updateMany({
        where: { id: draft.id, reminderAttemptedAt: claimedAt },
        data: { reminderAttemptedAt: null }
      });
    }
  }

  return NextResponse.json({ scanned: drafts.length, sent, skipped }, {
    headers: { "Cache-Control": "no-store" }
  });
}
