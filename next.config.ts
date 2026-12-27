import type { NextConfig } from "next";
import path from "node:path";
import {
  IMMUTABLE_ASSET_CACHE,
  IMMUTABLE_ASSET_ROOTS,
  PRIVATE_PAGE_SOURCE,
  STATIC_ASSET_CACHE,
  STATIC_ASSET_SOURCE,
} from "./src/lib/api/static-assets";
import { MAIN_SITE_PATHS, mainSiteHref } from "./src/lib/main-site";

const hostOf = (value: string | undefined): string | null => {
  if (!value) return null;
  try {
    return new URL(value).hostname;
  } catch {
    return null;
  }
};

const uploadsHost =
  process.env.NEXT_PUBLIC_UPLOADS_HOST ??
  hostOf(process.env.NEXT_PUBLIC_ASSET_URL) ??
  hostOf(process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL) ??
  "127.0.0.1";

const nextConfig: NextConfig = {
  output: (process.env.NEXT_OUTPUT as 'standalone' | undefined) ?? 'standalone',

  turbopack: {
    root: path.join(__dirname),
  },

  poweredByHeader: false,

  // Put <title>/<meta name="description"> in <head> for every visitor, not
  // only for known bots. With streaming metadata, Chrome users and Lighthouse
  // got the description at the end of <body>, which fails Lighthouse SEO
  // ("Document does not have a meta description") on the course landings.
  htmlLimitedBots: /.*/,

  productionBrowserSourceMaps: false,
  enablePrerenderSourceMaps: false,

  typescript: { ignoreBuildErrors: true },

  experimental: {
    webpackMemoryOptimizations: true,
    serverSourceMaps: false,
    preloadEntriesOnStart: false,
    inlineCss: false,
  },

  async redirects() {
    return [
      { source: '/', destination: '/kids', permanent: false },
      { source: '/en/kids', destination: '/kids', permanent: true },
      { source: '/en/kids/:path*', destination: '/kids/:path*', permanent: true },
      {
        source: '/:page(login|register|forgot-password|reset-password|verify-email|contact)',
        destination: '/kids/:page',
        permanent: false,
      },
      { source: '/courses', destination: '/kids/courses', permanent: false },
      { source: '/courses/:slug', destination: '/kids/courses/:slug', permanent: false },
      { source: '/learn/:path*', destination: '/kids/learn/:path*', permanent: false },
      ...MAIN_SITE_PATHS.map((source) => ({
        source,
        missing: [{ type: 'header' as const, key: 'rsc' }],
        destination: mainSiteHref(source),
        permanent: false,
      })),
    ];
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      },
      {
        // public/ files carry no session, so a shared cache may keep them.
        source: STATIC_ASSET_SOURCE,
        headers: [{ key: "Cache-Control", value: STATIC_ASSET_CACHE }],
      },
      {
        // Every page renders inside the root layout, which draws the account menu from the
        // session, so its HTML differs per visitor. A shared cache that keeps one visitor's render
        // and replays it to the next hands over that student's name, courses and progress: it must
        // never be cacheable, whoever asked. See src/lib/api/cache-policy.ts.
        source: PRIVATE_PAGE_SOURCE,
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0, must-revalidate" },
          { key: "CDN-Cache-Control", value: "private, no-store" },
          { key: "Cloudflare-CDN-Cache-Control", value: "private, no-store" },
          { key: "Surrogate-Control", value: "no-store" },
          {
            key: "Vary",
            value:
              "Cookie, RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Accept-Encoding",
          },
        ],
      },
      {
        source: `/:dir(${IMMUTABLE_ASSET_ROOTS.join("|")})/:path*`,
        headers: [{ key: "Cache-Control", value: IMMUTABLE_ASSET_CACHE }],
      },
      {
        source: "/labs/:path*",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
      {
        source: "/:icon(favicon.ico|apple-icon.png|icon-16.png|icon-32.png|icon-192.png|icon-512.png)",
        headers: [{ key: "Cache-Control", value: IMMUTABLE_ASSET_CACHE }],
      },
    ];
  },

  images: {
    minimumCacheTTL: 86400,
    qualities: [65, 75],

    remotePatterns: [
      { protocol: "https", hostname: uploadsHost, pathname: "/**" },
      { protocol: "http", hostname: uploadsHost, pathname: "/**" },
      { protocol: "https", hostname: "cdn.sanity.io", pathname: "/**" },
      { protocol: "https", hostname: "i.vimeocdn.com", pathname: "/video/**" },
    ],
  },
};

export default nextConfig;
