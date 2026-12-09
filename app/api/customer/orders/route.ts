import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/customer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const account = await getCustomerSession();
    if (!account) {
      return NextResponse.json({ error: "Please sign in to view your orders." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    }

    const customer = await prisma.customer.findUnique({
      where: { accountId: account.id },
      select: {
        orders: {
          orderBy: { createdAt: "desc" },
          take: 50,
          select: {
            id: true,
            reference: true,
            customerName: true,
            status: true,
            currency: true,
            subtotalKobo: true,
            deliveryKobo: true,
            totalKobo: true,
            deliveryAddress: true,
            createdAt: true,
            updatedAt: true,
            business: { select: { name: true, slug: true } },
            items: {
              select: {
                id: true,
                productName: true,
                quantity: true,
                unitPriceKobo: true,
                lineTotalKobo: true
              }
            }
          }
        }
      }
    });

    const orders = await Promise.all((customer?.orders ?? []).map(async order => {
      const statusUpdates = await prisma.$queryRaw<Array<{ id: string; status: string; note: string | null; createdAt: Date }>>`
        SELECT "id", "status"::text AS "status", "note", "createdAt"
        FROM public."OrderStatusUpdate"
        WHERE "orderId" = ${order.id} AND "visibleToCustomer" = TRUE
        ORDER BY "createdAt" DESC
        LIMIT 10
      `;
      return {
        ...order,
        subtotalKobo: order.subtotalKobo.toString(),
        deliveryKobo: order.deliveryKobo.toString(),
        totalKobo: order.totalKobo.toString(),
        statusUpdates: statusUpdates.map(update => ({
          ...update,
          createdAt: update.createdAt.toISOString()
        })),
        items: order.items.map(item => ({
          ...item,
          unitPriceKobo: item.unitPriceKobo.toString(),
          lineTotalKobo: item.lineTotalKobo.toString()
        }))
      };
    }));

    return NextResponse.json({ orders }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Customer order history failed", error);
    return NextResponse.json({ error: "Your order history is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
