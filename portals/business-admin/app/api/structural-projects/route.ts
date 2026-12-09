import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";
import { sendCustomerEmail } from "@/lib/notifications/customer-email";

export const dynamic = "force-dynamic";

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function context() {
  const result = await getBusinessForSlug("structural");
  if (!result.ok) return { error: NextResponse.json({ error: result.error }, { status: result.status }) };
  if (result.business.role === "STAFF") return { error: NextResponse.json({ error: "You do not have permission to manage Structural project records." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { error: NextResponse.json({ error: "The administration database is not configured." }, { status: 500 }) };
  return { business: result.business, email: result.access.email, sql: neon(process.env.DATABASE_URL) };
}

export async function GET() {
  try {
    const ctx = await context();
    if ("error" in ctx) return ctx.error;
    const projects = await ctx.sql`
      SELECT sr."id", sr."reference", sr."serviceName", sr."description", sr."status",
             sr."customerName", sr."customerPhone", sr."customerAddress", COALESCE(c."email",'') AS "customerEmail", sr."quotationKobo", sr."quotationNotes", sr."inspectionAt", sr."createdAt",
             COALESCE((
               SELECT jsonb_agg(jsonb_build_object(
                 'id', pu."id", 'title', pu."title", 'details', pu."details",
                 'visibleToCustomer', pu."visibleToCustomer", 'createdAt', pu."createdAt"
               ) ORDER BY pu."createdAt" DESC)
               FROM public."ProjectUpdate" pu WHERE pu."serviceRequestId"=sr."id"
             ), '[]'::jsonb) AS updates
      FROM public."ServiceRequest" sr
      LEFT JOIN public."Customer" c ON c."id"=sr."customerId"
      WHERE sr."businessId"=${ctx.business.id}
      ORDER BY sr."createdAt" DESC
      LIMIT 250
    `;
    return NextResponse.json({ projects }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Structural projects GET failed", error);
    return NextResponse.json({ error: "Unable to load Structural projects." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const ctx = await context();
    if ("error" in ctx) return ctx.error;
    const body = await request.json();
    const serviceRequestId = clean(body.serviceRequestId, 120);
    const status = clean(body.status, 40);
    const quotationNotes = clean(body.quotationNotes, 5000);
    const customerEmail = clean(body.customerEmail, 254).toLowerCase();
    const inspectionAtRaw = clean(body.inspectionAt, 40);
    const quotationNaira = body.quotationNaira;
    const allowedStatuses = ["ENQUIRY","INSPECTION_SCHEDULED","INSPECTED","QUOTED","AWAITING_APPROVAL","APPROVED","IN_PROGRESS","COMPLETED","CANCELLED"];
    if (!serviceRequestId || !allowedStatuses.includes(status)) {
      return NextResponse.json({ error: "Choose a valid project status." }, { status: 400 });
    }
    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return NextResponse.json({ error: "Enter a valid customer email address." }, { status: 400 });
    }
    const hasQuote = quotationNaira !== undefined && quotationNaira !== null && String(quotationNaira).trim() !== "";
    const quote = hasQuote ? Number(quotationNaira) : null;
    if (hasQuote && (!Number.isFinite(quote) || quote! < 0 || quote! > 1000000000000)) {
      return NextResponse.json({ error: "Enter a valid quotation amount in naira." }, { status: 400 });
    }
    const inspectionAt = inspectionAtRaw ? new Date(inspectionAtRaw) : null;
    if (inspectionAtRaw && (!inspectionAt || Number.isNaN(inspectionAt.getTime()))) {
      return NextResponse.json({ error: "Enter a valid inspection date and time." }, { status: 400 });
    }
    const currentRows = await ctx.sql`
      SELECT sr."id",sr."status",CAST(sr."quotationKobo" AS TEXT) AS "quotationKobo",sr."inspectionAt",
        sr."customerId",sr."customerName",sr."customerPhone",COALESCE(c."email",'') AS "customerEmail"
      FROM public."ServiceRequest" sr
      LEFT JOIN public."Customer" c ON c."id"=sr."customerId"
      WHERE sr."id"=${serviceRequestId} AND sr."businessId"=${ctx.business.id} LIMIT 1
    `;
    if (!currentRows.length) return NextResponse.json({ error: "Project not found in Structural." }, { status: 404 });
    const current = currentRows[0];
    let recipientEmail = customerEmail || String(current.customerEmail || "");
    if (customerEmail) {
      let customerId = current.customerId ? String(current.customerId) : "";
      if (!customerId) {
        const matches = await ctx.sql`SELECT "id" FROM public."Customer" WHERE "phone"=${current.customerPhone} ORDER BY "createdAt" ASC LIMIT 1`;
        if (matches.length) customerId = String(matches[0].id);
        else customerId = "cus_" + randomUUID();
      }
      const existingCustomer = await ctx.sql`SELECT "id" FROM public."Customer" WHERE "id"=${customerId} LIMIT 1`;
      if (existingCustomer.length) {
        await ctx.sql`UPDATE public."Customer" SET "name"=${current.customerName},"email"=${customerEmail},"phone"=${current.customerPhone},"updatedAt"=NOW() WHERE "id"=${customerId}`;
      } else {
        await ctx.sql`INSERT INTO public."Customer" ("id","name","email","phone","createdAt","updatedAt") VALUES (${customerId},${current.customerName},${customerEmail},${current.customerPhone},NOW(),NOW())`;
      }
      await ctx.sql`UPDATE public."ServiceRequest" SET "customerId"=${customerId},"updatedAt"=NOW() WHERE "id"=${serviceRequestId} AND "businessId"=${ctx.business.id}`;
    }
    const id = randomUUID();
    const rows = await ctx.sql`
      WITH target AS (
        SELECT "id","status" AS "oldStatus" FROM public."ServiceRequest"
        WHERE "id"=${serviceRequestId} AND "businessId"=${ctx.business.id}
        FOR UPDATE
      ), saved AS (
        UPDATE public."ServiceRequest" sr
        SET "status"=${status}::public."ServiceRequestStatus",
            "quotationKobo"=CASE WHEN ${hasQuote} THEN ROUND(${quote ?? 0}::numeric * 100)::bigint ELSE sr."quotationKobo" END,
            "quotationNotes"=CASE WHEN ${quotationNotes} <> '' THEN ${quotationNotes} ELSE sr."quotationNotes" END,
            "inspectionAt"=CASE WHEN ${inspectionAtRaw} <> '' THEN ${inspectionAt}::timestamptz ELSE sr."inspectionAt" END,
            "updatedAt"=NOW()
        FROM target WHERE sr."id"=target."id"
        RETURNING sr."id",sr."reference",sr."status",sr."quotationKobo",sr."quotationNotes",sr."inspectionAt"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${id},${ctx.business.id},NULL,'STRUCTURAL_PROJECT_DETAILS_UPDATED','ServiceRequest',saved."id",
          jsonb_build_object('reference',saved."reference",'status',saved."status",'quotationUpdated',${hasQuote},'inspectionScheduled',${inspectionAtRaw} <> '', 'updatedBy',${ctx.email}),NOW()
        FROM saved RETURNING "id"
      )
      SELECT saved.* FROM saved INNER JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Project not found in Structural." }, { status: 404 });
    const statusChanged = String(current.status) !== status;
    const quoteChanged = hasQuote && String(current.quotationKobo ?? "") !== String(Math.round((quote ?? 0) * 100));
    const inspectionChanged = inspectionAtRaw !== "" && String(current.inspectionAt ?? "") !== String(inspectionAt?.toISOString() ?? "");
    if (recipientEmail && process.env.RESEND_API_KEY && (statusChanged || quoteChanged || inspectionChanged)) {
      try {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: "You & I Group <orders@notify.youandicreation.site>",
            to: [recipientEmail],
            subject: `Structural project update — ${rows[0].reference}`,
            html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#292720;max-width:600px;margin:auto"><h2>Project update</h2><p>Hello ${String(current.customerName).replace(/&/g,"&amp;").replace(/</g,"&lt;")},</p><p>Your Structural project <strong>${rows[0].reference}</strong> has been updated.</p><p><strong>Status:</strong> ${status.replaceAll("_"," ")}${hasQuote ? `<br><strong>Quotation:</strong> ₦${Number(quote).toLocaleString("en-NG")}` : ""}${inspectionAtRaw ? `<br><strong>Inspection:</strong> ${inspectionAt?.toLocaleString("en-NG")}` : ""}</p><p>Our team will contact you if any further action is required.</p><p>You &amp; I Structural</p></div>`
          })
        });
        if (!response.ok) console.error("Structural project email was not accepted by Resend", response.status, await response.text());
      } catch (emailError) { console.error("Structural project email failed", emailError); }
    }
    return NextResponse.json({ project: { ...rows[0], customerEmail: recipientEmail } });
  } catch (error) {
    console.error("Structural project details update failed", error);
    return NextResponse.json({ error: "Unable to update Structural project details." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await context();
    if ("error" in ctx) return ctx.error;
    const body = await request.json();
    const serviceRequestId = clean(body.serviceRequestId, 120);
    const title = clean(body.title, 160);
    const details = clean(body.details, 5000);
    const visibleToCustomer = body.visibleToCustomer === true;
    if (!serviceRequestId || !title || !details) {
      return NextResponse.json({ error: "Choose a project and enter an update title and details." }, { status: 400 });
    }
    const id = randomUUID();
    const auditId = randomUUID();
    const rows = await ctx.sql`
      WITH project AS (
        SELECT "id" FROM public."ServiceRequest"
        WHERE "id"=${serviceRequestId} AND "businessId"=${ctx.business.id}
        FOR UPDATE
      ), saved AS (
        INSERT INTO public."ProjectUpdate"
          ("id","serviceRequestId","title","details","visibleToCustomer","createdAt")
        SELECT ${id}, project."id", ${title}, ${details}, ${visibleToCustomer}, NOW()
        FROM project
        RETURNING "id","serviceRequestId","title","details","visibleToCustomer","createdAt"
      ), audited AS (
        INSERT INTO public."AuditLog"
          ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId}, ${ctx.business.id}, NULL, 'STRUCTURAL_PROJECT_UPDATE_CREATED',
          'ProjectUpdate', saved."id",
          jsonb_build_object('reference', sr."reference", 'visibleToCustomer', saved."visibleToCustomer", 'createdBy', ${ctx.email}),
          NOW()
        FROM saved JOIN public."ServiceRequest" sr ON sr."id"=saved."serviceRequestId"
        RETURNING "id"
      )
      SELECT saved.* FROM saved INNER JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Project not found in Structural." }, { status: 404 });
    if (visibleToCustomer) {
      const recipients = await ctx.sql`SELECT sr."reference",sr."customerName",c."email" FROM public."ServiceRequest" sr LEFT JOIN public."Customer" c ON c."id"=sr."customerId" WHERE sr."id"=${serviceRequestId} AND sr."businessId"=${ctx.business.id} LIMIT 1`;
      const recipient = String(recipients[0]?.email || "").trim();
      if (recipient) await sendCustomerEmail({to:recipient,subject:`You & I Structural — project update ${String(recipients[0].reference)}`,heading:"A new update is available for your project",message:`Hello ${String(recipients[0].customerName || "there")}, You & I Structural has added a customer-visible update to your project.`,details:[`Project reference: ${String(recipients[0].reference)}`,`Update: ${title}`,details]});
    }
    return NextResponse.json({ update: rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Structural project update failed", error);
    return NextResponse.json({ error: "Unable to save the project update." }, { status: 500 });
  }
}
