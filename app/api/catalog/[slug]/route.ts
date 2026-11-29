import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const business = await prisma.business.findUnique({
      where: { slug, isActive: true },
      select: { id: true, slug: true, name: true }
    });
    if (!business) return NextResponse.json({ error: "Business not found." }, { status: 404 });

    const category = request.nextUrl.searchParams.get("category");
    const categories = await prisma.category.findMany({
      where: { businessId: business.id },
      select: { id: true, name: true, slug: true },
      orderBy: { createdAt: "asc" }
    });
    const products = await prisma.product.findMany({
      where: {
        businessId: business.id,
        isActive: true,
        ...(category ? { category: { slug: category } } : {})
      },
      include: {
        category: { select: { name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" }, select: { url: true, altText: true } },
        variants: { where: { isActive: true }, orderBy: [{ size: "asc" }, { color: "asc" }], select: { id: true, sku: true, size: true, color: true, priceKobo: true, stock: true } }
      },
      orderBy: { createdAt: "desc" }
    });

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
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    // Keep the public response generic, but record the underlying failure in
    // Cloudflare Worker logs so database/runtime issues can be diagnosed.
    console.error("[catalog-api] Failed to load catalogue:", error);
    return NextResponse.json({ error: "The catalogue is temporarily unavailable." }, { status: 503 });
  }
}
