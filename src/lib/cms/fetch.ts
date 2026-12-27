import { draftMode } from 'next/headers';
import { cmsClient, draftClient } from './client';
import { cmsConfigured } from './config';

const configuredRevalidate = Number.parseInt(process.env.SANITY_REVALIDATE_SECONDS ?? '300', 10);
const DEFAULT_REVALIDATE = Number.isSafeInteger(configuredRevalidate) && configuredRevalidate > 0
  ? configuredRevalidate
  : 300;

export interface CmsFetchOptions<T> {
  query: string;
  params?: Record<string, unknown>;
  tags: string[];
  revalidate?: number;
  fallback: T;
}

export async function cmsFetch<T>({
  query,
  params = {},
  tags,
  revalidate = DEFAULT_REVALIDATE,
  fallback,
}: CmsFetchOptions<T>): Promise<T> {
  const published = cmsClient();
  const slug = typeof params.slug === 'string' ? params.slug : undefined;
  if (!cmsConfigured || !published) {
    console.warn('[cms] fallback', { reason: 'unconfigured', slug });
    return fallback;
  }

  const { isEnabled: isDraft } = await draftMode();
  const preview = isDraft ? draftClient() : null;

  try {
    const result = await (preview ?? published).fetch<T | null>(query, params, {
      ...(preview ? { cache: 'no-store' as const } : { next: { revalidate, tags } }),
    });

    if (result === null || (Array.isArray(result) && result.length === 0)) {
      console.warn('[cms] fallback', { reason: 'null_or_empty_result', slug });
      return fallback;
    }

    return result;
  } catch (error) {
    console.error('[cms] fallback', { reason: 'query_error', slug, error });
    return fallback;
  }
}
