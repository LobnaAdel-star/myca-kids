import { apiOrigin } from '@/lib/api/config';
import { isCertKey, normalizeCertKey } from '@/components/certificate/utils';

const IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
]);

function detectedImageType(bytes: Uint8Array, declared: string): string | null {
  if (IMAGE_TYPES.has(declared)) return declared;

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) return 'image/png';

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  if (
    bytes.length >= 12 &&
    new TextDecoder('ascii').decode(bytes.subarray(0, 4)) === 'RIFF' &&
    new TextDecoder('ascii').decode(bytes.subarray(8, 12)) === 'WEBP'
  ) return 'image/webp';

  const start = new TextDecoder().decode(bytes.subarray(0, Math.min(bytes.length, 1024)))
    .replace(/^\uFEFF/, '')
    .trimStart();
  if (start.startsWith('<svg') || (/^<\?xml\b/i.test(start) && /<svg\b/i.test(start))) {
    return 'image/svg+xml';
  }

  return null;
}

function plain(status: number, message: string): Response {
  return new Response(message, {
    status,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ certKey: string }> },
): Promise<Response> {
  const code = normalizeCertKey((await ctx.params).certKey ?? '');
  if (!isCertKey(code)) return plain(404, 'رقم الشهادة غير صالح.');

  let upstream: Response;
  try {
    upstream = await fetch(`${apiOrigin()}/certificates/${encodeURIComponent(code)}/image`, {
      redirect: 'follow',
      cache: 'no-store',
      headers: { accept: 'image/*' },
    });
  } catch {
    return plain(502, 'تعذّر الوصول إلى صورة الشهادة حالياً.');
  }

  if (!upstream.ok) {
    const status = upstream.status === 403 || upstream.status === 404 ? upstream.status : 502;
    return plain(status, 'صورة الشهادة غير متاحة.');
  }

  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await upstream.arrayBuffer());
  } catch {
    return plain(502, 'تعذّر قراءة صورة الشهادة.');
  }

  const declared = (upstream.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const type = detectedImageType(bytes, declared);
  if (!type) return plain(502, 'صيغة صورة الشهادة غير مدعومة.');

  const body = new Uint8Array(bytes.length);
  body.set(bytes);

  return new Response(body.buffer, {
    status: 200,
    headers: {
      'content-type': type,
      'content-disposition': 'inline',
      'cache-control': 'public, max-age=300',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "sandbox; default-src 'none'; img-src 'self' data: http: https:",
    },
  });
}
