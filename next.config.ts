import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Prisma's generated query compiler is a WASM file under .prisma/client.
  // Include the generated client assets in serverless route bundles so the
  // production function can load query_compiler_bg.wasm at runtime.
  outputFileTracingIncludes: {
    "/*": ["./node_modules/.prisma/client/**/*"]
  }
};

export default nextConfig;
