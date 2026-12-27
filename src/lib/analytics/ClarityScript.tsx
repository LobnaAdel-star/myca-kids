import { draftMode, headers } from 'next/headers';
import { clarityProjectId, claritySnippet } from './clarity';
import { deferredTrackerLoader } from './trackerLoader';

export async function ClarityScript({ defer = false }: { defer?: boolean }) {
  const id = clarityProjectId();
  if (!id || (await draftMode()).isEnabled) return null;

  const nonce = (await headers()).get('x-nonce') ?? undefined;

  return <script id="clarity-init" nonce={nonce} dangerouslySetInnerHTML={{ __html: claritySnippet(id, defer ? deferredTrackerLoader : undefined) }} />;
}
