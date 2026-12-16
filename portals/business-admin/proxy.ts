import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    }
  );
  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  const publicPath = path.startsWith("/auth/") || path === "/api/health/db" ||
    path.startsWith("/api/public/product-media/") || path.startsWith("/api/public/creation-projects") ||
    path.startsWith("/api/public/creation-project-media/") || path.startsWith("/api/public/creation-service-media") || path.startsWith("/api/public/sweep-feet-gallery") ||
    path.startsWith("/api/public/sweep-feet-job-media/") || path.startsWith("/api/public/autos-gallery") ||
    path.startsWith("/api/public/autos-film-collection") || path.startsWith("/api/public/autos-vehicle-media/") ||
    path.startsWith("/api/sweep-feet/image");
  if (!data?.claims && !publicPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/sign-in";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }
  return response;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
