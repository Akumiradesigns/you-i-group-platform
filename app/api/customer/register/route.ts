import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createCustomerSession, customerSessionCookie, hashCustomerPassword } from "@/lib/customer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = clean(body.name, 100);
    const email = clean(body.email, 254).toLowerCase();
    const phone = clean(body.phone, 25);
    const password = typeof body.password === "string" ? body.password : "";
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.replace(/\D/g, "").length < 7 || password.length < 10 || password.length > 128) {
      return NextResponse.json({ error: "Enter your name, a valid email, phone number and a password of at least 10 characters." }, { status: 400 });
    }
    const passwordHash = await hashCustomerPassword(password);
    // Keep these as individual database operations: the production Neon
    // pooled connection can reject Prisma interactive transaction startup.
    const account = await prisma.customerAccount.create({
      data: { name, email, phone, passwordHash },
      select: { id: true, name: true, email: true, phone: true }
    });
    try {
      await prisma.customer.create({ data: { accountId: account.id, name, email, phone } });
    } catch (customerError) {
      // Compensate if the linked customer contact cannot be created.
      await prisma.customerAccount.delete({ where: { id: account.id } }).catch(() => undefined);
      throw customerError;
    }
    const session = createCustomerSession(account.id);
    const response = NextResponse.json({ account }, { status: 201, headers: { "Cache-Control": "no-store" } });
    response.cookies.set(customerSessionCookie, session.token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: session.maxAge });
    return response;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "An account with that email address already exists. Please sign in instead." }, { status: 409 });
    }
    console.error("Customer registration failed", error);
    return NextResponse.json({ error: "Registration is temporarily unavailable. Please try again later." }, { status: 503 });
  }
}
