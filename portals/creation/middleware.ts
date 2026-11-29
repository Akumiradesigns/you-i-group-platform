import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/auth/sign-in",
});

// Keep every custom auth page reachable before sign-in. In particular, the
// password-reset link must be able to open its form with the emailed token.
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|auth/).*)"],
};
