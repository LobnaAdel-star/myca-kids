import { NextResponse } from 'next/server';

// The visitor's country is only used to pick a display currency in the browser,
// never to render HTML, so this route is never cached anywhere.
export const dynamic = 'force-dynamic';

const COUNTRY_HEADERS = [
  'cf-ipcountry',
  'x-vercel-ip-country',
  'cloudfront-viewer-country',
] as const;

const ISO_COUNTRY = /^[A-Z]{2}$/;

// Cloudflare sends XX for unknown and T1 for Tor exits.
const NOT_A_COUNTRY = new Set(['XX', 'T1']);

function countryFrom(request: Request): string | null {
  for (const header of COUNTRY_HEADERS) {
    const value = request.headers.get(header)?.trim().toUpperCase();
    if (value && ISO_COUNTRY.test(value) && !NOT_A_COUNTRY.has(value)) {
      return value;
    }
  }
  return null;
}

export function GET(request: Request): NextResponse {
  return NextResponse.json(
    { country: countryFrom(request) },
    { headers: { 'cache-control': 'private, no-store, max-age=0' } },
  );
}
