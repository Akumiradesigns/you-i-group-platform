import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function describeError(error: unknown) {
  if (error instanceof Error) {
    const cause = error.cause;
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      cause: cause instanceof Error
        ? { name: cause.name, message: cause.message, stack: cause.stack }
        : cause,
      code: "code" in error ? error.code : undefined,
      meta: "meta" in error ? error.meta : undefined
    };
  }
  return { value: String(error) };
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { prisma } = await import("@/lib/prisma");
    const { slug } = await params;
    const business = await prisma.business.findUnique({
      where: { slug, isActive: true },
      select: { id: true, slug: true, name: true }
    });
    if (!business) return NextResponse.json({ error: "Business not found." }, { status: 404 });

    const category = request.nextUrl.searchParams.get("category");
    // Categories and products are independent once the business is resolved;
    // fetch them concurrently to reduce the catalogue's database round trips.
    const [categories, products] = await Promise.all([
      prisma.category.findMany({
        where: { businessId: business.id },
        select: { id: true, name: true, slug: true },
        orderBy: { createdAt: "asc" }
      }),
      prisma.product.findMany({
        where: {
          businessId: business.id,
          isActive: true,
          ...(category ? { category: { slug: category } } : {})
        },
        select: {
          id: true,
          sku: true,
          name: true,
          description: true,
          priceKobo: true,
          stock: true,
          category: { select: { name: true, slug: true } },
          images: {
            orderBy: { sortOrder: "asc" },
            select: { url: true, altText: true }
          },
          variants: {
            where: { isActive: true },
            orderBy: [{ size: "asc" }, { color: "asc" }],
            select: { id: true, sku: true, size: true, color: true, priceKobo: true, stock: true }
          }
        },
        orderBy: { createdAt: "desc" }
      })
    ]);

    const productVideos = await prisma.$queryRaw<Array<{ productId: string; id: string; fileName: string; contentType: string }>>`
      SELECT a."relatedEntityId" AS "productId", a."id", a."fileName", a."contentType"
      FROM public."BusinessAttachment" a
      INNER JOIN public."Product" p ON p."id"=a."relatedEntityId" AND p."businessId"=a."businessId"
      WHERE a."businessId"=${business.id} AND a."relatedEntityType"='Product'
        AND a."category"='video' AND a."contentType" LIKE 'video/%' AND p."isActive"=true
      ORDER BY a."createdAt" ASC
    `;
    const videosByProduct = new Map<string, typeof productVideos>();
    for (const video of productVideos) {
      const existing = videosByProduct.get(video.productId) ?? [];
      existing.push(video);
      videosByProduct.set(video.productId, existing);
    }

    return NextResponse.json({
      business,
      categories,
      products: products.map((product) => ({
        id: product.id,
        sku: product.sku,
        name: product.name,
        description: product.description,
        priceKobo: product.priceKobo.toString(),
        stock: product.stock,
        category: product.category,
        images: product.images.map((image) => {
          if (slug !== "sweep-feet") return image;
          try {
            const parsed = new URL(image.url);
            const segments = parsed.pathname.split("/").filter(Boolean);
            const businessIndex = segments.indexOf("businesses");
            if (businessIndex < 0) return image;
            const key = segments.slice(businessIndex).join("/");
            const keyParts = key.split("/");
            if (keyParts.length !== 4 || keyParts[0] !== "businesses" || keyParts[2] !== "products" || !keyParts[1] || !keyParts[3]) return image;
            return { ...image, url: `https://you-i-group-admin-production.up.railway.app/api/sweep-feet/image?key=${encodeURIComponent(key)}` };
          } catch {
            return image;
          }
        }),
        videos: (videosByProduct.get(product.id) ?? []).map((video) => ({ url: `https://you-i-group-admin-production.up.railway.app/api/public/product-media/${video.id}`, fileName: video.fileName, contentType: video.contentType })),
        variants: product.variants.map((variant) => ({ ...variant, priceKobo: variant.priceKobo.toString() }))
      }))
    }, {
      headers: {
        // Keep catalogue data fresh while allowing repeat visits and nearby
        // shoppers to reuse the response briefly. Admin changes appear within
        // at most the short shared-cache window.
        "Cache-Control": "public, s-maxage=10, stale-while-revalidate=30"
      }
    });
  } catch (error) {
    console.error("[catalog-api] Failed to load catalogue:", JSON.stringify(describeError(error)));
    return NextResponse.json({ error: "The catalogue is temporarily unavailable." }, { status: 503 });
  }
}
