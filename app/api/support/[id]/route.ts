import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

async function permitted(id: string, request: NextRequest) {
  const account = await getCustomerSession();
  if (account) {
    const customer = await prisma.customer.findUnique({ where: { accountId: account.id }, select: { id: true } });
    if (customer) {
      const conversation = await prisma.conversation.findFirst({ where: { id, customerId: customer.id }, select: { id: true } });
      if (conversation) return { mode: "account" as const };
    }
  }
  const token = request.headers.get("x-support-access-token") || "";
  if (token.length >= 32) {
    const conversation = await prisma.conversation.findFirst({ where: { id, guestAccessTokenHash: digest(token) }, select: { id: true } });
    if (conversation) return { mode: "guest" as const };
  }
  return null;
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!await permitted(id, request)) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      select: { id: true, subject: true, status: true, createdAt: true, updatedAt: true, business: { select: { name: true, slug: true } }, messages: { orderBy: { createdAt: "asc" }, take: 200, select: { id: true, senderType: true, body: true, createdAt: true } } }
    });
    return NextResponse.json({ conversation }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Support conversation could not be loaded", error);
    return NextResponse.json({ error: "We could not load this conversation." }, { status: 503 });
  }
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!await permitted(id, request)) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    const body = await request.json();
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 3000) : "";
    if (!message) return NextResponse.json({ error: "Write a message before sending." }, { status: 400 });
    const conversation = await prisma.conversation.findUnique({ where: { id }, select: { status: true } });
    if (!conversation || conversation.status === "CLOSED") return NextResponse.json({ error: "This conversation is closed." }, { status: 409 });
    const created = await prisma.$transaction(async tx => {
      const item = await tx.chatMessage.create({ data: { conversationId: id, senderType: "CUSTOMER", body: message }, select: { id: true, senderType: true, body: true, createdAt: true } });
      await tx.conversation.update({ where: { id }, data: { status: "OPEN" } });
      return item;
    });
    return NextResponse.json({ message: created }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Support message could not be sent", error);
    return NextResponse.json({ error: "Your message could not be sent. Please try again." }, { status: 503 });
  }
}
