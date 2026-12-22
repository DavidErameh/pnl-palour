import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      { source: "/studio", destination: "/create", permanent: true },
      { source: "/editor", destination: "/create", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/assets/:path*.mp4",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin",
          },
          {
            // Enables SharedArrayBuffer for multi-threaded ffmpeg.wasm in Chromium/Firefox
            // while permitting CORS-friendly external avatars.
            // Safari/older webviews fall back automatically to single-threaded @ffmpeg/core.
            key: "Cross-Origin-Embedder-Policy",
            value: "credentialless",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
