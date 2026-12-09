import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const account = await getCustomerSession();
    if (!account) return NextResponse.json({ account: null }, { status: 401, headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ account }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Customer accounts are not configured yet." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const account = await getCustomerSession();
    if (!account) return NextResponse.json({ error: "Please sign in to update your profile." }, { status: 401 });
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : "";
    const phone = typeof body.phone === "string" ? body.phone.trim().slice(0, 25) : "";
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.replace(/\D/g, "").length < 7) {
      return NextResponse.json({ error: "Enter a valid name, email address and phone number." }, { status: 400 });
    }

    const existing = await prisma.customerAccount.findUnique({ where: { email }, select: { id: true } });
    if (existing && existing.id !== account.id) {
      return NextResponse.json({ error: "That email address is already attached to another account." }, { status: 409 });
    }

    await prisma.$transaction([
      prisma.customerAccount.update({ where: { id: account.id }, data: { name, email, phone } }),
      prisma.customer.updateMany({ where: { accountId: account.id }, data: { name, email, phone } })
    ]);
    return NextResponse.json({ account: { id: account.id, name, email, phone, createdAt: account.createdAt } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "That email address is already in use." }, { status: 409 });
    }
    console.error("Customer profile update failed", error);
    return NextResponse.json({ error: "We could not update your profile right now." }, { status: 503 });
  }
}
