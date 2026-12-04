import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  basePath: basePath || undefined,
  assetPrefix: basePath || undefined,
  agentRules: false,
  // Dev only: let phones on the home network (and 127.0.0.1) load the dev server.
  // Without this the 3D bundle never arrives and the page sits on "Opening the hall".
  allowedDevOrigins: ["127.0.0.1", "192.168.*.*", "10.*.*.*", "*.ts.net"],
};

export default nextConfig;
