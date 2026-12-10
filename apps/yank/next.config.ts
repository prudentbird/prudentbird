import "./src/env";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: true,
  reactCompiler: true,
  outputFileTracingIncludes: {
    "/": ["./.yt-dlp/**/*"],
    "/api/yt": ["./.yt-dlp/**/*"],
  },
  logging: {
    browserToTerminal: true,
  },
  experimental: {
    typedEnv: true,
    turbopackFileSystemCacheForDev: true,
    turbopackFileSystemCacheForBuild: true,
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
