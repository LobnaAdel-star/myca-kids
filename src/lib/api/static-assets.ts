/**
 * Files served straight out of public/ carry no session and no per-visitor render, so a shared
 * cache may keep them. Everything else a visitor asks for is a page or an RSC payload rendered
 * for that visitor, and must never reach a shared cache (see cache-policy.ts).
 */
const STATIC_ASSET_EXTENSIONS = [
  'avif',
  'css',
  'eot',
  'gif',
  'html',
  'ico',
  'jpeg',
  'jpg',
  'js',
  'map',
  'mjs',
  'mp3',
  'mp4',
  'otf',
  'pdf',
  'png',
  'svg',
  'ttf',
  'wav',
  'webm',
  'webp',
  'woff',
  'woff2',
] as const;

/** public/ names are not content-hashed, so a file can change under a URL a cache already holds. */
export const STATIC_ASSET_CACHE = 'public, max-age=86400, stale-while-revalidate=604800';

/** Roots whose file names carry a content hash, so the same URL never changes contents. */
export const IMMUTABLE_ASSET_ROOTS = ['figma', 'img', 'landing', 'pdfjs'];

export const IMMUTABLE_ASSET_CACHE = 'public, max-age=31536000, immutable';

const EXTENSIONS = `(?:${STATIC_ASSET_EXTENSIONS.join('|')})`;

/**
 * Roots that answer with their own headers, or must never reach a shared cache at all. The sitemap
 * routes carry no session and set their own Cache-Control; they are anchored to their exact shapes
 * so a deeper path, which renders the session-aware 404 page, stays private.
 */
const OWN_HEADERS_ROOTS = ['api', 'h/', 'sitemap\\.xml$', 'sitemap/[^/]+$', ...IMMUTABLE_ASSET_ROOTS];

const ASSET_SKIP_ROOTS = ['_next', ...OWN_HEADERS_ROOTS];

const PAGE_SKIP_ROOTS = ['_next/static', '_next/image', ...OWN_HEADERS_ROOTS];

export const STATIC_ASSET_SOURCE = `/((?!${ASSET_SKIP_ROOTS.join('|')}).*\\.${EXTENSIONS})`;

export const PRIVATE_PAGE_SOURCE = `/((?!${PAGE_SKIP_ROOTS.join('|')})(?!.*\\.${EXTENSIONS}$).*)`;
