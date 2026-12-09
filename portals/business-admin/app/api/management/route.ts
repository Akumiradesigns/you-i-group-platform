import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";

export const runtime = "nodejs";
type Body = Record<string, unknown>;
const value = (v: unknown) => typeof v === "string" ? v.trim() : "";
const nullable = (v: unknown) => value(v) || null;
function dateValue(v: unknown) {
  const raw = value(v); if (!raw) return null;
  const date = new Date(raw); if (Number.isNaN(date.getTime())) throw new Error("Enter valid dates.");
  return date;
}
function money(v: unknown) {
  const raw = value(v); const n = Number(raw || 0);
  if (!Number.isFinite(n) || n < 0) throw new Error("Enter a valid non-negative amount.");
  return n.toFixed(2);
}
async function sendManagementPaymentEmail(email:string|null,contactName:string,clientName:string,description:string,amount:string,currency:string,reference:string|null){
if(!email||!process.env.RESEND_API_KEY)return;
const esc=(v:string)=>v.replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]??ch));
const formatted=new Intl.NumberFormat("en-NG",{style:"currency",currency:currency||"NGN",maximumFractionDigits:2}).format(Number(amount));
const html="<div style=\"font-family:Arial,sans-serif;color:#171717;max-width:600px;margin:auto;line-height:1.6\"><h1>Payment confirmed</h1><p>Hello "+esc(contactName||clientName||"there")+",</p><p>Your payment to <strong>You &amp; I Management</strong> has been marked as received.</p><p><strong>Payment:</strong> "+esc(description)+"<br><strong>Amount:</strong> "+formatted+(reference?"<br><strong>Reference:</strong> "+esc(reference):"")+"</p><p>Thank you for working with You &amp; I Management.</p><p>Regards,<br>You &amp; I Management</p></div>";
const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:"You & I Group <orders@notify.youandicreation.site>",to:[email],subject:"Payment confirmed — "+description,html})});
if(!response.ok)console.error("Management payment email was not accepted by Resend",response.status,await response.text());
}
async function context() {
  const { data } = await auth.getSession();
  const email = data?.user?.email?.toLowerCase() || "";
  const allowed = [...(process.env.PORTAL_ADMIN_EMAILS || "").split(","), ...(process.env.PORTAL_GROUP_ADMIN_EMAILS || "").split(",")].map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!email || !allowed.includes(email)) return { response: NextResponse.json({ error: "Not authorised." }, { status: 403 }) };
  if (process.env.PORTAL_BUSINESS_SLUG !== "management") return { response: NextResponse.json({ error: "Management portal only." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  const sql = neon(process.env.DATABASE_URL);
  const rows = await sql`SELECT "id" FROM public."Business" WHERE "slug"='management' AND "isActive"=true LIMIT 1` as any[];
  if (!rows.length) return { response: NextResponse.json({ error: "Management business not found." }, { status: 404 }) };
  return { sql, businessId: String(rows[0].id) };
}
async function checkRef(sql: any, table: "ManagementClient"|"ManagementTalent"|"ManagementBooking"|"ManagementContract", id: string|null, businessId: string) {
  if (!id) return;
  const rows = table === "ManagementClient" ? await sql`SELECT "id" FROM public."ManagementClient" WHERE "id"=${id} AND "businessId"=${businessId} LIMIT 1`
    : table === "ManagementTalent" ? await sql`SELECT "id" FROM public."ManagementTalent" WHERE "id"=${id} AND "businessId"=${businessId} LIMIT 1`
    : table === "ManagementBooking" ? await sql`SELECT "id" FROM public."ManagementBooking" WHERE "id"=${id} AND "businessId"=${businessId} LIMIT 1`
    : await sql`SELECT "id" FROM public."ManagementContract" WHERE "id"=${id} AND "businessId"=${businessId} LIMIT 1`;
  if (!rows.length) throw new Error("One of the selected linked records could not be found in this business.");
}
export async function GET() {
  try {
    const ctx = await context(); if ("response" in ctx) return ctx.response;
    const [clients,talents,bookings,contracts,payments] = await Promise.all([
      ctx.sql`SELECT "id","companyName","contactName","industry","email","phone","website","instagram","status","address","notes","createdAt","updatedAt" FROM public."ManagementClient" WHERE "businessId"=${ctx.businessId} ORDER BY "updatedAt" DESC`,
      ctx.sql`SELECT "id","displayName","talentCategory","status" FROM public."ManagementTalent" WHERE "businessId"=${ctx.businessId} ORDER BY "displayName"`,
      ctx.sql`SELECT b."id",b."clientId",b."talentId",b."campaignName",b."bookingType",b."platform",b."status",b."startDate",b."endDate",b."feeAmount",b."currency",b."deliverables",b."brief",b."notes",b."createdAt",b."updatedAt",c."companyName" AS "clientName",t."displayName" AS "talentName" FROM public."ManagementBooking" b LEFT JOIN public."ManagementClient" c ON c."id"=b."clientId" LEFT JOIN public."ManagementTalent" t ON t."id"=b."talentId" WHERE b."businessId"=${ctx.businessId} ORDER BY b."updatedAt" DESC`,
      ctx.sql`SELECT c."id",c."clientId",c."bookingId",c."contractNumber",c."title",c."status",c."startDate",c."endDate",c."amount",c."currency",c."documentUrl",c."terms",c."notes",c."createdAt",c."updatedAt",cl."companyName" AS "clientName",b."campaignName" AS "bookingName" FROM public."ManagementContract" c LEFT JOIN public."ManagementClient" cl ON cl."id"=c."clientId" LEFT JOIN public."ManagementBooking" b ON b."id"=c."bookingId" WHERE c."businessId"=${ctx.businessId} ORDER BY c."updatedAt" DESC`,
      ctx.sql`SELECT p."id",p."clientId",p."bookingId",p."contractId",p."description",p."amount",p."currency",p."status",p."dueDate",p."paidAt",p."paymentMethod",p."reference",p."notes",p."createdAt",p."updatedAt",cl."companyName" AS "clientName",b."campaignName" AS "bookingName",c."title" AS "contractTitle" FROM public."ManagementPayment" p LEFT JOIN public."ManagementClient" cl ON cl."id"=p."clientId" LEFT JOIN public."ManagementBooking" b ON b."id"=p."bookingId" LEFT JOIN public."ManagementContract" c ON c."id"=p."contractId" WHERE p."businessId"=${ctx.businessId} ORDER BY p."updatedAt" DESC`
    ]);
    return NextResponse.json({ clients,talents,bookings,contracts,payments });
  } catch (error) { console.error("Management workspace load failed",error); return NextResponse.json({error:"Unable to load Management records."},{status:500}); }
}
export async function POST(request: Request) {
  try {
    const ctx=await context(); if("response" in ctx)return ctx.response;
    const b=await request.json() as Body; const resource=value(b.resource); const id=`mgmt_${randomUUID()}`; const sql=ctx.sql; const businessId=ctx.businessId;
    if(resource==="clients"){
      const companyName=value(b.companyName); if(!companyName)throw new Error("Company or client name is required.");
      const rows=await sql`INSERT INTO public."ManagementClient" ("id","businessId","companyName","contactName","industry","email","phone","website","instagram","status","address","notes") VALUES (${id},${businessId},${companyName},${nullable(b.contactName)},${nullable(b.industry)},${nullable(b.email)},${nullable(b.phone)},${nullable(b.website)},${nullable(b.instagram)},${value(b.status)||"Prospect"},${nullable(b.address)},${nullable(b.notes)}) RETURNING *` as any[];
      return NextResponse.json({record:rows[0]},{status:201});
    }
    if(resource==="bookings"){
      const campaignName=value(b.campaignName);if(!campaignName)throw new Error("Campaign or booking name is required.");
      const clientId=nullable(b.clientId),talentId=nullable(b.talentId);await checkRef(sql,"ManagementClient",clientId,businessId);await checkRef(sql,"ManagementTalent",talentId,businessId);
      const rows=await sql`INSERT INTO public."ManagementBooking" ("id","businessId","clientId","talentId","campaignName","bookingType","platform","status","startDate","endDate","feeAmount","currency","deliverables","brief","notes") VALUES (${id},${businessId},${clientId},${talentId},${campaignName},${value(b.bookingType)||"Influencer campaign"},${nullable(b.platform)},${value(b.status)||"Enquiry"},${dateValue(b.startDate)},${dateValue(b.endDate)},${money(b.feeAmount)},${value(b.currency)||"NGN"},${nullable(b.deliverables)},${nullable(b.brief)},${nullable(b.notes)}) RETURNING *` as any[];
      return NextResponse.json({record:rows[0]},{status:201});
    }
    if(resource==="contracts"){
      const title=value(b.title);if(!title)throw new Error("Contract title is required.");
      const clientId=nullable(b.clientId),bookingId=nullable(b.bookingId);await checkRef(sql,"ManagementClient",clientId,businessId);await checkRef(sql,"ManagementBooking",bookingId,businessId);
      const rows=await sql`INSERT INTO public."ManagementContract" ("id","businessId","clientId","bookingId","contractNumber","title","status","startDate","endDate","amount","currency","documentUrl","terms","notes") VALUES (${id},${businessId},${clientId},${bookingId},${nullable(b.contractNumber)},${title},${value(b.status)||"Draft"},${dateValue(b.startDate)},${dateValue(b.endDate)},${money(b.amount)},${value(b.currency)||"NGN"},${nullable(b.documentUrl)},${nullable(b.terms)},${nullable(b.notes)}) RETURNING *` as any[];
      return NextResponse.json({record:rows[0]},{status:201});
    }
    if(resource==="payments"){
      const description=value(b.description);if(!description)throw new Error("Payment description is required.");
      const clientId=nullable(b.clientId),bookingId=nullable(b.bookingId),contractId=nullable(b.contractId);await checkRef(sql,"ManagementClient",clientId,businessId);await checkRef(sql,"ManagementBooking",bookingId,businessId);await checkRef(sql,"ManagementContract",contractId,businessId);
      const status=value(b.status)||"Pending";
      const rows=await sql`INSERT INTO public."ManagementPayment" ("id","businessId","clientId","bookingId","contractId","description","amount","currency","status","dueDate","paidAt","paymentMethod","reference","notes") VALUES (${id},${businessId},${clientId},${bookingId},${contractId},${description},${money(b.amount)},${value(b.currency)||"NGN"},${status},${dateValue(b.dueDate)},${status==="Paid"?(dateValue(b.paidAt)||new Date()):dateValue(b.paidAt)},${nullable(b.paymentMethod)},${nullable(b.reference)},${nullable(b.notes)}) RETURNING *` as any[];
      if(status==="Paid"&&clientId){try{const recipient=await sql`SELECT "companyName","contactName","email" FROM public."ManagementClient" WHERE "id"=${clientId} AND "businessId"=${businessId} LIMIT 1` as any[];await sendManagementPaymentEmail(recipient[0]?.email||null,recipient[0]?.contactName||"",recipient[0]?.companyName||"",description,String(rows[0].amount),String(rows[0].currency||"NGN"),nullable(b.reference));}catch(emailError){console.error("Management payment email failed",emailError);}}
      return NextResponse.json({record:rows[0]},{status:201});
    }
    return NextResponse.json({error:"Unknown Management record type."},{status:400});
  } catch(error){const message=error instanceof Error?error.message:"Unable to create record.";return NextResponse.json({error:message},{status:400});}
}
export async function PATCH(request: Request) {
  try {
    const ctx=await context();if("response" in ctx)return ctx.response;
    const b=await request.json() as Body;const resource=value(b.resource),id=value(b.id);if(!id)return NextResponse.json({error:"Record ID is required."},{status:400});
    const sql=ctx.sql,businessId=ctx.businessId;
    if(resource==="clients"){
      const name=value(b.companyName);if(!name)throw new Error("Company or client name is required.");
      const rows=await sql`UPDATE public."ManagementClient" SET "companyName"=${name},"contactName"=${nullable(b.contactName)},"industry"=${nullable(b.industry)},"email"=${nullable(b.email)},"phone"=${nullable(b.phone)},"website"=${nullable(b.website)},"instagram"=${nullable(b.instagram)},"status"=${value(b.status)||"Prospect"},"address"=${nullable(b.address)},"notes"=${nullable(b.notes)},"updatedAt"=CURRENT_TIMESTAMP WHERE "id"=${id} AND "businessId"=${businessId} RETURNING *` as any[];
      if(!rows.length)throw new Error("Client record not found.");return NextResponse.json({record:rows[0]});
    }
    if(resource==="bookings"){
      const name=value(b.campaignName);if(!name)throw new Error("Campaign or booking name is required.");
      const clientId=nullable(b.clientId),talentId=nullable(b.talentId);await checkRef(sql,"ManagementClient",clientId,businessId);await checkRef(sql,"ManagementTalent",talentId,businessId);
      const rows=await sql`UPDATE public."ManagementBooking" SET "clientId"=${clientId},"talentId"=${talentId},"campaignName"=${name},"bookingType"=${value(b.bookingType)||"Influencer campaign"},"platform"=${nullable(b.platform)},"status"=${value(b.status)||"Enquiry"},"startDate"=${dateValue(b.startDate)},"endDate"=${dateValue(b.endDate)},"feeAmount"=${money(b.feeAmount)},"currency"=${value(b.currency)||"NGN"},"deliverables"=${nullable(b.deliverables)},"brief"=${nullable(b.brief)},"notes"=${nullable(b.notes)},"updatedAt"=CURRENT_TIMESTAMP WHERE "id"=${id} AND "businessId"=${businessId} RETURNING *` as any[];
      if(!rows.length)throw new Error("Booking record not found.");return NextResponse.json({record:rows[0]});
    }
    if(resource==="contracts"){
      const title=value(b.title);if(!title)throw new Error("Contract title is required.");
      const clientId=nullable(b.clientId),bookingId=nullable(b.bookingId);await checkRef(sql,"ManagementClient",clientId,businessId);await checkRef(sql,"ManagementBooking",bookingId,businessId);
      const rows=await sql`UPDATE public."ManagementContract" SET "clientId"=${clientId},"bookingId"=${bookingId},"contractNumber"=${nullable(b.contractNumber)},"title"=${title},"status"=${value(b.status)||"Draft"},"startDate"=${dateValue(b.startDate)},"endDate"=${dateValue(b.endDate)},"amount"=${money(b.amount)},"currency"=${value(b.currency)||"NGN"},"documentUrl"=${nullable(b.documentUrl)},"terms"=${nullable(b.terms)},"notes"=${nullable(b.notes)},"updatedAt"=CURRENT_TIMESTAMP WHERE "id"=${id} AND "businessId"=${businessId} RETURNING *` as any[];
      if(!rows.length)throw new Error("Contract record not found.");return NextResponse.json({record:rows[0]});
    }
    if(resource==="payments"){
      const description=value(b.description);if(!description)throw new Error("Payment description is required.");
      const clientId=nullable(b.clientId),bookingId=nullable(b.bookingId),contractId=nullable(b.contractId);await checkRef(sql,"ManagementClient",clientId,businessId);await checkRef(sql,"ManagementBooking",bookingId,businessId);await checkRef(sql,"ManagementContract",contractId,businessId);
      const status=value(b.status)||"Pending";
      const previous=await sql`SELECT "status" FROM public."ManagementPayment" WHERE "id"=${id} AND "businessId"=${businessId} LIMIT 1` as any[];
      const rows=await sql`UPDATE public."ManagementPayment" SET "clientId"=${clientId},"bookingId"=${bookingId},"contractId"=${contractId},"description"=${description},"amount"=${money(b.amount)},"currency"=${value(b.currency)||"NGN"},"status"=${status},"dueDate"=${dateValue(b.dueDate)},"paidAt"=${status==="Paid"?(dateValue(b.paidAt)||new Date()):dateValue(b.paidAt)},"paymentMethod"=${nullable(b.paymentMethod)},"reference"=${nullable(b.reference)},"notes"=${nullable(b.notes)},"updatedAt"=CURRENT_TIMESTAMP WHERE "id"=${id} AND "businessId"=${businessId} RETURNING *` as any[];
      if(!rows.length)throw new Error("Payment record not found.");if(status==="Paid"&&String(previous[0]?.status)!=="Paid"){try{if(clientId){const recipient=await sql`SELECT "companyName","contactName","email" FROM public."ManagementClient" WHERE "id"=${clientId} AND "businessId"=${businessId} LIMIT 1` as any[];await sendManagementPaymentEmail(recipient[0]?.email||null,recipient[0]?.contactName||"",recipient[0]?.companyName||"",description,String(rows[0].amount),String(rows[0].currency||"NGN"),nullable(b.reference));}}catch(emailError){console.error("Management payment email failed",emailError);}}return NextResponse.json({record:rows[0]});
    }
    return NextResponse.json({error:"Unknown Management record type."},{status:400});
  }catch(error){const message=error instanceof Error?error.message:"Unable to update record.";return NextResponse.json({error:message},{status:400});}
}
