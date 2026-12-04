import { auth } from "@/lib/auth/server";

// Resolve Neon Auth inside the request handler, not during Next.js build-time
// module evaluation. Public pages can therefore build without Neon credentials.
const createHandler = (method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH") =>
  async (request: Request) => {
    const handlers = auth.handler();
    return handlers[method](request);
  };

export const GET = createHandler("GET");
export const POST = createHandler("POST");
export const PUT = createHandler("PUT");
export const DELETE = createHandler("DELETE");
export const PATCH = createHandler("PATCH");
