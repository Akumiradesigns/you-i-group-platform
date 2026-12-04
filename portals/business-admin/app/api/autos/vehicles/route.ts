import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function context() {
  const access = await getBusinessForSlug("autos");
  if (!access.ok) return { response: NextResponse.json({ error: access.error }, { status: access.status }) } as const;
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) } as const;
  const sql = neon(process.env.DATABASE_URL);
  const companies = await sql`SELECT id FROM public.companies WHERE slug='you-and-i-autos' AND is_active=true LIMIT 1`;
  if (!companies.length) return { response: NextResponse.json({ error: "The Autos inventory source has not been provisioned." }, { status: 503 }) } as const;
  return { sql, companyId: String(companies[0].id), role: access.business.role } as const;
}

const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
const text = (value: unknown, max = 5000) => String(value ?? "").trim().slice(0, max);
const validCondition = (value: unknown) => ["brand_new", "foreign_used", "nigerian_used"].includes(String(value)) ? String(value) : "foreign_used";
const validAvailability = (value: unknown) => ["available", "reserved", "sold"].includes(String(value)) ? String(value) : "available";

function validate(body: any) {
  const make = text(body.make, 100), model = text(body.model, 100), description = text(body.description, 5000);
  const year = Number(body.model_year), price = Number(body.price_ngn);
  const purchaseCost = Number(body.purchase_cost_ngn ?? 0);
  const soldPrice = body.sold_price_ngn === null || body.sold_price_ngn === "" || body.sold_price_ngn === undefined ? null : Number(body.sold_price_ngn);
  const mileage = body.mileage_km === null || body.mileage_km === "" || body.mileage_km === undefined ? null : Number(body.mileage_km);
  if (!make || !model || !description || !Number.isInteger(year) || year < 1900 || year > 2100) return { error: "Enter the make, model, description and a valid model year." };
  if (!Number.isFinite(price) || price < 0 || !Number.isFinite(purchaseCost) || purchaseCost < 0) return { error: "Enter valid non-negative asking and purchase costs." };
  if (soldPrice !== null && (!Number.isFinite(soldPrice) || soldPrice < 0)) return { error: "Enter a valid actual sale price." };
  if (mileage !== null && (!Number.isFinite(mileage) || mileage < 0)) return { error: "Enter a valid mileage." };
  return { value: {
    make, model, description, year, price, purchaseCost, soldPrice, mileage,
    trim: text(body.trim, 100) || null, vehicleType: text(body.vehicle_type, 60) || "Car",
    condition: validCondition(body.condition), availability: validAvailability(body.availability),
    transmission: text(body.transmission, 60) || null, fuelType: text(body.fuel_type, 60) || null,
    exteriorColor: text(body.exterior_color, 60) || null,
  } };
}

export async function GET() {
  try {
    const c = await context();
    if ("response" in c) return c.response;
    const rows = await c.sql`
      SELECT v.id,v.make,v.model,v.model_year,v.trim,v.vehicle_type,v.mileage_km,v.condition,
        v.price_ngn::text AS price_ngn,v.purchase_cost_ngn::text AS purchase_cost_ngn,
        v.sold_price_ngn::text AS sold_price_ngn,v.sale_date,v.description,v.transmission,v.fuel_type,
        v.exterior_color,v.availability,v.is_active,v.created_at,
        COALESCE((SELECT json_agg(json_build_object('id',i.id,'url',i.url,'mediaType',i.media_type) ORDER BY i.sort_order)
          FROM public.autos_vehicle_images i WHERE i.vehicle_id=v.id),'[]'::json) AS images
      FROM public.autos_vehicles v WHERE v.company_id=${c.companyId}
      ORDER BY v.created_at DESC LIMIT 500
    `;
    return NextResponse.json({ vehicles: rows });
  } catch (error) {
    console.error("Unified Autos vehicle list failed", error);
    return fail("Could not load vehicle inventory.", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const c = await context();
    if ("response" in c) return c.response;
    if (c.role === "STAFF") return fail("Only the Autos business administrator or Group Owner can add vehicles.", 403);
    const checked = validate(await request.json());
    if ("error" in checked) return fail(checked.error);
    const v = checked.value;
    const rows = await c.sql`
      INSERT INTO public.autos_vehicles
        (company_id,make,model,model_year,trim,vehicle_type,mileage_km,condition,price_ngn,purchase_cost_ngn,
         sold_price_ngn,sale_date,description,transmission,fuel_type,exterior_color,availability)
      VALUES
        (${c.companyId},${v.make},${v.model},${v.year},${v.trim},${v.vehicleType},${v.mileage},${v.condition},
         ${v.price},${v.purchaseCost},${v.soldPrice},CASE WHEN ${v.availability}='sold' THEN now() ELSE NULL END,
         ${v.description},${v.transmission},${v.fuelType},${v.exteriorColor},${v.availability})
      RETURNING id
    `;
    return NextResponse.json({ id: String(rows[0].id) }, { status: 201 });
  } catch (error) {
    console.error("Unified Autos vehicle create failed", error);
    return fail("Vehicle could not be saved.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const c = await context();
    if ("response" in c) return c.response;
    if (c.role === "STAFF") return fail("Only the Autos business administrator or Group Owner can edit vehicles.", 403);
    const body = await request.json();
    const id = text(body.id, 128);
    if (!id) return fail("Vehicle ID is required.");
    const checked = validate(body);
    if ("error" in checked) return fail(checked.error);
    const v = checked.value;
    const rows = await c.sql`
      UPDATE public.autos_vehicles SET
        make=${v.make},model=${v.model},model_year=${v.year},trim=${v.trim},vehicle_type=${v.vehicleType},
        mileage_km=${v.mileage},condition=${v.condition},price_ngn=${v.price},purchase_cost_ngn=${v.purchaseCost},
        sold_price_ngn=${v.soldPrice},
        sale_date=CASE WHEN ${v.availability}='sold' THEN COALESCE(sale_date,now()) ELSE NULL END,
        description=${v.description},transmission=${v.transmission},fuel_type=${v.fuelType},
        exterior_color=${v.exteriorColor},availability=${v.availability},updated_at=now()
      WHERE id=${id} AND company_id=${c.companyId} RETURNING id
    `;
    if (!rows.length) return fail("Vehicle not found.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Unified Autos vehicle update failed", error);
    return fail("Vehicle could not be updated.", 500);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const c = await context();
    if ("response" in c) return c.response;
    if (c.role === "STAFF") return fail("Only the Autos business administrator or Group Owner can archive vehicles.", 403);
    const id = text(request.nextUrl.searchParams.get("id"), 128);
    if (!id) return fail("Vehicle ID is required.");
    const rows = await c.sql`
      UPDATE public.autos_vehicles SET is_active=false,updated_at=now()
      WHERE id=${id} AND company_id=${c.companyId} RETURNING id
    `;
    if (!rows.length) return fail("Vehicle not found.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Unified Autos vehicle archive failed", error);
    return fail("Vehicle could not be archived.", 500);
  }
}
