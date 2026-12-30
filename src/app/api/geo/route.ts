import { NextResponse } from 'next/server';
import { countryFromHeaders } from '@/lib/currency/resolve';

// The visitor's country is only used to pick a display currency, never to render HTML,
// so this route is never cached anywhere.
export const dynamic = 'force-dynamic';

export function GET(request: Request): NextResponse {
  return NextResponse.json(
    { country: countryFromHeaders((name) => request.headers.get(name)) },
    { headers: { 'cache-control': 'private, no-store, max-age=0' } },
  );
}
