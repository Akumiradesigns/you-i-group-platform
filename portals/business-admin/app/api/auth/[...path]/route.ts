import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";

const handlers = auth.handler();
export const GET = handlers.GET;
export const PUT = handlers.PUT;
export const DELETE = handlers.DELETE;
export const PATCH = handlers.PATCH;

// New identities are created only through the Group Owner's provisioning workflow.
// This blocks public self-registration through the app's same-origin auth proxy.
export async function POST(request: Request, routeContext: { params: Promise<{ path: string[] }> }) {
  const pathname = new URL(request.url).pathname;
  if (/\/sign-up\/(email|anonymous)$/.test(pathname)) {
    return NextResponse.json({ error: "Public registration is disabled. Ask the Group Owner to provision your business login." }, { status: 403 });
  }
  return handlers.POST(request, routeContext);
}
