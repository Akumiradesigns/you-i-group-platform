import {NextRequest,NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {auth} from "@/lib/auth/server";
export const dynamic="force-dynamic";
async function context(){
 const {data}=await auth.getSession(),email=data?.user?.email?.toLowerCase()||"",allowed=(process.env.AUTOS_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
 if(!email||!allowed.includes(email))return null;
 if(!process.env.DATABASE_URL)throw new Error("Database not configured");
 const sql=neon(process.env.DATABASE_URL),rows=await sql`SELECT id FROM public."Business" WHERE slug='autos' AND "isActive"=true LIMIT 1`;
 if(!rows.length)throw new Error("Autos business is not provisioned");
 return {sql,companyId:String(rows[0].id)};
}
const clean=(v:unknown)=>typeof v==="string"?v.trim():"";
const id=()=> "autos_"+crypto.randomUUID().replace(/-/g,"");
const kobo=(n:number)=>BigInt(Math.round(n*100));
export async function GET(){
 try{
  const c=await context();if(!c)return NextResponse.json({error:"Not authorised"},{status:403});
  const rows=await c.sql`SELECT s.id,s.vehicle_id AS "vehicleId",s.customer_id AS "customerId",s.sale_price_ngn::text AS "salePrice",s.deposit_ngn::text AS deposit,s.sale_date AS "saleDate",s.status,s.notes,cu.full_name AS "customerName",cu.phone,v.make,v.model,v."year" AS "modelYear",COALESCE(SUM(p.amount_ngn),0)::text AS "paidAmount" FROM public.autos_sales s JOIN public.autos_customers cu ON cu.id=s.customer_id JOIN public."Vehicle" v ON v.id=s.vehicle_id LEFT JOIN public.autos_sale_payments p ON p.sale_id=s.id AND p.company_id=s.company_id WHERE s.company_id=${c.companyId} GROUP BY s.id,cu.full_name,cu.phone,v.make,v.model,v."year" ORDER BY s.sale_date DESC LIMIT 500`;
  return NextResponse.json({sales:rows.map((x:any)=>({...x,balance:String(Math.max(0,Number(x.salePrice)-Number(x.paidAmount)))}))});
 }catch(e){console.error("Autos sales GET",e);return NextResponse.json({error:"Could not load sales."},{status:500});}
}
export async function POST(req:NextRequest){
 try{
  const c=await context();if(!c)return NextResponse.json({error:"Not authorised"},{status:403});
  const b=await req.json(),vehicleId=clean(b.vehicleId),customerId=clean(b.customerId),price=Number(b.salePrice),deposit=Number(b.deposit||0),status=b.status==="completed"?"completed":"pending";
  if(!vehicleId||!customerId||!Number.isFinite(price)||price<=0||!Number.isFinite(deposit)||deposit<0||deposit>price)return NextResponse.json({error:"Choose a vehicle and customer, and enter a valid sale price and deposit."},{status:400});
  const vehicle=await c.sql`SELECT id,availability::text AS availability FROM public."Vehicle" WHERE id=${vehicleId} AND "businessId"=${c.companyId} AND "isActive"=true LIMIT 1`;
  if(!vehicle.length||vehicle[0].availability==="SOLD")return NextResponse.json({error:"This vehicle is unavailable or already sold."},{status:409});
  const customer=await c.sql`SELECT id FROM public.autos_customers WHERE id=${customerId} AND company_id=${c.companyId} LIMIT 1`;
  if(!customer.length)return NextResponse.json({error:"Customer not found."},{status:404});
  const saleId=id();
  await c.sql`INSERT INTO public.autos_sales(id,company_id,vehicle_id,customer_id,sale_price_ngn,deposit_ngn,status,notes) VALUES(${saleId},${c.companyId},${vehicleId},${customerId},${price},${deposit},${status},${clean(b.notes)||null})`;
  if(deposit>0)await c.sql`INSERT INTO public.autos_sale_payments(id,company_id,sale_id,amount_ngn,payment_method,reference,notes) VALUES(${id()},${c.companyId},${saleId},${deposit},${clean(b.paymentMethod)||null},${clean(b.reference)||null},'Initial deposit')`;
  if(status==="completed")await c.sql`UPDATE public."Vehicle" SET availability='SOLD'::"VehicleAvailability","soldPriceKobo"=${kobo(price)},"saleDate"=now(),"updatedAt"=now() WHERE id=${vehicleId} AND "businessId"=${c.companyId}`;
  else await c.sql`UPDATE public."Vehicle" SET availability='RESERVED'::"VehicleAvailability","updatedAt"=now() WHERE id=${vehicleId} AND "businessId"=${c.companyId}`;
  return NextResponse.json({id:saleId},{status:201});
 }catch(e){console.error("Autos sales POST",e);return NextResponse.json({error:"Could not record sale."},{status:500});}
}
export async function PATCH(req:NextRequest){
 try{
  const c=await context();if(!c)return NextResponse.json({error:"Not authorised"},{status:403});
  const b=await req.json(),saleId=clean(b.saleId),action=clean(b.action);
  if(!saleId)return NextResponse.json({error:"Sale ID is required."},{status:400});
  const sale=await c.sql`SELECT id,sale_price_ngn,status,vehicle_id FROM public.autos_sales WHERE id=${saleId} AND company_id=${c.companyId} LIMIT 1`;
  if(!sale.length)return NextResponse.json({error:"Sale not found."},{status:404});
  if(action==="complete"){
   if(sale[0].status==="cancelled")return NextResponse.json({error:"Cancelled sales cannot be completed."},{status:409});
   await c.sql`UPDATE public.autos_sales SET status='completed',updated_at=now() WHERE id=${saleId} AND company_id=${c.companyId}`;
   await c.sql`UPDATE public."Vehicle" SET availability='SOLD'::"VehicleAvailability","soldPriceKobo"=${kobo(Number(sale[0].sale_price_ngn))},"saleDate"=now(),"updatedAt"=now() WHERE id=${sale[0].vehicle_id} AND "businessId"=${c.companyId}`;
   return NextResponse.json({success:true});
  }
  if(action==="cancel"){
   if(sale[0].status==="completed")return NextResponse.json({error:"Completed sales cannot be cancelled here."},{status:409});
   await c.sql`UPDATE public.autos_sales SET status='cancelled',updated_at=now() WHERE id=${saleId} AND company_id=${c.companyId}`;
   await c.sql`UPDATE public."Vehicle" SET availability='AVAILABLE'::"VehicleAvailability","updatedAt"=now() WHERE id=${sale[0].vehicle_id} AND "businessId"=${c.companyId} AND availability='RESERVED'::"VehicleAvailability"`;
   return NextResponse.json({success:true});
  }
  const amount=Number(b.amount);
  if(!Number.isFinite(amount)||amount<=0||sale[0].status==="cancelled")return NextResponse.json({error:"Enter a valid payment amount for an active sale."},{status:400});
  const paid=await c.sql`SELECT COALESCE(SUM(amount_ngn),0)::text AS total FROM public.autos_sale_payments WHERE sale_id=${saleId} AND company_id=${c.companyId}`;
  if(Number(paid[0].total)+amount>Number(sale[0].sale_price_ngn))return NextResponse.json({error:"Payment exceeds the outstanding balance."},{status:400});
  await c.sql`INSERT INTO public.autos_sale_payments(id,company_id,sale_id,amount_ngn,payment_method,reference,notes) VALUES(${id()},${c.companyId},${saleId},${amount},${clean(b.paymentMethod)||null},${clean(b.reference)||null},${clean(b.notes)||null})`;
  return NextResponse.json({success:true});
 }catch(e){console.error("Autos sales update",e);return NextResponse.json({error:"Could not update sale or record payment."},{status:500});}
}
