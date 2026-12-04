import { NextRequest, NextResponse } from "next/server";

// Keep the private admin area closed while its authentication provider is being replaced.
// Public pages and public enquiry endpoints are not redirected.
export default function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/auth/sign-in", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|auth/).*)"],
};