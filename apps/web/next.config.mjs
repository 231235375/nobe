/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@workspace/ui"],
  experimental: {
    webpackMemoryOptimizations: true,
  },
}

export default nextConfig
