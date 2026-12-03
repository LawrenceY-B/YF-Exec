import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // A stray package-lock.json in the home folder otherwise makes Next guess the wrong workspace root.
  turbopack: { root: path.resolve(".") },
};

export default nextConfig;
