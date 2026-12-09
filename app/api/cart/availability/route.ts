import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type RequestedItem = {
  key?: unknown;
  businessSlug?: unknown;
  itemId?: unknown;
  variantId?: unknown;
  quantity?: unknown;
};

export async function POST(request: Request) {
  try {
    const body = await request.json() as { items?: unknown };
    if (!Array.isArray(body.items) || body.items.length > 100) {
      return NextResponse.json({ error: "Invalid cart items." }, { status: 400 });
    }

    const requested = body.items as RequestedItem[];
    if (requested.some((item) =>
      typeof item.key !== "string" || item.key.length > 300 ||
      typeof item.businessSlug !== "string" || !item.businessSlug.trim() ||
      typeof item.itemId !== "string" || !item.itemId.trim() ||
      !Number.isSafeInteger(Number(item.quantity)) || Number(item.quantity) < 1
    )) {
      return NextResponse.json({ error: "Invalid cart item details." }, { status: 400 });
    }

    const productIds = [...new Set(requested.map((item) => String(item.itemId)))];
    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        isActive: true,
        business: { is: { isActive: true } }
      },
      select: {
        id: true,
        businessId: true,
        stock: true,
        business: { select: { slug: true } },
        variants: {
          where: { isActive: true },
          select: { id: true, stock: true }
        }
      }
    });
    const byId = new Map(products.map((product) => [product.id, product]));
    const requestedByProduct = new Map<string, number>();
    for (const item of requested) {
      const id = String(item.itemId);
      requestedByProduct.set(id, (requestedByProduct.get(id) || 0) + Number(item.quantity));
    }

    const availability = requested.map((item) => {
      const product = byId.get(String(item.itemId));
      if (!product || product.business.slug !== String(item.businessSlug)) {
        return { key: String(item.key), status: "UNAVAILABLE", availableStock: 0 };
      }

      let itemStock = product.stock;
      if (product.variants.length > 0) {
        const variant = product.variants.find((entry) => entry.id === String(item.variantId || ""));
        if (!variant) return { key: String(item.key), status: "UNAVAILABLE", availableStock: 0 };
        itemStock = variant.stock;
      } else if (item.variantId) {
        return { key: String(item.key), status: "UNAVAILABLE", availableStock: 0 };
      }

      if (itemStock <= 0 || product.stock <= 0) {
        return { key: String(item.key), status: "OUT_OF_STOCK", availableStock: 0 };
      }
      const otherRequested = (requestedByProduct.get(product.id) || 0) - Number(item.quantity);
      const availableStock = Math.max(0, Math.min(itemStock, product.stock - otherRequested));
      if (Number(item.quantity) > availableStock) {
        return { key: String(item.key), status: "INSUFFICIENT_STOCK", availableStock };
      }
      return { key: String(item.key), status: "AVAILABLE", availableStock };
    });

    return NextResponse.json({ availability }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Cart stock availability check failed", error);
    return NextResponse.json({ error: "Unable to check current stock." }, { status: 503 });
  }
}
