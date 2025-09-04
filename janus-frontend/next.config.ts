import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@auth0/nextjs-auth0"], // 追加
};

export default nextConfig;
