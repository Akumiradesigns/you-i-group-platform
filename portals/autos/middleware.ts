import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";

export default function middleware(request: NextRequest) {
  // The preview can serve its public vehicle catalogue without Neon Auth
  // credentials. Keep all dashboard routes protected until Auth is configured.
  if (!process.env.NEON_AUTH_BASE_URL || !process.env.NEON_AUTH_COOKIE_SECRET) {
    if (request.nextUrl.pathname.startsWith("/dashboard")) {
      return NextResponse.redirect(new URL("/auth/sign-in", request.url));
    }
    return NextResponse.next();
  }

  return auth.middleware({ loginUrl: "/auth/sign-in" })(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|auth/).*)"],
};
