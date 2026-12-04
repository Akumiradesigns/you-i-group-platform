import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(){
 try{
  const access=await getBusinessForSlug("autos");
  if(!access.ok)return NextResponse.json({error:access.error},{status:access.status});
  if(!process.env.DATABASE_URL)return NextResponse.json({error:"Database is not configured."},{status:500});
  const sql=neon(process.env.DATABASE_URL);
  const companies=await sql`SELECT id FROM public.companies WHERE slug='you-and-i-autos' AND is_active=true LIMIT 1`;
  if(!companies.length)return NextResponse.json({error:"Autos data source is not provisioned."},{status:503});
  const companyId=String(companies[0].id);
  const [summary,monthly,vehicles]=await Promise.all([
   sql`SELECT
    COALESCE(SUM(s.sale_price_ngn) FILTER (WHERE s.status='completed'),0)::text AS completed_sales,
    COALESCE(SUM(p.paid),0)::text AS cash_received,
    COALESCE(SUM(CASE WHEN s.status<>'cancelled' THEN GREATEST(s.sale_price_ngn-COALESCE(p.paid,0),0) ELSE 0 END),0)::text AS outstanding
    FROM public.autos_sales s
    LEFT JOIN (SELECT sale_id,company_id,SUM(amount_ngn) AS paid FROM public.autos_sale_payments GROUP BY sale_id,company_id) p ON p.sale_id=s.id AND p.company_id=s.company_id
    WHERE s.company_id=${companyId}` ,
   sql`SELECT TO_CHAR(DATE_TRUNC('month',x.month_date),'YYYY-MM') AS month,
    COALESCE(SUM(x.sales),0)::text AS sales,COALESCE(SUM(x.costs),0)::text AS costs
    FROM (
     SELECT DATE_TRUNC('month',sale_date) AS month_date,SUM(sale_price_ngn) AS sales,0::numeric AS costs
     FROM public.autos_sales WHERE company_id=${companyId} AND status='completed' GROUP BY DATE_TRUNC('month',sale_date)
     UNION ALL
     SELECT DATE_TRUNC('month',cost_date) AS month_date,0::numeric AS sales,SUM(amount_ngn) AS costs
     FROM public.autos_vehicle_costs WHERE company_id=${companyId} GROUP BY DATE_TRUNC('month',cost_date)
    ) x GROUP BY x.month_date ORDER BY x.month_date DESC LIMIT 24` ,
   sql`SELECT v.id,v.make,v.model,v.model_year AS year,v.availability,
    COALESCE(c.total_cost,0)::text AS total_cost,
    COALESCE(s.sale_price,0)::text AS sale_price
    FROM public.autos_vehicles v LEFT JOIN (SELECT vehicle_id,company_id,SUM(amount_ngn) AS total_cost FROM public.autos_vehicle_costs GROUP BY vehicle_id,company_id) c ON c.vehicle_id=v.id AND c.company_id=v.company_id
    LEFT JOIN (SELECT vehicle_id,company_id,MAX(sale_price_ngn) FILTER (WHERE status='completed') AS sale_price FROM public.autos_sales GROUP BY vehicle_id,company_id) s ON s.vehicle_id=v.id AND s.company_id=v.company_id
    WHERE v.company_id=${companyId} GROUP BY v.id ORDER BY v.created_at DESC LIMIT 500`
  ]);
  const totalCosts=vehicles.reduce((n:any,v:any)=>n+Number(v.total_cost||0),0);
  const completedSales=Number(summary[0]?.completed_sales||0);
  return NextResponse.json({summary:{completedSales,cashReceived:Number(summary[0]?.cash_received||0),outstanding:Number(summary[0]?.outstanding||0),recordedCosts:totalCosts,netAfterRecordedCosts:completedSales-totalCosts},monthly,vehicles:vehicles.map((v:any)=>({...v,grossMargin:Number(v.sale_price||0)-Number(v.total_cost||0)}))});
 }catch(error){console.error("Autos profitability report failed",error);return NextResponse.json({error:"Could not load vehicle profitability report."},{status:500});}
}