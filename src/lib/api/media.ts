export function assetOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_ASSET_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  const raw = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8011/api/v1';
  return raw.replace(/\/+$/, '').replace(/\/api\/v\d+$/i, '');
}

export const publicApiOrigin = assetOrigin;

export function absoluteMediaUrl(url: string | null | undefined): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('data:')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('//')) return trimmed;
  return `${assetOrigin()}/${trimmed.replace(/^\/+/, '')}`;
}

export interface ApiMedia {
  id?: number;
  path?: string | null;
  url?: string | null;
  alt?: string | null;
  width?: number | null;
  height?: number | null;
  mime?: string | null;
}

export function mediaUrl(media: unknown): string | null {
  if (typeof media === 'string') return absoluteMediaUrl(media);
  if (!media || typeof media !== 'object') return null;
  const record = media as Record<string, unknown>;
  const url = typeof record.url === 'string' ? record.url : null;
  const path = typeof record.path === 'string' ? record.path : null;
  return absoluteMediaUrl(url ?? path);
}

export type StrapiMedia = ApiMedia;
