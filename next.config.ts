import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets the e2e build (NEXT_DIST_DIR=.next-e2e) live next to a running `next dev`
  // without the two overwriting each other's output.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  images: {
    // Optimised images are keyed by URL and uploads get unique names, so keep
    // them in the Vercel cache for 30 days instead of the 1h Supabase sends.
    // Without this the first visitor each hour re-pays the slow resize of
    // multi-MB originals.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  turbopack: {
    root: __dirname,
  },
  compiler: {
    // Strip debug logging in production but keep real errors visible.
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error'] } : false,
  },
};

export default nextConfig;
