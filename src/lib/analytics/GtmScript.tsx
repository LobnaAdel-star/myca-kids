import { draftMode, headers } from 'next/headers';
import { gtmContainerId } from './dataLayer';
import { gtmSnippet } from './gtmSnippet';
import { deferredTrackerLoader } from './trackerLoader';

export async function GtmScript({ defer = false }: { defer?: boolean }) {
  const id = gtmContainerId();
  if (!id || (await draftMode()).isEnabled) return null;

  const encoded = encodeURIComponent(id);
  const nonce = (await headers()).get('x-nonce') ?? undefined;

  return (
    <>
      <script id="gtm-init" nonce={nonce} dangerouslySetInnerHTML={{ __html: gtmSnippet(id, defer ? deferredTrackerLoader : undefined) }} />
      <noscript>
        <iframe
          src={`https://www.googletagmanager.com/ns.html?id=${encoded}`}
          height="0"
          width="0"
          style={{ display: 'none', visibility: 'hidden' }}
          title="Google Tag Manager"
        />
      </noscript>
    </>
  );
}
