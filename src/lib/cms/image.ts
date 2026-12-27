import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url';
import { cmsConfigured, dataset, projectId } from './config';

const builder = createImageUrlBuilder({ projectId, dataset });

export function imageUrl(
  source: SanityImageSource | null | undefined,
  { width, height, quality = 80 }: { width: number; height?: number; quality?: number },
): string | null {
  if (!source || !cmsConfigured) return null;

  let url = builder.image(source).width(width).quality(quality).auto('format');
  if (height) url = url.height(height).fit('crop');

  return url.url();
}
