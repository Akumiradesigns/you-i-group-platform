import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createCustomerSession, customerSessionCookie, verifyCustomerPassword } from "@/lib/customer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
    const account = await prisma.customerAccount.findUnique({ where: { email } });
    if (!account || !(await verifyCustomerPassword(password, account.passwordHash))) {
      return NextResponse.json({ error: "The email or password is incorrect." }, { status: 401 });
    }
    const session = createCustomerSession(account.id);
    const response = NextResponse.json({ account: { id: account.id, name: account.name, email: account.email, phone: account.phone } }, { headers: { "Cache-Control": "no-store" } });
    response.cookies.set(customerSessionCookie, session.token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: session.maxAge });
    return response;
  } catch (error) {
    console.error("Customer sign-in failed", error);
    return NextResponse.json({ error: "Sign-in is temporarily unavailable. Please try again later." }, { status: 503 });
  }
}
