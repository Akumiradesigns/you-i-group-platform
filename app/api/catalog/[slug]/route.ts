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
        images: product.images,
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
