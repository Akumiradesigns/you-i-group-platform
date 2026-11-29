import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/auth/sign-in",
  // Password-reset pages must remain reachable before an administrator is signed in.
  publicRoutes: ["/auth/sign-in", "/auth/forgot-password", "/auth/reset-password"],
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
