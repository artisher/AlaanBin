import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // source maps would publish the full frontend source code
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
};

export default nextConfig;
