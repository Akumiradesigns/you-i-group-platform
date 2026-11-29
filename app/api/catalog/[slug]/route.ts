import { NextRequest, NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function describeError(error: unknown) {
  if (error instanceof Error) {
    const cause = error.cause;
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      ...(cause instanceof Error
        ? { cause: { name: cause.name, message: cause.message, stack: cause.stack } }
        : cause !== undefined
          ? { cause: String(cause) }
          : {})
    };
  }

  if (typeof error === "object" && error !== null) {
    const value = error as Record<string, unknown>;
    return {
      name: typeof value.name === "string" ? value.name : "UnknownError",
      message: typeof value.message === "string" ? value.message : JSON.stringify(value),
      ...(typeof value.code === "string" ? { code: value.code } : {}),
      ...(value.meta !== undefined ? { meta: value.meta } : {}),
      ...(value.stack !== undefined ? { stack: String(value.stack) } : {})
    };
  }

  return { name: "UnknownError", message: String(error) };
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const prisma = getPrismaClient();
    const { slug } = await params;
    const business = await prisma.business.findUnique({
      where: { slug, isActive: true },
      select: { id: true, slug: true, name: true }
    });
    if (!business) return NextResponse.json({ error: "Business not found." }, { status: 404 });

    const category = request.nextUrl.searchParams.get("category");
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
    // Emit a single JSON string: Cloudflare logs can otherwise retain only
    // the stack trace and omit the exception's name/message.
    console.error("[catalog-api] exception " + JSON.stringify(describeError(error)));
    return NextResponse.json({ error: "The catalogue is temporarily unavailable." }, { status: 503 });
  }
}
