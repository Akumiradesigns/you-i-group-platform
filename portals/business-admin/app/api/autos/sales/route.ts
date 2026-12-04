import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";
export const runtime="nodejs";
export const dynamic="force-dynamic";
async function context(){
 const access=await getBusinessForSlug("autos");
 if(!access.ok)return {response:NextResponse.json({error:access.error},{status:access.status})} as const;
 if(!process.env.DATABASE_URL)return {response:NextResponse.json({error:"Database is not configured."},{status:500})} as const;
 const sql=neon(process.env.DATABASE_URL),rows=await sql`SELECT id FROM public.companies WHERE slug='you-and-i-autos' AND is_active=true LIMIT 1`;
 if(!rows.length)return {response:NextResponse.json({error:"Autos data source is not provisioned."},{status:503})} as const;
 return {sql,companyId:String(rows[0].id),businessId:access.business.id,email:access.access.email,role:access.business.role} as const;
}
const clean=(v:unknown,max=1000)=>typeof v==="string"?v.trim().slice(0,max):"";
const fail=(error:string,status=400)=>NextResponse.json({error},{status});
const validMoney=(v:unknown,allowZero=false)=>{
 const raw=String(v??"").trim();
 if(!/^\d+(?:\.\d{1,2})?$/.test(raw))return null;
 const n=Number(raw);return Number.isFinite(n)&&(allowZero?n>=0:n>0)?raw:null;
};
export async function GET(){
 try{
  const c=await context();if("response" in c)return c.response;
  const rows=await c.sql`SELECT s.id,s.vehicle_id AS "vehicleId",s.customer_id AS "customerId",s.sale_price_ngn::text AS "salePrice",s.deposit_ngn::text AS deposit,s.sale_date AS "saleDate",s.status,s.notes,cu.full_name AS "customerName",cu.phone,v.make,v.model,v.model_year AS "modelYear",COALESCE(SUM(p.amount_ngn),0)::text AS "paidAmount"
   FROM public.autos_sales s JOIN public.autos_customers cu ON cu.id=s.customer_id AND cu.company_id=s.company_id
   JOIN public.autos_vehicles v ON v.id=s.vehicle_id AND v.company_id=s.company_id
   LEFT JOIN public.autos_sale_payments p ON p.sale_id=s.id AND p.company_id=s.company_id
   WHERE s.company_id=${c.companyId}
   GROUP BY s.id,cu.full_name,cu.phone,v.make,v.model,v.model_year ORDER BY s.sale_date DESC LIMIT 500`;
  return NextResponse.json({sales:rows.map((x:any)=>({...x,balance:String(Math.max(0,Number(x.salePrice)-Number(x.paidAmount)))}))});
 }catch(e){console.error("Unified Autos sales GET",e);return fail("Could not load sales.",500);}
}
export async function POST(req:NextRequest){
 try{
  const c=await context();if("response" in c)return c.response;
  if(c.role==="STAFF")return fail("Only an Autos administrator or Group Owner can record vehicle sales.",403);
  const b=await req.json(),vehicleId=clean(b.vehicleId,128),customerId=clean(b.customerId,128),price=validMoney(b.salePrice),deposit=validMoney(b.deposit??"0",true);
  const status=b.status==="completed"?"completed":"pending";
  if(!vehicleId||!customerId||!price||deposit===null||Number(deposit)>Number(price))return fail("Choose a vehicle and customer, and enter a valid sale price and deposit.");
  const customer=await c.sql`SELECT id FROM public.autos_customers WHERE id=${customerId} AND company_id=${c.companyId} LIMIT 1`;
  if(!customer.length)return fail("Customer not found.",404);
  const saleFinanceId="fin_"+randomUUID(),cashFinanceId="fin_"+randomUUID(),auditId=randomUUID();
  const rows=await c.sql`
   WITH locked_vehicle AS MATERIALIZED (
    SELECT id FROM public.autos_vehicles WHERE id=${vehicleId} AND company_id=${c.companyId} AND is_active=true AND availability<>'sold' FOR UPDATE
   ),
   saved_sale AS (
    INSERT INTO public.autos_sales(company_id,vehicle_id,customer_id,sale_price_ngn,deposit_ngn,status,notes)
    SELECT ${c.companyId},v.id,${customerId},${price},${deposit},${status},${clean(b.notes,2000)||null}
    FROM locked_vehicle v RETURNING id,vehicle_id
   ),
   saved_payment AS (
    INSERT INTO public.autos_sale_payments(company_id,sale_id,amount_ngn,payment_method,reference,notes)
    SELECT ${c.companyId},s.id,${deposit},${clean(b.paymentMethod,60)||null},${clean(b.reference,120)||null},'Initial deposit'
    FROM saved_sale s WHERE ${Number(deposit)}>0 RETURNING id,sale_id
   ),
   updated_vehicle AS (
    UPDATE public.autos_vehicles v SET availability=CASE WHEN ${status}='completed' THEN 'sold' ELSE 'reserved' END,
     sold_price_ngn=CASE WHEN ${status}='completed' THEN ${price} ELSE v.sold_price_ngn END,
     sale_date=CASE WHEN ${status}='completed' THEN now() ELSE v.sale_date END,updated_at=now()
    FROM saved_sale s WHERE v.id=s.vehicle_id AND v.company_id=${c.companyId} RETURNING v.id
   ),
   finance_revenue AS (
    INSERT INTO public."FinanceEntry"
     ("id","businessId","entryType","amountKobo","currency","description","customerName","customerPhone","reference","status","occurredAt","relatedEntityType","relatedEntityId","createdAt","updatedAt")
    SELECT ${saleFinanceId},${c.businessId},'REVENUE_RECOGNIZED',((${price})::numeric*100)::bigint,'NGN',
     'Vehicle sale: '||v.make||' '||v.model||' ('||v.model_year||')',cu.full_name,cu.phone,
     'AUTOS-SALE-'||s.id,'RECORDED',now(),'AutosSale',s.id,now(),now()
    FROM saved_sale s JOIN public.autos_vehicles v ON v.id=s.vehicle_id AND v.company_id=${c.companyId}
    JOIN public.autos_customers cu ON cu.id=${customerId} AND cu.company_id=${c.companyId}
    WHERE ${status}='completed'
    ON CONFLICT ("businessId","entryType","relatedEntityType","relatedEntityId")
     WHERE "relatedEntityType" IN ('AutosSale','AutosSalePayment','AutosVehicleCost') DO NOTHING
    RETURNING "id","businessId"
   ),
   finance_cash AS (
    INSERT INTO public."FinanceEntry"
     ("id","businessId","entryType","amountKobo","currency","description","customerName","customerPhone","reference","paymentMethod","status","occurredAt","relatedEntityType","relatedEntityId","createdAt","updatedAt")
    SELECT ${cashFinanceId},${c.businessId},'CASH_RECEIPT',((${deposit})::numeric*100)::bigint,'NGN',
     'Vehicle sale deposit: '||v.make||' '||v.model,cu.full_name,cu.phone,
     COALESCE(${clean(b.reference,120)||null},'AUTOS-DEPOSIT-'||p.id),${clean(b.paymentMethod,60)||null},'RECORDED',now(),'AutosSalePayment',p.id,now(),now()
    FROM saved_payment p JOIN saved_sale ss ON ss.id=p.sale_id
    JOIN public.autos_vehicles v ON v.id=ss.vehicle_id AND v.company_id=${c.companyId}
    JOIN public.autos_customers cu ON cu.id=${customerId} AND cu.company_id=${c.companyId}
    ON CONFLICT ("businessId","entryType","relatedEntityType","relatedEntityId")
     WHERE "relatedEntityType" IN ('AutosSale','AutosSalePayment','AutosVehicleCost') DO NOTHING
    RETURNING "id","businessId"
   ),
   audit AS (
    INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
    SELECT ${auditId},f."businessId",NULL,'AUTOS_SALE_POSTED_TO_FINANCE','FinanceEntry',f."id",
     jsonb_build_object('createdBy',${c.email},'source','Autos sale'),now()
    FROM (SELECT "id","businessId" FROM finance_revenue UNION ALL SELECT "id","businessId" FROM finance_cash) f
    RETURNING "entityId"
   )
   SELECT s.id FROM saved_sale s JOIN updated_vehicle v ON v.id=s.vehicle_id
  `;
  if(!rows.length)return fail("This vehicle is unavailable or already sold.",409);
  return NextResponse.json({id:String(rows[0].id)},{status:201});
 }catch(e){console.error("Unified Autos sale create failed",e);return fail("Could not record sale.",500);}
}
export async function PATCH(req:NextRequest){
 try{
  const c=await context();if("response" in c)return c.response;
  if(c.role==="STAFF")return fail("Only an Autos administrator or Group Owner can update sales or record payments.",403);
  const b=await req.json(),saleId=clean(b.saleId,128),action=clean(b.action,40);
  if(!saleId)return fail("Sale ID is required.");
  if(action==="complete"||action==="cancel"){
   const rows=action==="complete"?await c.sql`
    WITH locked_sale AS MATERIALIZED (SELECT id,vehicle_id,sale_price_ngn,status FROM public.autos_sales WHERE id=${saleId} AND company_id=${c.companyId} FOR UPDATE),
    changed AS (UPDATE public.autos_sales s SET status='completed',updated_at=now() FROM locked_sale l WHERE s.id=l.id AND l.status<>'cancelled' RETURNING s.id,s.vehicle_id,s.sale_price_ngn),
    vehicle AS (UPDATE public.autos_vehicles v SET availability='sold',sold_price_ngn=c.sale_price_ngn,sale_date=now(),updated_at=now() FROM changed c WHERE v.id=c.vehicle_id AND v.company_id=${c.companyId} RETURNING v.id)
    SELECT c.id FROM changed c JOIN vehicle v ON v.id=c.vehicle_id
   `:await c.sql`
    WITH locked_sale AS MATERIALIZED (SELECT id,vehicle_id,status FROM public.autos_sales WHERE id=${saleId} AND company_id=${c.companyId} FOR UPDATE),
    changed AS (UPDATE public.autos_sales s SET status='cancelled',updated_at=now() FROM locked_sale l WHERE s.id=l.id AND l.status<>'completed' AND l.status<>'cancelled' RETURNING s.id,s.vehicle_id),
    vehicle AS (UPDATE public.autos_vehicles v SET availability='available',updated_at=now() FROM changed c WHERE v.id=c.vehicle_id AND v.company_id=${c.companyId} AND v.availability='reserved' RETURNING v.id)
    SELECT c.id FROM changed c
   `;
   if(!rows.length)return fail("Sale not found or its current status does not allow this action.",409);
   return NextResponse.json({success:true});
  }
  const amount=validMoney(b.amount);
  if(!amount)return fail("Enter a valid payment amount greater than zero.");
  const method=clean(b.paymentMethod,60),reference=clean(b.reference,120),notes=clean(b.notes,1000);
  const locked=await c.sql.transaction([
   c.sql`SELECT id FROM public.autos_sales WHERE id=${saleId} AND company_id=${c.companyId} AND status<>'cancelled' FOR UPDATE`,
   c.sql`INSERT INTO public.autos_sale_payments(company_id,sale_id,amount_ngn,payment_method,reference,notes)
    SELECT ${c.companyId},s.id,${amount},${method||null},${reference||null},${notes||null}
    FROM public.autos_sales s
    WHERE s.id=${saleId} AND s.company_id=${c.companyId} AND s.status<>'cancelled'
     AND (SELECT COALESCE(SUM(p.amount_ngn),0) FROM public.autos_sale_payments p WHERE p.sale_id=s.id AND p.company_id=s.company_id)+${amount}<=s.sale_price_ngn
    RETURNING id`
  ]);
  const paymentRows=locked[1] as Array<Record<string,unknown>>;
  if(!paymentRows?.length)return fail("Sale not found, cancelled, or payment exceeds the outstanding balance.",409);
  return NextResponse.json({success:true});
 }catch(e){console.error("Unified Autos sale update failed",e);return fail("Could not update sale or record payment.",500);}
}
