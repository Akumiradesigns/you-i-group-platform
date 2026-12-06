DO $$
BEGIN
  IF to_regclass('public.autos_vehicles') IS NOT NULL
     AND to_regclass('public.autos_vehicle_images') IS NOT NULL THEN
    INSERT INTO "Vehicle" (
      id, "businessId", make, model, year, trim, "vehicleType", "mileageKm",
      condition, "priceKobo", "purchaseCostKobo", "soldPriceKobo", "saleDate",
      description, transmission, "fuelType", "exteriorColor", availability,
      "isActive", "createdAt", "updatedAt"
    )
    SELECT
      v.id,
      b.id,
      v.make,
      v.model,
      v.model_year,
      v.trim,
      COALESCE(v.vehicle_type, 'Car'),
      v.mileage_km,
      CASE
        WHEN lower(v.condition) IN ('brand_new','brand new') THEN 'BRAND_NEW'::"VehicleCondition"
        WHEN lower(v.condition) IN ('nigerian_used','nigerian used') THEN 'NIGERIAN_USED'::"VehicleCondition"
        WHEN lower(v.condition) IN ('pre_order','pre-order','preorder') THEN 'PRE_ORDER'::"VehicleCondition"
        ELSE 'FAIRLY_USED'::"VehicleCondition"
      END,
      round(COALESCE(v.price_ngn,0) * 100)::bigint,
      round(COALESCE(v.purchase_cost_ngn,0) * 100)::bigint,
      CASE WHEN v.sold_price_ngn IS NULL THEN NULL ELSE round(v.sold_price_ngn * 100)::bigint END,
      v.sale_date,
      COALESCE(v.description, ''),
      v.transmission,
      v.fuel_type,
      v.exterior_color,
      CASE upper(v.availability)
        WHEN 'RESERVED' THEN 'RESERVED'::"VehicleAvailability"
        WHEN 'SOLD' THEN 'SOLD'::"VehicleAvailability"
        ELSE 'AVAILABLE'::"VehicleAvailability"
      END,
      COALESCE(v.is_active, true),
      COALESCE(v.created_at, now()),
      COALESCE(v.updated_at, now())
    FROM public.autos_vehicles v
    JOIN public.companies c ON c.id = v.company_id AND c.slug = 'you-and-i-autos'
    JOIN "Business" b ON b.slug = 'autos'
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO "VehicleImage" (id, "vehicleId", url, "altText", "sortOrder", "mediaType")
    SELECT
      md5(random()::text || clock_timestamp()::text),
      i.vehicle_id,
      i.url,
      'You & I Autos vehicle media',
      COALESCE(i.sort_order, 0),
      CASE WHEN lower(COALESCE(i.media_type,'')) = 'video' THEN 'video' ELSE 'image' END
    FROM public.autos_vehicle_images i
    JOIN "Vehicle" v ON v.id = i.vehicle_id
    WHERE NOT EXISTS (
      SELECT 1 FROM "VehicleImage" existing
      WHERE existing."vehicleId" = i.vehicle_id AND existing.url = i.url
    );
  END IF;
END $$;
