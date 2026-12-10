import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/**/*": ["./study-plans/**/*"],
  },
};

export default nextConfig;
