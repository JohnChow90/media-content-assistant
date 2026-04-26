import type { NextConfig } from "next";
 
const nextConfig: NextConfig = {
  compress: true,
  output: 'standalone',
  outputFileTracingRoot: process.cwd(),
};
export default nextConfig;
