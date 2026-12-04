import { createNeonAuth } from "@neondatabase/auth/next/server";

type NeonAuth = ReturnType<typeof createNeonAuth>;

let authInstance: NeonAuth | undefined;

function getAuth(): NeonAuth {
  if (authInstance) return authInstance;

  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET;

  if (!baseUrl) throw new Error("NEON_AUTH_BASE_URL is not configured");
  if (!cookieSecret || cookieSecret.length < 32) {
    throw new Error("NEON_AUTH_COOKIE_SECRET must contain at least 32 characters");
  }

  authInstance = createNeonAuth({ baseUrl, cookies: { secret: cookieSecret } });
  return authInstance;
}

// Keep existing API route imports compatible. Neon is initialized only when
// an auth method is actually called during a request, not at build time.
export const auth = new Proxy({} as NeonAuth, {
  get(_target, property) {
    const instance = getAuth();
    const value = Reflect.get(instance, property, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

// Resolve the framework handler only inside an incoming auth request.
export function getAuthHandler() {
  return getAuth().handler();
}
