import { getAuthHandler } from "@/lib/auth/server";

// Resolve Neon Auth inside the request handler, never during build-time
// route analysis or module evaluation.
type RouteContext = {
  params: Promise<{ path: string[] }>;
};

const createHandler = (method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH") =>
  async (request: Request, context: RouteContext) => {
    const handlers = getAuthHandler();
    return handlers[method](request, context);
  };

export const GET = createHandler("GET");
export const POST = createHandler("POST");
export const PUT = createHandler("PUT");
export const DELETE = createHandler("DELETE");
export const PATCH = createHandler("PATCH");
