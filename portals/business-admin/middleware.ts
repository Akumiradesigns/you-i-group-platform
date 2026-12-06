import { auth } from "@/lib/auth/server";

export default auth.middleware({ loginUrl: "/auth/sign-in" });

export const config = {
  // Public media endpoints must be reachable by the customer-facing site
  // without an admin session. All other API and dashboard routes stay protected.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|auth/|api/health/db|api/public/product-media/|api/public/creation-projects(?:/|$)|api/public/creation-project-media/|api/public/sweep-feet-gallery(?:/|$)|api/public/sweep-feet-job-media/|api/public/autos-gallery(?:/|$)|api/public/autos-film-collection(?:/|$)|api/public/autos-vehicle-media/|api/sweep-feet/image(?:/|$)).*)"],
};
