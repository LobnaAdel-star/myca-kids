'use client';

import { KidsLearnError } from '@/components/kids/learn/KidsLearnError';

export default function KidsLearnErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <KidsLearnError error={error} reset={reset} />;
}
