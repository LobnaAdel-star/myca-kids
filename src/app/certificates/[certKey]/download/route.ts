import sharp from 'sharp';
import { apiOrigin } from '@/lib/api/config';
import { isCertKey, normalizeCertKey } from '@/components/certificate/utils';

const EXTENSION: Record<string, string> = {
  'image/png': 'png',
  'image/gif': 'gif',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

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

  if (!isCertKey(code)) {
    return plain(404, 'رقم الشهادة غير صالح.');
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${apiOrigin()}/certificates/${encodeURIComponent(code)}/image`, {
      redirect: 'follow',
      cache: 'no-store',
      headers: { accept: 'image/*,application/pdf' },
    });
  } catch {
    return plain(502, 'تعذّر الوصول إلى ملف الشهادة حالياً. أعد المحاولة بعد قليل.');
  }

  if (!upstream.ok || !upstream.body) {
    const status = upstream.status === 403 || upstream.status === 404 ? upstream.status : 502;
    return plain(status, 'ملف الشهادة غير متاح.');
  }

  const upstreamType = (upstream.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const isSvg = upstreamType === 'image/svg+xml';
  const type = isSvg ? 'image/png' : upstreamType;
  if (!Object.hasOwn(EXTENSION, type)) {
    return plain(502, 'صيغة ملف الشهادة غير مدعومة.');
  }

  const fileName = `certificate-${code}.${EXTENSION[type]}`;
  const headers = new Headers({
    'content-type': type,
    'content-disposition': `attachment; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    'x-content-type-options': 'nosniff',
    'cache-control': 'public, max-age=300',
  });

  if (!isSvg) {
    return new Response(upstream.body, { status: 200, headers });
  }

  try {
    const svg = await upstream.arrayBuffer();
    const png = await sharp(svg, { limitInputPixels: 24_000_000 })
      .resize({ width: 2560, withoutEnlargement: true })
      .png()
      .toBuffer();
    return new Response(new Uint8Array(png), { headers });
  } catch {
    return plain(502, 'تعذّر تجهيز صورة الشهادة. حاول مرة أخرى.');
  }
}
