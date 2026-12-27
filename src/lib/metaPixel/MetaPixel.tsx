import { draftMode, headers } from 'next/headers';
import { deferredTrackerLoader } from '@/lib/analytics/trackerLoader';
import { MetaPixelPageView } from './MetaPixelPageView';
import { metaPixelId, metaPixelNoscriptUrl, metaPixelSnippet } from './pixel';

export async function MetaPixel({ defer = false }: { defer?: boolean }) {
  const id = metaPixelId();
  if (!id || (await draftMode()).isEnabled) return null;

  const nonce = (await headers()).get('x-nonce') ?? undefined;
  const fallbackImage = `<img height="1" width="1" style="display:none" alt="" src="${metaPixelNoscriptUrl(id)}" />`;

  return (
    <>
      <script id="meta-pixel-init" nonce={nonce} dangerouslySetInnerHTML={{ __html: metaPixelSnippet(id, defer ? deferredTrackerLoader : undefined) }} />
      <noscript dangerouslySetInnerHTML={{ __html: fallbackImage }} />
      <MetaPixelPageView />
    </>
  );
}
