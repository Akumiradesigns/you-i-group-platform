import { getAuthHandler } from "@/lib/auth/server";

// Resolve Neon Auth inside the request handler, never during build-time
// route analysis or module evaluation.
const createHandler = (method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH") =>
  async (request: Request) => {
    const handlers = getAuthHandler();
    return handlers[method](request);
  };

export const GET = createHandler("GET");
export const POST = createHandler("POST");
export const PUT = createHandler("PUT");
export const DELETE = createHandler("DELETE");
export const PATCH = createHandler("PATCH");
